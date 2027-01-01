// Core Three.js renderer, physically-inspired atmospheric sky with volumetric FBM clouds,
// rich sky-baked PMREM IBL, high-res 4096 shadow map, and refined archviz post-processing
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const TIME_PRESETS = {
  day: {
    label: 'Day',
    sunColor: 0xfff3de,
    sunIntensity: 3.2,
    sunPos: [30, 32, 22],
    hemiSky: 0x9ec5ef,
    hemiGround: 0x6a6152,
    hemiIntensity: 0.72,
    ambientIntensity: 0.14,
    fogColor: 0xd3e0ea,
    fogDensity: 0.0052,
    exposure: 1.0,
    skyTop: 0x265fa8,
    skyMid: 0x76aad8,
    skyHorizon: 0xdde7f0,
    cloudColor: 0xffffff,
    cloudShadow: 0xaabed2,
    cloudDensity: 0.42,
    groundBounce: 0x5c584c,
    interiorMult: 0.48,
    bloomStrength: 0.08,
    bloomThreshold: 0.96,
  },
  golden: {
    label: 'Golden Hour',
    sunColor: 0xffa85a,
    sunIntensity: 3.1,
    sunPos: [42, 11.5, 16],
    hemiSky: 0xe6a882,
    hemiGround: 0x453528,
    hemiIntensity: 0.56,
    ambientIntensity: 0.11,
    fogColor: 0xdfb18c,
    fogDensity: 0.0068,
    exposure: 1.04,
    skyTop: 0x29416e,
    skyMid: 0xb9765f,
    skyHorizon: 0xffcaa0,
    cloudColor: 0xffe4c4,
    cloudShadow: 0x7a5c5c,
    cloudDensity: 0.5,
    groundBounce: 0x3b2f24,
    interiorMult: 1.25,
    bloomStrength: 0.14,
    bloomThreshold: 0.92,
  },
  dusk: {
    label: 'Dusk',
    sunColor: 0x6f94d6,
    sunIntensity: 0.62,
    sunPos: [-22, 18, -16],
    hemiSky: 0x263a64,
    hemiGround: 0x151922,
    hemiIntensity: 0.38,
    ambientIntensity: 0.1,
    fogColor: 0x141d2e,
    fogDensity: 0.0085,
    exposure: 1.12,
    skyTop: 0x081022,
    skyMid: 0x192848,
    skyHorizon: 0x46526d,
    cloudColor: 0x4e5c78,
    cloudShadow: 0x182236,
    cloudDensity: 0.36,
    groundBounce: 0x12151a,
    interiorMult: 2.1,
    bloomStrength: 0.24,
    bloomThreshold: 0.85,
  },
};

const SKY_VERT = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 topColor;
  uniform vec3 midColor;
  uniform vec3 horizonColor;
  uniform vec3 cloudColor;
  uniform vec3 cloudShadow;
  uniform vec3 sunDir;
  uniform vec3 sunColor;
  uniform vec3 groundBounce;
  uniform float cloudDensity;
  uniform float time;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = dir.y;

    // Sky atmospheric gradient (Rayleigh-inspired)
    float t1 = smoothstep(-0.04, 0.24, h);
    float t2 = smoothstep(0.18, 0.88, h);
    vec3 sky = mix(horizonColor, midColor, t1);
    sky = mix(sky, topColor, t2);

    // Subtle aerial haze near horizon
    float horizonGlow = exp(-max(h, 0.0) * 6.5);
    sky = mix(sky, horizonColor * 1.04, horizonGlow * 0.45);

    // Sun Mie scattering & disc
    float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
    float mie = pow(sunDot, 12.0) * 0.28 + pow(sunDot, 96.0) * 0.35;
    float sunDisc = smoothstep(0.9991, 0.99965, sunDot) * 4.5;
    sky += sunColor * (mie + sunDisc) * smoothstep(-0.06, 0.04, h);

    // Soft layered cumulus clouds on sky plane
    if (h > 0.015) {
      vec2 uv = dir.xz / (h + 0.14);
      vec2 drift = vec2(time * 0.008, time * 0.003);
      float c1 = fbm(uv * 1.45 + drift);
      float c2 = fbm(uv * 3.1 - drift * 0.6);
      float cloud = smoothstep(1.0 - cloudDensity - 0.12, 1.0 - cloudDensity + 0.26, c1 * 0.78 + c2 * 0.3);
      // Fade clouds smoothly toward horizon
      cloud *= smoothstep(0.015, 0.18, h);

      // Sun-side cloud lighting
      float sunOffset = fbm((uv + normalize(sunDir).xz * 0.08) * 1.45 + drift);
      float lit = clamp((c1 - sunOffset) * 2.2 + 0.62 + pow(sunDot, 4.0) * 0.35, 0.0, 1.0);
      vec3 cCol = mix(cloudShadow, cloudColor + sunColor * pow(sunDot, 6.0) * 0.25, lit);
      sky = mix(sky, cCol, cloud * 0.82);
    }

    // Ground bounce hemisphere below horizon (essential for realistic glass/metal reflections!)
    if (h < 0.0) {
      float gT = smoothstep(0.0, -0.35, h);
      sky = mix(horizonColor * 0.72, groundBounce, gT);
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSceneContext(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = TIME_PRESETS.day.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(TIME_PRESETS.day.fogColor, TIME_PRESETS.day.fogDensity);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    260
  );

  // Atmospheric Sky Dome with volumetric clouds & sun disc
  const skyUniforms = {
    topColor: { value: new THREE.Color(TIME_PRESETS.day.skyTop) },
    midColor: { value: new THREE.Color(TIME_PRESETS.day.skyMid) },
    horizonColor: { value: new THREE.Color(TIME_PRESETS.day.skyHorizon) },
    cloudColor: { value: new THREE.Color(TIME_PRESETS.day.cloudColor) },
    cloudShadow: { value: new THREE.Color(TIME_PRESETS.day.cloudShadow) },
    groundBounce: { value: new THREE.Color(TIME_PRESETS.day.groundBounce) },
    sunDir: { value: new THREE.Vector3(...TIME_PRESETS.day.sunPos).normalize() },
    sunColor: { value: new THREE.Color(TIME_PRESETS.day.sunColor) },
    cloudDensity: { value: TIME_PRESETS.day.cloudDensity },
    time: { value: 0.0 },
  };
  const skyGeo = new THREE.SphereGeometry(180, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // Directional Sun with high-res 4096×4096 PCFSoftShadowMap
  const sun = new THREE.DirectionalLight(TIME_PRESETS.day.sunColor, TIME_PRESETS.day.sunIntensity);
  sun.position.set(...TIME_PRESETS.day.sunPos);
  sun.target.position.set(0, 1.5, -17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 115;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -34;
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.024;
  sun.shadow.radius = 2.2;
  scene.add(sun);
  scene.add(sun.target);

  // Subtle cool sky fill opposite the sun for crisp architectural shadow depth
  const fillLight = new THREE.DirectionalLight(0x9bc0ea, 0.38);
  fillLight.position.set(-24, 18, -22);
  scene.add(fillLight);

  const hemi = new THREE.HemisphereLight(
    TIME_PRESETS.day.hemiSky,
    TIME_PRESETS.day.hemiGround,
    TIME_PRESETS.day.hemiIntensity
  );
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0xffffff, TIME_PRESETS.day.ambientIntensity);
  scene.add(ambient);

  // Bake high-fidelity PMREM Environment Map from the full cloud + sun + ground sky dome
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = null;
  function bakeEnvironment() {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: skyUniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      })
    ));
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.05;
  }
  bakeEnvironment();

  // Post-processing (EffectComposer + subtle archviz UnrealBloomPass + OutputPass)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    TIME_PRESETS.day.bloomStrength,
    0.35,
    TIME_PRESETS.day.bloomThreshold
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Registry of interior/accent lights scaled by time of day
  const managedLights = [];
  function registerLight(light, baseIntensity) {
    light.intensity = baseIntensity * TIME_PRESETS.day.interiorMult;
    managedLights.push({ light, baseIntensity });
    return light;
  }

  let currentTimeKey = 'day';
  let bloomEnabled = true;

  function applyTimePreset(key) {
    const p = TIME_PRESETS[key] || TIME_PRESETS.day;
    currentTimeKey = key;
    sun.color.setHex(p.sunColor);
    sun.intensity = p.sunIntensity;
    sun.position.set(...p.sunPos);
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemiIntensity;
    ambient.intensity = p.ambientIntensity;
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity;
    renderer.toneMappingExposure = p.exposure;
    skyUniforms.topColor.value.setHex(p.skyTop);
    skyUniforms.midColor.value.setHex(p.skyMid);
    skyUniforms.horizonColor.value.setHex(p.skyHorizon);
    skyUniforms.cloudColor.value.setHex(p.cloudColor);
    skyUniforms.cloudShadow.value.setHex(p.cloudShadow);
    skyUniforms.groundBounce.value.setHex(p.groundBounce);
    skyUniforms.sunColor.value.setHex(p.sunColor);
    skyUniforms.sunDir.value.set(...p.sunPos).normalize();
    skyUniforms.cloudDensity.value = p.cloudDensity;
    bloomPass.strength = p.bloomStrength;
    bloomPass.threshold = p.bloomThreshold;
    scene.environmentIntensity = key === 'dusk' ? 0.55 : key === 'golden' ? 0.95 : 1.05;
    for (const item of managedLights) {
      item.light.intensity = item.baseIntensity * p.interiorMult;
    }
    bakeEnvironment();
    return p.label;
  }

  function cycleTimeOfDay() {
    const order = ['day', 'golden', 'dusk'];
    const next = order[(order.indexOf(currentTimeKey) + 1) % order.length];
    return { key: next, label: applyTimePreset(next) };
  }

  function setBloom(enabled) {
    bloomEnabled = enabled;
  }

  function renderFrame(elapsedTime) {
    if (typeof elapsedTime === 'number') {
      skyUniforms.time.value = elapsedTime;
    }
    if (bloomEnabled) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  }

  return {
    renderer,
    scene,
    camera,
    sun,
    hemi,
    registerLight,
    applyTimePreset,
    cycleTimeOfDay,
    setBloom,
    renderFrame,
    resize,
  };
}
