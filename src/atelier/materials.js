// Colors are authored in display space, just like the original silk shader.
export const clothVertex = /* glsl */ `
  attribute vec4 dye;
  varying vec2 st;
  varying vec3 nView, pView, local;
  varying vec4 paint;

  void main() {
    st = uv;
    local = position;
    paint = dye;
    nView = normalMatrix * normal;
    vec4 p = modelViewMatrix * vec4(position, 1.);
    pView = p.xyz;
    gl_Position = projectionMatrix * p;
  }
`;

export const clothFragment = /* glsl */ `
  varying vec2 st;
  varying vec3 nView, pView, local;
  varying vec4 paint;
  uniform float progress, pattern;
  uniform vec3 pinchL, pinchR;
  float hash(vec2 p) {
    vec3 s = fract(p.xyx * vec3(.1031,.1030,.0973));
    s += dot(s,s.yzx+33.33);
    return fract((s.x+s.y)*s.z);
  }
  float border(float x, float width) {
    return 1.-smoothstep(width, width + max(.002,fwidth(x)),abs(x));
  }

  // The vellum carries a small pressed sprig, in its own moving UV space.
  float laurel(vec2 p) {
    float u = p.x;
    float h = (p.y - .143 - .41*(u-.66) - .072*sin((u-.61)*14.)) * .75;
    float stem = border(h, .0008)*(1.-smoothstep(.913,.924,u));
    float s = (u-.611)*24.;
    float q = fract(s)-.5;
    float a = abs(h);
    float slope = q - a*10. - (h < 0. ? .10 : -.04);
    float leaf = length(vec2((a-.019)*65., slope*7.8));
    float buds = 1.-smoothstep(.7,1.1,leaf);
    float motif = max(stem,buds);
    return motif * smoothstep(.605,.653,u) * (1.-smoothstep(.88,.926,u));
  }
  // Foil is registered to the sheet, so the print folds and follows the
  // crimp. The lily uses facets, the lotus has overlapping water ripples.
  float printMark(vec2 p) {
    if (pattern == 0.) return .65*laurel(p);
    float high = smoothstep(.53,.61,p.x) * (1.-smoothstep(.94,.99,p.x));
    vec2 q = (p-vec2(.738,.177))*vec2(6.,7.5);
    if (pattern == 1. || pattern == 4. || pattern == 6.) {
      float petals = pattern == 4. ? 10. : (pattern == 6. ? 4. : 5.);
      float a = atan(q.y,q.x+.00001);
      float r = length(q);
      float lobes = cos(a*petals);
      float outer = border(r-.411-.069*lobes,.009);
      float inner = border(r-.272+.049*cos(petals*a+.84),.008);
      float core = border(r-.094,.014);
      float bloom = max(outer,max(.79*inner,core));
      float line = border(q.y-.12*sin(q.x*3.7),.009)*smoothstep(.41,.64,abs(q.x));
      return max(bloom,.63*line)*high*.82;
    }
    if (pattern == 2.) {
      return max(laurel(p),.43*laurel(p+vec2(.054,-.062)));
    }
    if (pattern == 3.) {
      vec2 diamond = vec2(q.x+q.y*.16,q.y);
      float slash = abs(diamond.x)*.67+abs(diamond.y);
      return high*max(border(slash-.51,.01),.61*border(slash-.287,.013));
    }
    if (pattern == 5.) {
      float check = max(border(fract(p.x*24.)-.5,.024),border(fract(p.y*26.)-.5,.027));
      return high*(.14*check + .82*laurel(p));
    }
    if (pattern == 7.) {
      vec2 wave = p*vec2(12.,13.);
      float d = length(vec2(fract(wave.x)-.5,mod(wave.y,2.)));
      float e = length(vec2(fract(wave.x+.5)-.5,mod(wave.y+1.,2.)));
      float arc = min(d,e);
      return high*.42*max(border(arc-.47,.011),.68*border(arc-.36,.009));
    }
    vec2 tile = p*vec2(9.,11.);
    vec2 petal = fract(tile)-.5;
    float a = atan(petal.y,petal.x+.00001);
    float rad = length(petal)-.135-.049*cos(5.*a);
    return .64*high*border(rad,.014)*step(.41,hash(floor(tile)));
  }

  float handShade(vec3 p) {
    vec3 q = local-p;
    q.xy += vec2(-.05,.1);
    return (1.-smoothstep(.05,.34,length(q.xy))) * (1.-smoothstep(.1,.65,q.z));
  }

  void main() {
    if (st.x > progress) discard;
    vec3 n = normalize(nView);
    vec3 eye = normalize(-pView);
    if (dot(eye,n) < 0.) n = -n;
    vec3 key = normalize(vec3(-.58,.72,.50));
    vec3 fill = normalize(vec3(.79,.28,.23));
    vec3 sky = vec3(.78,.93,1.08);
    vec3 gold = vec3(1.,.74,.38);
    vec3 base = paint.rgb;
    float kind = floor(paint.a + .5);
    float u = st.x, v = st.y * 2. - 1., side = abs(v);
    float a = max(0.,dot(n,key)), b = max(0.,dot(n,fill));
    float rim = pow(1.-max(0.,dot(eye,n)), 2.8);
    float shine = max(0.,dot(n,normalize(key+eye)));
    float bounce = max(0.,dot(n,normalize(eye+fill)));
    float dust = hash(gl_FragCoord.xy) - .5;
    float fiber = hash(floor(st * vec2(310.,75.))) - .5;
    vec3 illumination = vec3(.29,.255,.27) + vec3(.83,.75,.66)*a + sky*.37*b;
    vec3 reflection = (.04 + .21*rim) * gold * (.2 + .8*a) + .07*sky*pow(bounce,17.);
    float grain = .024;
    if (kind == 1.) {
      // Waxy leaves with a branching herringbone vein and a lit midrib.
      float vein = border(fract((u-.092*side-.11*side*side)*10.)-.5,.02);
      base *= (.49 + .55*sin(u*3.14159) + .12*u);
      base += (.12*vein + .21*border(v,.016)) * vec3(.66,.74,.41) * (1.-.56*side);
      base += .035 * sin(68.*v+9.*u);
      reflection += sky * .19 * pow(shine,14.) + rim * vec3(.085,.142,.082);
      illumination += .14*abs(dot(n,key));
    } else if (kind == 2. || kind == 3.) {
      // Soft cotton paper, with two foil rules pressed into the cut edge.
      grain = .059;
      float gilt = max(border(u-.993,.004), .65*border(u-.967,.0016));
      if (kind == 2.) {
        gilt = max(gilt, border(side-.993,.003));
        float mark = printMark(st);
        if (pattern == 6.) base *= 1.-.96*mark;
        else gilt = max(gilt,mark);
      }
      base *= (.86 + .14*u) * (1.+fiber*.099);
      if (pattern == 2. || pattern == 5.) {
        base *= .98+.075*hash(floor(st*vec2(148.,258.)));
      }
      if (pattern == 5.) gold = vec3(.83,.92,1.);
      if (pattern == 3.) gold = vec3(1.,.54,.21);
      if (kind == 2.) {
        // Much of the wrap faces away from the key. A soft sidelight
        // defines the edges while the front of the binding falls into shade.
        illumination += vec3(.09,.14,.14)*(.4+.6*abs(n.x));
        base *= .84 + .16*smoothstep(.03,.32,abs(u-.46));
      }
      reflection *= .47;
      if (kind == 3.) illumination += vec3(.17,.119,.096);
      reflection += gilt * (gold*(.46+.4*a) + pow(shine,28.) * .68);
    } else if (kind == 4.) {
      // Two broad highlights mimic the opposed directions of the satin weave.
      float thread = .015 * sin(v * 154.) * (1.-smoothstep(.01,.09,fwidth(v)));
      float stripe = border(side-.94,.021);
      float spec = .61 * pow(shine,12.) + .33*pow(bounce,24.);
      base *= .92 + .08*cos(8.*v) + thread;
      reflection += vec3(1.,.82,.60) * (spec + .17*stripe + .17*rim + .075);
      if (pattern == 5.) {
        float stitch = border(side-.68,.027);
        reflection += .34*sky*stitch;
      }
      if (pattern == 2.) base *= 1.+.089*cos(st.x*137.);
      grain = .039;
    } else if (kind == 5.) {
      reflection += gold*(.13+.82*pow(shine,9.)) + sky*pow(bounce,32.)*.58;
    } else if (kind == 6.) {
      vec3 transmission = vec3(.124,.076,.059) * (1.-a);
      reflection += transmission + .136*pow(shine,19.) + sky*rim*.137;
      base *= 1.+.045*fiber;
      if (pattern == 3. || pattern == 6.) {
        // A cool edge light separates dark leather from the backing sheet.
        reflection += (.061+.21*rim+.117*pow(shine,8.))*sky;
      }
      if (pattern != 0.) {
        float seam = border(abs(st.y+.32*st.x)-.112,.0024)*smoothstep(.31,.48,st.x);
        reflection += seam*.116;
      }
      grain = .044;
    } else if (kind == 7.) {
      reflection += rim*vec3(.09,.15,.165) + sky*.09*pow(shine, 7.);
      grain = .05;
    } else if (kind == 8.) {
      base *= .71 + .36*u + .076*sin(37.*v+8.*u) + .042*fiber;
      illumination += vec3(.19,.15,.139);
      reflection += .15*rim + .12*pow(shine,23.);
    } else if (kind == 9.) {
      reflection += vec3(1.,.88,.69) * (.26*pow(shine,15.) + .10);
    } else if (kind == 10.) {
      reflection *= .28;
    }
    float shadow = 1.;
    if (kind >= 2. && kind <= 4.) {
      shadow -= .38*max(handShade(pinchL),handShade(pinchR));
    }
    gl_FragColor = vec4((base*illumination + reflection)*shadow + dust*grain, 1.);
  }
`;

export const stageVertex = /* glsl */ `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy, .99999, 1.);
  }
`;

export const stageFragment = /* glsl */ `
  varying vec2 st;
  uniform sampler2D shop;
  uniform float t, aspect, ready, reveal;
  uniform vec3 accent;
  float grain(vec2 p) {
    vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float halo(vec2 q, vec2 d) {
    vec2 p = q / d;
    return exp(-dot(p,p));
  }
  void main() {
    vec2 center = st-.5;
    vec2 pan = vec2(min(1.,aspect/1.78), min(1.,1.78/aspect));
    float portrait = 1.-smoothstep(.57,1.48,aspect);
    float closeup = smoothstep(4.,8.5,t)*(1.-reveal);
    float zoom = 1.03 + .092*closeup + .046*cos(t*.44);
    vec2 tc = vec2(.5-.17*portrait, .50+.038*closeup) + center*pan/zoom;
    tc += vec2(.026*sin(t*.52), .014*cos(t*.62)) * pan;
    vec3 room = texture2D(shop,clamp(tc,.002,.998),1.4 + 1.4*closeup+reveal*4.).rgb;
    vec3 amber = vec3(1.,.6,.285);
    vec2 spot = center*vec2(max(1.,aspect),max(1.,1./aspect));
    vec3 dusk = vec3(.018,.029,.041) + vec3(.038,.129,.128)*halo(spot-vec2(.02,.13), vec2(.54,.48));
    dusk += .125*accent*halo(spot-vec2(-.09,.17),vec2(.44,.36));
    dusk += .14 * amber * halo(center-vec2(-.30,.36), vec2(.28,.35));
    vec3 light = vec3(.107,.066,.031)*halo(center-vec2(-.32,.37),vec2(.32,.41));
    light += vec3(.03,.041,.062)*halo(center-vec2(.4,.18),vec2(.21,.42));
    room = mix(dusk,room,ready) + light;
    vec3 color = mix(room*.87, dusk + room*.21, reveal);
    color *= (1.-.38*smoothstep(.16,.75,length(center)));
    color *= .51+.49*smoothstep(.0,.33,st.y);
    // The shop stays pitch black until the very last incoming grain has settled.
    float open = smoothstep(.02,1.6,t);
    gl_FragColor = vec4((color + (grain(gl_FragCoord.xy)-.5)*.023)*open,1.);
  }
`;
