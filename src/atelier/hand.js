import { add, cross, sub, unit, TAU } from './forms.js';

// Catmull–Clark on a closed glove cage. Treat both poses as one point in
// six dimensions so their subdivided edges always have the same topology.
function soften({ vertices, faces }) {
  const count = vertices.length;
  const work = vertices.map(() => new Float64Array(6));
  const valence = new Uint8Array(count);
  const points = vertices.slice();
  const edges = new Map();
  const tiles = [];
  for (const face of faces) {
    const center = new Float64Array(6);
    for (const id of face) {
      for (let k=0; k<6; k++) center[k] += vertices[id][k]/face.length;
    }
    const mid = points.push(center)-1;
    const ids = face.map((a,i) => {
      const b = face[(i+1)%face.length];
      const key = Math.min(a,b)*count+Math.max(a,b);
      let edge = edges.get(key);
      if (edge === undefined) {
        edge = points.push(new Float64Array(6))-1;
        edges.set(key,edge);
      }
      valence[a]++;
      const split = points[edge], sum = work[a];
      for (let k=0; k<6; k++) {
        split[k] += (vertices[a][k]+center[k])*.25;
        sum[k] += center[k] + vertices[a][k] + vertices[b][k];
      }
      return edge;
    });
    face.forEach((id,i) => tiles.push([id,ids[i],mid,ids.at(i-1)]));
  }
  for (let i=0; i<count; i++) {
    const n = valence[i];
    const v = work[i];
    for (let k=0; k<6; k++) v[k] = (1-3/n)*vertices[i][k] + v[k]/(n*n);
    points[i] = v;
  }
  return { vertices: points, faces: tiles };
}

function cage() {
  const vertices = [], faces = [];
  const put = (p,q=p) => vertices.push([...p,...q])-1;
  const bridge = (a,b,skip = false) => {
    for (let j=0; j<a.length; j++) {
      if (skip && (j === 2 || j === 3)) continue;
      const k = (j+1)%a.length;
      faces.push([a[j],b[j],b[k],a[k]]);
    }
  };
  const stations = [
    // From the cuff to the knuckle line. Palm faces the viewer.
    [.946,-.378,-.093,.144,.124], [.768,-.287,-.022,.16,.122],
    [.665,-.23,-.006,.179,.129], [.568,-.176,-.018,.215,.138],
    [.46,-.148,-.034,.229,.126], [.361,-.139,-.054,.223,.099],
    [.304,-.133,-.059,.217,.069],
  ];
  const palm = stations.map(([x,y,z,w,r],i) => {
    const hand = side => Array.from({length:9},(_,j) => {
      const t = 1-j/4;
      const notch = (i === 6 && j%2 === 0) ? .041 : 0;
      return put([x - (.027 + i*.003)*t + .018*t*t + notch,
        y+w*t, z+r*side*(1-.54*t*t)-.036*t*t]);
    });
    const front = hand(1), back = hand(-1);
    const ends = [1,-1].map(t => put([x-.039*t+.021, y+w*t*1.056, z-.042]));
    return {front,back,ends,ring:[ends[0],...front,ends[1],...back.slice().reverse()]};
  });
  // The thumb replaces a two by two patch on the thenar side.
  for (let i=0; i<palm.length-1; i++) bridge(palm[i].ring,palm[i+1].ring,i===2 || i===3);
  faces.push(palm[0].ring);
  // The interior vertex of the removed patch isn't part of the surface.
  // Use it as the thumb tip to keep the index set dense.
  const unused = palm[3].front[2];

  function sections(path) {
    let top = [0,1,0];
    return path.slice(0,-1).map((p,i) => {
      const axis = unit(sub(path[i+1],path[Math.max(0,i-1)]));
      const out = unit(cross(top,axis));
      top = unit(cross(axis,out));
      return Array.from({length:8},(_,j) =>
        add(add(p.slice(0,3),top,Math.cos(j*TAU/8)*p[3]),out,Math.sin(j*TAU/8)*p[4]));
    });
  }
  function digit(root,open,closed,isThumb=false) {
    const a = sections(open), b = sections(closed);
    let prev = root;
    a.forEach((ring,i) => {
      const next = ring.map((p,j) => put(p,b[i][j]));
      bridge(prev,next);
      prev = next;
    });
    const p = open.at(-1), q = closed.at(-1);
    const tip = isThumb ? unused : put(p,q);
    if (isThumb) vertices[tip] = [...p,...q];
    prev.forEach((v,i) => faces.push([v,tip,prev[(i+1)%8]]));
  }

  const {front,back,ends} = palm.at(-1);
  const webs = [ends[0], ...[2,4,6].map(j => {
    const p = vertices[front[j]], q = vertices[back[j]];
    return put([p[0]+.018,p[1],(p[2]+q[2])*.5]);
  }), ends[1]];
  for (let j=0; j<4; j++) {
    const a = j*2;
    const root = [webs[j],...front.slice(a,a+3),webs[j+1],...back.slice(a,a+3).reverse()];
    const r = .058-.004*j, y = .029-.112*j;
    const path = closed => {
      const open = 1-closed;
      const x = [.002,-.017,.052,.113][j]+j*.015*closed;
      const tip = -.031-.031*j-.038*j*closed;
      const end = y+(j > 1 ? .019*j : 0)+open*(.103-j*.067);
      return [
        [.257+.016*j, y+.006, -.052-.013*j, r*1.05,r],
        [.193+.034*j, y+.031+open*(.042-.024*j), -.026-.006*j,r*1.012,r],
        [.158+.034*j, y+.043+open*(.057-.034*j), -.023-.019*j, r*.987,r*.95],
        [x+.082,end+.027,-.029-j*(.024+.018*closed),r*.899,r*.942],
        [x+.047,end+.01,tip+.02,r*.897,r*.869],
        [x+.015,end,tip,r*.602,r*.596],
        [x,end-.007,tip-.01],
      ];
    };
    digit(root,path(0),path(1));
  }

  const f = (i,j) => palm[i].front[j];
  const root = [f(3,1),f(2,1),f(2,2),f(2,3),f(3,3),f(4,3),f(4,2),f(4,1)];
  digit(root,[
    [.554,-.042,.153,.107,.10],[.476,.038,.158,.092,.085],
    [.391,.102,.148,.076,.075],[.31,.178,.141,.072,.071],
    [.224,.238,.135,.067,.068],[.159,.266,.126,.056,.057],
    [.124,.268,.112,.034,.035],[.105,.257,.102],
  ],[
    [.527,-.072,.16,.113,.109],[.43,-.016,.166,.094,.09],
    [.331,.011,.155,.075,.078],[.228,.039,.144,.077,.074],
    [.151,.047,.141,.071,.071],[.076,.039,.126,.068,.064],
    [.022,.018,.092,.046,.043],[.003,.011,.065],
  ],true);
  return {vertices,faces};
}

// One immutable template for the left and right gloves and later replays.
let template;
export function hand() {
  if (!template) template = soften(soften(cage()));
  return template;
}
