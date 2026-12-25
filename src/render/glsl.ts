// shader code shared by everything that is lit.
export const HEAD = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;`;

export const LIGHT_UNIFORMS = `
uniform vec3 uSunDir, uSunCol, uSkyCol, uGroundCol, uFogCol, uFogSun, uCam;
uniform vec4 uFog;                 // density, height falloff, base height, max
uniform sampler2D uSky;            // blurred equirect sky for reflections
uniform float uSkyGain, uTime;
uniform sampler2DShadow uShadow;      // three cascades packed in one sheet
uniform mat4 uShadowM[3];
uniform vec4 uShadowS;             // texel size, bias scale, far edge, strength
`;

export const LIGHT = `
const float PI = 3.14159265;
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float shadowTap(int c, vec3 s){ return texture(uShadow, vec3(s.xy * .5 + vec2(c == 1 ? .5 : 0., c == 2 ? .5 : 0.), s.z)); }
float sunShadow(vec3 wp, vec3 n, vec2 frag){
  for (int c = 0; c < 3; c++) {
    vec4 q = uShadowM[c] * vec4(wp + n * (.02 + .05 * float(c * c)), 1.); vec3 s = q.xyz * .5 + .5; vec2 e = abs(s.xy - .5);
    if (max(e.x, e.y) > .49 || s.z > 1.) continue;
    float a = hash12(frag) * 6.2832, r = uShadowS.x * (c == 0 ? 1.6 : c == 1 ? 1.25 : 1.); mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float v = 0.;
    v += shadowTap(c, vec3(s.xy + R * vec2(-.94, -.4) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(.95, -.77) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(-.09, .93) * r, s.z)); v += shadowTap(c, vec3(s.xy + R * vec2(.34, .29) * r, s.z)); v += shadowTap(c, vec3(s.xy, s.z)); v *= .2;
    float edge = c == 2 ? smoothstep(.42, .49, max(e.x, e.y)) : 0.; return mix(1., mix(v, 1., edge), uShadowS.w);
  }
  return 1.;
}
vec3 skyLight(vec3 n){ float u = n.y * .5 + .5; return mix(uGroundCol, uSkyCol, u * u * (3. - 2. * u)); }
vec3 skyMap(vec3 d, float lod){ vec2 uv = vec2(atan(d.x, -d.z) / (2. * PI) + .5, acos(clamp(d.y, -1., 1.)) / PI); return textureLod(uSky, uv, lod).rgb * uSkyGain; }
vec3 shade(vec3 alb, vec3 n, vec3 v, float rough, float metal, float ao, float sh){
  float nl = dot(n, uSunDir), nv = max(dot(n, v), 1e-3); vec3 h = normalize(v + uSunDir); float nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), l = max(nl, 0.);
  vec3 f0 = mix(vec3(.04), alb, metal), dif = alb * (1. - metal); float a = max(rough * rough, .01), d = nh * nh * (a * a - 1.) + 1., D = a * a / (PI * d * d), g = .5 / max(mix(2. * l * nv, l + nv, a), 1e-4); vec3 F = f0 + (1. - f0) * pow(1. - vh, 5.);
  vec3 c = (dif / PI + min(D * g, 40.) * F) * l * sh * uSunCol * mix(1., ao, .35);
  c += skyLight(n) * dif * ao; vec3 r = reflect(-v, n); vec3 Fa = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.); float so = clamp(pow(nv + ao, rough * 4. + .3) - 1. + ao, 0., 1.);
  c += mix(skyMap(normalize(mix(r, n, rough * rough)), rough * 5.), skyLight(r), rough * rough) * Fa * so * mix(.55, 1., sh); return c;
}
vec3 fogged(vec3 c, vec3 wp){
  vec3 d = wp - uCam; float L = length(d); d /= max(L, 1e-3); float hb = max(abs(d.y), 1e-3) * sign(d.y + 1e-6); float t = uFog.x * exp(-uFog.y * max(uCam.y - uFog.z, 0.)) * (1. - exp(-uFog.y * L * hb)) / (uFog.y * hb); float f = (1. - exp(-max(t, 0.))) * uFog.w; float s = pow(max(dot(d, uSunDir), 0.), 8.); return mix(c, mix(uFogCol, uFogSun, s), f);
}
`;
