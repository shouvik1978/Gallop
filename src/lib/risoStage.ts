export interface RisoStageOptions {
  src: string | string[];
  poster?: string;
  playbackRate?: number;
  crossfade?: boolean;
  focus?: [number, number];
  zoom?: number;
  lift?: [number, number, number];
  gamma?: [number, number, number];
  gain?: [number, number, number];
  contrast?: number;
  saturation?: number;
  map?: {
    shadow: string;
    mid: string;
    high: string;
    amount: number;
  };
  grain?: number;
  grainSize?: number;
  halation?: number;
  halationColor?: string;
  aberration?: number;
  vignette?: number;
  depth?: number;
  style?: 'none' | 'halftone' | 'dither' | 'scan' | 'riso';
  styleMix?: number;
  styleScale?: number;
  lens?: 'none' | 'style' | 'thermal' | 'invert';
  lensRadius?: number;
  lensSoft?: number;
  lensFloor?: number;
  lensAlways?: boolean;
  red?: string;
  mis?: [number, number];
  tone?: number;
  detail?: number;
  paper?: number;
  invert?: number;
  pointerTarget?: HTMLElement | null;
  onReady?: () => void;
}

export interface RisoStageHandle {
  video: HTMLVideoElement;
  webgl: boolean;
  set: (patch: Partial<RisoStageOptions>) => void;
  destroy: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(expanded, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERTEX_SHADER = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() {
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0., 1.);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uRes, uVid, uFocus, uPtr, uMis;
uniform vec3 uRed;
uniform float uTone, uDetail, uPaper, uLensSoft, uInvert, uLensFloor;
uniform float uZoom, uMix, uTime, uDpr;
uniform vec3 uLift, uGamma, uGain, uShadow, uMid, uHigh, uHalCol;
uniform float uContrast, uSat, uMap, uGrain, uGrainSize, uHal, uAb, uVig, uDepth, uStyleMix, uStyleScale, uLensR, uPtrOn;
uniform int uStyle, uLens;

vec3 src(vec2 uv, float lod) {
  return mix(textureLod(uA, uv, lod).rgb, textureLod(uB, uv, lod).rgb, uMix);
}

float lum(vec3 c) {
  return dot(c, vec3(.299, .587, .114));
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return float(m[y * 4 + x]) / 16.;
}

vec2 gS;

float plate(vec2 fc, float ang, float cell, vec2 offUv, float lodv, float gain) {
  float ca = cos(ang), sa = sin(ang);
  mat2 R = mat2(ca, -sa, sa, ca);
  vec2 g = R * (fc / cell);
  vec2 f = fract(g) - .5;
  vec2 cg = floor(g) + .5;
  vec2 cfc = (transpose(R) * cg) * cell;
  vec2 vc = cfc / uRes;
  vec2 uvc = (vc - .5) * gS / uZoom + uFocus + offUv;
  float l0 = lum(src(uvc, lodv));
  uvc += uPtr * uDepth * (l0 - .35);
  float t = clamp(lum(src(uvc, lodv)) * gain, 0., 1.);
  t = smoothstep(.06, .92, t);
  float r = sqrt(t) * .74;
  float aa = clamp(1.4 / cell, .04, .22);
  return smoothstep(r + aa, r - aa, length(f)) * step(.015, t);
}

void main() {
  float ar = uRes.x / uRes.y, vr = uVid.x / uVid.y;
  vec2 s = ar > vr ? vec2(1., vr / ar) : vec2(ar / vr, 1.);
  gS = s;
  vec2 uv = (vUv - .5) * s / uZoom + uFocus;
  vec2 fc = vUv * uRes;

  float l0 = lum(src(uv, 1.));
  uv += uPtr * uDepth * (l0 - .35);

  vec2 d = (vUv - .5);
  vec2 ab = d * uAb * (.4 + dot(d, d) * 3.);
  vec3 c = vec3(src(uv + ab, 0.).r, src(uv, 0.).g, src(uv - ab, 0.).b);

  if (uHal > 0.001) {
    vec3 b = src(uv, 4.) * .5 + src(uv, 6.) * .5;
    float h = max(lum(b) - .42, 0.);
    c += uHalCol * h * uHal * 1.6;
  }

  float lens = 0.;
  if (uLens > 0 && uPtrOn > 0.) {
    vec2 q = (vUv - (uPtr * .5 + .5));
    q.x *= ar;
    float dd = length(q);
    lens = smoothstep(uLensR, uLensR * (1. - uLensSoft), dd) * smoothstep(uLensFloor - .004, uLensFloor + .004, vUv.y);
  }

  c = pow(max(c + uLift, 0.), 1. / max(uGamma, .001)) * uGain;
  c = (c - .5) * uContrast + .5;
  float L = lum(c);
  c = mix(vec3(L), c, uSat);
  if (uMap > 0.) {
    vec3 gm = L < .5 ? mix(uShadow, uMid, L * 2.) : mix(uMid, uHigh, (L - .5) * 2.);
    c = mix(c, gm, uMap);
  }

  float sm = uStyleMix;
  int st = uStyle;
  if (uLens == 1) {
    sm = mix(sm, 1., lens);
    if (st == 0) st = 1;
  }
  if (st != 0 && sm > 0.001) {
    float cell = max(2., uStyleScale * uDpr);
    float Ls = lum(c);
    vec3 sc = c;
    if (st == 1) {
      vec2 g = fc / cell;
      vec2 f = mat2(.7071, -.7071, .7071, .7071) * (fract(mat2(.7071, .7071, -.7071, .7071) * g) - .5);
      float r = sqrt(Ls) * .72;
      float dot_ = smoothstep(r + .08, r - .08, length(f));
      sc = mix(uShadow * .6, uHigh, dot_);
    } else if (st == 2) {
      float t = bayer4(floor(fc / max(1., cell * .5)));
      float q = floor(Ls * 4. + t) / 3.;
      sc = mix(uShadow * .6, uHigh, clamp(q, 0., 1.));
    } else if (st == 4) {
      float vpp = (uVid.x * s.x / uZoom) / uRes.x;
      float lodv = max(0., log2(max(1., cell * vpp)) - .2);
      float pl = plate(fc, .785398, cell, vec2(0.), lodv, uTone);
      vec2 off = -(uMis * uDpr / uRes) * (s / uZoom);
      float pr = plate(fc, .2618, cell * 1.1, off, lodv, uTone * .9);
      vec3 ink = uShadow * .5;
      ink = mix(ink, uRed * .62, pr * (1. - pl));
      ink = mix(ink, uHigh, pl);
      sc = mix(ink, c, uDetail);
    } else {
      float sl = .86 + .14 * sin(fc.y * 3.14159 / max(1., uDpr * 1.5));
      sc = c * sl;
    }
    c = mix(c, sc, sm);
  }

  if (uLens == 2) {
    float Lt = lum(c);
    vec3 th = Lt < .33
      ? mix(vec3(.02, .03, .25), vec3(.8, .1, .35), Lt * 3.)
      : Lt < .66
        ? mix(vec3(.8, .1, .35), vec3(1., .7, .1), (Lt - .33) * 3.)
        : mix(vec3(1., .7, .1), vec3(1.), (Lt - .66) * 3.);
    c = mix(c, th, lens);
  } else if (uLens == 3) {
    float cov = clamp(lum(c) / max(lum(uHigh), .05), 0., 1.);
    c = mix(c, mix(uHigh, vec3(.02), cov), lens);
  }

  if (uInvert > 0.) {
    float cov = clamp(lum(c) / max(lum(uHigh), .05), 0., 1.);
    c = mix(c, mix(uHigh, vec3(.02), cov), uInvert);
  }

  if (uLens > 0) {
    float rim = smoothstep(.0, .012, lens) * (1. - smoothstep(.012, .05, lens));
    c += rim * .12;
  }

  float gs = max(1., uGrainSize * uDpr);
  float n = hash(floor(fc / gs) + floor(uTime * 24.) * 17.31) - .5;
  float Lg = lum(c);
  c += n * uGrain * (.4 + 1.2 * (1. - abs(Lg - .5) * 2.));

  if (uPaper > 0.) {
    float sp = step(.9968, hash(floor(fc / max(1., 1.3 * uDpr)) + 3.7));
    float mo = hash(floor(fc / max(1., 3. * uDpr)) + 11.1) - .5;
    c += sp * uPaper * vec3(.95, .93, .85) * .7 + mo * uPaper * .07;
  }

  float v = smoothstep(.95, .25, length(d) * 1.15);
  c *= mix(1., v, uVig);
  o = vec4(c, 1.);
}`;

export interface PointerTracker {
  x: number;
  y: number;
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  speed: number;
  update: (dt: number) => void;
  destroy: () => void;
}

export function createPointerTracker(
  target: HTMLElement,
  options: { stiffness?: number; idleAfter?: number } = {}
): PointerTracker {
  const { stiffness = 6, idleAfter = 2.5 } = options;
  let idleTime = 0;
  let elapsed = 0;

  const state: PointerTracker = {
    x: 0,
    y: 0,
    nx: 0,
    ny: 0,
    rx: 0,
    ry: 0,
    speed: 0,
    update(dt: number) {
      elapsed += dt;
      idleTime += dt;
      if (idleTime > idleAfter) {
        state.rx = Math.sin(elapsed * 0.45) * 0.55;
        state.ry = Math.sin(elapsed * 0.31 + 1.3) * 0.4;
        const rect = target.getBoundingClientRect();
        state.x = (state.rx * 0.5 + 0.5) * rect.width;
        state.y = (0.5 - state.ry * 0.5) * rect.height;
      }
      const alpha = 1 - Math.exp(-stiffness * dt);
      const prevNx = state.nx;
      const prevNy = state.ny;
      state.nx += (state.rx - state.nx) * alpha;
      state.ny += (state.ry - state.ny) * alpha;
      const velocity = dt > 0 ? Math.hypot(state.nx - prevNx, state.ny - prevNy) / dt : 0;
      state.speed += (Math.min(3, velocity) - state.speed) * (1 - Math.exp(-8 * dt));
    },
    destroy() {
      target.removeEventListener('pointermove', onMove);
    },
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const rect = target.getBoundingClientRect();
    state.x = e.clientX - rect.left;
    state.y = e.clientY - rect.top;
    state.rx = (state.x / Math.max(1, rect.width)) * 2 - 1;
    state.ry = -((state.y / Math.max(1, rect.height)) * 2 - 1);
    idleTime = 0;
  };

  target.addEventListener('pointermove', onMove, { passive: true });
  return state;
}

export function createRisoStage(
  canvas: HTMLCanvasElement,
  options: RisoStageOptions
): RisoStageHandle {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sources = Array.isArray(options.src) ? options.src : [options.src];

  let config: Required<Omit<RisoStageOptions, 'src' | 'poster' | 'pointerTarget' | 'map'>> & {
    map?: RisoStageOptions['map'];
  } = {
    playbackRate: 1,
    crossfade: true,
    focus: [0.5, 0.5],
    zoom: 1,
    lift: [0, 0, 0],
    gamma: [1, 1, 1],
    gain: [1, 1, 1],
    contrast: 1.05,
    saturation: 1,
    map: options.map,
    grain: 0.06,
    grainSize: 1.6,
    halation: 0.35,
    halationColor: '#ffb48a',
    aberration: 0.0015,
    vignette: 0.35,
    depth: 0.012,
    style: 'none',
    styleMix: 0,
    styleScale: 5,
    lens: 'none',
    lensRadius: 0.16,
    lensSoft: 0.28,
    lensFloor: 0,
    lensAlways: false,
    red: '#ff3b2f',
    mis: [7, -5],
    tone: 1.55,
    detail: 0.15,
    paper: 0,
    invert: 0,
    onReady: () => {},
    ...options,
  };

  const makeVideo = () => {
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.crossOrigin = 'anonymous';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.src = sources[0];
    if (options.poster) v.poster = options.poster;
    return v;
  };

  const videoA = makeVideo();
  const videoB = makeVideo();
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const pointerTarget = options.pointerTarget || canvas.parentElement || canvas;

  if (!gl) {
    videoA.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.08) saturate(.92) brightness(.95)';
    canvas.replaceWith(videoA);
    if (!reducedMotion) {
      videoA.play().catch(() => {});
    }
    return {
      video: videoA,
      webgl: false,
      set() {},
      destroy() {
        videoA.pause();
        videoA.removeAttribute('src');
      },
    };
  }

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Failed to create shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || 'Shader compile error');
    }
    return shader;
  };

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const loc = (name: string) => gl.getUniformLocation(program, name);
  const makeTex = (unit: number) => {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };

  const texA = makeTex(0);
  const texB = makeTex(1);
  gl.uniform1i(loc('uA'), 0);
  gl.uniform1i(loc('uB'), 1);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, idle: 0 };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    ptr.tx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ptr.ty = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    ptr.on = 1;
    ptr.idle = 0;
  };
  pointerTarget.addEventListener('pointermove', onPointerMove, { passive: true });

  const uploadFrame = (tex: WebGLTexture, unit: number, video: HTMLVideoElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  let started = false;
  const startPlayback = () => {
    if (started) return;
    started = true;
    videoA.playbackRate = videoB.playbackRate = config.playbackRate;
    if (config.crossfade && isFinite(videoA.duration) && videoA.duration > 0) {
      videoB.currentTime = videoA.duration / 2;
    }
    if (!reducedMotion) {
      videoA.play().catch(() => {});
      videoB.play().catch(() => {});
    }
  };
  videoA.addEventListener('loadedmetadata', startPlayback);
  videoA.load();
  videoB.load();
  if (videoA.readyState >= 1) startPlayback();

  let rafId = 0;
  let lastTime = performance.now();
  const startTime = lastTime;
  let dpr = 1;
  let destroyed = false;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(2, Math.round(rect.width * dpr));
    canvas.height = Math.max(2, Math.round(rect.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const resizeObs = new ResizeObserver(resize);
  resizeObs.observe(canvas);
  resize();

  let inView = true;
  const viewObs = new IntersectionObserver((entries) => {
    const prev = inView;
    inView = entries[0]?.isIntersecting ?? true;
    if (inView !== prev && !reducedMotion) {
      if (inView) {
        videoA.play().catch(() => {});
        videoB.play().catch(() => {});
      } else {
        videoA.pause();
        videoB.pause();
      }
    }
  });
  viewObs.observe(canvas);

  let readyFired = false;
  let renderedStill = false;

  const tick = (now: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!inView || document.hidden) return;
    if (reducedMotion && renderedStill) return;

    ptr.idle += dt;
    if (ptr.idle > 3) {
      ptr.tx = Math.sin(now / 2600) * 0.5;
      ptr.ty = Math.sin(now / 3700 + 1.2) * 0.35;
      ptr.on = config.lens === 'none' ? 0 : 1;
    }
    if (config.lensAlways && config.lens !== 'none') {
      ptr.on = 1;
    }
    const alpha = 1 - Math.exp(-5 * dt);
    ptr.x += (ptr.tx - ptr.x) * alpha;
    ptr.y += (ptr.ty - ptr.y) * alpha;

    const aReady = videoA.readyState >= 2;
    const bReady = !config.crossfade || (videoB.readyState >= 2 && !videoB.seeking);

    if (aReady) {
      uploadFrame(texA, 0, videoA);
      if (config.crossfade && bReady) {
        uploadFrame(texB, 1, videoB);
      }
    }

    let mixVal = 0;
    const dur = videoA.duration;
    if (config.crossfade && bReady && isFinite(dur) && dur > 0) {
      const wa = Math.pow(Math.sin(Math.PI * ((videoA.currentTime % dur) / dur)), 2);
      const wb = Math.pow(Math.sin(Math.PI * ((videoB.currentTime % dur) / dur)), 2);
      mixVal = wb / Math.max(1e-4, wa + wb);
    }

    const lensMap = { none: 0, style: 1, thermal: 2, invert: 3 };
    const styleMap = { none: 0, halftone: 1, dither: 2, scan: 3, riso: 4 };
    const setVec3 = (name: string, v: [number, number, number]) =>
      gl.uniform3f(loc(name), v[0], v[1], v[2]);

    gl.uniform2f(loc('uRes'), canvas.width, canvas.height);
    gl.uniform2f(loc('uVid'), videoA.videoWidth || 1920, videoA.videoHeight || 1080);
    gl.uniform2f(loc('uFocus'), config.focus[0], config.focus[1]);
    gl.uniform2f(loc('uPtr'), ptr.x, ptr.y);
    gl.uniform1f(loc('uZoom'), config.zoom);
    gl.uniform1f(loc('uMix'), mixVal);
    gl.uniform1f(loc('uTime'), (now - startTime) / 1000);
    gl.uniform1f(loc('uDpr'), dpr);

    setVec3('uLift', config.lift);
    setVec3('uGamma', config.gamma);
    setVec3('uGain', config.gain);

    const mapCfg = config.map;
    setVec3('uShadow', mapCfg ? hexToRgb(mapCfg.shadow) : [0, 0, 0]);
    setVec3('uMid', mapCfg ? hexToRgb(mapCfg.mid) : [0.5, 0.5, 0.5]);
    setVec3('uHigh', mapCfg ? hexToRgb(mapCfg.high) : [1, 1, 1]);
    setVec3('uHalCol', hexToRgb(config.halationColor));

    gl.uniform1f(loc('uContrast'), config.contrast);
    gl.uniform1f(loc('uSat'), config.saturation);
    gl.uniform1f(loc('uMap'), mapCfg ? mapCfg.amount : 0);
    gl.uniform1f(loc('uGrain'), config.grain);
    gl.uniform1f(loc('uGrainSize'), config.grainSize);
    gl.uniform1f(loc('uHal'), config.halation);
    gl.uniform1f(loc('uAb'), config.aberration);
    gl.uniform1f(loc('uVig'), config.vignette);
    gl.uniform1f(loc('uDepth'), config.depth);
    gl.uniform1f(loc('uStyleMix'), config.styleMix);
    gl.uniform1f(loc('uStyleScale'), config.styleScale);
    gl.uniform1f(loc('uLensR'), config.lensRadius);
    gl.uniform1f(loc('uPtrOn'), ptr.on);
    gl.uniform1i(loc('uStyle'), styleMap[config.style]);
    gl.uniform1i(loc('uLens'), lensMap[config.lens]);

    const redRgb = hexToRgb(config.red);
    gl.uniform3f(loc('uRed'), redRgb[0], redRgb[1], redRgb[2]);
    gl.uniform2f(loc('uMis'), config.mis[0], config.mis[1]);
    gl.uniform1f(loc('uTone'), config.tone);
    gl.uniform1f(loc('uDetail'), config.detail);
    gl.uniform1f(loc('uPaper'), config.paper);
    gl.uniform1f(loc('uLensSoft'), config.lensSoft);
    gl.uniform1f(loc('uInvert'), config.invert);
    gl.uniform1f(loc('uLensFloor'), config.lensFloor);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (aReady && !readyFired && (videoA.currentTime > 0.02 || reducedMotion)) {
      readyFired = true;
      if (reducedMotion) renderedStill = true;
      config.onReady();
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    video: videoA,
    webgl: true,
    set(patch: Partial<RisoStageOptions>) {
      config = { ...config, ...patch };
      if (patch.playbackRate) {
        videoA.playbackRate = videoB.playbackRate = patch.playbackRate;
      }
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      viewObs.disconnect();
      pointerTarget.removeEventListener('pointermove', onPointerMove);
      videoA.pause();
      videoB.pause();
      videoA.removeAttribute('src');
      videoB.removeAttribute('src');
    },
  };
}
