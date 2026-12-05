(() => {
  'use strict';

  const stage = document.getElementById('sculpture-stage');
  const canvas = document.getElementById('sculpture');
  const poster = document.getElementById('sculpture-poster');
  const toggle = document.getElementById('motion-toggle');
  if (!stage || !canvas || !poster) return;

  const tau = Math.PI * 2;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const segments = 420;
  const sides = 48;
  let paused = reduceMotion.matches;
  let inView = true;
  let animation = 0;
  let clock = 0;
  let lastFrame = 0;
  let previousTime = 0;
  let viewX = 0;
  let viewY = 0;
  let drag = null;
  let renderer = null;

  // A closed (2,3) torus knot. A lifted fourth coordinate rotates into X
  // before the shape is projected back into the three-dimensional scene.
  function center(u) {
    const ring = 1.73 + 0.91 * Math.cos(3 * u);
    return [1.09 * ring * Math.cos(2 * u), ring * Math.sin(2 * u), 1.19 * Math.sin(3 * u)];
  }
  function differences(a, b) { return a.map((v, i) => v - b[i]); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { const n = Math.hypot(...a); return a.map(v => v / n); }
  function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function makeMesh() {
    const points = [];
    const indices = [];
    const samples = Array.from({length: 42}, (_, i) => center(i * tau / 42));
    for (let i = 0; i <= segments; i++) {
      const u = tau * i / segments;
      const c = center(u);
      const tangent = unit(differences(center(u + 0.001), center(u - 0.001)));
      const outer = unit(cross(tangent, [0, 0, 1]));
      const top = cross(outer, tangent);
      const radius = 0.65 + 0.075 * Math.cos(3 * u - 0.35);
      const height = 0.52 + 0.07 * Math.sin(3 * u + 0.65);
      for (let j = 0; j <= sides; j++) {
        const v = tau * j / sides;
        const co = Math.cos(v), si = Math.sin(v);
        const normal = unit(outer.map((n, k) => n * co / radius + top[k] * si / height));
        const p = c.map((n, k) => n + outer[k] * co * radius + top[k] * si * height);
        let occlusion = 0;
        for (let s = 0; s < samples.length; s++) {
          const separation = Math.abs(s / samples.length - i / segments);
          if (Math.min(separation, 1 - separation) < 0.105) continue;
          const d = differences(samples[s], p);
          const d2 = dot(d, d);
          occlusion += Math.max(dot(normal, d), 0) * Math.exp(-d2 * 0.64) / (0.65 + d2);
        }
        points.push(...p, ...normal, ...tangent, u, v, Math.exp(-0.87 * occlusion));
        if (i < segments && j < sides) {
          const a = i * (sides + 1) + j;
          const b = a + sides + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    return {points: new Float32Array(points), indices: new Uint16Array(indices)};
  }

  const vertex = `
    attribute vec3 position, normal, tangent;
    attribute vec3 surface;
    uniform vec3 angles;
    uniform vec2 aspectScale;
    uniform float phase;
    varying vec3 vNormal, vTangent, vWorld, vSurface;
    mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c,s,-s,c); }
    vec3 camera(vec3 p) {
      p.yz = turn(angles.x) * p.yz;
      p.xz = turn(angles.y) * p.xz;
      p.xy = turn(angles.z) * p.xy;
      return p;
    }
    void main() {
      float u = surface.x;
      vec3 p = position;
      float w = 0.7*sin(2.0*u+0.4) + 0.35*cos(3.0*u);
      vec2 xw = turn(phase) * vec2(p.x, w);
      p.x = xw.x;
      p *= 1.0 / (1.0 - 0.043 * (xw.y - w));
      vWorld = camera(p);
      vNormal = camera(normal);
      vTangent = camera(tangent);
      vSurface = surface;
      gl_Position = vec4((vWorld.xy-vec2(0.065,-0.1))*aspectScale, -vWorld.z*0.12, 1.0);
    }`;
  const fragment = `
    precision highp float;
    varying vec3 vNormal, vTangent, vWorld, vSurface;

    // Rectangular studio softboxes reflected in a polished, fluted surface.
    float panel(vec3 r, vec3 direction, vec3 up, vec2 size) {
      vec3 n = normalize(direction);
      vec3 ax = normalize(cross(up,n));
      vec3 ay = cross(n,ax);
      vec2 q = vec2(dot(r,ax),dot(r,ay)) / size;
      vec2 q2 = q*q;
      return exp(-dot(q2*q2,vec2(1.0))) * smoothstep(0.05,0.62,dot(r,n));
    }
    void main() {
      float groove = vSurface.x * 206.0 + 0.58*sin(vSurface.y + 2.0*vSurface.x);
      float ridge = sin(groove);
      vec3 T = normalize(vTangent);
      vec3 N = normalize(vNormal + 0.110 * ridge * T);
      vec3 V = normalize(vec3(-0.028*vWorld.xy,1.0));
      vec3 R = reflect(-V,N);
      float horizon = smoothstep(-0.68,0.84,R.y);
      vec3 light = mix(vec3(0.030,0.010,0.075), vec3(0.16,0.083,0.30),horizon);
      light += vec3(1.65,1.60,1.83)*panel(R,vec3(-0.45,0.72,0.55),vec3(-0.20,1.0,0.0),vec2(0.79,0.21));
      light += vec3(0.74,0.76,1.38)*panel(R,vec3(-0.73,0.31,-0.6),vec3(0.36,1.0,0.0),vec2(0.23,0.71));
      light += vec3(0.46,0.30,1.10)*panel(R,vec3(0.22,0.51,-0.88),vec3(0.3,1.0,0.0),vec2(0.7,0.45));
      light += vec3(1.45,1.0,1.65)*panel(R,vec3(0.79,-0.28,0.56),vec3(-0.63,1.0,0.0),vec2(0.19,0.68));
      light += vec3(0.44,0.15,0.95)*panel(R,vec3(-0.45,-0.78,0.33),vec3(0.25,1.0,0.0),vec2(0.77,0.32));
      light += vec3(0.26,0.13,0.54)*panel(R,vec3(0.07,0.17,0.98),vec3(0.,1.,0.),vec2(0.48,0.36));
      float fresnel = pow(1.0-max(dot(N,V),0.),3.0);
      float shade = mix(0.22,1.0,vSurface.z) * (0.91+0.09*cos(groove));
      light *= shade * (0.80+0.19*clamp((vWorld.z+1.8)/3.6,0.,1.));
      light += vec3(0.15,0.10,0.24)*fresnel;
      vec3 color = pow(1.0 - exp(-light*1.6),vec3(0.48));
      gl_FragColor = vec4(color,1.0);
    }`;

  function buildRenderer() {
    const gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:true, powerPreference:'low-power'});
    if (!gl) return null;
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const mesh = makeMesh();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,mesh.points,gl.STATIC_DRAW);
    ['position','normal','tangent','surface'].forEach((name,i) => {
      const location = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,3,gl.FLOAT,false,48,i*12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    const angleLocation = gl.getUniformLocation(program,'angles');
    const phaseLocation = gl.getUniformLocation(program,'phase');
    const scaleLocation = gl.getUniformLocation(program,'aspectScale');
    return function render() {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75, 1120/width);
      const w = Math.max(1,Math.round(width*ratio)), h = Math.max(1,Math.round(height*ratio));
      if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; }
      const factor = Math.min(2.0/7.40,2.0/6.62*h/w);
      gl.viewport(0,0,w,h);
      gl.uniform2f(scaleLocation,factor,factor*w/h);
      gl.uniform3f(angleLocation,-0.57 + viewX + 0.11*Math.sin(clock*0.23),0.31 + viewY + 0.25*Math.sin(clock*0.17),0.33 + 0.05*Math.sin(clock*0.13));
      gl.uniform1f(phaseLocation,0.22*Math.sin(clock*0.15));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
      if (!gl.isContextLost()) stage.classList.add('sculpture-live');
    };
  }
  function draw() {
    if (renderer) { renderer(); return; }
    const x = 5*Math.sin(clock*0.2) - 12*Math.sin(viewX);
    const y = 8*Math.sin(clock*0.16) + 15*Math.sin(viewY);
    poster.style.transform = 'perspective(900px) rotateX('+x+'deg) rotateY('+y+'deg) rotate('+2*Math.sin(clock*0.12+viewY*0.2)+'deg)';
  }
  function frame(now) {
    animation = 0;
    if (paused || !inView || document.hidden) return;
    if (previousTime) clock += Math.min((now-previousTime)/1000,0.1);
    previousTime = now;
    if (now-lastFrame >= 1000/30-1) { draw(); lastFrame=now; }
    animation = requestAnimationFrame(frame);
  }
  function sync() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    previousTime = 0;
    document.documentElement.classList.toggle('motion-paused',paused);
    if (toggle) {
      toggle.setAttribute('aria-pressed',String(paused));
      toggle.setAttribute('aria-label',paused?'Play motion':'Pause motion');
      toggle.title = paused?'Play motion':'Pause motion';
    }
    if (inView && !document.hidden) {
      draw();
      if (!paused) animation=requestAnimationFrame(frame);
    }
  }
  function initialize() {
    stage.classList.remove('sculpture-live');
    try { renderer = buildRenderer(); } catch { renderer = null; }
    stage.classList.add('sculpture-ready');
    sync();
  }
  stage.style.touchAction = 'pan-y';
  stage.addEventListener('pointerdown',e => {
    if (!e.isPrimary || (e.pointerType==='mouse' && e.button!==0)) return;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,startX:viewX,startY:viewY,active:false};
  });
  stage.addEventListener('pointermove',e => {
    if (!drag || e.pointerId!==drag.id) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.active && e.pointerType==='touch' && Math.abs(dy)>Math.abs(dx)+4) { drag=null; return; }
    if (!drag.active && Math.hypot(dx,dy)<4) return;
    if (!drag.active) { stage.setPointerCapture(e.pointerId); drag.active=true; stage.classList.add('is-dragging'); }
    viewX = drag.startX - dy*0.009;
    viewY = drag.startY - dx*0.011;
    draw();
  });
  const endDrag = e => {
    if (!drag || drag.id!==e.pointerId) return;
    if(stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    drag=null; stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup',endDrag);
  stage.addEventListener('pointercancel',endDrag);
  stage.addEventListener('pointerleave',e=>{ if(drag && !drag.active) endDrag(e); });
  stage.addEventListener('dragstart',e=>e.preventDefault());
  stage.addEventListener('keydown',e => {
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)) return;
    e.preventDefault();
    if(e.key==='Home') {viewX=viewY=clock=0;}
    if(e.key==='ArrowLeft') viewY+=0.13;
    if(e.key==='ArrowRight') viewY-=0.13;
    if(e.key==='ArrowUp') viewX+=0.13;
    if(e.key==='ArrowDown') viewX-=0.13;
    draw();
  });
  toggle?.addEventListener('click',() => {paused=!paused;sync();});
  reduceMotion.addEventListener?.('change',e => {paused=e.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',e => {e.preventDefault();renderer=null;stage.classList.remove('sculpture-live');sync();});
  canvas.addEventListener('webglcontextrestored',initialize);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();}).observe(stage);
  if ('ResizeObserver' in window) new ResizeObserver(()=>{if(inView)draw();}).observe(stage);
  else window.addEventListener('resize',draw);
  initialize();
})();

