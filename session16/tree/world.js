// 출력: 북항 밤바다 3D 공간을 그리는 파일
// 그림 파일도, 3D 모델 파일도 없어요. 바다, 하늘, 도시, 트리까지 전부 아래 계산식이 그려요.
(function () {
  "use strict";
  const T = THREE;
  const TAU = Math.PI * 2;

  // ═══ 1. 모두가 함께 쓰는 값 ═══════════════════════════════════
  const U = {
    uTime: { value: 0 },      // 흐른 시간
    uPower: { value: 0 },     // 도시의 전기 (0 = 꺼짐, 1 = 켜짐)
    uDay: { value: 0 },       // 0 = 별밤, 1 = 노을
    uAurora: { value: 0 },    // 오로라 세기
    uCover: { value: 0.75 },  // 지붕과 산에 쌓인 눈
    uSnow: { value: 0.6 },    // 내리는 눈의 양
    uWind: { value: 0.25 },   // 바람
    uTree: { value: 0 },      // 트리가 모인 정도
    uHush: { value: 0 },      // 글자가 뜨면 도시가 숨을 죽인다 (0~1)
    uFlash: { value: new T.Color(0, 0, 0) }   // 불꽃이 비추는 빛
  };

  let seed = 20261224;
  function rnd() {            // 매번 같은 풍경이 나오게 하는 난수
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const range = (a, b) => a + rnd() * (b - a);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.86;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  const h1 = n => hash2(n * 0.137, n * 0.731);
  function noise2(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // ═══ 2. 셰이더 공통 도구: 노이즈와 하늘색 ═════════════════════════
  const GLSL = /* glsl */`
    uniform float uTime, uPower, uDay, uAurora, uCover, uSnow, uWind, uTree, uHush;
    uniform vec3 uFlash;
    const vec3 MOON = vec3(-0.46, 0.40, -0.79);
    float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
    float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
      return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }
    vec3 skyBase(vec3 d){
      float h = max(d.y, 0.);
      vec3 n = mix(vec3(.011,.022,.056), vec3(.0022,.0060,.021), smoothstep(0., .55, h));
      float city = smoothstep(.25, -.9, d.z);
      n += vec3(.050,.024,.018) * exp(-h * 9.) * city * uPower;
      float sun = smoothstep(.9, -.9, d.z);                   // 해가 진 쪽은 금빛, 반대쪽은 보랏빛
      vec3 s = mix(mix(vec3(.30,.13,.30), vec3(1.05,.46,.17), sun), mix(vec3(.17,.10,.30), vec3(.60,.17,.24), sun), smoothstep(0., .11, h));
      s = mix(s, vec3(.155,.075,.285), smoothstep(.07, .34, h));
      s = mix(s, vec3(.022,.045,.170), smoothstep(.26, .80, h));
      vec3 c = mix(n, s * .62, uDay);
      c += vec3(.0,.028,.018) * uAurora * exp(-h * 2.5);
      return c + uFlash * .010 * exp(-h * 2.);
    }
    vec3 haze(vec3 c, vec3 w){
      vec3 v = w - cameraPosition; float l = length(v); v /= l; v.y = mix(.02, .20, uDay);
      return mix(skyBase(normalize(v)), c, exp(-l * mix(.0036, .0034, uDay)));
    }`;
  const uni = extra => Object.assign({}, U, extra || {});

  // ═══ 3. 무대와 카메라 ═══════════════════════════════════════
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.3, 1200);
  camera.layers.enable(1);                       // 1번 층: 물에 비치지 않는 것(눈)
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.id = "stage";
  document.body.prepend(renderer.domElement);

  // ═══ 4. 하늘: 별, 달, 구름, 오로라 ═════════════════════════════
  const sky = new T.Mesh(new T.SphereGeometry(700, 48, 32), new T.ShaderMaterial({
    uniforms: uni(), side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: GLSL + /* glsl */`
      varying vec3 vD;
      float starLayer(vec3 d, float k, float cut){
        vec2 uv = vec2(atan(d.x, -d.z), asin(clamp(d.y,-1.,1.))) * k; vec2 id = floor(uv); vec2 f = fract(uv) - .5;
        float r = h21(id); if (r < cut) return 0.;
        vec2 o = vec2(h21(id + 3.1), h21(id + 7.7)) - .5; f = (f - o * .7) * vec2(cos(d.y), 1.);
        float tw = .65 + .35 * sin(uTime * (1. + r * 4.) + r * 80.);
        float m = (r - cut) / (1. - cut);
        return exp(-dot(f,f) * mix(420., 90., m*m)) * mix(.35, 2.4, m*m*m) * tw;
      }
      vec3 aurora(vec3 d){
        vec3 acc = vec3(0.); vec2 b = d.xz / (d.y + .20); float jit = h21(gl_FragCoord.xy) ;
        for (int i = 0; i < 30; i++){
          float f = float(i) + jit; vec2 p = b * (1. + f * .034);
          vec2 q = p * .62 + vec2(uTime * .012, 3.);
          float w = vn(q * 1.1 + vec2(0., uTime * .03)) * 2.6;
          float r = abs(vn(q * vec2(1.1, 1.7) + w) - .5) * 2.;
          float band = pow(1. - r, 11.);
          float ray = .45 + .75 * vn(vec2(p.x * 11. + w * 5., p.y * 3. + uTime * .35));
          vec3 c = mix(vec3(.04, 1., .42), vec3(.10,.62,.85), smoothstep(5., 15., f));
          c = mix(c, vec3(.72,.10,.85), smoothstep(13., 27., f));
          acc += c * band * ray * exp(-f * .085) * smoothstep(0., 3., f);
        }
        return acc * .19 * smoothstep(.015, .20, d.y);
      }
      void main(){
        vec3 d = normalize(vD); vec3 c = skyBase(d);
        float up = smoothstep(.01, .25, d.y), nite = 1. - uDay * .93;
        c += (starLayer(d, 62., .90) + starLayer(d, 130., .90) * .5) * up * nite * vec3(.85,.93,1.1);
        vec3 M = normalize(MOON); float m = dot(d, M);
        float disc = smoothstep(.99938, .99950, m);
        vec3 px = normalize(cross(M, vec3(0,1,0))); vec2 mu = vec2(dot(d, px), dot(d, cross(px, M))) * 30.;
        float mar = .30 + .62 * smoothstep(.30, .62, fbm(mu * 1.9 + 4.)) + .12 * fbm(mu * 7.);
        c += disc * vec3(.72,.69,.61) * mar * nite;
        c += (pow(max(m,0.), 2600.) * .16 + pow(max(m,0.), 220.) * .040 + pow(max(m,0.), 14.) * .012) * vec3(.75,.86,1.1) * nite;
        vec2 cu = d.xz / (d.y + .16); float cl = fbm(cu * .85 + vec2(uTime * .006, 1.7));
        cl = smoothstep(.46, .86, cl) * smoothstep(.015, .20, d.y);
        vec3 cc = mix(vec3(.010,.016,.032) + vec3(.07,.08,.10) * pow(max(m,0.), 14.), mix(vec3(.95,.34,.19), vec3(.20,.09,.25), smoothstep(.04, .50, d.y)), uDay);
        c = mix(c, cc, cl * mix(.62, .7, uDay) * (1. - uAurora * .75));
        if (uAurora > .01) c += aurora(d) * uAurora;
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  sky.renderOrder = -10;
  scene.add(sky);

  // ═══ 5. 산복도로 언덕 ═══════════════════════════════════════
  const SHORE = 66;
  function hillHeight(x, z) {
    const s = -z - SHORE;                       // 바닷가에서 산 쪽으로 들어간 거리
    if (s < 0) return 0.7;
    const ridge = 27 + 15 * noise2(x * 0.017 + 4, 2) + 9 * Math.sin(x * 0.021 + 0.7) + 5 * noise2(x * 0.06, 9);
    const fold = noise2(x * 0.045 + 11, z * 0.04) * 0.36;
    return 0.8 + ridge * Math.pow(smooth(4, 92, s), 1.05) * (1 - fold) + noise2(x * 0.16, z * 0.16) * 1.1 * smooth(4, 20, s);
  }
  const land = new T.PlaneGeometry(520, 130, 200, 60).rotateX(-Math.PI / 2).translate(0, 0, -SHORE - 64);
  {
    const p = land.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hillHeight(p.getX(i), p.getZ(i)));
    land.computeVertexNormals();
  }
  const landMat = new T.ShaderMaterial({
    uniforms: uni(),
    vertexShader: `varying vec3 vW, vN; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLSL + /* glsl */`
      varying vec3 vW, vN;
      void main(){
        vec3 N = normalize(vN); float n = fbm(vW.xz * .35);
        float l = max(dot(N, normalize(MOON * vec3(1.,1.,-1.) + vec3(0,.3,0))), 0.);
        float snow = smoothstep(.25, .6, uCover * (.55 + n * .8) * smoothstep(.45, .9, N.y));
        vec3 a = mix(vec3(.012,.020,.020), vec3(.16,.20,.28), snow);
        a = mix(a, a + vec3(.030,.034,.050) * (1. - snow), uDay);
        vec3 light = mix(vec3(.10,.14,.24) + vec3(.30,.38,.55) * l, vec3(.30,.27,.56) + vec3(.62,.28,.26) * l, uDay);
        vec3 c = a * light + a * uFlash * .12;
        c += vec3(.10,.050,.020) * uPower * exp(-max(vW.y - 4., 0.) * .05) * (.25 + .5 * n) * .35 * (1. - uDay * .7) * (1. - uHush * .6);
        gl_FragColor = vec4(haze(c, vW), 1.);
      }`
  });
  scene.add(new T.Mesh(land, landMat));
  // 건너편 섬
  const isle = new T.PlaneGeometry(420, 90, 120, 30).rotateX(-Math.PI / 2);
  {
    const p = isle.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, 34 * Math.exp(-x * x / 9000 - z * z / 700) * (0.7 + 0.6 * noise2(x * 0.03, z * 0.05)) - 1.2);
    }
    isle.computeVertexNormals();
    isle.translate(-40, 0, 215);
  }
  scene.add(new T.Mesh(isle, landMat));

  // ═══ 6. 집과 빌딩: 창문 하나하나에 불이 켜진다 ═════════════════════
  const homes = [], roofs = [];             // 납작 지붕, 박공지붕
  function home(x, y, z, w, h, d, yaw, tower) { (tower < 0 ? roofs : homes).push({ x, y, z, w, h, d, yaw, tower: Math.max(tower, 0) }); }
  function climb(x, level) {                // 언덕에서 높이가 level인 자리까지의 거리
    let lo = 0, hi = 92;
    for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2; if (hillHeight(x, -SHORE - m) < level) lo = m; else hi = m; }
    return lo;
  }
  for (let level = 1.7; level < 29; level += 1.12) {          // 산복도로처럼 등고선을 따라 층층이
    for (let x = -188 + rnd() * 2; x < 188; x += range(1.25, 2.3)) {
      const lv = level + range(-0.28, 0.28), s = climb(x, lv);
      if (s > 86 || s < 4.5 || noise2(x * 0.045 + 20, level * 0.16) < 0.20 + level * 0.0125) continue;
      const yaw = Math.atan2(-(climb(x + 1.5, lv) - climb(x - 1.5, lv)) / 3, 1) * -1;     // 앞면이 바다를 본다
      const gable = rnd() < 0.55;
      home(x, lv - 0.75, -SHORE - s, range(1.0, 1.75), range(1.25, 1.85) + (!gable && rnd() < 0.12 ? 1.1 : 0), range(0.9, 1.35), clamp(yaw, -0.9, 0.9) + range(-0.09, 0.09), gable ? -1 : 0);
    }
  }
  for (let x = -180; x < 180; x += range(3.1, 5.6)) {          // 바닷가 빌딩: 낮은 단 위에 몸통, 물러난 꼭대기
    const block = Math.pow(noise2(x * 0.035 + 3, 5), 2.2), h = 2.6 + block * 24 * range(0.45, 1), w = range(1.7, 2.7), z = -SHORE + range(-3, 1), yaw = range(-0.1, 0.1);
    home(x, 0.4, z, w * range(1.35, 1.7), range(1.0, 1.7), 3.2, yaw, 1);
    home(x, 0.4, z, w, h, range(1.9, 2.6), yaw, 1);
    if (h > 6) { home(x + range(-0.2, 0.2), 0.4, z, w * 0.68, h + range(0.8, 2.2), 1.5, yaw, 1); if (rnd() < 0.5) home(x + w * 0.62, 0.4, z + 0.3, w * 0.55, h * range(0.5, 0.8), 1.7, yaw, 1); }
  }
  for (let i = 0; i < 260; i++) {
    const x = range(-150, 70), z = 178 + rnd() * 16;
    home(x, 0, z, range(1.6, 3), range(1.6, 5), range(1.6, 3), range(-0.4, 0.4), 0);
  }
  function gableShape() {                   // 처마가 살짝 나온 박공지붕 집
    const p = [], n = [], e = 0.57, y0 = 0.93, y1 = 1.46;
    const tri = (a, b, c, m) => { p.push(...a, ...b, ...c); n.push(...m, ...m, ...m); };
    const quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
    [1, -1].forEach(k => {
      const q = (x, y, z) => [x * k, y, z * k];
      quad(q(-.5, 0, .5), q(.5, 0, .5), q(.5, 1, .5), q(-.5, 1, .5), [0, 0, k]);
      quad(q(.5, 0, .5), q(.5, 0, -.5), q(.5, 1, -.5), q(.5, 1, .5), [k, 0, 0]);
      tri(q(.5, 1, .5), q(.5, 1, -.5), q(.5, 1.42, 0), [k, 0, 0]);
      quad(q(-e, y0, .60), q(e, y0, .60), q(e, y1, 0), q(-e, y1, 0), [0, .74, .67 * k]);
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    return g;
  }
  [[new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), homes], [gableShape(), roofs]].forEach(([box, list]) => {
    const mesh = new T.InstancedMesh(box, new T.ShaderMaterial({
      uniforms: uni(),
      vertexShader: /* glsl */`
        attribute vec4 iSize; attribute float iSeed; varying vec3 vL, vW, vN, vS; varying float vSeed, vTower;
        void main(){ vL = position * iSize.xyz; vS = iSize.xyz; vSeed = iSeed; vTower = iSize.w; vN = normal;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: GLSL + /* glsl */`
        varying vec3 vL, vW, vN, vS; varying float vSeed, vTower;
        void main(){
          vec3 amb = mix(vec3(.044,.062,.112), vec3(.105,.092,.190), uDay) * mix(1.55, 1., vTower) + uFlash * .05;
          vec3 pal = .5 + .5 * cos(6.283 * (vSeed * 3.7 + vec3(0., .28, .58)));
          vec3 wall = mix(vec3(.62), pal, .30) * mix(1., .50, vTower);
          vec3 c;
          if (vN.y > .5) {
            vec3 tile = mix(vec3(.10,.22,.42), vec3(.42,.17,.12), step(.6, h11(vSeed * 11.))) * mix(1., .4, vTower);     // 파란 지붕과 기와
            c = mix(tile, vec3(.80,.90,1.05), smoothstep(.2, .7, uCover)) * amb * mix(1.25, 1.0, step(.9, vN.y)) * (vN.z < 0. ? 1.25 : 1.);
          } else {
            float along = abs(vN.x) > .5 ? vL.z : vL.x;
            c = wall * amb * (abs(vN.x) > .5 ? .7 : 1.);
            vec2 g = vec2(along / mix(.44,.40,vTower), vL.y / mix(.50,.46,vTower)); vec2 id = floor(g), f = fract(g);
            vec2 fw = fwidth(g); float far = smoothstep(.35, 1.1, max(fw.x, fw.y));
            vec2 e = smoothstep(vec2(.20) - fw, vec2(.20) + fw, f) * (1. - smoothstep(vec2(.78) - fw, vec2(.78) + fw, f));
            float win = mix(e.x * e.y, .34, far);
            float r = h21(id + vSeed * 91. + (abs(vN.x) > .5 ? 17. : 0.));
            float style = vTower > .5 ? h11(vSeed * 41.) : 1.;                          // 건물마다 창문 생김새가 다르다
            if (style < .34) { win = mix(e.y, .45, far); r = h21(vec2(floor(id.x / 4.), id.y) + vSeed * 91.); }        // 가로로 긴 창
            else if (style < .62) { win = mix(e.x, .45, far); r = h21(vec2(id.x, floor(id.y / 5.)) + vSeed * 57.); }   // 세로로 긴 창
            win *= step(vL.y, vS.y * .97);
            float busy = mix(.60, .50, h11(vSeed * 17.)); busy += .22 * step(.7, h11(vSeed * 29.)); float lit = mix(smoothstep(busy, busy + .03, r), 1. - busy, far);
            float turn = h11(vSeed * 7.3 + floor(r * 9.)) * .75 + clamp(vW.y / 60., 0., .25);
            lit *= smoothstep(turn, turn + .06, uPower * 1.08);
            float k = h11(vSeed * 53. + r * 3.);
            vec3 lamp = k < .62 ? vec3(1.,.56,.22) : (k < .86 ? vec3(1.,.80,.56) : vec3(.60,.80,1.));
            float glow = mix(.95, .62, vTower) * (.35 + 1.1 * pow(h11(r * 31.), 2.)) * step(.12, vL.y) ;
            float quiet = 1. - uHush * mix(.80, .72, vTower);
            c += lamp * win * lit * glow * (1. - uDay * .45) * quiet * (style < .62 ? .55 : 1.);
            c += vec3(1.,.5,.2) * .05 * uPower * exp(-vL.y * 1.2) * quiet;
            float crown = vTower * step(5., vS.y) * step(.55, h11(vSeed * 67.)) * smoothstep(vS.y - .30, vS.y - .22, vL.y);
            c += mix(vec3(.15,.45,1.), vec3(1.,.50,.16), step(.5, h11(vSeed * 71.))) * crown * .85 * smoothstep(.6, .8, uPower) * quiet;      // 옥상 테두리 조명
          }
          gl_FragColor = vec4(haze(c, vW), 1.);
        }`
    }), list.length);
    const size = new Float32Array(list.length * 4), seeds = new Float32Array(list.length);
    const o = new T.Object3D();
    list.forEach((h, i) => {
      o.position.set(h.x, h.y, h.z); o.rotation.y = h.yaw; o.scale.set(h.w, h.h, h.d); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      size.set([h.w, h.h, h.d, h.tower], i * 4); seeds[i] = rnd();
    });
    box.setAttribute("iSize", new T.InstancedBufferAttribute(size, 4));
    box.setAttribute("iSeed", new T.InstancedBufferAttribute(seeds, 1));
    mesh.frustumCulled = false;
    scene.add(mesh);
  });

  // ═══ 7. 가로등, 항구 불빛, 대교 ════════════════════════════════
  const lamps = { pos: [], col: [], info: [] };
  // info: 크기, 깜빡임 종류(0 켜짐, 1 천천히 깜빡), 켜지는 순서
  function lamp(x, y, z, color, size, blink, turn) {
    const c = new T.Color(color);
    lamps.pos.push(x, y, z); lamps.col.push(c.r, c.g, c.b); lamps.info.push(size, blink || 0, turn === undefined ? rnd() * 0.7 : turn);
  }
  [4.5, 10, 16.5, 23].forEach((level, road) => {          // 산허리를 감는 길
    for (let x = -185; x < 185; x += 2.5) {
      let lo = 0, hi = 95;
      const lv = level + 2.2 * Math.sin(x * 0.045 + road * 2);
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (hillHeight(x, -SHORE - m) < lv) lo = m; else hi = m; }
      if (hi > 88) continue;
      lamp(x, lv + 1.1, -SHORE - lo + 0.6, 0xff9a3c, range(1.5, 2.2), 0, 0.1 + road * 0.15 + Math.abs(x) / 900);
    }
  });
  for (let x = -180; x < 180; x += 3.4) lamp(x, 1.6, -SHORE + 4.5, rnd() < 0.8 ? 0xffc27a : 0xdfeaff, 1.7, 0, 0.05 + Math.abs(x) / 700);
  for (let i = 0; i < 90; i++) lamp(range(-190, 110), range(1, 12), 172 + rnd() * 10, rnd() < 0.7 ? 0xffa14d : 0xcfe2ff, range(1.8, 3), 0);

  const steel = [];                                        // 굵은 막대로 쌓는 구조물
  const up = new T.Vector3(0, 1, 0);
  function beam(a, b, w, d) {
    const dir = b.clone().sub(a), g = new T.BoxGeometry(w, dir.length(), d || w);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    steel.push(g);
  }
  const A = new T.Vector3(18, 7, -118), B = new T.Vector3(152, 7, 66);     // 대교의 두 끝
  const along = B.clone().sub(A), length = along.length(); along.normalize();
  const side = new T.Vector3(-along.z, 0, along.x);
  const at = (t, s, y) => A.clone().addScaledVector(along, t * length).addScaledVector(side, s || 0).setY(y === undefined ? 7 : y);
  beam(at(0), at(1), 3.6, 0.7);
  for (let t = 0.05; t < 1; t += 0.1) if (t < 0.3 || t > 0.72) beam(at(t, 0, 0), at(t, 0, 7), 1, 1.6);
  const cable = [], cableT = [];
  [0.34, 0.68].forEach(t0 => {
    [-1, 1].forEach(s => {
      beam(at(t0, s * 1.6, 0), at(t0, s * 3.4, 8), 0.8);
      beam(at(t0, s * 3.4, 8), at(t0, s * 0.7, 25), 0.75);
      beam(at(t0, s * 0.7, 25), at(t0, s * 0.7, 33), 0.8);
      for (let k = 1; k <= 13; k++) [-1, 1].forEach(e => {
        const a = at(t0, s * 0.7, 32.4 - k * 0.55), b = at(t0 + e * k * 0.0126, s * 1.7, 7.3);
        cable.push(a.x, a.y, a.z, b.x, b.y, b.z); cableT.push(k / 13, 1, k / 13, 0);
      });
    });
    beam(at(t0, -3.4, 8), at(t0, 3.4, 8), 0.6);
    beam(at(t0, -0.8, 30), at(t0, 0.8, 30), 0.6);
    lamp(...at(t0, 0, 34).toArray(), 0xff2a1f, 3.4, 1, 0.5);
  });
  for (let t = 0.0; t < 1; t += 0.0135) [-1.8, 1.8].forEach(s => lamp(...at(t, s, 8.1).toArray(), 0xffd9a0, 1.35, 0, 0.35 + t * 0.4));
  // 부두 크레인
  [[-62, -48], [-75, -43], [-88, -38], [-101, -33], [-114, -28]].forEach(([x, z], i) => {
    const v = (a, b, c) => new T.Vector3(x + a, b, z + c);
    [-2, 2].forEach(a => [-1.6, 1.6].forEach(c => beam(v(a, 0, c), v(a, 12, c), 0.42)));
    beam(v(-2, 12, -1.6), v(2, 12, -1.6), 0.5); beam(v(-2, 12, 1.6), v(2, 12, 1.6), 0.5);
    beam(v(-7, 12.2, 0), v(5, 12.2, 0), 0.7);
    beam(v(5, 12.2, 0), i % 2 ? v(15, 13, 0) : v(11.5, 22, 0), 0.55);
    beam(v(0, 12, 0), v(0.6, 19, 0), 0.5);
    beam(v(0.6, 19, 0), v(-6.5, 12.4, 0), 0.16); beam(v(0.6, 19, 0), i % 2 ? v(12, 12.9, 0) : v(9, 18, 0), 0.16);
    lamp(x + 0.6, 19.6, z, 0xff2a1f, 2.8, 1, 0.4);
    for (let k = -6; k < 5; k += 2.2) lamp(x + k, 11.8, z + 0.5, 0xfff0d0, 1.7, 0, 0.3 + i * 0.05);
  });
  for (let i = 0; i < 5; i++) beam(new T.Vector3(-56 - i * 13, 0, -52 + i * 5.2), new T.Vector3(-68 - i * 13, 0, -47 + i * 5.2), 1.8, 9);
  // 작은 배
  [[-24, -30, 0.5], [30, -34, -0.3], [-36, 26, 1.1], [44, 40, 2.4]].forEach(([x, z, yaw]) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), p = (a, y, b) => new T.Vector3(x + a * c - b * s, y, z + a * s + b * c);
    beam(p(-2.6, 0.45, 0), p(2.2, 0.45, 0), 0.8, 1.5); beam(p(2.0, 0.55, 0), p(3.4, 0.95, 0), 0.5, 0.9);
    beam(p(-1.4, 1.4, 0), p(0.4, 1.4, 0), 1.0, 1.1); beam(p(0.2, 1.8, 0), p(0.2, 4.6, 0), 0.1);
    for (let k = 0; k <= 9; k++) { const q = p(-2.5 + k * 0.6, 1.1 + 3.4 * (1 - Math.abs(-2.5 + k * 0.6 - 0.2) / 3.2), 0); lamp(q.x, q.y, q.z, 0xffc873, 0.62, 0, 0.5); }
  });
  scene.add(new T.Mesh(T.mergeGeometries(steel), new T.ShaderMaterial({
    uniforms: uni(),
    vertexShader: `varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: GLSL + /* glsl */`
      varying vec3 vW, vN;
      void main(){
        float l = .5 + .5 * dot(normalize(vN), normalize(vec3(-.4,.7,.5)));
        vec3 c = vec3(.10,.13,.19) * mix(vec3(.16,.22,.36), vec3(.36,.28,.50), uDay) * l * 1.6;
        float tall = step(1., vW.x) * smoothstep(7.6, 9., vW.y);
        vec3 led = mix(vec3(.02,.16,1.), vec3(.0,.75,.95), smoothstep(8., 20., vW.y));
        led = mix(led, vec3(.85,.10,.75), smoothstep(18., 33., vW.y + 4. * sin(uTime * .5)));
        c += led * tall * .62 * smoothstep(.45, .7, uPower) * l * (1. - uHush * .55);
        gl_FragColor = vec4(haze(c + uFlash * .02, vW), 1.);
      }`
  })));
  {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(cable, 3));
    g.setAttribute("aK", new T.Float32BufferAttribute(cableT, 2));
    scene.add(new T.LineSegments(g, new T.ShaderMaterial({
      uniforms: uni(), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec2 aK; varying vec2 vK; void main(){ vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: GLSL + /* glsl */`varying vec2 vK;
        void main(){ vec3 c = mix(vec3(.05,.35,1.), vec3(.9,.18,.8), .5 + .5 * sin(vK.x * 5. - uTime * 1.1 + vK.y));
          gl_FragColor = vec4(c * .55 * smoothstep(.5, .8, uPower) * (1. - uHush * .6), 1.); }`
    })));
  }

  // ═══ 8. 빛나는 점을 그리는 공통 부품 ═════════════════════════════
  const uPx = { value: 800 };       // 화면 높이에 맞춘 점 크기
  function dots(geometry, vertex, fragment, extra) {
    const m = new T.ShaderMaterial({
      uniforms: uni(Object.assign({ uPx }, extra)), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: GLSL + "uniform float uPx;" + vertex, fragmentShader: GLSL + fragment
    });
    const p = new T.Points(geometry, m);
    p.frustumCulled = false;
    p.onBeforeRender = r => {        // 물에 비친 그림은 크기가 작아서 점도 작게
      const t = r.getRenderTarget();
      uPx.value = (t ? t.height : r.domElement.height) * 1.3;
      m.uniformsNeedUpdate = true;
    };
    scene.add(p);
    return p;
  }
  const SOFT = `float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float a = exp(-d * d * 9.) + .16 * (1. - d) * (1. - d);`;
  {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(lamps.pos, 3));
    g.setAttribute("aCol", new T.Float32BufferAttribute(lamps.col, 3));
    g.setAttribute("aInfo", new T.Float32BufferAttribute(lamps.info, 3));
    dots(g, /* glsl */`attribute vec3 aCol, aInfo; varying vec3 vC;
      void main(){ vec4 v = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * v;
        float on = smoothstep(aInfo.z, aInfo.z + .05, uPower * 1.05);
        if (aInfo.y > .5) on *= smoothstep(.2, 1., sin(uTime * 2.2 + position.x));
        vC = aCol * on * exp(v.z * .0035) * 1.5 * (1. - uHush * .72); gl_PointSize = max(aInfo.x * uPx / -v.z, 1.6); }`,
      `varying vec3 vC; void main(){ ${SOFT} gl_FragColor = vec4(vC * a, 1.); }`);
    // 대교를 달리는 차
    const n = 90, t = new Float32Array(n * 3), zero = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) t.set([rnd(), range(0.012, 0.02), i % 2], i * 3);
    const c = new T.BufferGeometry();
    c.setAttribute("position", new T.BufferAttribute(zero, 3)); c.setAttribute("aT", new T.BufferAttribute(t, 3));
    dots(c, /* glsl */`attribute vec3 aT; uniform vec3 uA, uB, uS; varying vec3 vC;
      void main(){ float k = fract(aT.x + uTime * aT.y); if (aT.z > .5) k = 1. - k;
        vec4 v = viewMatrix * vec4(mix(uA, uB, k) + uS * (aT.z > .5 ? .8 : -.8) + vec3(0,.9,0), 1.);
        vC = (aT.z > .5 ? vec3(1.,.92,.75) : vec3(1.,.10,.05)) * 1.8 * smoothstep(.6, .9, uPower);
        gl_Position = projectionMatrix * v; gl_PointSize = max(1.1 * uPx / -v.z, 1.5); }`,
      `varying vec3 vC; void main(){ ${SOFT} gl_FragColor = vec4(vC * a, 1.); }`,
      { uA: { value: A }, uB: { value: B }, uS: { value: side } });
  }

  // ═══ 9. 주인공: 빛 72,000개로 된 트리 ═══════════════════════════
  const COUNT = 72000, TALL = 25, WIDE = 8.8, FOOT = 2.6;
  const pTree = new Float32Array(COUNT * 3), pText = new Float32Array(COUNT * 3), pFar = new Float32Array(COUNT * 3);
  const pCol = new Float32Array(COUNT * 3), pInfo = new Float32Array(COUNT * 4);   // 종류, 자리, 난수, 크기
  const reach = u => WIDE * Math.pow(1 - u, 0.93);
  function put(i, x, y, z, r, g, b, kind, t, size) {
    pTree.set([x, y, z], i * 3); pCol.set([r, g, b], i * 3); pInfo.set([kind, t, rnd(), size], i * 4);
    const a = rnd() * TAU, far = 14 + Math.pow(rnd(), 0.6) * 62;
    pFar.set([Math.cos(a) * far, rnd() * 1.4 + 0.1, Math.sin(a) * far], i * 3);
  }
  function branch(u, tip) {                 // 실제 전나무처럼 층층이 처진 가지 위의 한 점
    const tier = Math.floor(u * 27), v = (tier + 0.5) / 27;
    const n = Math.round(8 + (1 - v) * 13), b = Math.floor(rnd() * n);
    const a = (b / n) * TAU + tier * 2.399 + (hash2(tier, b) - 0.5) * 0.35;
    const L = reach(v) * (0.80 + 0.34 * hash2(b, tier + 7)), t = tip ? range(0.9, 1.02) : Math.pow(rnd(), 0.62);
    const wide = tip ? 0.05 : gauss() * L * 0.17 * (1.05 - t * 0.75), r = L * t;
    const y = FOOT + v * TALL * 0.955 + L * (0.10 * t - 0.36 * t * t + 0.13 * Math.pow(t, 5)) + (tip ? -0.18 : gauss() * 0.24 * (1.1 - t * 0.6));
    return [Math.cos(a) * r - Math.sin(a) * wide, y, Math.sin(a) * r + Math.cos(a) * wide, t];
  }
  const jewels = [[1.0, 0.42, 0.06], [1.0, 0.045, 0.035], [1.0, 0.62, 0.30], [0.08, 0.34, 1.0], [1.0, 0.09, 0.26]];
  const order = Array.from({ length: COUNT }, (_, i) => i);
  for (let i = COUNT - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const k = order[i]; order[i] = order[j]; order[j] = k; }
  for (let n = 0; n < COUNT; n++) {
    const i = order[n], f = n / COUNT;
    if (f < 0.655) {                        // 잎
      const u = 1 - Math.pow(rnd(), 0.60), p = branch(clamp(u, 0, 0.995));
      const k = Math.pow(p[3], 2.2), s = 0.55 + rnd() * 0.7, frost = rnd() < 0.06 * p[3] ? 1 : 0;
      put(i, p[0], p[1], p[2], (0.010 + 0.045 * k + frost * 0.42) * s, (0.13 + 0.36 * k + frost * 0.50) * s, (0.060 + 0.13 * k + frost * 0.52) * s, 0, p[3], range(0.15, 0.27));
    } else if (f < 0.6612) {                 // 장식
      const p = branch(clamp(1 - Math.pow(rnd(), 0.62), 0, 0.96), true), c = jewels[Math.floor(rnd() * 5)];
      put(i, p[0], p[1], p[2], c[0], c[1], c[2], 1, rnd(), range(0.55, 1.05));
    } else if (f < 0.87) {                  // 트리를 감는 금빛 띠 두 줄
      const t = Math.pow(rnd(), 0.8) * 0.985, two = rnd() < 0.5 ? 0 : Math.PI;
      const u = 1 - t, r = reach(u) * 1.09 + 0.22 + gauss() * 0.16, a = u * TAU * 4.2 + two;
      put(i, Math.cos(a) * r, FOOT + u * TALL * 0.955 - reach(u) * 0.10 + gauss() * 0.13, Math.sin(a) * r, 1.0, 0.56, 0.17, 2, u, range(0.12, 0.30));
    } else if (f < 0.965) {                 // 물 위를 도는 소용돌이
      const t = Math.pow(rnd(), 0.75), arm = Math.floor(rnd() * 3), r = 3 + t * 19, a = arm * TAU / 3 + t * 4.6 + gauss() * (0.55 - t * 0.2);
      const w = rnd();
      put(i, Math.cos(a) * r, 0.25 + rnd() * (1.8 - t * 1.4), Math.sin(a) * r, 0.75 * (0.4 + w), 0.47 * (0.4 + w), 0.26 + 0.35 * t, 3, t, range(0.10, 0.24));
    } else {                                // 위로 오르는 빛가루
      const a = rnd() * TAU, r = 2 + rnd() * 13;
      put(i, Math.cos(a) * r, rnd() * 31, Math.sin(a) * r, 1.0, 0.68, 0.32, 4, rnd(), range(0.14, 0.34));
    }
  }
  const treeShape = new T.BufferGeometry();
  treeShape.setAttribute("position", new T.BufferAttribute(pTree, 3));
  treeShape.setAttribute("aText", new T.BufferAttribute(pText, 3));
  treeShape.setAttribute("aFar", new T.BufferAttribute(pFar, 3));
  treeShape.setAttribute("aCol", new T.BufferAttribute(pCol, 3));
  treeShape.setAttribute("aInfo", new T.BufferAttribute(pInfo, 4));
  const M = { uBig: { value: 1 }, uInk: { value: 1 }, uMorph: { value: 0 }, uYaw: { value: 0 }, uSpin: { value: 0 }, uDim: { value: 1 } };
  const treeVertex = /* glsl */`
    attribute vec3 aText, aFar, aCol; attribute vec4 aInfo; uniform float uMorph, uYaw, uSpin, uDim, uInk, uBig; varying vec3 vC;
    vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x*c - p.y*s, p.x*s + p.y*c); }
    void main(){
      float kind = aInfo.x, t = aInfo.y, r = aInfo.z, size = aInfo.w;
      vec3 p = position, c = aCol; float gain = kind < .5 ? .36 : (kind < 1.5 ? .62 : (kind < 2.5 ? .30 : .40));
      // 종류마다 다르게 움직이고 반짝인다
      if (kind < .5) { p.x += sin(uTime * .9 + p.y * .8 + r * 6.) * .05 * t * (1. + uWind * 3.); c *= .72 + .5 * pow(.5 + .5 * sin(uTime * (1. + r * 2.) + r * 90.), 5.); }
      else if (kind < 1.5) { float b = .55 + .45 * sin(uTime * (1.1 + r * 1.6) + r * 60.); c *= .5 + 1.9 * b; size *= .82 + .3 * b; }
      else if (kind < 2.5) { float w = pow(.5 + .5 * sin(t * 26. - uTime * 2.4), 5.); c *= .20 + 1.35 * w; size *= .8 + .55 * w; }
      else if (kind < 3.5) { p.xz = rot(p.xz, -uTime * .16 * (1.4 - t)); p.y += sin(uTime + r * 20.) * .12; c *= (1. - t * .75) * .75; }
      else { p.y = mod(p.y + uTime * (.5 + r * .9), 31.); p.x += sin(uTime * .5 + r * 40.) * .9; c *= sin(p.y / 31. * 3.1416) * (.5 + .7 * r); }
      p.xz = rot(p.xz, uSpin);

      // 바다에서 소용돌이치며 솟아올라 트리가 된다
      float wait = clamp(position.y / 30., 0., 1.) * .52 + r * .10;
      float go = smoothstep(wait, wait + .38, uTree);
      vec3 q = aFar; q.y += sin(uTime * 1.3 + r * 30.) * .3;
      q.xz = rot(q.xz, uTime * .22);
      vec3 path = mix(q, p, go);
      float lift = sin(go * 3.1416);
      path.xz = rot(path.xz, lift * 2.6); path.xz *= 1. + lift * .22; path.y += lift * (1.5 + r * 5.);
      c *= mix(.10 + .35 * smoothstep(.0, .15, uTree), 1., go) * (1. + lift * 1.6);

      // 이름으로 바뀐다
      float w2 = r * .42; float m = smoothstep(w2, w2 + .58, uMorph);
      vec3 word = aText; word.xz = rot(word.xz, uYaw);
      word += vec3(sin(uTime * .8 + r * 50.), cos(uTime * .7 + r * 70.), sin(uTime * .6 + r * 20.)) * .045;
      float arc = sin(m * 3.1416);
      vec3 fly = mix(path, word, m);
      fly.xz = rot(fly.xz, arc * (1.2 + r * 1.6)); fly += (vec3(h11(r * 91.), h11(r * 47.), h11(r * 73.)) - .5) * arc * 13.;
      float rim = step(.85, aText.z);                        // 획의 테두리는 밝은 금, 속은 깊은 금
      vec3 wc = mix(vec3(1.,.40,.060) * .92, vec3(1.,.70,.30) * 1.75, rim) * (.75 + .7 * pow(h11(r * 31.), 3.));
      wc *= .85 + .5 * pow(.5 + .5 * sin(uTime * 2. + r * 120.), 8.);
      float sweep = (aText.x + aText.y * .35 - (mod(uTime * 15., 110.) - 55.)) / 2.6;   // 글자를 훑고 지나가는 빛
      wc += vec3(1.,.80,.50) * exp(-sweep * sweep) * (.5 + rim);
      c = mix(c, wc, m) * (1. + arc * .8); gain = mix(gain * (1. - .72 * sin(go * 3.1416)), .62 * uInk, m); size = mix(size, mix(.19, .15, rim) + .06 * h11(r * 13.), m);

      vec4 v = viewMatrix * vec4(fly, 1.); gl_Position = projectionMatrix * v;
      float px = size * uBig * uPx / -v.z; vC = c * uDim * gain * min(px * px / 2.6, 1.); gl_PointSize = max(px, 1.6);
      #ifdef BODY                                            // 잎의 그림자: 뒤 풍경을 가려 나무에 몸이 생긴다
        vC = vec3(go * go * (1. - smoothstep(0., .5, m)));
        gl_PointSize = max(px * 1.9, 2.); if (kind > .5 || vC.x < .02) gl_Position = vec4(2.,2.,2.,1.);
      #endif
    }`;
  const body = dots(treeShape, treeVertex, `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
    gl_FragColor = vec4(mix(vec3(.0015,.010,.009), vec3(.004,.020,.024), uDay), smoothstep(1., .3, d) * vC.x * mix(.30, .46, uDay)); }`, M);
  body.material.defines = { BODY: 1 };
  body.material.blending = T.NormalBlending;
  body.renderOrder = 2;                                      // 불꽃과 도시 → 몸통 → 빛나는 잎 순서
  const tree = dots(treeShape, treeVertex, `varying vec3 vC; void main(){ ${SOFT} gl_FragColor = vec4(vC * a, 1.); }`, M);
  tree.renderOrder = 3;

  // 꼭대기 별: 빛줄기가 뻗는 별빛
  const starMat = new T.ShaderMaterial({
    uniforms: uni({ uGlow: { value: 0 } }), transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; vec4 v = modelViewMatrix * vec4(0.,0.,0.,1.); v.xy += position.xy; gl_Position = projectionMatrix * v; }`,
    fragmentShader: GLSL + /* glsl */`uniform float uGlow; varying vec2 vP;
      float ray(vec2 p, float w, float l){ return exp(-abs(p.x) * w) * exp(-abs(p.y) * l); }
      void main(){ vec2 p = vP / 9.; float r = length(p); vec2 q = mat2(.7071,-.7071,.7071,.7071) * p;
        float f = .9 + .1 * sin(uTime * 3.1) * sin(uTime * 1.7);
        float s = ray(p, 95., 5.2 / f) + ray(p.yx, 95., 5.8 / f) + .42 * (ray(q, 95., 12.) + ray(q.yx, 95., 12.));
        s += exp(-r * r * 900.) * 3. + exp(-r * 17.) * .20; s *= smoothstep(1., .4, r);
        gl_FragColor = vec4(mix(vec3(1.,.62,.24), vec3(1.,.93,.80), clamp(s,0.,1.)) * s * uGlow, 1.); }`
  });
  const star = new T.Mesh(new T.PlaneGeometry(18, 18), starMat);
  star.position.y = FOOT + TALL + 0.6;
  star.renderOrder = 5;
  star.frustumCulled = false;
  scene.add(star);

  // ═══ 10. 바다: 모든 빛이 비치는 물결 ═════════════════════════════
  const water = new T.Reflector(new T.PlaneGeometry(1300, 1300), {
    textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0,
    shader: {
      name: "Water",
      uniforms: Object.assign({ color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, uni()),
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW;
        void main(){ vR = textureMatrix * vec4(position,1.); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: GLSL + /* glsl */`
        uniform sampler2D tDiffuse; varying vec4 vR; varying vec3 vW;
        float sea(vec2 p){ float t = uTime * .55;
          return vn(p * .42 + vec2(t * .35, t * .2)) * 1.1 + vn(p * 1.05 + vec2(-t * .5, t * .62)) * .52 + vn(p * 2.7 + vec2(t * .9, -t * .7)) * .20; }
        void main(){
          vec3 V = cameraPosition - vW; float l = length(V); V /= l; vec2 p = vW.xz; float e = .10 + l * .0022;
          float h0 = sea(p); vec2 g = vec2(sea(p + vec2(e,0.)) - h0, sea(p + vec2(0.,e)) - h0) / e;
          g *= (.62 + uWind * .7) / (1. + l * .012);
          vec3 N = normalize(vec3(-g.x * .22, 1., -g.y * .22));
          vec2 uv = vR.xy / vR.w; vec3 r = vec3(0.); float sum = 0.;
          for (int i = -4; i <= 4; i++){ float f = float(i); float w = exp(-f * f * .13);
            vec2 o = vec2(g.x * .010, g.y * .020 + f * (.0042 + abs(g.y) * .0050));
            vec3 s = texture2D(tDiffuse, clamp(uv + o, .001, .999)).rgb; r += min(s, vec3(6.)) * w; sum += w; }
          r /= sum;
          float F = .035 + .965 * pow(1. - max(dot(N, V), 0.), 4.2); F = clamp(F * .95 + .20, 0., .97);
          vec3 deep = mix(vec3(.0015,.0075,.0150), vec3(.012,.016,.050), uDay);
          vec3 c = mix(deep, r, F);
          float d = length(p); float spark = pow(vn(p * 3.1 + uTime * .5) * vn(p * 7.3 - uTime * .8), 3.) * 2.4 * clamp(1.4 - V.y * 2., 0., 1.);
          c += vec3(1.,.56,.22) * uTree * uTree * (.050 * exp(-d * .11) + .22 * exp(-d * .085) * spark);
          c += uFlash * (.007 + .05 * spark) * exp(-d * .012);
          gl_FragColor = vec4(mix(skyBase(normalize(vec3(-V.x, mix(.015, .10, uDay), -V.z))), c, exp(-l * .0026)), 1.);
        }`
    }
  });
  Object.keys(U).forEach(k => { water.material.uniforms[k] = U[k]; });     // 시간과 날씨를 함께 쓰도록 연결
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  // ═══ 11. 눈 ═══════════════════════════════════════════════
  const FLAKES = 13000;
  {
    const g = new T.BufferGeometry(), p = new Float32Array(FLAKES * 3), s = new Float32Array(FLAKES * 2);
    for (let i = 0; i < FLAKES; i++) { p.set([rnd() * 90, rnd() * 50, rnd() * 90], i * 3); s.set([rnd(), Math.pow(rnd(), 3)], i * 2); }
    g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aS", new T.BufferAttribute(s, 2));
    const snow = dots(g, /* glsl */`attribute vec2 aS; varying float vA, vB;
      void main(){
        vec3 p = position; float f = 2.1 + aS.x * 1.7;
        p.y -= uTime * f; p.x += uTime * uWind * (5. + aS.x * 5.) + sin(uTime * (.5 + aS.x) + aS.x * 40.) * .8; p.z += cos(uTime * .4 + aS.x * 90.) * .8;
        vec3 box = vec3(90., 50., 90.), o = cameraPosition - box * vec3(.5, .5, .5);
        p = o + mod(p - o, box);
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float z = -v.z;
        float on = step(aS.x, uSnow) * step(.05, p.y); float px = (.075 + aS.y * .12) * uPx / z;
        vB = smoothstep(14., 40., px); vA = on * smoothstep(1.2, 4., z) * smoothstep(46., 26., z) * mix(.62, .10, vB) * min(px * .55, 1.);
        gl_PointSize = clamp(px, 1.5, 90.); if (on < .5) gl_Position = vec4(2.,2.,2.,1.);
      }`,
      /* glsl */`varying float vA, vB; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float a = mix(exp(-d * d * 4.), smoothstep(1., .82, d) * (.75 + .5 * d), vB);
        gl_FragColor = vec4(mix(vec3(.62,.74,.95), vec3(1.,.72,.62), uDay * .8) * a * vA + uFlash * a * vA * .1, 1.); }`);
    snow.layers.set(1);
    snow.renderOrder = 8;
  }

  // ═══ 12. 불꽃놀이 ═══════════════════════════════════════════
  const SHOTS = 8, TAIL = 16, SPARKS = 190 * TAIL;
  const shots = Array.from({ length: SHOTS }, () => new T.Vector4(0, 0, 0, -99));   // x, y, z, 쏜 시각
  const shotColor = Array.from({ length: SHOTS }, () => new T.Color(1, 1, 1));
  {
    const n = SHOTS * SPARKS, d = new Float32Array(n * 3), s = new Float32Array(n * 3);
    let v = null;
    for (let i = 0; i < n; i++) {                   // 불티 하나마다 꼬리 점 16개
      if (i % TAIL === 0) v = new T.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(rnd() < 0.72 ? range(0.90, 1) : range(0.35, 0.65));
      d.set([v.x, v.y, v.z], i * 3); s.set([Math.floor(i / SPARKS), (i % TAIL) / TAIL, h1(Math.floor(i / TAIL))], i * 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(d, 3)); g.setAttribute("aS", new T.BufferAttribute(s, 3));
    dots(g, /* glsl */`attribute vec3 aS; uniform vec4 uShot[${SHOTS}]; uniform vec3 uShotCol[${SHOTS}]; varying vec3 vC;
      void main(){ int k = int(aS.x + .5); vec4 q = uShot[k]; float t = uTime - q.w; vec3 p; float a, size = .42;
        if (t < 0. || t > 5.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 1.; vC = vec3(0.); return; }
        if (t < 1.) { float e = 1. - pow(1. - max(t - aS.y * .22, 0.), 2.2); p = vec3(q.x, mix(1., q.y, e), q.z) + position * .12; a = aS.z < .12 ? .55 * (1. - aS.y) : 0.; vC = vec3(1.,.72,.36) * a; }
        else { float b0 = t - 1.; float b = max(b0 - aS.y * (.16 + b0 * .20), 0.); float s = (1. - exp(-b * 1.9)) * 16.;
          p = q.xyz + position * s + vec3(uWind * b * 2., -b * b * 1.15, 0.);
          a = exp(-b0 * .95) * (1. - smoothstep(2.4, 3.9, b0)) * pow(1. - aS.y, 1.6); a *= mix(1., .25 + 1.5 * step(.5, h11(aS.z * 90. + aS.y * 7. + floor(uTime * 14.))), smoothstep(1., 1.9, b0));
          vC = mix(vec3(1.,.95,.85), uShotCol[k], smoothstep(0., .30, b + aS.y)) * a * 1.25; size = mix(.60, .30, smoothstep(0., .5, b0 * .3 + aS.y)); }
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(size * uPx / -v.z, 1.6); }`,
      `varying vec3 vC; void main(){ ${SOFT} gl_FragColor = vec4(vC * a, 1.); }`,
      { uShot: { value: shots }, uShotCol: { value: shotColor } });
  }
  const fireColors = [0xffb03a, 0xff3b3b, 0x4aa8ff, 0xff5fa8, 0x7dffb0, 0xffe2b0];
  let shotIndex = 0;
  function firework(x, y, z, color) {
    const k = shotIndex++ % SHOTS;
    shots[k].set(x, y, z, U.uTime.value);
    shotColor[k].set(color || fireColors[Math.floor(Math.random() * fireColors.length)]).multiplyScalar(1.1);
    sound.boom(1);
  }

  // ═══ 13. 영화처럼 다듬기: 빛 번짐과 색감 ═══════════════════════════
  const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }));
  composer.addPass(new T.RenderPass(scene, camera));
  const bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.30, 0.55, 0.80);
  composer.addPass(bloom);
  composer.addPass(new T.OutputPass());
  const grade = new T.ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uFade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uFade; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec2 d = vUv - .5; float r = dot(d, d); vec2 o = d * r * .0035;
        vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
        c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .38); float g = dot(c, vec3(.3,.59,.11)); c = max(mix(vec3(g), c, 1.20), 0.); c *= 1. - r * .60; c += (h(vUv * 911. + fract(uTime) * 7.) - .5) * .018;
        gl_FragColor = vec4(c * uFade, 1.); }`
  });
  grade.uniforms.uTime = U.uTime;
  composer.addPass(grade);

  // ═══ 14. 카메라: 가만히 두면 흐르고, 끌면 따라온다 ═══════════════════
  const view = { az: 0, el: 0.075, dist: 60, ty: 12.4, azGoal: 0, elGoal: 0.075, distGoal: 60, idle: 99, touched: false };
  let far = 60;
  function resize() {
    const w = innerWidth, h = innerHeight;
    camera.aspect = w / h;
    far = clamp(46 * Math.max(1, 1.12 / camera.aspect), 46, 84);
    if (camera.aspect > 1) far = 58;
    view.distGoal = far;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality.ratio));
    renderer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    const pr = renderer.getPixelRatio() * quality.mirror;
    water.getRenderTarget().setSize(Math.max(64, Math.round(w * pr)), Math.max(64, Math.round(h * pr)));
  }
  const levels = [
    { ratio: 1.5, mirror: 0.6, dots: 1, samples: 4 },
    { ratio: 1.0, mirror: 0.5, dots: 1, samples: 4 },
    { ratio: 1.0, mirror: 0.35, dots: 0.7, samples: 0 },
    { ratio: 0.72, mirror: 0.4, dots: 0.5, samples: 0 },
    { ratio: 0.5, mirror: 0.4, dots: 0.35, samples: 0 }
  ];
  let level = matchMedia("(pointer: coarse)").matches ? 1 : 0;
  {                                         // 그래픽 장치 이름을 보고 알맞은 화질에서 시작
    const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
    const card = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    if (/swiftshader|basic render|llvmpipe/i.test(card)) level = 4; else if (/intel/i.test(card) && !/arc/i.test(card)) level = 2;
  }
  let quality = levels[level];
  function setLevel(n) {                   // PC가 힘들어하면 화질을 스스로 낮춘다
    level = clamp(n, 0, levels.length - 1); quality = levels[level];
    composer.renderTarget1.samples = composer.renderTarget2.samples = quality.samples;
    composer.renderTarget1.dispose(); composer.renderTarget2.dispose();
    treeShape.setDrawRange(0, Math.floor(COUNT * quality.dots));
    M.uDim.value = 1 / Math.pow(quality.dots, 0.35); M.uBig.value = 1 / Math.pow(quality.dots, 0.32);
    const keep = view.distGoal; resize(); if (view.touched) view.distGoal = keep;
  }
  addEventListener("resize", resize);

  const el = renderer.domElement, held = new Map();
  let moved = 0, pinch = 0;
  el.addEventListener("pointerdown", e => { held.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e => {
    const p = held.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    held.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy); view.idle = 0; view.touched = true;
    if (held.size === 1) {
      view.azGoal -= dx * 0.0042; view.elGoal = clamp(view.elGoal + dy * 0.0028, 0.015, 0.75);
    } else {
      const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) view.distGoal = clamp(view.distGoal * pinch / d, 24, 100);
      pinch = d;
    }
  });
  function release(e) {
    if (!held.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === "pointerup" && moved < 8 && U.uTree.value > 0.6) {          // 톡 누르면 그 자리에서 불꽃
      const v = new T.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const p = camera.position.clone().addScaledVector(v, view.dist + 26);
      firework(p.x, clamp(p.y, 16, 44), p.z);
    }
  }
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("wheel", e => { e.preventDefault(); view.touched = true; view.distGoal = clamp(view.distGoal * Math.exp(e.deltaY * 0.0008), 24, 100); }, { passive: false });

  // ═══ 15. 시간표: 값을 부드럽게 바꾸는 도구 ═════════════════════════
  const tweens = [];
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function to(target, key, value, sec, delay, done) {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].target === target && tweens[i].key === key) tweens.splice(i, 1);
    tweens.push({ target, key, value, sec, wait: delay || 0, t: 0, from: null, done });
  }
  const later = [];
  const after = (sec, fn) => later.push({ at: U.uTime.value + sec, fn });

  // ═══ 16. 글자를 빛의 자리로 바꾸기 ═══════════════════════════════
  const pad = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  function placeText(text) {
    let lines = String(text).trim().split("\n");
    const portrait = camera.aspect < 0.8;
    if (lines.length === 1 && lines[0].length > (portrait ? 5 : 9) && lines[0].includes(" ")) {      // 길면 두 줄로
      const w = lines[0].split(" "); let best = 1, gap = 99;
      for (let k = 1; k < w.length; k++) { const g = Math.abs(w.slice(0, k).join(" ").length - w.slice(k).join(" ").length); if (g < gap) { gap = g; best = k; } }
      lines = [w.slice(0, best).join(" "), w.slice(best).join(" ")];
    }
    const px = 150, font = "900 " + px + "px Pretendard, 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
    pad.font = font;
    const w = Math.ceil(Math.max(...lines.map(l => pad.measureText(l).width))) + 20, h = Math.ceil(lines.length * px * 1.16) + 20;
    pad.canvas.width = w; pad.canvas.height = h;
    pad.font = font; pad.textAlign = "center"; pad.textBaseline = "middle"; pad.fillStyle = "#fff";
    lines.forEach((l, i) => pad.fillText(l, w / 2, 10 + px * 1.16 * (i + 0.54)));
    const data = pad.getImageData(0, 0, w, h).data, spots = [], rims = [];
    const ink = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 130;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink(x, y)) {
      spots.push(x, y);
      if (!ink(x - 3, y) || !ink(x + 3, y) || !ink(x, y - 3) || !ink(x, y + 3)) rims.push(x, y);     // 획의 테두리
    }
    if (!spots.length) return false;
    const seen = 2 * Math.tan(camera.fov * Math.PI / 360) * far * camera.aspect;         // 화면에 보이는 폭
    const s = Math.min(seen * 0.84 / w, 62 / w, (lines.length > 1 ? 21 : 14) / h), n = spots.length / 2;
    const base = Math.max(12, 17.5 - h * s / 2);                              // 산 능선 위로 띄운다
    for (let i = 0; i < COUNT; i++) {
      if (pInfo[i * 4] > 2.5 && pInfo[i * 4 + 2] < 0.55) {                    // 일부는 물 위에 남긴다
        const a = Math.random() * TAU, r = 8 + Math.random() * 22;
        pText.set([Math.cos(a) * r, 0.2 + Math.random() * 1.2, Math.sin(a) * r], i * 3); continue;
      }
      const rim = Math.random() < 0.46, from = rim ? rims : spots, k = Math.floor(Math.random() * from.length / 2) * 2;
      pText.set([(from[k] + Math.random() - w / 2) * s, base + (h - from[k + 1] - Math.random()) * s, rim ? 0.9 : Math.random() * 1.2 - 0.9], i * 3);
    }
    M.uInk.value = clamp(n * s * s / 330, 0.22, 1.1);           // 글자가 작으면 빛이 뭉치니 덜 밝게
    treeShape.attributes.aText.needsUpdate = true;
    return true;
  }
  let writeId = 0;
  function write(text, hold) {
    if (!placeText(text)) return;
    const id = ++writeId;
    const again = M.uMorph.value > 0.5;
    if (again) M.uMorph.value = 0.35;
    to(M.uMorph, "value", 1, again ? 1.6 : 2.6);
    to(starMat.uniforms.uGlow, "value", 0, 0.9);
    to(U.uHush, "value", 1, 2); to(view, "ty", 17, 2.6);
    sound.sparkle();
    after(2.2, () => {
      if (id !== writeId) return;
      const c = Math.cos(view.az), s = Math.sin(view.az);
      [[-35, 28, -26], [36, 30, -28], [-28, 42, -34], [29, 43, -36]].forEach((p, i) => after(i * 0.42, () => {
        const k = Math.min(1, camera.aspect * 0.8);
        firework(p[0] * k * c + p[2] * s, p[1], -p[0] * k * s + p[2] * c);
      }));
    });
    if (hold !== 0) after(hold || 10, () => { if (id === writeId) home2tree(); });
  }
  function home2tree() {
    to(M.uMorph, "value", 0, 3);
    to(U.uHush, "value", 0, 2.6); to(view, "ty", 14.2, 3);
    to(starMat.uniforms.uGlow, "value", 1, 1.4, 2);
  }

  // ═══ 17. 소리: 음악 파일 없이 오르골을 연주한다 (고요한 밤, 1818) ═════════
  const sound = (function () {
    let ac = null, out = null, wet = null, timer = 0, on = true;
    const song = [[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],
      [69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],
      [74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1.5],[67,.5],[64,1],[67,1.5],[65,.5],[62,1],[60,6]];
    const chords = "CCCCGGCCFFCCFFCCGGCCCGCC", root = { C: [48, 55, 64], G: [43, 55, 59], F: [41, 53, 57] };
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    function begin() {
      if (ac) { ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = 0.85; out.connect(ac.destination);
      wet = ac.createConvolver();
      const len = ac.sampleRate * 3.6, b = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      wet.buffer = b; const g = ac.createGain(); g.gain.value = 0.42; wet.connect(g); g.connect(out);
    }
    function bell(f, when, v, dur) {
      [[1, 1], [2.0, 0.28], [3.01, 0.20], [5.4, 0.07]].forEach(([m, a]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f * m; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v * a, when + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur / Math.sqrt(m)); o.connect(g); g.connect(out); g.connect(wet); o.start(when); o.stop(when + dur + 0.1);
      });
    }
    function padTone(f, when, dur, v) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + 0.7); g.gain.linearRampToValueAtTime(0, when + dur + 0.5);
      o.connect(g); g.connect(out); g.connect(wet); o.start(when); o.stop(when + dur + 0.6);
    }
    function hush(when, dur, f0, f1, v) {
      const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = "lowpass";
      q.frequency.setValueAtTime(f0, when); q.frequency.exponentialRampToValueAtTime(f1, when + dur);
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(v, when + Math.min(0.02 + dur * 0.1, dur)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      s.connect(q); q.connect(g); g.connect(out); g.connect(wet); s.start(when);
    }
    function play(delay) {
      if (!ac) return; const beat = 0.68; let t = ac.currentTime + delay; const start = t;
      song.forEach(([m, d]) => { bell(hz(m + 12), t, 0.13, 2.6); if (d >= 2) bell(hz(m), t, 0.05, 3); t += d * beat; });
      chords.split("").forEach((c, i) => root[c].forEach((m, k) => {
        padTone(hz(m), start + i * 3 * beat, 3 * beat, 0.030); bell(hz(m + 12), start + (i * 3 + k) * beat, 0.028, 1.8);
      }));
      clearTimeout(timer); timer = setTimeout(() => play(1.5), (t - ac.currentTime) * 1000);
    }
    return {
      begin, play, rise() { if (ac) hush(ac.currentTime, 6.5, 120, 2600, 0.12); },
      boom(d) { if (ac) { hush(ac.currentTime + d, 1.7, 420, 50, 0.55); hush(ac.currentTime + d + 0.5, 1.5, 5200, 2600, 0.03); } },
      sparkle() { if (ac) [84, 88, 91, 96, 100, 103].forEach((m, i) => bell(hz(m), ac.currentTime + i * 0.09, 0.05, 1.6)); },
      toggle() { on = !on; if (out) out.gain.linearRampToValueAtTime(on ? 0.85 : 0, ac.currentTime + 0.3); return on; }
    };
  })();

  // ═══ 18. 첫 장면: 불을 켜는 순간 ════════════════════════════════
  let lit = false;
  function light() {
    if (lit) return; lit = true;
    sound.begin(); sound.rise(); sound.play(3.2);
    view.az = view.azGoal = -0.5; view.idle = -14;
    to(U.uPower, "value", 1, 5.5, 0.2);
    to(U.uTree, "value", 1, 8.5, 1.8);
    to(starMat.uniforms.uGlow, "value", 1.9, 0.5, 9.2, () => { to(starMat.uniforms.uGlow, "value", 1, 1.8); sound.sparkle(); });
    to(view, "dist", far, 9.5, 0); to(view, "ty", 14.2, 9, 0); to(view, "azGoal", 0.12, 10, 0);
    after(11.2, () => { firework(-26, 30, -30, 0xffb03a); }); after(11.9, () => firework(25, 33, -34, 0xff5fa8)); after(12.5, () => firework(-6, 40, -44, 0x4aa8ff));
  }

  // ═══ 19. 매 순간 ═══════════════════════════════════════════
  const flash = new T.Color();
  function update(dt) {
    const now = (U.uTime.value += dt);
    for (let i = later.length - 1; i >= 0; i--) if (later[i].at <= now) later.splice(i, 1)[0].fn();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i]; if (!w) continue; if (w.wait > 0) { w.wait -= dt; continue; }
      if (w.from === null) w.from = w.target[w.key];
      w.t += dt; const k = Math.min(1, w.t / w.sec); w.target[w.key] = w.from + (w.value - w.from) * ease(k);
      if (k === 1) { const n = tweens.indexOf(w); if (n >= 0) tweens.splice(n, 1); if (w.done) w.done(); }
    }
    M.uSpin.value += dt * 0.10;
    view.idle += dt;
    if (lit && view.idle > 7 && !tweens.some(t => t.target === view)) view.azGoal += dt * 0.022 * Math.cos(now * 0.055);
    const k = 1 - Math.exp(-dt * 3.2);
    view.az += (view.azGoal - view.az) * k; view.el += (view.elGoal - view.el) * k;
    if (lit && !tweens.some(t => t.target === view && t.key === "dist")) view.dist += (view.distGoal - view.dist) * k;
    const d = view.dist, ce = Math.cos(view.el);
    camera.position.set(Math.sin(view.az) * ce * d, 1.5 + Math.sin(view.el) * d + Math.sin(now * 0.4) * 0.12, Math.cos(view.az) * ce * d);
    camera.lookAt(0, view.ty, 0);
    let turn = view.az + M.uYaw.value; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); M.uYaw.value -= turn * (M.uMorph.value < 0.02 ? 1 : k);
    flash.setRGB(0, 0, 0);
    shots.forEach((s, i) => { const b = now - s.w - 1; if (b > 0 && b < 3) { const v = Math.exp(-b * 2.4) * 1.5; flash.r += shotColor[i].r * v; flash.g += shotColor[i].g * v; flash.b += shotColor[i].b * v; } });
    U.uFlash.value.copy(flash);
  }
  const render = () => composer.render();
  let last = 0, slow = 0, frames = 0, span = 0;
  function loop(ms) {
    requestAnimationFrame(loop);
    const raw = (ms - last) / 1000; last = ms;
    if (raw <= 0) return;
    update(Math.min(raw, 0.1)); render();
    if (raw > 3) return;                     // 다른 창에 다녀온 시간은 빼고 잰다
    span += raw; frames++;
    if (span > 1.5) { const fps = frames / span; slow = fps < 27 ? slow + 1 : 0; if (slow >= (fps < 14 ? 1 : 2) && level < levels.length - 1) { setLevel(level + 1); slow = 0; } span = frames = 0; }
  }
  view.dist = 34; view.ty = 9; view.el = view.elGoal = 0.03;
  setLevel(level);
  update(0.001);

  // ═══ 20. 다른 파일이 누를 수 있는 버튼 ═════════════════════════════
  window.xmas = {
    light,                                                             // 불 켜기
    write,                                                             // 글자 쓰기: xmas.write("이름")
    firework: () => firework((Math.random() - 0.5) * 56, 24 + Math.random() * 14, -22 - Math.random() * 20),
    setSnow: v => { to(U.uSnow, "value", clamp(+v, 0, 1), 3); to(U.uCover, "value", v > 0.05 ? 0.8 : 0.12, 5); },   // 눈 0~1
    setWind: v => to(U.uWind, "value", clamp(+v, 0, 1), 3),               // 바람 0~1
    setNight: on => to(U.uDay, "value", on ? 0 : 1, 4),                   // 밤이면 별밤, 낮이면 노을
    setAurora: v => to(U.uAurora, "value", clamp(+v, 0, 1), 4),           // 오로라 0~1
    toggleSound: () => sound.toggle(),
    _step: (sec, n) => { for (let i = 0; i < (n || 1); i++) update(sec / (n || 1)); render(); }, _view: view, _level: setLevel
  };
  if (!window.__still) requestAnimationFrame(loop);
})();
