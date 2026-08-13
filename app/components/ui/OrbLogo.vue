<script setup lang="ts">
const root = ref<HTMLElement | null>(null);
const isReady = ref(false);

type OrbConfig = {
  colors: string[];
  duration: number;
  blobScale: number;
  flow: number;
  turbulence: number;
  shift: number;
  balance: number;
  chroma: number;
  contrast: number;
  rim: number;
  specular: number;
  inner: number;
  wobble: number;
  iridescence: number;
  shading: number;
  refraction: number;
  lightX: number;
  lightY: number;
  aberration: number;
  grain: number;
  softness: number;
  glow: number;
};

type OrbInstance = {
  destroy: () => void;
};

const config: OrbConfig = {
  colors: ["#f25aed", "#ffffff"],
  duration: 7,
  blobScale: 3,
  flow: 0.6,
  turbulence: 0.4,
  shift: 0.23,
  balance: 0.5,
  chroma: 1,
  contrast: 1,
  rim: 1.3,
  specular: 0.2,
  inner: 0.38,
  wobble: 0,
  iridescence: 0,
  shading: 0.05,
  refraction: 0.25,
  lightX: -0.6,
  lightY: -1,
  aberration: 0.8,
  grain: 0.6,
  softness: 0.005,
  glow: 0,
};

let orb: OrbInstance | null = null;

const createOrb = (container: HTMLElement, initialConfig: OrbConfig): OrbInstance => {
  const cfg = { ...initialConfig };
  const TAU = Math.PI * 2;
  const vert = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const frag = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uPhase;
uniform vec3 uLab[4];
uniform float uCount;
uniform float uScaleN;
uniform float uFlow;
uniform float uTurb;
uniform float uWobble;
uniform float uIrid;
uniform float uShift;
uniform float uBalance;
uniform float uChroma;
uniform float uContrast;
uniform float uSoft;
uniform float uGlow;
uniform float uShading;
uniform float uSpec;
uniform float uRim;
uniform float uRefract;
uniform float uInner;
uniform float uAberr;
uniform float uGrain;
uniform vec3 uLight;

out vec4 fragColor;

const float TAU = 6.28318530718;
const float RAD = 0.86;
const float RMAX = 1.0 / RAD;

uint hashU(uint x) {
  x ^= x >> 16; x *= 0x85EBCA6Bu;
  x ^= x >> 13; x *= 0xC2B2AE35u;
  x ^= x >> 16;
  return x;
}
uint hashU2(uvec2 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y)); }
uint hashU3(uvec3 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y) ^ hashU(p.z) * 0x27D4EB2Fu); }
float rand2(ivec2 p) { return float(hashU2(uvec2(p + 4096)) >> 8) / 16777216.0; }
float rand3(ivec3 p) { return float(hashU3(uvec3(p + 4096)) >> 8) / 16777216.0; }

float vnoise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rand2(i), rand2(i + ivec2(1, 0)), u.x),
             mix(rand2(i + ivec2(0, 1)), rand2(i + ivec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int k = 0; k < 3; k++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return s / 0.875;
}

vec2 flowField(vec2 p) {
  float ang = TAU * vnoise(p + 11.3) + uPhase;
  float mag = 0.35 + 0.65 * vnoise(p + 27.9);
  return vec2(cos(ang), sin(ang)) * mag;
}

vec3 iridesce(vec3 lab, float f) {
  float a = uIrid * f * -2.2;
  float c = cos(a), s = sin(a);
  return vec3(lab.x, c * lab.y - s * lab.z, s * lab.y + c * lab.z);
}

vec3 labRamp(float x) {
  float xx = clamp(x, 0.0, 1.0) * (uCount - 1.0);
  vec3 c = mix(uLab[0], uLab[1], clamp(xx, 0.0, 1.0));
  c = mix(c, uLab[2], clamp(xx - 1.0, 0.0, 1.0));
  c = mix(c, uLab[3], clamp(xx - 2.0, 0.0, 1.0));
  return c;
}

vec3 paletteLab(float t) {
  float x = pow(clamp(0.5 + 0.5 * cos(TAU * t), 0.0, 1.0), uBalance);
  vec3 lab = labRamp(x);
  float ang = TAU * (t * 2.0 + 0.123);
  float amp = 0.17 * uChroma * length(lab.yz);
  lab.yz += amp * vec2(sin(ang), cos(ang * 1.37 + 1.1));
  float ch = length(lab.yz);
  if (ch > 0.33) lab.yz *= 0.33 / ch;
  lab.x = clamp(0.5 + (lab.x - 0.5) * uContrast, 0.0, 1.0);
  return lab;
}

vec3 oklabToLinear(vec3 c) {
  float l_ = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m_ = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s_ = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  vec3 lms = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);
  return mat3(4.0767416621, -1.2684380046, -0.0041960863,
              -3.3077115913, 2.6097574011, -0.7034186147,
              0.2309699292, -0.3413193965, 1.7076147010) * lms;
}

vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(0.0031308, c));
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  uv /= RAD;

  if (uWobble > 0.0) {
    float r0 = length(uv);
    float th = atan(uv.y, uv.x + 1e-6);
    float wob = 0.60 * sin(3.0 * th + uPhase)
              + 0.40 * sin(5.0 * th - 2.0 * uPhase)
              + 0.25 * sin(7.0 * th + 3.0 * uPhase);
    uv *= 1.0 - uWobble * 0.055 * wob * smoothstep(0.0, 0.5, r0);
  }

  float r = length(uv);
  vec2 pd = uv / max(r, 1.0);
  float z = sqrt(max(1.0 - dot(pd, pd), 0.0));
  vec3 n = vec3(pd, z);

  vec2 p0 = (pd - n.xy * uRefract) * uScaleN;
  vec2 p1 = p0 + uFlow * flowField(p0);
  vec2 p2 = p1 + uTurb * flowField(p1 * 1.7 + 5.2);
  float noise = mix(0.5, fbm(p2 + 3.7), 1.35);
  float t = noise + uShift;

  float fres3 = pow(1.0 - n.z, 3.0);
  vec3 lab = iridesce(paletteLab(t), fres3);
  vec3 base;
  if (uAberr > 0.001) {
    float d = uAberr * 0.05 * r * r;
    base = vec3(oklabToLinear(iridesce(paletteLab(t - d), fres3)).r,
                oklabToLinear(lab).g,
                oklabToLinear(iridesce(paletteLab(t + d), fres3)).b);
  } else {
    base = oklabToLinear(lab);
  }
  base = max(base, 0.0);

  vec3 L = normalize(uLight);
  float diffD = clamp(dot(n, L), 0.0, 1.0);
  vec3 col = mix(base, vec3(diffD), uShading);
  vec2 op = pd + L.xy * 0.45;
  col += uInner * exp(-dot(op, op) * 2.2) * base;

  float fres = pow(1.0 - n.z, 8.0) * uRim;
  vec3 half_ = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, half_), 0.0), 24.3) * uSpec;
  col += fres + spec;

  vec3 lit = linearToSrgb(col);
  vec3 flat_ = linearToSrgb(base);
  float w = max(uSoft, 1.5 * fwidth(r));
  float body = 1.0 - smoothstep(1.0 - w, 1.0, r);
  float glowF = uGlow * exp(-max(r - 1.0, 0.0) * 20.0);
  glowF *= 1.0 - smoothstep(0.45, 1.0, (r - 1.0) / (RMAX - 1.0));
  float a = clamp(body + glowF * (1.0 - body), 0.0, 1.0);
  vec3 outCol = mix(flat_, lit, body);

  int frame = int(uPhase / TAU * 24.0);
  float gn = rand3(ivec3(ivec2(gl_FragCoord.xy), frame)) - 0.5;
  outCol += gn * (uGrain * 0.1 + 1.0 / 255.0);

  outCol = clamp(outCol, 0.0, 1.0);
  fragColor = vec4(outCol * a, a);
}`;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:100%;height:100%;display:block;";
  container.appendChild(canvas);

  let context: WebGL2RenderingContext | null = null;
  try {
    context = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch {
    context = null;
  }

  if (!context) {
    canvas.remove();
    const fallback = document.createElement("div");
    fallback.style.cssText = `width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 32%, ${cfg.colors.join(", ")});`;
    container.appendChild(fallback);
    return { destroy: () => fallback.remove() };
  }

  const gl = context;

  const hexToRgb = (hex: string) => {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/(.)/g, "$1$1");
    const v = Number.parseInt(h, 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  };

  const srgbToOklab = (hex: string) => {
    const c = hexToRgb(hex).map((u) => (u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4)));
    const l = 0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2];
    const m = 0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2];
    const s = 0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2];
    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);
    return [
      0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
      1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
      0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    ];
  };

  let program: WebGLProgram | null = null;
  const loc: Record<string, WebGLUniformLocation | null> = {};
  const vals: Record<string, number | number[] | Float32Array> = {};

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Orb shader could not be created.");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`Orb shader compile failed: ${log}`);
    }
    return shader;
  };

  const pushUniforms = () => {
    if (!program) return;
    gl.useProgram(program);
    Object.entries(vals).forEach(([key, value]) => {
      const location = loc[key];
      if (!location) return;
      if (typeof value === "number") gl.uniform1f(location, value);
      else if (value.length === 2) gl.uniform2f(location, value[0], value[1]);
      else if (value.length === 3) gl.uniform3f(location, value[0], value[1], value[2]);
      else gl.uniform3fv(location, value);
    });
  };

  const buildProgram = () => {
    const vertex = compile(gl.VERTEX_SHADER, vert);
    const fragment = compile(gl.FRAGMENT_SHADER, frag);
    const next = gl.createProgram();
    if (!next) throw new Error("Orb program could not be created.");
    gl.attachShader(next, vertex);
    gl.attachShader(next, fragment);
    gl.linkProgram(next);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(next, gl.LINK_STATUS)) throw new Error(`Orb program link failed: ${gl.getProgramInfoLog(next)}`);
    program = next;
    const count = gl.getProgramParameter(next, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i += 1) {
      const active = gl.getActiveUniform(next, i);
      if (active) loc[active.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(next, active.name);
    }
    gl.useProgram(next);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  };

  const resize = (entry?: ResizeObserverEntry) => {
    let width: number;
    let height: number;
    const box = entry?.devicePixelContentBoxSize;
    if (box?.length) {
      width = box[0].inlineSize;
      height = box[0].blockSize;
    } else {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.round((container.clientWidth || 1) * dpr);
      height = Math.round((container.clientHeight || 1) * dpr);
    }
    width = Math.max(1, width);
    height = Math.max(1, height);
    if (canvas.width === width && canvas.height === height) return false;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    vals.uRes = [width, height];
    pushUniforms();
    return true;
  };

  const render = () => {
    if (!program) return;
    gl.useProgram(program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const update = () => {
    const cols = cfg.colors.slice(0, 4);
    while (cols.length < 4) cols.push(cols[cols.length - 1]);
    const lab = new Float32Array(12);
    cols.forEach((color, index) => {
      const value = srgbToOklab(color);
      lab[index * 3] = value[0];
      lab[index * 3 + 1] = value[1];
      lab[index * 3 + 2] = value[2];
    });

    vals.uLab = lab;
    vals.uCount = Math.max(2, Math.min(cfg.colors.length, 4));
    vals.uScaleN = 1.45 / Math.max(cfg.blobScale, 0.05);
    vals.uFlow = cfg.flow;
    vals.uTurb = cfg.turbulence;
    vals.uWobble = cfg.wobble;
    vals.uIrid = cfg.iridescence;
    vals.uShift = cfg.shift;
    vals.uBalance = Math.pow(5, (0.5 - cfg.balance) * 2);
    vals.uChroma = cfg.chroma;
    vals.uContrast = cfg.contrast;
    vals.uSoft = cfg.softness;
    vals.uGlow = cfg.glow;
    vals.uShading = cfg.shading;
    vals.uSpec = cfg.specular;
    vals.uRim = cfg.rim;
    vals.uRefract = cfg.refraction;
    vals.uInner = cfg.inner;
    vals.uAberr = cfg.aberration;
    vals.uGrain = cfg.grain;
    vals.uLight = [cfg.lightX, cfg.lightY, 0.65];
    pushUniforms();
  };

  let phase = 0;
  let pending = 0;
  let last = 0;
  let raf = 0;
  let running = false;
  let onScreen = true;
  let reduced = false;
  const cap = 1000 / 60;

  const stop = () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(now - last, 100) : 16.7;
    last = now;
    pending += dt;
    if (pending < cap - dt * 0.5) return;
    phase = (phase + pending / 1000 / cfg.duration) % 1;
    pending = 0;
    vals.uPhase = phase * TAU;
    gl.useProgram(program);
    gl.uniform1f(loc.uPhase, vals.uPhase);
    render();
  };

  const start = () => {
    if (running || reduced || !onScreen || !program) return;
    running = true;
    last = 0;
    pending = 0;
    raf = requestAnimationFrame(frame);
  };

  vals.uPhase = 0;
  buildProgram();
  resize();
  update();

  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const applyMotionPreference = () => {
    reduced = !!mq?.matches;
    if (reduced) {
      stop();
      phase = 0;
      vals.uPhase = 0;
      pushUniforms();
      render();
      return;
    }
    start();
  };
  mq?.addEventListener("change", applyMotionPreference);

  const ro = window.ResizeObserver
    ? new ResizeObserver((entries) => {
        if (resize(entries[0]) && !running) render();
      })
    : null;
  ro?.observe(container);

  const io = window.IntersectionObserver
    ? new IntersectionObserver(
        (entries) => {
          onScreen = entries[entries.length - 1].isIntersecting;
          if (onScreen) start();
          else stop();
        },
        { rootMargin: "120px" },
      )
    : null;
  io?.observe(container);

  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
    program = null;
  };
  const onRestored = () => {
    buildProgram();
    resize();
    update();
    applyMotionPreference();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  applyMotionPreference();

  return {
    destroy: () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
      mq?.removeEventListener("change", applyMotionPreference);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (program) gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
};

onMounted(() => {
  if (!root.value) return;
  orb = createOrb(root.value, config);
  requestAnimationFrame(() => {
    isReady.value = true;
  });
});

onBeforeUnmount(() => {
  orb?.destroy();
  orb = null;
});
</script>

<template>
  <div ref="root" class="orb-logo block aspect-square" :class="{ 'is-ready': isReady }" aria-label="Arty" role="img"></div>
</template>

<style scoped>
.orb-logo {
  opacity: 0;
  transform: scale(0.94);
  transition:
    opacity 520ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, transform;
}

.orb-logo.is-ready {
  opacity: 1;
  transform: scale(1);
}

@media (prefers-reduced-motion: reduce) {
  .orb-logo {
    transform: none;
    transition: opacity 180ms ease;
  }
}
</style>
