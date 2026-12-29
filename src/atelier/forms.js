// Parametric surfaces shared by the studio and the headless geometry tests.
// u travels along a curve. v is its transverse, or circumferential, coordinate.
export const TAU = Math.PI * 2;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = t => Math.max(0, Math.min(t, 1));
export const smooth = (a, b, t) => {
  const w = clamp((t - a) / (b - a));
  return w * w * (3 - 2 * w);
};
export const blend = (a, b, t) => a.map((n, i) => mix(n, b[i], t));
export const rgb = color => color.slice(1).match(/../g).map(c => parseInt(c, 16) / 255);
export const unit = ([x, y, z]) => {
  const d = Math.hypot(x, y, z) || 1;
  return [x / d, y / d, z / d];
};
export const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
export const sub = (a, b) => a.map((n,i) => n - b[i]);
export const add = (a, b, t = 1) => a.map((n,i) => n + t*b[i]);
export const curve = (a,b,c,d,t) => {
  const u = 1 - t;
  return a.map((n,i) => u*u*u*n + 3*u*u*t*b[i] + 3*t*t*u*c[i] + t*t*t*d[i]);
};

export const surface = {
  stem: 0, leaf: 1, wrap: 2, tissue: 3, silk: 4,
  gilt: 5, glove: 6, velvet: 7, petal: 8, bead: 9, stamp: 10,
};

// One indexed mesh per independently moving part, including all its details.
export function fabric(moving = false) {
  const shapes = Array.from({ length: moving ? 3 : 1 }, () => []);
  const dye = [], uv = [], indices = [];
  function grid(rows, cols, kind, color, point) {
    const start = shapes[0].length / 3;
    const paint = typeof color === 'string' ? rgb(color) : color;
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      for (let j = 0; j <= cols; j++) {
        const v = j / cols;
        let shade = 1;
        for (let k = 0; k < shapes.length; k++) {
          const [x, y, z, tone = 1] = point(u, v, moving ? k / 2 : 1);
          shapes[k].push(x, y, z);
          shade = tone;
        }
        uv.push(u, v);
        dye.push(paint[0]*shade, paint[1]*shade, paint[2]*shade, kind);
        if (i < rows && j < cols) {
          const a = start + i * (cols + 1) + j, b = a + cols + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }

  function tube(points, radius, paint, sides = 6, rows = 10, kind = surface.stem) {
    const path = typeof points === 'function' ? points : u => curve(...points, u);
    const rings = [];
    let normal;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, p = path(t);
      const direction = unit(sub(path(clamp(t+.003)), path(clamp(t-.003))));
      normal ??= Math.abs(direction[2]) < .96 ? [0,0,1] : [0,1,0];
      const tangent = unit(cross(normal, direction));
      normal = unit(cross(direction, tangent));
      rings.push({ p, normal, tangent, r: typeof radius === 'number' ? radius : radius(t) });
    }
    grid(rows, sides, kind, paint, (t, v) => {
      const { p, normal, tangent, r } = rings[Math.round(t*rows)];
      const c = Math.cos(v*TAU)*r, s = Math.sin(v*TAU)*r;
      return add(add(p, normal, c), tangent, s);
    });
  }

  function bead(center, scale, color, sides = 7, rows = 5, kind = surface.bead) {
    grid(rows, sides, kind, color, (u,v) => {
      const a = u * Math.PI, b = v * TAU, r = Math.sin(a);
      return [center[0]+scale[0]*r*Math.cos(b), center[1]+scale[1]*r*Math.sin(b),
        center[2]+scale[2]*Math.cos(a)];
    });
  }

  function gloveMesh({vertices,faces}, side, color) {
    const start = shapes[0].length/3;
    const [r,g,b] = rgb(color);
    for (const [x,y,z,u,v,w] of vertices) {
      const tone = .76+.21*smooth(-.14,.13,w)+.06*smooth(-.3,.08,v);
      shapes[0].push(x*side,y,z);
      shapes[1].push((x+u)*.5*side,(y+v)*.5,(z+w)*.5);
      shapes[2].push(u*side,v,w);
      uv.push(u,v);
      dye.push(r*tone,g*tone,b*tone,surface.glove);
    }
    for (const [a,b,c,d] of faces) {
      indices.push(start+a,start+b,start+c,start+a,start+c,start+d);
    }
  }
  function finish() {
    const position = shapes.map(s => new Float32Array(s));
    const index = position[0].length < 65535 * 3 ? new Uint16Array(indices) : new Uint32Array(indices);
    return { position, index, uv: new Float32Array(uv), dye: new Float32Array(dye) };
  }
  return { grid, tube, bead, gloveMesh, finish };
}

// Interpolate between three sections of a bend without allocating per frame.
// The middle sample keeps a closing loop round where a crossfade would flatten it.
export function flex(samples, t, dst) {
  const x = (1 - t) * (1 - 2*t), y = 4*t*(1 - t), z = t*(2*t - 1);
  const [a,b,c] = samples;
  for (let i = 0; i < dst.length; i++) dst[i] = a[i]*x + b[i]*y + c[i]*z;
  return dst;
}
