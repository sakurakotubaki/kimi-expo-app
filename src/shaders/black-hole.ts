import { Skia } from '@shopify/react-native-skia';

export const BLACK_HOLE_THEMES = {
  Gargantua: {
    colA: [1.0, 0.97, 0.86],
    colB: [1.0, 0.58, 0.22],
    colC: [0.48, 0.14, 0.04],
  },
  Ice: {
    colA: [0.9, 0.97, 1.0],
    colB: [0.32, 0.64, 1.0],
    colC: [0.06, 0.13, 0.42],
  },
  Violet: {
    colA: [1.0, 0.9, 1.0],
    colB: [0.7, 0.38, 1.0],
    colC: [0.24, 0.07, 0.46],
  },
} as const;

export type BlackHoleThemeName = keyof typeof BLACK_HOLE_THEMES;

export function themeToPalette(name: BlackHoleThemeName): number[] {
  const theme = BLACK_HOLE_THEMES[name];
  return [...theme.colA, ...theme.colB, ...theme.colC];
}

// Thin-lens approximation of gravitational light bending:
// - near-side accretion disk is traced in front of the shadow (z < 0)
// - far-side disk + halo over the top come from a single 1/r deflection kick at z = 0
// - background stars are sampled from the bent direction, so they lens for free
const BLACK_HOLE_SKSL = `
uniform float2 u_resolution;
uniform float u_time;
uniform float u_spin;
uniform float u_tilt;
uniform float u_doppler;
uniform float3 u_colA;
uniform float3 u_colB;
uniform float3 u_colC;

const float RS = 0.165;   // event horizon shadow radius
const float RING = 0.178; // photon ring radius
const float LENS = 0.115; // gravitational lensing strength
const float RIN = 0.21;   // accretion disk inner radius
const float ROUT = 0.72;  // accretion disk outer radius
const float FOCAL = 2.0;
const float ZOOM = 1.55;

float hash21(float2 p) {
  p = fract(p * float2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + float2(1.0, 0.0));
  float c = hash21(i + float2(0.0, 1.0));
  float d = hash21(i + float2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(float2 p) {
  float v = 0.0;
  float amp = 0.6;
  for (int i = 0; i < 3; i++) {
    v += amp * vnoise(p);
    p = p * 2.17 + float2(31.4, 17.3);
    amp *= 0.5;
  }
  return v;
}

float starLayer(float2 s, float scale, float thresh, float t, float seed) {
  float2 g = s * scale;
  float2 id = floor(g);
  float2 f = fract(g);
  float h = hash21(id + seed);
  if (h < thresh) {
    return 0.0;
  }
  float2 sp = float2(hash21(id + seed + 3.1), hash21(id + seed + 5.7));
  float d = length(f - sp);
  float tw = 0.55 + 0.45 * sin(t * (0.8 + 2.6 * hash21(id + seed + 9.3)) + h * 40.0);
  float b = (h - thresh) / (1.0 - thresh);
  return b * tw * exp(-d * d * 22.0);
}

// origin -> disk plane (through world origin, normal n) intersection, then
// shade the hit point. front=true keeps only hits in front of the lens plane.
float3 diskBranch(float3 origin, float3 dir, float3 n, bool front,
                  float t, float spin, float dop,
                  float3 colA, float3 colB, float3 colC) {
  float denom = dot(dir, n);
  if (abs(denom) < 0.0001) {
    return float3(0.0);
  }
  float th = -dot(origin, n) / denom;
  if (th <= 0.0) {
    return float3(0.0);
  }
  float3 h = origin + dir * th;
  if (front && h.z >= 0.0) {
    return float3(0.0);
  }
  if (!front && h.z <= 0.0) {
    return float3(0.0);
  }
  float3 e2 = normalize(cross(n, float3(1.0, 0.0, 0.0)));
  float2 dh = float2(h.x, dot(h, e2));
  float rho = length(dh);
  if (rho < RIN - 0.06 || rho > ROUT + 0.12) {
    return float3(0.0);
  }
  float phi = atan(dh.y, dh.x);
  // differential (Keplerian) rotation winds the streaks up
  float omega = 0.85 / pow(rho, 1.5);
  float ang = phi + t * spin * omega;
  float streak = fbm(float2(ang * 2.2 + rho * 7.0, rho * 24.0));
  float fine = fbm(float2(ang * 5.3 - rho * 11.0 + 13.1, rho * 46.0));
  float density = clamp(0.42 + 0.85 * streak + 0.4 * fine - 0.28, 0.0, 1.7);
  float prof = smoothstep(RIN, RIN + 0.07, rho) * (1.0 - smoothstep(ROUT - 0.28, ROUT, rho));
  float tr = clamp((rho - RIN) / (ROUT - RIN), 0.0, 1.0);
  float3 col = mix(colA, colB, smoothstep(0.0, 0.5, tr));
  col = mix(col, colC, smoothstep(0.45, 1.0, tr));
  float bright = pow(RIN / max(rho, RIN), 1.9) * 1.5;
  // doppler beaming: the side moving toward the camera is brighter and bluer
  float3 vel = float3(sin(phi), 0.0, 0.0) - e2 * cos(phi);
  float dshift = dot(vel, float3(0.0, 0.0, -1.0));
  float beam = mix(1.0, pow(clamp(1.0 + 1.15 * dshift, 0.12, 2.8), 2.2), dop);
  float3 tint = mix(float3(1.0),
                    mix(float3(1.06, 0.72, 0.5), float3(0.7, 0.85, 1.28),
                        clamp(dshift * 0.5 + 0.5, 0.0, 1.0)),
                    dop);
  return col * (bright * prof * density * beam) * tint;
}

half4 main(float2 xy) {
  float2 res = u_resolution;
  float mn = min(res.x, res.y);
  float2 uv = (xy - 0.5 * res) / mn * ZOOM;
  float r = length(uv);
  float t = u_time;
  float vig = 1.0 - 0.4 * dot(xy / res - 0.5, xy / res - 0.5);

  float T = mix(0.17, 1.15, u_tilt);
  float3 n = normalize(float3(0.0, cos(T), -sin(T)));
  float3 dir0 = normalize(float3(uv.x, uv.y, FOCAL));
  float3 cam = float3(0.0, 0.0, -FOCAL);

  // near side of the disk passes in front of the shadow
  float3 col = diskBranch(cam, dir0, n, true, t, u_spin, u_doppler, u_colA, u_colB, u_colC);

  if (r < RS) {
    col = float3(1.0) - exp(-col * vig * 1.15);
    return half4(col.x, col.y, col.z, 1.0);
  }

  // thin-lens gravitational kick toward the center at z = 0
  float2 hat = uv / r;
  float bend = LENS / r;
  float3 dir = normalize(dir0 - float3(hat.x * bend, hat.y * bend, 0.0));

  // lensed starfield with a faint galactic band
  float2 sky = dir.xy / max(dir.z, 0.25) * 1.7;
  float star = starLayer(sky, 16.0, 0.93, t, 0.0)
             + 0.55 * starLayer(sky, 34.0, 0.955, t, 7.31);
  float band = exp(-pow((sky.y + 0.22 + 0.16 * sin(sky.x * 0.7)) * 1.35, 2.0));
  float neb = fbm(sky * 2.6 + 3.7);
  col += float3(0.008, 0.010, 0.018)
       + float3(0.045, 0.055, 0.095) * band * (0.3 + 0.7 * neb)
       + float3(1.0, 0.98, 0.92) * star * 0.9;

  // far side of the disk: direct image + halo lensed over the shadow
  col += diskBranch(float3(uv.x, uv.y, 0.0), dir, n, false, t, u_spin, u_doppler, u_colA, u_colB, u_colC);

  // photon ring hugging the shadow edge
  float dr = r - RING;
  float ring = exp(-dr * dr / (0.0048 * 0.0048)) * 2.8;
  float glow = exp(-abs(dr) / 0.04) * 0.32;
  col += normalize(u_colA * 1.4 + u_colB * 0.6 + float3(0.25)) * (ring + glow);

  col *= vig;
  col = float3(1.0) - exp(-col * 1.15);
  return half4(col.x, col.y, col.z, 1.0);
}
`;

export const blackHoleEffect = Skia.RuntimeEffect.Make(BLACK_HOLE_SKSL);
