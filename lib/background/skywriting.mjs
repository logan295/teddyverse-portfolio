import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Ported from the supplied skywriting handoff. This clock never reads gallery state.
export function createSkywriting(canvas, getSettings, onStatus = () => {}) {
  let disposed = false,
    raf = 0,
    elapsed = 0,
    lastFrame = 0,
    aircraftReadyAt = null;
  const requests = new AbortController();
  const resources = { Program: [], Shader: [], Buffer: [], VertexArray: [], Texture: [] };
  let context;
  const track = (kind, resource) => {
    resources[kind].push(resource);
    return resource;
  };
  const visibility = () => {
    lastFrame = 0;
  };
  document.addEventListener('visibilitychange', visibility);
  const dispose = () => {
    document.removeEventListener('visibilitychange', visibility);
    disposed = true;
    requests.abort();
    cancelAnimationFrame(raf);
    if (context)
      for (const [kind, entries] of Object.entries(resources)) {
        for (const resource of entries) context['delete' + kind](resource);
      }
  };
  const replay = () => {
    if (aircraftReadyAt !== null) {
      flightReset = true;
    }
  };
  let flightReset = false;

  (async () => {
    const gl = (context = canvas.getContext('webgl2', { antialias: true, alpha: false }));
    if (!gl) throw Error('WebGL 2 is not available.');
    function program(v, f) {
      let p = track('Program', gl.createProgram());
      for (let [t, s] of [
        [gl.VERTEX_SHADER, v],
        [gl.FRAGMENT_SHADER, f],
      ]) {
        let q = track('Shader', gl.createShader(t));
        gl.shaderSource(q, s);
        gl.compileShader(q);
        if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q));
        gl.attachShader(p, q);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const head = '#version 300 es\nprecision highp float;\n';
    const noise = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n(p);p=p*2.03+17.;w*=.5;}return a;}`;
    const sky = program(
      head +
        `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`,
      head +
        `in vec2 uv;out vec4 color;uniform float t,ratio;${noise}
float puff(vec2 p){return exp(-dot(p,p)*2.1);}
float cloud(vec2 p){float d=0.;d=max(d,puff((p-vec2(-.48,-.04))/vec2(.58,.32)));d=max(d,puff((p-vec2(-.12,.14))/vec2(.53,.46)));d=max(d,puff((p-vec2(.24,.09))/vec2(.52,.37)));d=max(d,puff((p-vec2(.58,-.06))/vec2(.44,.26)));return d+(fb(p*6.)-.5)*.47+(fb(p*16.)-.5)*.12;}
void main(){float y=clamp(uv.y,0.,1.);vec3 c=mix(vec3(.81,.88,.93),vec3(.30,.57,.80),pow(y,.78));vec2 st=vec2(uv.x*ratio,uv.y);for(int i=0;i<5;i++){float j=float(i);float span=ratio+1.7;float cx=mod((j+.5)*span/5.+t*(.006+j*.0006),span)-.85;float cy=.69+.20*hash(vec2(j,4.));float sz=.23+.17*hash(vec2(j,8.));vec2 p=(st-vec2(cx,cy))/vec2(sz,sz*.72);float d=cloud(p);float alpha=smoothstep(.24,.53,d);float lit=smoothstep(-.35,.48,p.y)+.17*fb(p*4.);vec3 white=mix(vec3(.79,.84,.89),vec3(1.,.995,.98),clamp(lit,0.,1.));c=mix(c,white,alpha*.94);}color=vec4(c,1.);}`,
    );
    const mesh = program(
      head +
        `layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec2 tex;uniform mat4 vp;uniform vec4 obj;uniform float yaw,time,wind,roll;out vec3 wpos,norm,local;out vec2 uv;void main(){float c=cos(yaw),s=sin(yaw);mat2 r=mat2(c,s,-s,c);vec3 p=pos*obj.w;float phase=mod(obj.x,144.)*6.283185/144.;float gust=.45+.55*pow(.5+.5*sin(phase*3.-time*.65),2.);float flex=smoothstep(0.,.35,pos.y);float sway=sin(time*1.9+phase*7.+pos.x*.9+pos.z*.7);float flutter=sin(time*5.8+pos.x*6.2+pos.z*5.1+pos.y*3.4);p.x+=wind*flex*(.038*gust*sway+.022*flutter);p.z+=wind*flex*(.026*gust*sin(time*2.3+phase*5.+pos.x)+.012*sin(time*6.1+pos.z*6.));p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;p.xz=r*p.xz;p+=obj.xyz;wpos=p;local=pos;vec3 nn=normal;nn.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*nn.xy;norm=normalize(vec3((r*nn.xz).x,nn.y,(r*nn.xz).y));uv=tex;gl_Position=vp*vec4(p,1);}`,
      head +
        `in vec3 wpos,norm,local;in vec2 uv;out vec4 color;uniform sampler2D image,sandColor,sandNormal,sandData,plantNormal;uniform float hasNormal,time;uniform vec3 tint,eye;uniform int kind;uniform float cutoff;${noise}void main(){vec3 N=normalize(norm);vec3 base=tint;float px=mod(wpos.x,144.);vec2 p=vec2(px,wpos.z); // blend noise at the world boundary
float blend=smoothstep(130.,144.,px);vec2 p2=p-vec2(144.,0.);
if(kind==0){vec4 texel=texture(image,uv);if(texel.a<cutoff)discard;base*=texel.rgb;if(hasNormal>.5 && cutoff<.1){vec3 m=texture(plantNormal,uv).rgb*2.-1.;vec3 dp1=dFdx(wpos),dp2=dFdy(wpos);vec2 du1=dFdx(uv),du2=dFdy(uv);vec3 T=cross(dp2,N)*du1.x+cross(N,dp1)*du2.x;vec3 B=cross(dp2,N)*du1.y+cross(N,dp1)*du2.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),.000001));N=normalize(N+(.65*m.x*T+.65*m.y*B)*k);} }else if(kind==1){vec2 st=p/2.4;vec3 albedo=texture(sandColor,st).rgb;vec3 nm=texture(sandNormal,st).rgb*2.-1.;vec2 sandInfo=texture(sandData,st).rg;float broad=mix(fb(p*.19),fb(p2*.19),blend);base=albedo*mix(.94,1.13,broad)*vec3(1.04,1.02,.98);base*=.96+.08*sandInfo.g;vec3 T=normalize(vec3(1.,0.,0.)-N*N.x);vec3 B=normalize(cross(N,T));N=normalize(N+T*nm.x*1.05+B*nm.y*1.05);base*=.98+.04*sandInfo.r;float dust=mix(fb(p*.75),fb(p2*.75),blend);float pebbles=texture(sandColor,st*3.).r;float closeup=1.-smoothstep(10.,35.,length(wpos-eye));base*=1.+(pebbles-.5)*.20*closeup;base=mix(base,base*vec3(1.07,1.045,1.015),smoothstep(.45,.72,dust)*.6);}else if(kind==2||kind==4||kind==5){vec3 q=kind==4?vec3(sin(px*6.283185/144.)*22.9183,wpos.y,wpos.z+cos(px*6.283185/144.)*22.9183):local*(kind==5?3.0:1.5);vec3 w=pow(abs(N),vec3(3.));w/=max(.001,w.x+w.y+w.z);float f=dot(w,vec3(fb(q.yz*.8),fb(q.xz*.8),fb(q.xy*.8)));float m=dot(w,vec3(fb(q.yz*4.2),fb(q.xz*4.2),fb(q.xy*4.2)));float g=dot(w,vec3(n(q.yz*27.),n(q.xz*27.),n(q.xy*27.)));float fade=1.-smoothstep(18.,95.,length(wpos-eye));base*=.86+.24*f+.11*m;base+=vec3(.10,.085,.06)*(g-.5)*fade;float quartz=smoothstep(.76,.94,g);base+=quartz*.055*fade;float pits=(1.-smoothstep(0.,.12,g));base-=pits*.035*fade;float surf=m*.65+g*.12;vec3 bump=cross(dFdy(wpos),N)*dFdx(surf)+cross(N,dFdx(wpos))*dFdy(surf);float det=abs(dot(dFdx(wpos),cross(dFdy(wpos),N)));N=normalize(N-clamp(bump/max(det,.0001),vec3(-2.),vec3(2.))*.025*fade);}else if(kind==3){base*=.82+.30*n(p*27.+wpos.y*19.);}float sun=max(0.,dot(N,normalize(vec3(-.55,.78,.34))));float cloud=.5+.5*sin(px*6.283185/144.*3.-time*.22+wpos.z*.08);float shade=1.-.12*smoothstep(.57,.92,cloud);float light=(.43+.65*sun)*shade;vec3 c=base*light+vec3(.035,.045,.06);if(kind==0)c+=base*.09*max(0.,dot(-N,normalize(vec3(-.55,.78,.34))));float d=length(wpos-eye);float fog=1.-exp(-d*.008);c=mix(c,vec3(.77,.84,.87),fog*fog*.93);color=vec4(clamp(c,0.,1.),1);}`,
    );
    const dustProgram = program(
      head +
        `uniform mat4 vp;uniform vec4 obj;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:0.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:0.);uv=p;gl_Position=vp*vec4(obj.x+(p.x-.5)*obj.w*3.8,obj.y+(p.y-.5)*obj.w*.48,obj.z,1.);}`,
      head +
        `in vec2 uv;out vec4 color;uniform float t,opacity;${noise}void main(){vec2 q=uv*2.-1.;float edge=pow(max(0.,1.-dot(q,q)),1.8);float strands=fb(vec2(uv.x*4.-t*.65,uv.y*9.+t*.09));float a=edge*smoothstep(.25,.77,strands)*opacity;color=vec4(.90,.80,.64,a);}`,
    );
    const shadow = program(
      head +
        `layout(location=0) in vec3 pos;layout(location=2) in vec2 tex;uniform mat4 vp;uniform vec4 obj;out vec2 uv;void main(){uv=tex;gl_Position=vp*vec4(pos*obj.w+obj.xyz,1);}`,
      head +
        `in vec2 uv;out vec4 color;void main(){float d=length((uv-.5)*2.);color=vec4(.28,.23,.15,.16*pow(max(0.,1.-d),1.8));}`,
    );
    function buffer(arr) {
      const vao = track('VertexArray', gl.createVertexArray());
      gl.bindVertexArray(vao);
      let b = track('Buffer', gl.createBuffer());
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      for (let [i, n, o] of [
        [0, 3, 0],
        [1, 3, 12],
        [2, 2, 24],
      ]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
      }
      return { vao, count: arr.length / 8 };
    }
    function tex(url, repeat = false) {
      return new Promise((resolve, reject) => {
        let im = new Image();
        im.onload = () => {
          if (disposed) {
            resolve(null);
            return;
          }
          let t = track('Texture', gl.createTexture());
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          let ext = gl.getExtension('EXT_texture_filter_anisotropic');
          if (ext)
            gl.texParameterf(
              gl.TEXTURE_2D,
              ext.TEXTURE_MAX_ANISOTROPY_EXT,
              Math.min(12, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
            );
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
          resolve(t);
        };
        im.onerror = reject;
        im.src = url;
      });
    }
    const ASSETS = await (
      await fetch('/skywriting/plants.json', { signal: requests.signal })
    ).json();
    if (disposed) return;
    let plants = {};
    await Promise.all(
      Object.entries(ASSETS).map(async ([name, parts]) => {
        plants[name] = await Promise.all(
          parts.map(async (a) => {
            let s = atob(a.data),
              b = new Uint8Array(s.length);
            for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
            return {
              ...buffer(new Float32Array(b.buffer)),
              texture: await tex(a.texture),
              normalMap: a.normalMap ? await tex(a.normalMap) : null,
              cutoff: a.alpha ? 0.42 : 0,
            };
          }),
        );
      }),
    );
    const sandTextures = await Promise.all([
      tex('/skywriting/sand-14.jpg', true),
      tex('/skywriting/sand-15.jpg', true),
      tex('/skywriting/sand-16.jpg', true),
    ]);
    if (disposed) return;
    const U = (p, n) => gl.getUniformLocation(p, n),
      set = (p, n, ...a) => gl['uniform' + a.length + 'f'](U(p, n), ...a);
    function mat(p, n, m) {
      gl.uniformMatrix4fv(U(p, n), false, m);
    }
    const norm = (v) => {
        let l = Math.hypot(...v);
        return v.map((x) => x / l);
      },
      sub = (a, b) => a.map((v, i) => v - b[i]),
      cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ],
      dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    function mul(a, b) {
      let c = new Float32Array(16);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 4; k++) c[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k];
      return c;
    }
    function camera(eye, target, aspect) {
      let z = norm(sub(eye, target)),
        x = norm(cross([0, 1, 0], z)),
        y = cross(z, x),
        v = [
          x[0],
          y[0],
          z[0],
          0,
          x[1],
          y[1],
          z[1],
          0,
          x[2],
          y[2],
          z[2],
          0,
          -dot(x, eye),
          -dot(y, eye),
          -dot(z, eye),
          1,
        ],
        f = 1 / Math.tan((42 * Math.PI) / 360),
        n = 0.1,
        F = 550,
        p = [
          f / aspect,
          0,
          0,
          0,
          0,
          f,
          0,
          0,
          0,
          0,
          (F + n) / (n - F),
          -1,
          0,
          0,
          (2 * F * n) / (n - F),
          0,
        ];
      return mul(p, v);
    }
    let seed = 8128;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const L = 144;
    function height(x, z) {
      return (
        0.18 * Math.sin(((x * Math.PI * 2) / L) * 3 + z * 0.12) +
        0.13 * Math.sin(((x * Math.PI * 2) / L) * 7 - z * 0.23) +
        0.09 * Math.cos(z * 0.4 + ((x * Math.PI * 2) / L) * 13) +
        0.065 * Math.sin((((x + z * 0.55) * Math.PI * 2) / L) * 2)
      );
    }
    function ground() {
      let a = [];
      function vertex(x, z) {
        let h = height(x, z),
          N = norm([
            height(x - 0.1, z) - height(x + 0.1, z),
            0.22,
            height(x, z - 0.1) - height(x, z + 0.1),
          ]);
        return [x, h, z, ...N, 0, 0];
      }
      for (let x = 0; x < L; x += 1)
        for (let z = -150; z < 22; z += 1) {
          let p = vertex(x, z),
            q = vertex(x + 1, z),
            r = vertex(x + 1, z + 1),
            s = vertex(x, z + 1);
          a.push(...p, ...r, ...q, ...p, ...s, ...r);
        }
      return buffer(new Float32Array(a));
    }
    let floor = ground();
    function ridge(phase, amp = 1, width = 20) {
      let a = [];
      function h(x, z) {
        let k = (x * Math.PI * 2) / L,
          u = (z + width * 0.5) / width;
        let band = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.85);
        let main = 7.8 + 3.7 * Math.sin(k * 3 + phase) + 2.1 * Math.cos(k * 5 + phase * 1.3);
        let spur =
          1.65 * Math.sin(k * 11 + z * 0.26 + phase) +
          0.85 * Math.cos(k * 19 - z * 0.42) +
          0.42 * Math.sin(k * 31 + z * 0.67);
        let gullies = Math.abs(Math.sin(k * 14 + z * 0.31 + phase));
        return Math.max(
          0,
          band *
            (main +
              spur -
              gullies * 0.9 +
              0.32 * Math.sin(k * 43 + z * 1.5) +
              0.16 * Math.cos(k * 67 - z * 2.1)) *
            amp,
        );
      }
      function v(x, z) {
        return [
          x,
          h(x, z),
          z,
          ...norm([h(x - 0.06, z) - h(x + 0.06, z), 0.12, h(x, z - 0.06) - h(x, z + 0.06)]),
          0,
          0,
        ];
      }
      let step = 0.4;
      for (let x = 0; x < L; x += step)
        for (let z = -width * 0.5; z < width * 0.5; z += step) {
          let zz = Math.min(z + step, width * 0.5),
            p = v(x, z),
            q = v(x + step, z),
            r = v(x + step, zz),
            s = v(x, zz);
          a.push(...p, ...r, ...q, ...p, ...s, ...r);
        }
      return buffer(new Float32Array(a));
    }
    let ranges = [ridge(1.1, 0.72, 28), ridge(4.2, 1.05, 22), ridge(2.6, 1.35, 16)];
    function rock(variant) {
      let a = [],
        nu = 44,
        nv = 28;
      let shapes = [
        [1.65, 0.95, 1.22],
        [1.15, 1.3, 1.12],
        [1.85, 0.63, 1.24],
        [1.27, 0.9, 1.53],
      ];
      let sc = shapes[variant];
      function point(th, ph) {
        let n = [Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph)],
          r =
            1 +
            0.105 * Math.sin(n[0] * 5 + n[1] * 3 + variant) * Math.cos(n[2] * 4 + variant) +
            0.055 * Math.sin(n[2] * 11 + n[1] * 6 + variant) +
            0.021 * Math.cos(n[0] * 22 - n[2] * 14);
        return n.map((x, i) => Math.sign(x) * Math.pow(Math.abs(x), 0.76) * r * sc[i]);
      }
      function v(i, j) {
        let th = (i / nu) * Math.PI * 2,
          ph = (j / nv) * Math.PI,
          p = point(th, ph);
        let n;
        if (j === 0 || j === nv) n = [0, j === 0 ? 1 : -1, 0];
        else {
          n = norm(
            cross(
              sub(point(th + 0.001, ph), point(th - 0.001, ph)),
              sub(point(th, ph + 0.001), point(th, ph - 0.001)),
            ),
          );
          if (dot(n, p) < 0) n = n.map((x) => -x);
        }
        return [...p, ...n, 0, 0];
      }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          let p = v(i, j),
            q = v(i + 1, j),
            r = v(i + 1, j + 1),
            s = v(i, j + 1);
          a.push(...p, ...q, ...r, ...p, ...r, ...s);
        }
      return buffer(new Float32Array(a));
    }
    let stones = [0, 1, 2, 3].map(rock);
    function tor(variant) {
      let a = [],
        nu = 64,
        nv = 40;
      let scales = [
        [1.18, 1.8, 1.05],
        [1.6, 1.24, 1.1],
        [1.1, 1.48, 1.4],
        [1.75, 0.94, 1.2],
      ];
      let sc = scales[variant];
      function point(th, ph) {
        let n = [Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph)];
        let p = n.map((x, i) => Math.sign(x) * Math.pow(Math.abs(x), 0.83) * sc[i]);
        let f =
          1 +
          0.065 * Math.sin(n[0] * 7 + n[1] * 4 + variant) +
          0.045 * Math.cos(n[2] * 9 - n[1] * 5) +
          0.022 * Math.sin(n[0] * 23 + n[2] * 17);
        p = p.map((x) => x * f);
        let weather =
          0.025 * Math.sin(n[0] * 13 + n[2] * 7 + variant) * Math.cos(n[1] * 9 - n[2] * 6);
        p = p.map((x, i) => x * (1 + weather));
        return p;
      }
      function v(i, j) {
        let th = (i / nu) * 2 * Math.PI,
          ph = (j / nv) * Math.PI,
          p = point(th, ph),
          n;
        if (j === 0 || j === nv) n = [0, j === 0 ? 1 : -1, 0];
        else {
          n = norm(
            cross(
              sub(point(th + 0.001, ph), point(th - 0.001, ph)),
              sub(point(th, ph + 0.001), point(th, ph - 0.001)),
            ),
          );
          if (dot(n, p) < 0) n = n.map((x) => -x);
        }
        return [...p, ...n, 0, 0];
      }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          let p = v(i, j),
            q = v(i + 1, j),
            r = v(i + 1, j + 1),
            s = v(i, j + 1);
          a.push(...p, ...q, ...r, ...p, ...r, ...s);
        }
      return buffer(new Float32Array(a));
    }
    let tors = [0, 1, 2, 3].map(tor);
    function tumble() {
      let a = [];
      function seg(p, q, w) {
        let d = norm(sub(q, p)),
          u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
          v = cross(d, u);
        function pt(o, i) {
          let t = (i * Math.PI) / 2,
            n = u.map((x, j) => x * Math.cos(t) + v[j] * Math.sin(t));
          return [...o.map((x, j) => x + n[j] * w), ...n, 0, 0];
        }
        for (let i = 0; i < 4; i++) {
          let A = pt(p, i),
            B = pt(p, i + 1),
            C = pt(q, i + 1),
            D = pt(q, i);
          a.push(...A, ...B, ...C, ...A, ...C, ...D);
        }
      }
      function branch(p, d, len, w, depth) {
        let q = p.map((x, i) => x + d[i] * len);
        let mid = p.map((x, i) => (x + q[i]) * 0.5 + (rand() - 0.5) * len * 0.25);
        seg(p, mid, w);
        seg(mid, q, w * 0.78);
        if (depth > 0) {
          for (let j = 0; j < 2; j++) {
            let nd = norm(d.map((x) => x * 0.65 + (rand() - 0.5) * 1.3));
            branch(j ? mid : q, nd, len * (0.49 + rand() * 0.19), w * 0.55, depth - 1);
          }
        }
      }
      for (let i = 0; i < 48; i++) {
        let y = 1 - (2 * (i + 0.5)) / 48,
          th = i * 2.39996,
          r = Math.sqrt(1 - y * y),
          d = [r * Math.cos(th), y, r * Math.sin(th)];
        branch([0, 0, 0], d, 0.28 + rand() * 0.12, 0.012, 3);
      }
      return buffer(new Float32Array(a));
    }
    let tumbleMesh = tumble();
    let flat = buffer(
      new Float32Array([
        -1, 0, -1, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, -1, 0, -1, 0, 1,
        0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, -1, 0, 1, 0, 1, 0, 0, 1,
      ]),
    );
    let objects = [];
    function add(name, x, z, s, yaw = rand() * 6.28) {
      x = ((x % L) + L) % L;
      objects.push({ name, x, z, s, yaw, y: height(x, z) });
    }
    for (let x of [3, 18, 39, 57, 83, 106, 131]) {
      add('joshua-tree', x, -5.5 - rand() * 5, 1.18 + rand() * 0.4);
      add('joshua-tree', x + 5 + rand() * 3, -16 - rand() * 12, 0.95 + rand() * 0.65);
      if (rand() > 0.25) add('joshua-tree', x + 10, -42 - rand() * 20, 0.7 + rand() * 0.35);
    }
    for (let i = 0; i < 118; i++) {
      let x = rand() * L,
        z = -2 - rand() * 64;
      let r = rand();
      add(
        r < 0.5 ? 'sagebrush' : r < 0.72 ? 'agave' : r < 0.9 ? 'prickly-pear' : 'barrel-cactus',
        x,
        z,
        0.28 + rand() * 0.55,
      );
    }
    for (let i = 0; i < 34; i++) {
      let x = rand() * L,
        z = -4 - rand() * 34;
      add('rock', x, z, 0.28 + rand() * 0.85);
    }
    for (let x of [22, 46, 70, 92, 116, 134])
      for (let i = 0; i < 4; i++)
        add('rock', x + i * (1.25 + rand() * 0.5), -14 - rand() * 18, 1.2 + rand() * 1.8);
    for (let i = 0; i < 155; i++) add('rock', rand() * L, -1 - rand() * 20, 0.035 + rand() * 0.12);
    // Distant granite tors, with buried bases and overlapping smaller boulders.
    for (let i = 0; i < 9; i++) {
      let x = (i * 17 + 9 + rand() * 5) % L,
        z = -29 - rand() * 12;
      let size = 3.1 + rand() * 2.4;
      add('backrock', x, z, size);
      for (let j = 0; j < 5; j++) {
        let dx = (rand() - 0.5) * size * 3.7,
          dz = (rand() - 0.5) * size * 2.5;
        add('backrock', x + dx, z + dz, size * (0.36 + rand() * 0.47));
      }
    }
    // Sparse natural gravel clusters, deterministic and periodic.
    for (let j = 0; j < 26; j++) {
      let cx = rand() * L,
        cz = 1 - rand() * 16;
      for (let k = 0; k < 6; k++) {
        add('rock', cx + (rand() - 0.5) * 3, cz + (rand() - 0.5) * 2, 0.018 + rand() * 0.045);
      }
    }
    let dustPatches = Array.from({ length: 36 }, (_, i) => ({
      x: rand() * L,
      z: 1 - rand() * 43,
      s: 1.1 + rand() * 2.8,
      phase: rand() * 6.28,
    }));
    let tumbleweeds = [
      { x: -7, z: -2.9, s: 1.05, phase: 0.2 },
      { x: 68, z: -5.2, s: 0.88, phase: 1.8 },
    ];
    let travel = 0;
    function draw(b, x, y, z, s, yaw, kind, tint, wind = 0, roll = 0) {
      set(mesh, 'obj', x, y, z, s);
      set(mesh, 'yaw', yaw);
      set(mesh, 'roll', roll);
      set(mesh, 'tint', ...tint);
      set(mesh, 'wind', wind);
      gl.uniform1i(U(mesh, 'kind'), kind);
      set(mesh, 'cutoff', b.cutoff || 0);
      set(mesh, 'hasNormal', b.normalMap ? 1 : 0);
      if (b.normalMap) {
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, b.normalMap);
        gl.uniform1i(U(mesh, 'plantNormal'), 4);
        gl.activeTexture(gl.TEXTURE0);
      }
      if (b.texture) gl.bindTexture(gl.TEXTURE_2D, b.texture);
      gl.bindVertexArray(b.vao);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
    }
    // Skywriting: real mesh, same depth buffer as the desert. No 2D aircraft or text overlay.
    const flightPaths = [
      'M 0 12 C 14 0 44 0 59 5 C 66 8 53 12 44 9 C 32 5 29 9 27 21 C 23 39 18 55 10 64 C 5 69 6 61 13 57 C 21 52 29 53 36 46 C 43 43 55 40 57 34 C 59 28 50 29 45 36 C 34 50 40 61 50 59 C 56 58 60 55 64 52 C 71 45 75 34 85 36 C 94 38 88 53 78 56 C 66 59 68 42 80 37 C 89 33 97 21 104 7 C 111 -7 102 -8 96 6 C 87 26 83 51 89 57 C 96 64 107 48 113 40 C 121 30 132 36 126 48 C 119 63 104 61 107 47 C 110 39 119 35 126 37 C 139 26 148 7 145 1 C 141 -7 132 13 129 28 C 125 47 126 61 134 58 C 143 55 151 43 157 34 C 151 46 149 58 157 59 C 166 59 175 40 181 32 C 173 53 167 78 155 86 C 143 94 139 82 150 73 C 163 63 180 59 190 47',
      'M 218 57 C 229 39 240 11 234 4 C 226 -7 219 17 220 33 C 220 48 221 59 232 62 C 248 67 266 57 267 45 C 268 36 252 31 237 34 C 253 33 271 20 269 10 C 267 -2 245 0 234 9 C 219 20 238 25 248 19 C 258 14 270 19 268 32 C 266 45 267 56 277 54 C 284 51 290 36 300 35 C 311 35 307 50 297 56 C 284 64 280 48 290 39 C 296 34 305 36 309 41 C 304 54 307 61 315 56 C 325 49 329 35 333 33 C 330 43 324 54 325 58 C 333 44 343 32 351 35 C 358 39 347 54 352 58 C 359 64 373 44 380 31 C 390 11 391 -4 383 1 C 373 9 366 44 368 58 C 373 48 382 34 391 35 C 401 36 383 47 378 48 C 387 63 396 61 407 48 C 414 44 428 40 429 34 C 430 28 421 30 416 37 C 405 50 411 61 422 58 C 428 56 432 53 436 50 C 444 41 447 33 451 34 C 456 36 450 45 447 53 C 454 42 460 35 466 37 C 471 39 469 46 477 46 C 486 46 492 42 500 36',
    ];
    const ns = 'http://www.w3.org/2000/svg';
    let route = [],
      routeLength = 0;
    for (let j = 0; j < flightPaths.length; j++) {
      let p = document.createElementNS(ns, 'path');
      p.setAttribute('d', flightPaths[j]);
      let len = p.getTotalLength();
      if (j) {
        let a = route[route.length - 1],
          b = p.getPointAtLength(0);
        let d = Math.hypot(b.x - a.x, b.y - a.y);
        for (let k = 1; k <= Math.ceil(d); k++) {
          let f = k / Math.ceil(d);
          route.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, smoke: false });
        }
      }
      for (let k = 0; k <= Math.ceil(len); k++) {
        let q = p.getPointAtLength(Math.min(k, len));
        route.push({ x: q.x, y: q.y, smoke: true });
      }
    }
    // Model is loaded using Three's glTF importer (including compressed glTF), then transferred to existing WebGL buffers.
    let planeParts = [],
      planeStatus = 'loading',
      flightStart = 0,
      disperseAt = 0,
      flightAxis = 0;

    const aircraftProgram = program(
      head +
        `layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec2 tex;uniform mat4 vp,model;out vec3 N;out vec2 uv;void main(){N=mat3(model)*normal;uv=tex;gl_Position=vp*model*vec4(pos,1.);}`,
      head +
        `in vec3 N;in vec2 uv;uniform sampler2D image;uniform vec3 tint;uniform float textured;out vec4 color;void main(){vec3 c=tint;if(textured>.5)c*=texture(image,uv).rgb;float l=.55+.45*max(0.,dot(normalize(N),normalize(vec3(-.4,.8,.3))));color=vec4(mix(c*l,vec3(.73,.83,.91),.12),1.);}`,
    );
    const smokeProgram = program(
      head +
        `layout(location=0) in vec3 pos;layout(location=1) in vec2 info;uniform mat4 vp;uniform float pixelScale;out float opacity;void main(){vec4 p=vp*vec4(pos,1.);gl_Position=p;gl_PointSize=clamp(info.x*pixelScale/p.w,1.,76.);opacity=info.y;}`,
      head +
        `in float opacity;out vec4 color;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float n=sin(q.x*12.+sin(q.y*8.))*sin(q.y*11.+q.x*3.);float edge=d+.10*n;float a=exp(-edge*2.5)*(1.-smoothstep(.38,1.,edge))*opacity;vec3 white=mix(vec3(.83,.89,.95),vec3(1.,1.,.99),smoothstep(-.7,.55,-q.y));color=vec4(white,a);}`,
    );
    const smokeVAO = track('VertexArray', gl.createVertexArray()),
      smokeBuffer = track('Buffer', gl.createBuffer());
    gl.bindVertexArray(smokeVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(null);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    async function loadAircraft(url) {
      try {
        const model = (await loader.loadAsync(url)).scene;
        if (disposed) {
          model.traverse((m) => {
            m.geometry?.dispose();
            if (m.material) {
              for (const mat of [].concat(m.material)) {
                mat.map?.dispose();
                mat.dispose();
              }
            }
          });
          return;
        }
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model),
          center = bounds.getCenter(new THREE.Vector3()),
          size = bounds.getSize(new THREE.Vector3());
        const sc = 1 / Math.max(size.x, size.y, size.z);
        let nose = null;
        model.traverse((m) => {
          if (!nose && m.isMesh && /propeller|propellor|spinner/i.test(m.name)) {
            const b = new THREE.Box3().setFromObject(m);
            if (!b.isEmpty()) nose = b.getCenter(new THREE.Vector3()).sub(center);
          }
        });
        let angle = 0;
        if (nose && Math.hypot(nose.x, nose.z) > 0.01) {
          angle = Math.atan2(nose.x, -nose.z);
        }
        const axisFix = new THREE.Matrix4().makeRotationY(angle);
        const parts = [];
        model.traverse((m) => {
          if (!m.isMesh) return;
          let g = m.geometry;
          if (!g.attributes.normal) g.computeVertexNormals();
          const p = g.attributes.position,
            n = g.attributes.normal,
            uv = g.attributes.uv,
            idx = g.index;
          const normalMatrix = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
          const v = new THREE.Vector3(),
            nn = new THREE.Vector3();
          let a = [];
          for (let i = 0; i < (idx ? idx.count : p.count); i++) {
            let j = idx ? idx.getX(i) : i;
            v.fromBufferAttribute(p, j)
              .applyMatrix4(m.matrixWorld)
              .sub(center)
              .applyMatrix4(axisFix)
              .multiplyScalar(sc);
            nn.fromBufferAttribute(n, j)
              .applyMatrix3(normalMatrix)
              .transformDirection(axisFix)
              .normalize();
            a.push(v.x, v.y, v.z, nn.x, nn.y, nn.z, uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0);
          }
          let b = buffer(new Float32Array(a));
          let mat = Array.isArray(m.material) ? m.material[0] : m.material;
          b.tint = mat?.color ? [mat.color.r, mat.color.g, mat.color.b] : [1, 1, 1];
          let im = mat?.map?.image;
          if (im) {
            let tx = track('Texture', gl.createTexture());
            gl.bindTexture(gl.TEXTURE_2D, tx);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            b.texture = tx;
          }
          parts.push(b);
        });
        if (!parts.length) throw Error('No aircraft geometry');
        planeParts = parts;
        planeStatus = 'ready';
        flightStart = elapsed * 1000;
        aircraftReadyAt = flightStart;
        disperseAt = 0;
        model.traverse((m) => {
          m.geometry?.dispose();
          for (const mat of [].concat(m.material || [])) {
            mat.map?.dispose();
            mat.dispose();
          }
        });
        onStatus('ready');
      } catch (e) {
        planeStatus = 'failed';
        if (!disposed) {
          onStatus('aircraft-unavailable');
          console.warn('Skywriting aircraft:', e);
        }
      }
    }
    void loadAircraft('/skywriting/c172.glb');
    function skyFlight(now, x, vp, w, h) {
      if (!planeParts.length) return;
      const t = (now - flightStart) / 1000,
        lead = 2.4,
        duration = 23.5,
        exit = 3.8;
      const u = Math.max(0, Math.min(1, (t - lead) / duration));
      const end = Math.floor(u * (route.length - 1));
      const depth = 130,
        f = Math.tan((21 * Math.PI) / 180),
        aspect = w / h;
      // View-aligned distant plane of flight, inside the world with depth testing.
      const eye = [x, 3.5, 16],
        forward = norm([0, 9, -47]),
        up = [0, -forward[2], forward[1]];
      const span = Math.min(0.73 * aspect, 0.98) * 2 * depth * f;
      const scale = Math.min(span / 500, (depth * f * 0.32) / 48);
      const center = eye.map((v, i) => v + forward[i] * depth + up[i] * depth * f * 0.6);
      const coord = (p) => [
        center[0] + (p.x - 250) * scale,
        center[1] + (40 - p.y) * scale * up[1],
        center[2] + (40 - p.y) * scale * up[2],
      ];
      const particles = [];
      const fade = disperseAt ? Math.max(0, (now - disperseAt) / 1000) : 0;
      if (t >= lead) {
        for (let i = 0; i <= Math.max(0, end - 3); i++) {
          let p = route[i];
          if (!p.smoke) continue;
          let age = Math.max(0, t - lead - (duration * i) / (route.length - 1));
          let a = coord(p);
          let drift = age * 0.012 + fade * 0.85;
          let alpha = Math.exp(-age * 0.009) * Math.exp(-fade * 0.3 - fade * fade * 0.035);
          for (let j = 0; j < 5; j++) {
            let r = Math.sin(i * 13.78 + j * 21.43);
            let spread = 0.065 + age * 0.0022 + fade * 0.16;
            particles.push(
              a[0] + drift + r * spread,
              a[1] + Math.cos(i * 7.73 + j * 9.2) * spread,
              a[2] + Math.sin(j * 3.7) * spread,
              0.76 + age * 0.005 + fade * 0.16,
              alpha * 0.3 * getSettings().smokeDensity,
            );
          }
        }
      }
      // The aircraft flies in, follows a continuously interpolated tangent, then exits rather than stopping.
      if (t < lead + duration + exit) {
        const k = u * (route.length - 1),
          i = Math.floor(k),
          j = Math.min(i + 1, route.length - 1),
          p = route[i],
          r = route[j],
          frac = k - i;
        const sample = (k) => {
          k = Math.max(0, Math.min(route.length - 1, k));
          let a = route[Math.floor(k)],
            b = route[Math.min(route.length - 1, Math.floor(k) + 1)],
            f = k - Math.floor(k);
          return coord({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
        };
        let q = sample(k);
        const tangent = (k) => norm(sub(sample(k + 8), sample(k - 8)));
        let d = tangent(k);
        const velocity = ((route.length - 1) * scale) / duration;
        if (t < lead) {
          d = tangent(0);
          q = q.map((v, j) => v - d[j] * (lead - t) * velocity);
        }
        if (u === 1) {
          d = tangent(route.length - 1);
          q = q.map((v, j) => v + d[j] * (t - lead - duration) * velocity);
        }
        // Smooth orientation based on flight tangent, with modest bank driven by curvature rather than arbitrary wagging.
        let back = d.map((v) => -v),
          right; // prefer a stable view-plane lateral axis through loops
        let lateral = norm(cross([1, 0, 0], up));
        if (dot(lateral, [0, 0, 1]) < 0) lateral = lateral.map((v) => -v);
        right = norm(lateral.map((v, j) => v - back[j] * dot(lateral, back)));
        let vertical = norm(cross(back, right));
        let before = tangent(k - 12),
          after = tangent(k + 12);
        let turn = dot(cross(before, after), lateral);
        let bank = t < lead || u === 1 ? 0 : Math.max(-0.34, Math.min(0.34, turn * 0.7));
        let rb = right.map((v, j) => v * Math.cos(bank) + vertical[j] * Math.sin(bank));
        let vb = vertical.map((v, j) => v * Math.cos(bank) - right[j] * Math.sin(bank));
        let R = 3.1;
        let model = new Float32Array([
          ...rb.map((v) => v * R),
          0,
          ...vb.map((v) => v * R),
          0,
          ...back.map((v) => v * R),
          0,
          ...q,
          1,
        ]);
        gl.useProgram(aircraftProgram);
        mat(aircraftProgram, 'vp', vp);
        mat(aircraftProgram, 'model', model);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(U(aircraftProgram, 'image'), 0);
        for (let part of planeParts) {
          set(aircraftProgram, 'tint', ...part.tint);
          set(aircraftProgram, 'textured', part.texture ? 1 : 0);
          if (part.texture) gl.bindTexture(gl.TEXTURE_2D, part.texture);
          gl.bindVertexArray(part.vao);
          gl.drawArrays(gl.TRIANGLES, 0, part.count);
        }
      }
      if (particles.length) {
        gl.useProgram(smokeProgram);
        mat(smokeProgram, 'vp', vp);
        set(smokeProgram, 'pixelScale', h / (2 * f));
        gl.bindVertexArray(smokeVAO);
        gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(particles), gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.drawArrays(gl.POINTS, 0, particles.length / 5);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }
    function render(stamp) {
      const settings = getSettings();
      const dt = lastFrame ? Math.max(0, (stamp - lastFrame) / 1000) : 0;
      lastFrame = stamp;
      if (!settings.paused && !document.hidden) {
        elapsed += dt * settings.speed;
        travel += 0.8 * dt * settings.speed * settings.direction;
      }
      // Reduced motion starts with the completed signature and a still landscape.
      const now =
        settings.reduced && aircraftReadyAt !== null ? aircraftReadyAt + 29700 : elapsed * 1000;
      if (flightReset) {
        flightStart = elapsed * 1000;
        aircraftReadyAt = flightStart;
        disperseAt = 0;
        flightReset = false;
      }
      let x = ((travel % L) + L) % L;
      let t = elapsed;
      let dpr = Math.min(devicePixelRatio, 1.5),
        w = Math.round(innerWidth * dpr),
        h = Math.round(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(sky);
      set(sky, 't', t);
      set(sky, 'ratio', w / h);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      let eye = [x, 3.5, 16],
        vp = camera(eye, [x, 12.5, -31], w / h);
      gl.useProgram(mesh);
      mat(mesh, 'vp', vp);
      set(mesh, 'eye', ...eye);
      set(mesh, 'time', t);
      gl.uniform1i(U(mesh, 'image'), 0);
      gl.uniform1i(U(mesh, 'plantNormal'), 4);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, sandTextures[1]);
      gl.activeTexture(gl.TEXTURE0);
      for (let i = 0; i < 3; i++) {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, sandTextures[i]);
        gl.uniform1i(U(mesh, ['sandColor', 'sandNormal', 'sandData'][i]), i + 1);
      }
      gl.activeTexture(gl.TEXTURE0);
      for (let k = -2; k <= 2; k++) {
        let off = k * L;
        draw(ranges[0], off, -0.8, -128, 1, 0, 4, [0.57, 0.62, 0.67]);
        draw(ranges[1], off, -0.2, -95, 1, 0, 4, [0.65, 0.66, 0.65]);
        draw(ranges[2], off, 0.15, -67, 1, 0, 4, [0.69, 0.65, 0.59]);
        draw(floor, off, 0, 0, 1, 0, 1, [0.84, 0.785, 0.68]);
      }
      let visible = [];
      for (let k = -2; k <= 2; k++)
        for (let o of objects) {
          let xx = o.x + k * L;
          if (Math.abs(xx - x) < (o.name === 'rock' && o.s < 0.08 ? 30 : 106))
            visible.push([o, xx]);
        }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(shadow);
      mat(shadow, 'vp', vp);
      gl.bindVertexArray(flat.vao);
      for (let [o, xx] of visible) {
        set(
          shadow,
          'obj',
          xx + 0.34,
          o.y + 0.03,
          o.z,
          o.s *
            (o.name === 'joshua-tree'
              ? 2.5
              : o.name === 'rock' || o.name === 'backrock'
                ? 1.6
                : 1.15),
        );
        gl.drawArrays(gl.TRIANGLES, 0, flat.count);
      }
      for (let tw of tumbleweeds) {
        for (let k = -2; k <= 2; k++) {
          let xx = ((((tw.x + t * 2.1) % L) + L) % L) + k * L;
          if (Math.abs(xx - x) < 88) {
            let zz = tw.z + Math.sin(t * 0.55 + tw.phase) * 1.4;
            let yy =
              height(((xx % L) + L) % L, zz) +
              0.49 * tw.s +
              Math.pow(Math.max(0, Math.sin(t * 3.4 + tw.phase)), 2) * 0.22;
            set(shadow, 'obj', xx + 0.25, height(xx, zz) + 0.035, zz, tw.s * 1.2);
            gl.drawArrays(gl.TRIANGLES, 0, flat.count);
          }
        }
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(mesh);
      for (let [o, xx] of visible) {
        if (o.name === 'backrock')
          draw(
            tors[Math.floor(o.yaw * 10) % 4],
            xx,
            o.y + o.s * 0.48,
            o.z,
            o.s,
            o.yaw,
            5,
            [0.76, 0.705, 0.62],
          );
        else if (o.name === 'rock')
          draw(
            stones[Math.floor(o.yaw * 10) % 4],
            xx,
            o.y + o.s * 0.32,
            o.z,
            o.s,
            o.yaw,
            2,
            [0.78, 0.735, 0.65],
          );
        else
          for (let b of plants[o.name])
            draw(
              b,
              xx,
              o.y,
              o.z,
              o.s,
              o.yaw,
              0,
              [0.98, 0.99, 0.93],
              o.name === 'joshua-tree'
                ? b.cutoff > 0
                  ? 1.35
                  : 0
                : o.name === 'sagebrush'
                  ? b.cutoff > 0
                    ? 1.0
                    : 0
                  : 0,
            );
      }
      for (let tw of tumbleweeds) {
        for (let k = -2; k <= 2; k++) {
          let xx = ((((tw.x + t * 2.1) % L) + L) % L) + k * L;
          if (Math.abs(xx - x) < 88) {
            let zz = tw.z + Math.sin(t * 0.55 + tw.phase) * 1.4;
            let yy =
              height(((xx % L) + L) % L, zz) +
              0.49 * tw.s +
              Math.pow(Math.max(0, Math.sin(t * 3.4 + tw.phase)), 2) * 0.22;
            draw(
              tumbleMesh,
              xx,
              yy,
              zz,
              tw.s,
              0.2,
              3,
              [0.65, 0.48, 0.27],
              0,
              (-t * 2.1) / (0.49 * tw.s) + tw.phase,
            );
          }
        }
      }
      gl.useProgram(dustProgram);
      mat(dustProgram, 'vp', vp);
      set(dustProgram, 't', t);
      gl.bindVertexArray(null);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      let patches = [];
      for (let d of dustPatches) {
        let px = (((d.x + t * (1.5 + d.s * 0.22)) % L) + L) % L;
        for (let k = -1; k <= 1; k++) {
          let xx = px + k * L;
          if (Math.abs(xx - x) < 55) patches.push([d, xx]);
        }
      }
      patches.sort((a, b) => a[0].z - b[0].z);
      for (let [d, xx] of patches) {
        let zz = d.z + 0.35 * Math.sin(t * 0.4 + d.phase);
        let gust = Math.pow(0.5 + 0.5 * Math.sin(t * 0.65 - d.phase), 2);
        set(dustProgram, 'obj', xx, height(xx, zz) + 0.22 + d.s * 0.1, zz, d.s);
        set(dustProgram, 'opacity', 0.035 + 0.19 * gust);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      skyFlight(now, x, vp, w, h);
    }
    let lastPaint = '';
    function safeRender(now) {
      if (disposed) return;
      try {
        const settings = getSettings();
        const paint = [
          innerWidth,
          innerHeight,
          devicePixelRatio,
          settings.reduced,
          settings.smokeDensity,
          aircraftReadyAt,
        ].join('|');
        if (document.hidden || ((settings.paused || settings.speed === 0) && paint === lastPaint)) {
          lastFrame = now;
        } else {
          render(now);
          lastPaint = paint;
        }
        if (settings.debug) {
          canvas.dataset.ambientTime = elapsed.toFixed(3);
          canvas.dataset.flightTime =
            aircraftReadyAt === null
              ? 'loading'
              : (getSettings().reduced ? 29.7 : (elapsed * 1000 - flightStart) / 1000).toFixed(3);
        }
        raf = requestAnimationFrame(safeRender);
      } catch (e) {
        onStatus('unavailable');
        console.error('Skywriting renderer:', e);
      }
    }
    raf = requestAnimationFrame(safeRender);
    onStatus('landscape-ready');
  })().catch((e) => {
    if (!disposed) {
      onStatus('unavailable');
      console.error('Skywriting initialization:', e);
    }
  });
  return { dispose, replay };
}
