// One shared look for the Sun, other stars and Earth across the lesson apps (Colin, 2026-12-24),
// so the same object is drawn the same way from tab to tab.
// Pass in the page's THREE so every module shares one copy of three.js.

const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.55 * n3(p) + 0.3 * n3(p * 2.1 + 7.0) + 0.15 * n3(p * 4.3 + 19.0); }
`;
const VERT = "varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }";

// A star's surface: grainy (granulation), brighter in the middle and darker toward the edge.
// tint = the star's color; set material.uniforms.tint.value to change it.
export function starMaterial(THREE, tint){
  return new THREE.ShaderMaterial({
    uniforms: {tint: {value: new THREE.Color(tint || "#FFD66B")}},
    vertexShader: VERT,
    fragmentShader: "uniform vec3 tint; varying vec3 vP; varying vec3 vN; varying vec3 vV;" + NOISE +
      "void main(){ float mu = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); float g = fbm(vP * 9.0); float cell = smoothstep(0.25, 0.75, g);" +
      " vec3 c = tint * (0.78 + 0.34 * cell); c = mix(c, vec3(1.0, 0.97, 0.88), 0.22 * cell * mu); c *= 0.52 + 0.5 * pow(mu, 0.5); gl_FragColor = vec4(c, 1.0); }"});
}

// Earth: blue ocean, green and tan land, a little cloud, lit from one side so a day side and a night side show.
// material.uniforms.sunDir.value = direction from Earth toward the Sun, in view space (default: upper left, toward the viewer).
export function earthMaterial(THREE){
  return new THREE.ShaderMaterial({
    uniforms: {sunDir: {value: new THREE.Vector3(-0.5, 0.45, 0.75).normalize()}},
    vertexShader: VERT,
    fragmentShader: "uniform vec3 sunDir; varying vec3 vP; varying vec3 vN; varying vec3 vV;" + NOISE +
      "void main(){ float land = smoothstep(0.5, 0.56, fbm(vP * 2.6 + 3.0)); vec3 sea = vec3(0.12, 0.38, 0.72); vec3 ground = mix(vec3(0.24, 0.52, 0.27), vec3(0.62, 0.55, 0.36), n3(vP * 6.0));" +
      " vec3 c = mix(sea, ground, land); c = mix(c, vec3(0.95), smoothstep(0.82, 1.0, abs(vP.y)));   /* polar ice */" +
      " float cl = smoothstep(0.58, 0.75, fbm(vP * 4.2 + 31.0)); c = mix(c, vec3(1.0), 0.55 * cl);" +
      " float d = dot(normalize(vN), normalize(sunDir)); float lit = smoothstep(-0.12, 0.3, d); c *= 0.16 + 0.95 * lit; gl_FragColor = vec4(c, 1.0); }"});
}
