// shader code shared by everything that is lit.
export const HEAD = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;`;

export const LIGHT_UNIFORMS = `
uniform vec3 uSunDir, uSunCol, uGroundCol, uFogCol, uCam, uSh[4];
uniform vec4 uFog;                 // density, height falloff, base height, max
uniform sampler2D uSky;            // blurred sky, for reflections and haze
uniform float uSkyGain, uSkyYaw, uTime;
uniform sampler2DShadow uShadow;   // three cascades packed in one sheet
uniform mat4 uShadowM[3];
uniform vec4 uShadowS;             // texel size, bias scale, far edge, strength
uniform sampler2D uCrowd; uniform vec4 uCrowdK; uniform sampler2D uHill; uniform float uHillK; // shade thrown by distant hills, and the width it covers
uniform sampler2D uCloud; uniform vec4 uCloudK; // drifting cloud shade: offset, scale, strength
uniform vec4 uFlare; // a flare that lights the field: where it hangs, and its height squared (0 = none)
uniform vec4 uFire[6]; // where fires burn and how strong, the first empty one ends the list
`;

export const LIGHT = `
const float PI = 3.14159265;
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gBias = 1., gSpec = 1.; // flat hard things need a wider gap to their own shadow, and grass hardly shines
float shadowTap(int c, vec3 s){ return texture(uShadow, vec3(s.xy * .5 + vec2(c == 1 ? .5 : 0., c == 2 ? .5 : 0.), s.z)); }
vec3 gAt = vec3(0.); // the point being lit, noted by sunShadow
float lamp(vec3 wp){ vec3 q = uFlare.xyz - wp; return uFlare.w > 0. ? min(uFlare.w / dot(q, q), 1.4) : 1.; }
// light from fires near by
vec3 fires(vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 6; i++) { if (uFire[i].w <= 0.) break; vec3 q = uFire[i].xyz - gAt; float d = dot(q, q); c += uFire[i].w * max(dot(n, q) / sqrt(d) * .75 + .25, 0.) / (d + 9. + uFire[i].w * .2); } return c * vec3(1., .47, .15); }
float sunShadow(vec3 wp, vec3 n, vec2 frag){ gAt = wp;
  float hill = texture(uHill, wp.xz * uHillK + .5).r * (1. - uCloudK.w * smoothstep(.47, .64, texture(uCloud, wp.xz * uCloudK.z + uCloudK.xy).r));
  hill *= lamp(wp);
  for (int c = 0; c < 3; c++) {
    vec4 q = uShadowM[c] * vec4(wp + n * (.02 + .05 * float(c * c)) * gBias, 1.); vec3 s = q.xyz * .5 + .5; vec2 e = abs(s.xy - .5);
    if (max(e.x, e.y) > .49 || s.z > 1.) continue;
    float a = hash12(frag) * 6.2832, r = uShadowS.x * (c == 0 ? 1.6 : c == 1 ? 1.25 : 1.); mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float v = 0.;
    v += shadowTap(c, vec3(s.xy + R * vec2(-.94, -.4) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(.95, -.77) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(-.09, .93) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(.34, .29) * r, s.z)); v += shadowTap(c, vec3(s.xy, s.z)); v *= .2;
    float edge = c == 2 ? smoothstep(.42, .49, max(e.x, e.y)) : 0.; return min(mix(1., mix(v, 1., edge), uShadowS.w), hill);
  }
  return hill;
}
float crowdAO(vec3 wp, float h){ vec2 q = (wp.xz - uCrowdK.xy) * uCrowdK.z + .5; if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return 1.; return 1. - texture(uCrowd, q).r * uCrowdK.w * (1. - smoothstep(.0, 1.75, h)); }
vec3 skyLight(vec3 n){ return max(uSh[0] + uSh[1] * n.y + uSh[2] * n.z + uSh[3] * n.x, vec3(0.)) + uGroundCol * (.5 - .5 * n.y); }
vec3 skyMap(vec3 d, float lod){ vec2 uv = vec2(atan(d.x, -d.z) / (2. * PI) + uSkyYaw, acos(clamp(d.y, -1., 1.)) / PI); return textureLod(uSky, uv, lod).rgb * uSkyGain; }
vec3 shade(vec3 alb, vec3 n, vec3 v, float rough, float metal, float ao, float sh){
  float nl = dot(n, uSunDir), nv = max(dot(n, v), 1e-3); vec3 h = normalize(v + uSunDir); float nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), l = max(nl, 0.);
  vec3 f0 = mix(vec3(.04 * gSpec), alb, metal), dif = alb * (1. - metal); float a = max(rough * rough, .01), d = nh * nh * (a * a - 1.) + 1., D = a * a / (PI * d * d), g = .5 / max(mix(2. * l * nv, l + nv, a), 1e-4); vec3 F = f0 + (1. - f0) * pow(1. - vh, 5.) * gSpec;
  vec3 c = (dif + min(D * g, 40.) * F * PI) * l * sh * uSunCol * mix(1., ao, .35);
  c += (skyLight(n) + fires(n)) * dif * ao; vec3 r = reflect(-v, n); vec3 Fa = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.); float so = clamp(pow(nv + ao, rough * 4. + .3) - 1. + ao, 0., 1.);
  c += (rough > .9 ? skyLight(r) : mix(skyMap(normalize(mix(r, n, rough * rough)), rough * 5.), skyLight(r), rough * rough)) * Fa * so * mix(.55, 1., sh); return c;
}
vec3 fogged(vec3 c, vec3 wp){
  vec3 d = wp - uCam; float L = length(d); d /= max(L, 1e-3); L = max(L - 45., 0.); float hb = max(abs(d.y), 1e-3) * sign(d.y + 1e-6); float t = uFog.x * exp(-uFog.y * max(uCam.y - uFog.z, 0.)) * (1. - exp(-uFog.y * L * hb)) / (uFog.y * hb); float f = (1. - exp(-max(t, 0.))) * uFog.w; if (f < .004) return c;
  float s = pow(max(dot(d, uSunDir), 0.), 8.); vec3 fc = min(mix(uFogCol, skyMap(normalize(vec3(d.x, max(d.y, 0.) + .06, d.z)), 5.), .6), vec3(1.05)) + uSunCol * s * .04; return mix(c, fc, f);
}
`;

// heights of the detailed field and the land around it
export const GROUND = `
uniform sampler2D uH, uHF; uniform vec4 uHS; // field span, samples; far span, samples
float hs(sampler2D t, vec2 p, float span, float n){ vec2 f = clamp((p / span + .5) * (n - 1.), vec2(0.), vec2(n - 1.001)); ivec2 i = ivec2(f); f -= vec2(i); vec4 h = vec4(texelFetch(t, i, 0).r, texelFetch(t, i + ivec2(1, 0), 0).r, texelFetch(t, i + ivec2(0, 1), 0).r, texelFetch(t, i + ivec2(1, 1), 0).r); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float groundH(vec2 p){ return max(abs(p.x), abs(p.y)) < uHS.x * .4985 ? hs(uH, p, uHS.x, uHS.y) : hs(uHF, p, uHS.z, uHS.w); }
`;
export const NOISE = `
float vh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
uniform sampler2D uNoise; // each texel holds the random values at the four corners of its cell
float vnoise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 q = texelFetch(uNoise, ivec2(i) & 255, 0); return mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y); }
vec3 vnd(vec2 p){ vec2 i = floor(p), f = p - i, u = f * f * (3. - 2. * f), d = 6. * f * (1. - f); vec4 q = texelFetch(uNoise, ivec2(i) & 255, 0); float a = q.x, b = q.y, c = q.z, e = q.w; return vec3(mix(mix(a, b, u.x), mix(c, e, u.x), u.y), d.x * mix(b - a, e - c, u.y), d.y * mix(c - a, e - b, u.x)); } // value and slope
`;
