/* =========================================================
   Liquid — fundal WebGL: gradient pastel care curge +
   „sticlă lichidă” (metaballs cu refracție, fresnel și
   aberație cromatică) care urmărește cursorul.
   Utilizare: new Liquid(canvas, { blob: true, palette: [...] })
   ========================================================= */
(function () {
  const VERT = `
    attribute vec2 p;
    void main(){ gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2  uRes;
    uniform float uTime;
    uniform vec2  uMouse;
    uniform float uBlob;
    uniform float uProgress;
    uniform vec3  c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                 mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = .5;
      mat2 r = mat2(.8,.6,-.6,.8);
      for(int i=0;i<5;i++){ v += a*noise(p); p = r*p*2.02; a *= .5; }
      return v;
    }

    vec3 field(vec2 uv){
      float t = uTime * .045;
      vec2 q = vec2(fbm(uv*1.4 + t), fbm(uv*1.4 - t + 3.1));
      vec2 r = vec2(fbm(uv*1.6 + 2.0*q + vec2(1.7,9.2) + t*1.3),
                    fbm(uv*1.6 + 2.0*q + vec2(8.3,2.8) - t));
      float f = fbm(uv*1.2 + 2.4*r);
      vec3 col = mix(c0, c1, smoothstep(.15,.75,f));
      col = mix(col, c2, smoothstep(.35,.95, length(q)));
      col = mix(col, c3, smoothstep(.45,1.0, r.x) * .85);
      col = mix(col, c4, smoothstep(.6,1.0, r.y) * .6);
      return col;
    }

    vec2 gM;
    float balls(vec2 p){
      float t = uTime*.35;
      float s = 0.0;
      vec2 b1 = vec2(.18*sin(t*1.1), .12*cos(t*.9));
      vec2 b2 = vec2(.22*cos(t*.7+1.0), .16*sin(t*1.3+.4));
      vec2 b3 = vec2(.16*sin(t*.8+2.0), -.14*cos(t*.6));
      vec2 m  = gM;
      s += .030 / dot(p-b1, p-b1);
      s += .022 / dot(p-b2, p-b2);
      s += .018 / dot(p-b3, p-b3);
      s += .012 / dot(p-m, p-m);
      return s;
    }

    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec2 p  = (gl_FragCoord.xy - .5*uRes) / uRes.y;
      vec3 bg = field(uv * vec2(uRes.x/uRes.y, 1.0));
      vec3 col = bg;

      float aspect = uRes.x/uRes.y;
      vec2 off = vec2(min(.38, .25*aspect), .06);
      float sc = mix(1.0, .55, uProgress);
      gM = ((uMouse - .5) * vec2(aspect, 1.0) - off) / sc;
      vec2 bp = (p - off) / sc;
      float f = uBlob > .001 ? balls(bp) : 0.0;

      if (f > .55) {
        float e = .003;
        float fx = balls(bp+vec2(e,0)) - balls(bp-vec2(e,0));
        float fy = balls(bp+vec2(0,e)) - balls(bp-vec2(0,e));
        vec2 n2 = normalize(vec2(fx, fy) + 1e-5);
        float inside = smoothstep(1.0, 1.08, f);
        float depth = clamp((f-1.0)/3.0, 0.0, 1.0);
        vec3 n = normalize(vec3(-n2 * (1.0-depth), .6 + depth));

        vec2 refr = n.xy * .09 * (1.0-depth*.6);
        vec2 auv = uv * vec2(uRes.x/uRes.y, 1.0);
        vec3 glass;
        glass.r = field(auv + refr*1.15).r;
        glass.g = field(auv + refr).g;
        glass.b = field(auv + refr*.85).b;
        glass = mix(glass, glass*1.12 + .04, .5);

        vec3 L = normalize(vec3(-.5, .7, .9));
        float spec = pow(max(dot(reflect(-L, n), vec3(0,0,1)), 0.0), 38.0);
        float fres = pow(1.0 - n.z, 2.2);
        glass += spec * .9 + fres * vec3(.95,.96,1.0) * .55;

        float rim = smoothstep(1.0, 1.03, f) - smoothstep(1.03, 1.2, f);
        glass += rim * .25;

        col = mix(col, glass, inside * uBlob);
      }

      // umbră moale sub sticlă
      if (uBlob > .001) {
        float shadow = smoothstep(.45, 1.0, balls(bp + vec2(-.025, .06))) * (1.0 - smoothstep(1.0, 1.08, f));
        col *= 1.0 - shadow * .10 * uBlob;
      }

      // vignetă fină + dither
      float v = smoothstep(1.25, .35, length(uv-.5));
      col *= mix(.94, 1.0, v);
      col += (hash(gl_FragCoord.xy + uTime) - .5) / 255.0 * 2.0;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const hex = (h) => {
    const n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };

  class Liquid {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.opts = Object.assign({
        blob: true,
        palette: ['#eceef6', '#c7b8ff', '#a9dbff', '#ffc4a8', '#bff0dc'],
        dpr: 1,
        speed: 1
      }, opts);
      const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
      if (!gl) { canvas.classList.add('no-webgl'); return; }
      this.gl = gl;
      this.mouse = [.62, .55]; this.target = [.62, .55];
      this.progress = 0; this.blob = this.opts.blob ? 1 : 0;
      this.visible = true; this.t0 = performance.now();

      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog); gl.useProgram(prog);
      this.prog = prog;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      this.u = {};
      ['uRes','uTime','uMouse','uBlob','uProgress','c0','c1','c2','c3','c4']
        .forEach(n => this.u[n] = gl.getUniformLocation(prog, n));
      this.setPalette(this.opts.palette);

      this.resize = this.resize.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();

      window.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.target = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      }, { passive: true });

      new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; })
        .observe(canvas);

      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }
    setPalette(p) {
      const gl = this.gl; if (!gl) return;
      p.forEach((c, i) => gl.uniform3fv(this.u['c' + i], hex(c)));
    }
    resize() {
      const { canvas, gl } = this; const d = this.opts.dpr;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * d));
      canvas.height = Math.max(1, Math.round(h * d));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(this.u.uRes, canvas.width, canvas.height);
    }
    loop(now) {
      requestAnimationFrame(this.loop);
      if (!this.visible) return;
      const gl = this.gl;
      this.mouse[0] += (this.target[0] - this.mouse[0]) * .06;
      this.mouse[1] += (this.target[1] - this.mouse[1]) * .06;
      const t = this.reduced ? 12 : (now - this.t0) / 1000 * this.opts.speed;
      gl.uniform1f(this.u.uTime, t);
      gl.uniform2f(this.u.uMouse, this.mouse[0], this.mouse[1]);
      gl.uniform1f(this.u.uBlob, this.blob);
      gl.uniform1f(this.u.uProgress, this.progress);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  window.Liquid = Liquid;
})();
