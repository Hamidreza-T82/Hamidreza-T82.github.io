/**
 * ============================================================================
 * MUSEUM-GRADE THREE.JS PBR STUDIO ENGINE (assets/js/scene3d.js)
 * ============================================================================
 * Self-contained local ES module importing strictly from ../vendor/three.module.js
 * (Zero external CDNs, ACESFilmicToneMapping, SRGBColorSpace, DPR <= 2).
 *
 * Visual & Material Engineering:
 *   - Dual Procedural HDR Studio Environments via THREE.PMREMGenerator:
 *       * Night Studio HDRI: Obsidian enclosure + white softbox + ruby/cryo-teal rim strips
 *       * Day Studio HDRI:   Alabaster dome + pure-white softboxes + HIGH-CONTRAST dark-slate
 *                            negative-fill reflector panels (#0F172A) for sculptural crystal edges
 *   - Real Physically Based Materials (THREE.MeshPhysicalMaterial):
 *       * Optical Glass (transmission: 0.92, ior: 1.48, thickness: 1.6, clearcoat: 1.0, iridescence: 0.65)
 *       * Frosted Crystal Facets + Brushed Bio-Titanium Satin Metals (metalness: 0.85, clearcoat: 0.6)
 *   - Live Cursor-Tracked 3D Studio PointLight gliding specular highlights across sculptures
 *   - 4 Scroll-Scrubbed Sculptural Acts:
 *       Act 0: Hero Sculptural DNA/RNA Crystal Helix (CatmullRom TubeGeometry + Instanced Capsules)
 *       Act 1: Exploded-View HIV-1 Lentiviral Capsid (20 detached beveled crystal facets + dual ssRNA + CAR-T rings)
 *       Act 2: Pathway-Aware 3D Multi-Omics Neural Manifold (6 optical hubs + curved fiber-optic tubes + pulses)
 *       Act 3: Serene Minimalist Editorial Glass Ring Backdrop
 * ============================================================================
 */
import * as THREE from "../vendor/three.module.js";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ----------------------------------------------------------------------------
   1. Dual Procedural HDR Studio Environment Maps (PMREMGenerator)
   ---------------------------------------------------------------------------- */
function createStudioEnvMap(renderer, isLight) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Studio enclosure dome
  const domeGeo = new THREE.BoxGeometry(28, 28, 28);
  const domeMat = new THREE.MeshBasicMaterial({
    color: isLight ? new THREE.Color(0xedf2f9).multiplyScalar(1.35) : new THREE.Color(0x040711),
    side: THREE.BackSide
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  function addPanel(w, h, pos, rot, colorHex, intensity) {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  }

  if (!isLight) {
    // NIGHT STUDIO HDRI: Obsidian box with crisp white softbox + ruby & cryo-teal strips
    addPanel(14, 5, [0, 11.5, 2], [Math.PI * 0.5, 0, 0], 0xffffff, 4.8);
    addPanel(10, 4, [-11, 2, -2], [0, Math.PI * 0.5, 0], 0xe54858, 4.4);
    addPanel(10, 4.5, [11, 1.5, 3], [0, -Math.PI * 0.5, 0], 0x22d3ee, 4.5);
    addPanel(12, 3.5, [2, -2, -11], [0, 0, 0], 0x14b8a6, 3.6);
    addPanel(16, 16, [0, -11.5, 0], [-Math.PI * 0.5, 0, 0], 0x1e3557, 1.2);
  } else {
    // DAY STUDIO HDRI: Bright alabaster dome + pure white softboxes + DARK NEGATIVE-FILL REFLECTORS
    // Dark slate negative-fill flags give clear glass & titanium razor-sharp Apple/Lusion contours!
    addPanel(15, 7, [0, 11.5, 1], [Math.PI * 0.5, 0, 0], 0xffffff, 3.8);
    addPanel(9, 4, [5, 8, 9], [Math.PI * 0.25, -Math.PI * 0.2, 0], 0xffffff, 3.4);

    // High-contrast dark-slate negative-fill studio flags (#0F172A)
    addPanel(9, 13, [-11.5, 0, 1], [0, Math.PI * 0.5, 0], 0x0b1220, 0.35);
    addPanel(8, 12, [11.5, -1, -2], [0, -Math.PI * 0.5, 0], 0x0f172a, 0.42);
    addPanel(14, 5, [0, -11.2, 2], [-Math.PI * 0.5, 0, 0], 0x1e293b, 0.55);

    // Subtle jewel crimson & sapphire studio accent strips for glass rim refraction
    addPanel(4.5, 9, [-9.5, 3, -8], [0, Math.PI * 0.3, 0], 0x9e2a2b, 2.2);
    addPanel(4.5, 9, [9.5, 2.5, 7], [0, -Math.PI * 0.72, 0], 0x1e3557, 2.4);
    addPanel(7, 3, [0, 4, -11.4], [0, 0, 0], 0x0f6b5e, 1.9);
  }

  const rt = pmrem.fromScene(envScene, 0.04);
  const envTexture = rt.texture;
  pmrem.dispose();
  domeGeo.dispose();
  domeMat.dispose();
  return envTexture;
}

/* ----------------------------------------------------------------------------
   2. Soft Radial Optical Bokeh Sprite Texture (Zero External Image Assets)
   ---------------------------------------------------------------------------- */
function createBokehTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
  g.addColorStop(0.75, "rgba(255,255,255,0.12)");
  g.addColorStop(1.0, "rgba(255,255,255,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ----------------------------------------------------------------------------
   3. Detached Beveled 3D Triangular Crystal Facet Geometry (Exploded Capsid)
   ---------------------------------------------------------------------------- */
function createDetachedCapsidFacets(radius, glassMat, edgeMat) {
  const ico = new THREE.IcosahedronGeometry(radius, 0);
  const posAttr = ico.attributes.position;
  const facets = [];

  for (let i = 0; i < posAttr.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(posAttr, i);
    const b = new THREE.Vector3().fromBufferAttribute(posAttr, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(posAttr, i + 2);

    const centroid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    const normal = centroid.clone().normalize();

    // Inset outer & inner vertices slightly to create crisp sculpted crystal bevels
    const aOut = a.clone().lerp(centroid, 0.07).addScaledVector(normal, 0.045);
    const bOut = b.clone().lerp(centroid, 0.07).addScaledVector(normal, 0.045);
    const cOut = c.clone().lerp(centroid, 0.07).addScaledVector(normal, 0.045);

    const aMid = a.clone().lerp(centroid, 0.025);
    const bMid = b.clone().lerp(centroid, 0.025);
    const cMid = c.clone().lerp(centroid, 0.025);

    const aIn = a.clone().lerp(centroid, 0.11).addScaledVector(normal, -0.055);
    const bIn = b.clone().lerp(centroid, 0.11).addScaledVector(normal, -0.055);
    const cIn = c.clone().lerp(centroid, 0.11).addScaledVector(normal, -0.055);

    // Recenter geometry around centroid so individual facet scaling/rotation stays clean
    const pts = [aOut, bOut, cOut, aMid, bMid, cMid, aIn, bIn, cIn].map((v) => v.sub(centroid));

    const verts = [];
    function tri(p1, p2, p3) {
      verts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    }

    // Front face & back face
    tri(pts[0], pts[1], pts[2]);
    tri(pts[6], pts[8], pts[7]);

    // Sculpted beveled edges (outer-to-mid + mid-to-inner)
    for (let e = 0; e < 3; e++) {
      const n = (e + 1) % 3;
      tri(pts[e], pts[3 + e], pts[3 + n]);
      tri(pts[e], pts[3 + n], pts[n]);
      tri(pts[3 + e], pts[6 + e], pts[6 + n]);
      tri(pts[3 + e], pts[6 + n], pts[3 + n]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();

    const holder = new THREE.Group();
    holder.position.copy(centroid);
    const plateMesh = new THREE.Mesh(geo, glassMat);
    holder.add(plateMesh);

    // Subtle metallic central hexamer rivet on each facet
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), edgeMat);
    rivet.position.copy(normal).multiplyScalar(0.055);
    holder.add(rivet);

    facets.push({
      group: holder,
      basePos: centroid.clone(),
      normal: normal,
      spinAxis: new THREE.Vector3((i % 5) - 2, ((i * 3) % 5) - 2, ((i * 7) % 5) - 2).normalize()
    });
  }

  ico.dispose();
  return facets;
}

/* ----------------------------------------------------------------------------
   4. Main Sculptural Three.js PBR Studio Controller
   ---------------------------------------------------------------------------- */
export const Scene3D = {
  canvas: null,
  renderer: null,
  scene: null,
  camera: null,
  darkEnvMap: null,
  lightEnvMap: null,
  bgDark: new THREE.Color(0x050814),
  bgLight: new THREE.Color(0xe1eaf4),

  // Shared PBR Materials
  mats: null,
  lights: null,
  groups: null,
  capsidFacets: [],
  capsidSpikes: [],
  capsidShell: null,
  capsidRnaGroup: null,
  capsidCartGroup: null,
  manifoldPulses: [],
  helixBokeh: null,

  // State & Animation
  width: 1280,
  height: 720,
  paused: false,
  reducedMotion: false,
  rafId: null,
  lastTs: 0,
  elapsed: 0,
  isLight: false,
  themeMix: 0,
  themeTarget: 0,

  targetPX: 0,
  targetPY: 0,
  currPX: 0,
  currPY: 0,

  manualAct: -1,
  targetW: [1, 0, 0, 0],
  currW: [1, 0, 0, 0],
  targetP: [0, 0, 0, 0],
  currP: [0, 0, 0, 0],

  init(canvasEl) {
    if (!canvasEl) return false;
    this.canvas = canvasEl;

    this.reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.paused = this.reducedMotion;
    this.isLight = document.documentElement.getAttribute("data-theme") === "light";
    this.themeTarget = this.isLight ? 1 : 0;
    this.themeMix = this.themeTarget;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (e) {
      return false;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = this.isLight ? this.bgLight.clone() : this.bgDark.clone();
    this.scene.fog = new THREE.FogExp2(this.isLight ? 0xe1eaf4 : 0x050814, 0.042);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / (window.innerHeight || 1), 0.1, 60);
    this.camera.position.set(0, 0.15, 6.4);

    // Build Dual Procedural HDR Studio Environment Maps
    this.darkEnvMap = createStudioEnvMap(this.renderer, false);
    this.lightEnvMap = createStudioEnvMap(this.renderer, true);
    this.scene.environment = this.isLight ? this.lightEnvMap : this.darkEnvMap;

    this.setupLights();
    this.setupMaterials();
    this.buildAct0Helix();
    this.buildAct1Capsid();
    this.buildAct2Manifold();
    this.buildAct3Editorial();

    this.applyThemeVisuals(this.themeMix, true);
    this.resize();
    this.bindEvents();

    if (this.paused) {
      this.renderFrame(0);
    } else {
      this.startLoop();
    }
    return true;
  },

  setupLights() {
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x0f172a, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(-4, 6, 5);

    const rimRuby = new THREE.DirectionalLight(0xe54858, 1.5);
    rimRuby.position.set(-6, -2, -4);

    const rimTeal = new THREE.DirectionalLight(0x22d3ee, 1.5);
    rimTeal.position.set(6, 2, -3);

    // Dynamic Cursor-Tracking Studio Point Light
    const cursorLight = new THREE.PointLight(0xffffff, 3.2, 14, 1.4);
    cursorLight.position.set(1.5, 0.5, 3.8);

    this.scene.add(hemi, key, rimRuby, rimTeal, cursorLight);
    this.lights = { hemi, key, rimRuby, rimTeal, cursorLight };
  },

  setupMaterials() {
    // Primary Optical Glass Material (Physical Transmission + Clearcoat + Iridescence)
    const opticalGlass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      ior: 1.48,
      thickness: 1.6,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.65,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.8,
      attenuationColor: new THREE.Color(0x93c5fd),
      attenuationDistance: 3.4
    });

    // Frosted Crystal Glass for Detached Capsid Facets
    const frostedGlass = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      transmission: 0.84,
      ior: 1.46,
      thickness: 1.25,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.72,
      iridescenceIOR: 1.38,
      envMapIntensity: 1.9,
      attenuationColor: new THREE.Color(0x5eead4),
      attenuationDistance: 2.6
    });

    // Translucent Thin Lipid Envelope Membrane
    const membraneGlass = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transmission: 0.94,
      ior: 1.38,
      thickness: 0.45,
      roughness: 0.06,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.85,
      iridescenceIOR: 1.33,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });

    // Brushed Bio-Titanium Satin Metals
    const rubyMetal = new THREE.MeshPhysicalMaterial({
      color: 0xb8303b,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.6,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.6
    });

    const navyMetal = new THREE.MeshPhysicalMaterial({
      color: 0x1e3557,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.6,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.65
    });

    const tealMetal = new THREE.MeshPhysicalMaterial({
      color: 0x0f6b5e,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.6,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.65
    });

    const pearlTitanium = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.20,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.7
    });

    // Luminous Bio-Core Material (Dual-RNA Core & Fiber-Optic Pulses)
    const rnaGlow = new THREE.MeshPhysicalMaterial({
      color: 0xe54858,
      emissive: new THREE.Color(0xe54858),
      emissiveIntensity: 1.15,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9
    });

    const pulseGlow = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: new THREE.Color(0x14b8a6),
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.2,
      clearcoat: 1.0
    });

    this.mats = {
      opticalGlass,
      frostedGlass,
      membraneGlass,
      rubyMetal,
      navyMetal,
      tealMetal,
      pearlTitanium,
      rnaGlow,
      pulseGlow
    };
    this.groups = { act0: null, act1: null, act2: null, act3: null };
  },

  /* --------------------------------------------------------------------------
     ACT 1 — Hero Sculptural DNA / RNA Crystal Helix
     -------------------------------------------------------------------------- */
  buildAct0Helix() {
    const group = new THREE.Group();
    const turns = 2.65;
    const height = 5.6;
    const radius = 0.88;
    const groove = 2.38; // Authentic B-DNA major/minor groove phase
    const curveSamples = 96;

    const ptsA = [];
    const ptsB = [];
    for (let i = 0; i <= curveSamples; i++) {
      const u = i / curveSamples;
      const y = (u - 0.5) * height;
      const th = u * Math.PI * 2 * turns;
      ptsA.push(new THREE.Vector3(Math.cos(th) * radius, y, Math.sin(th) * radius));
      ptsB.push(new THREE.Vector3(Math.cos(th + groove) * radius, y, Math.sin(th + groove) * radius));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);

    // Thick outer crystal optical-glass ribbons + inner brushed bio-titanium cores refracting inside!
    const outerTubeA = new THREE.Mesh(new THREE.TubeGeometry(curveA, 200, 0.105, 18, false), this.mats.opticalGlass);
    const outerTubeB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 200, 0.105, 18, false), this.mats.opticalGlass);
    const innerCoreA = new THREE.Mesh(new THREE.TubeGeometry(curveA, 160, 0.036, 12, false), this.mats.tealMetal);
    const innerCoreB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 160, 0.036, 12, false), this.mats.rubyMetal);
    group.add(outerTubeA, outerTubeB, innerCoreA, innerCoreB);

    // 32 Beveled Rounded-Capsule Nucleotide Base-Pair Rungs via InstancedMesh
    const rungCount = 32;
    const capGeo = new THREE.CapsuleGeometry(0.038, 0.62, 6, 14);
    const rubyRungs = new THREE.InstancedMesh(capGeo, this.mats.rubyMetal, rungCount);
    const tealRungs = new THREE.InstancedMesh(capGeo, this.mats.tealMetal, rungCount);
    const pearlRungs = new THREE.InstancedMesh(capGeo, this.mats.pearlTitanium, rungCount);
    const beadGeo = new THREE.SphereGeometry(0.068, 16, 16);
    const centerBeads = new THREE.InstancedMesh(beadGeo, this.mats.opticalGlass, rungCount);

    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let rIdx = 0, tIdx = 0, pIdx = 0;

    for (let i = 0; i < rungCount; i++) {
      const u = (i + 0.5) / rungCount;
      const pA = curveA.getPointAt(u);
      const pB = curveB.getPointAt(u);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const dir = pB.clone().sub(pA);
      const len = dir.length();

      // Half-rung left (pA -> mid) & right (mid -> pB)
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());

      const q1Mid = pA.clone().lerp(mid, 0.52);
      dummy.position.copy(q1Mid);
      dummy.quaternion.copy(q);
      dummy.scale.set(1, (len * 0.45) / 0.70, 1);
      dummy.updateMatrix();
      if (i % 2 === 0) rubyRungs.setMatrixAt(rIdx++, dummy.matrix);
      else tealRungs.setMatrixAt(tIdx++, dummy.matrix);

      const q2Mid = mid.clone().lerp(pB, 0.48);
      dummy.position.copy(q2Mid);
      dummy.quaternion.copy(q);
      dummy.scale.set(1, (len * 0.45) / 0.70, 1);
      dummy.updateMatrix();
      if (i % 3 === 0) pearlRungs.setMatrixAt(pIdx++, dummy.matrix);
      else if (i % 2 === 0) tealRungs.setMatrixAt(tIdx++, dummy.matrix);
      else rubyRungs.setMatrixAt(rIdx++, dummy.matrix);

      // Crystal hydrogen-bond sphere at center
      dummy.position.copy(mid);
      dummy.quaternion.identity();
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      centerBeads.setMatrixAt(i, dummy.matrix);
    }

    rubyRungs.count = rIdx;
    tealRungs.count = tIdx;
    pearlRungs.count = pIdx;
    rubyRungs.instanceMatrix.needsUpdate = true;
    tealRungs.instanceMatrix.needsUpdate = true;
    pearlRungs.instanceMatrix.needsUpdate = true;
    centerBeads.instanceMatrix.needsUpdate = true;

    group.add(rubyRungs, tealRungs, pearlRungs, centerBeads);

    // Subtle soft atmospheric bokeh motes (max ~240 refined sprites — NO messy dot confetti)
    const moteCount = window.innerWidth < 768 ? 110 : 240;
    const mPos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const ang = i * 2.399963;
      const r = 1.35 + ((i * 37) % 100) / 100 * 2.9;
      mPos[i * 3] = Math.cos(ang) * r;
      mPos[i * 3 + 1] = (((i * 53) % 100) / 100 - 0.5) * 6.4;
      mPos[i * 3 + 2] = Math.sin(ang) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.13,
      map: createBokehTexture(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.helixBokeh = new THREE.Points(moteGeo, moteMat);
    group.add(this.helixBokeh);

    group.rotation.z = -0.26;
    this.scene.add(group);
    this.groups.act0 = group;
  },

  /* --------------------------------------------------------------------------
     ACT 2 — Exploded-View HIV-1 Lentiviral Capsid & CAR-T Receptors
     -------------------------------------------------------------------------- */
  buildAct1Capsid() {
    const group = new THREE.Group();
    const coreSpin = new THREE.Group();
    group.add(coreSpin);

    // 1. 20 Detached Beveled Frosted-Glass Capsid Facets (explode radially on scroll!)
    this.capsidFacets = createDetachedCapsidFacets(1.24, this.mats.frostedGlass, this.mats.navyMetal);
    this.capsidFacets.forEach((f) => coreSpin.add(f.group));

    // 2. 12 Sleek Metallic-Glass gp120/gp41 Envelope Trimer Spikes
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map((v) => new THREE.Vector3(v[0], v[1], v[2]).normalize());

    const stalkGeo = new THREE.CapsuleGeometry(0.026, 0.34, 6, 12);
    const lobeGeo = new THREE.SphereGeometry(0.064, 16, 16);
    const up = new THREE.Vector3(0, 1, 0);

    this.capsidSpikes = rawVerts.map((dir, i) => {
      const spikeGroup = new THREE.Group();
      const stalk = new THREE.Mesh(stalkGeo, this.mats.pearlTitanium);
      stalk.position.y = 0.19;
      spikeGroup.add(stalk);

      // Sculpted 3-lobed gp120 trimer crown
      const headMat = i % 2 === 0 ? this.mats.rubyMetal : this.mats.tealMetal;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const lobe = new THREE.Mesh(lobeGeo, headMat);
        lobe.position.set(Math.cos(a) * 0.056, 0.40, Math.sin(a) * 0.056);
        spikeGroup.add(lobe);
      }

      spikeGroup.quaternion.setFromUnitVectors(up, dir);
      spikeGroup.position.copy(dir).multiplyScalar(1.22);
      coreSpin.add(spikeGroup);
      return { group: spikeGroup, dir };
    });

    // 3. Translucent Fresnel Lipid Bilayer Envelope Shell
    this.capsidShell = new THREE.Mesh(new THREE.SphereGeometry(1.44, 36, 36), this.mats.membraneGlass);
    coreSpin.add(this.capsidShell);

    // 4. Glowing Coiled Dual-RNA Helical Core Revealed During Exploded View
    const rnaGroup = new THREE.Group();
    for (let s = 0; s < 2; s++) {
      const pts = [];
      for (let i = 0; i <= 44; i++) {
        const u = i / 44;
        const a = u * Math.PI * 4.2 + s * Math.PI;
        const r = 0.22 + Math.sin(u * Math.PI) * 0.36;
        pts.push(new THREE.Vector3(Math.cos(a) * r, (u - 0.5) * 1.35, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const rnaTube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 110, 0.042, 12, false),
        s === 0 ? this.mats.rnaGlow : this.mats.tealMetal
      );
      rnaGroup.add(rnaTube);
    }
    coreSpin.add(rnaGroup);
    this.capsidRnaGroup = rnaGroup;

    // 5. Orbiting Sculpted CAR-T Receptor Glass Rings
    const cartGroup = new THREE.Group();
    const ringGeoA = new THREE.TorusGeometry(2.12, 0.024, 14, 110);
    const ringGeoB = new THREE.TorusGeometry(2.38, 0.018, 14, 110);
    const ringA = new THREE.Mesh(ringGeoA, this.mats.opticalGlass);
    ringA.rotation.set(1.12, 0.35, 0.2);
    const ringB = new THREE.Mesh(ringGeoB, this.mats.pearlTitanium);
    ringB.rotation.set(-0.92, 0.45, -0.4);
    cartGroup.add(ringA, ringB);

    const receptorGeo = new THREE.OctahedronGeometry(0.088, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const node = new THREE.Mesh(receptorGeo, i % 2 === 0 ? this.mats.navyMetal : this.mats.tealMetal);
      node.position.set(Math.cos(a) * 2.12, Math.sin(a) * 2.12, 0);
      ringA.add(node);
    }
    group.add(cartGroup);
    this.capsidCartGroup = cartGroup;

    group.userData.coreSpin = coreSpin;
    group.visible = false;
    this.scene.add(group);
    this.groups.act1 = group;
  },

  /* --------------------------------------------------------------------------
     ACT 3 — Pathway-Aware 3D Multi-Omics Neural Manifold (6 Biological Pillars)
     -------------------------------------------------------------------------- */
  buildAct2Manifold() {
    const group = new THREE.Group();
    const hubGlassGeo = new THREE.SphereGeometry(0.30, 32, 32);
    const hubCoreGeo = new THREE.SphereGeometry(0.14, 24, 24);
    const anchorGeo = new THREE.SphereGeometry(0.10, 20, 20);
    const crownGeo = new THREE.OctahedronGeometry(0.26, 0);

    // Clinical Triage & Survival Crown Crystal (Top)
    const crownPos = new THREE.Vector3(0, 1.48, 0);
    const crownOuter = new THREE.Mesh(new THREE.SphereGeometry(0.40, 32, 32), this.mats.opticalGlass);
    crownOuter.position.copy(crownPos);
    const crownInner = new THREE.Mesh(crownGeo, this.mats.rubyMetal);
    crownInner.position.copy(crownPos);
    group.add(crownOuter, crownInner);

    // 6 Sculptural Glass Biological Pillar Hubs arranged in hexagonal ring
    const pillarMats = [
      this.mats.tealMetal, this.mats.rubyMetal, this.mats.navyMetal,
      this.mats.tealMetal, this.mats.rubyMetal, this.mats.pearlTitanium
    ];
    const pillarPositions = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const pos = new THREE.Vector3(Math.cos(a) * 1.48, (i % 2 === 0 ? 0.14 : -0.10), Math.sin(a) * 1.48);
      pillarPositions.push(pos);

      const glassHub = new THREE.Mesh(hubGlassGeo, this.mats.opticalGlass);
      glassHub.position.copy(pos);
      const metalCore = new THREE.Mesh(hubCoreGeo, pillarMats[i]);
      metalCore.position.copy(pos);
      group.add(glassHub, metalCore);
    }

    // 12 Multi-Tissue Genomic Input Anchor Nodes (Lower Ring)
    const inputPositions = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 2.05 + (i % 2) * 0.28;
      const pos = new THREE.Vector3(Math.cos(a) * r, -1.28 + (i % 2) * 0.16, Math.sin(a) * r);
      inputPositions.push(pos);
      const anchor = new THREE.Mesh(anchorGeo, i % 2 === 0 ? this.mats.navyMetal : this.mats.pearlTitanium);
      anchor.position.copy(pos);
      group.add(anchor);
    }

    // Smooth Curved Fiber-Optic TubeGeometry Arcs + Animated Traveling Pulse Beads
    const pulseGeo = new THREE.SphereGeometry(0.055, 16, 16);
    const curves = [];

    // Connect Inputs -> 6 Pillars
    for (let i = 0; i < 12; i++) {
      const src = inputPositions[i];
      const dst = pillarPositions[Math.floor(i / 2)];
      const ctrl = src.clone().lerp(dst, 0.5);
      ctrl.y -= 0.18;
      ctrl.multiplyScalar(1.12);
      const curve = new THREE.CatmullRomCurve3([src, ctrl, dst]);
      curves.push({ curve, phase: (i * 0.13) % 1, speed: 0.34, isUpper: false });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.017, 8, false), this.mats.opticalGlass);
      group.add(tube);
    }

    // Connect 6 Pillars -> Top Clinical Survival Crown + Inter-pillar Cross-Arcs
    for (let j = 0; j < 6; j++) {
      const src = pillarPositions[j];
      const ctrl = src.clone().lerp(crownPos, 0.52);
      ctrl.multiplyScalar(1.22);
      const curve = new THREE.CatmullRomCurve3([src, ctrl, crownPos]);
      curves.push({ curve, phase: (j * 0.19) % 1, speed: 0.42, isUpper: true });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.024, 10, false), this.mats.opticalGlass);
      group.add(tube);

      // Lateral pathway ring link
      const next = pillarPositions[(j + 1) % 6];
      const latMid = src.clone().lerp(next, 0.5).multiplyScalar(1.14);
      const latCurve = new THREE.CatmullRomCurve3([src, latMid, next]);
      const latTube = new THREE.Mesh(new THREE.TubeGeometry(latCurve, 28, 0.014, 8, false), this.mats.pearlTitanium);
      group.add(latTube);
    }

    this.manifoldPulses = curves.map((entry) => {
      const bead = new THREE.Mesh(pulseGeo, entry.isUpper ? this.mats.rnaGlow : this.mats.pulseGlow);
      group.add(bead);
      return { mesh: bead, curve: entry.curve, phase: entry.phase, speed: entry.speed };
    });

    group.visible = false;
    this.scene.add(group);
    this.groups.act2 = group;
  },

  /* --------------------------------------------------------------------------
     ACT 4 — Serene Minimalist Editorial Glass Ring Backdrop
     -------------------------------------------------------------------------- */
  buildAct3Editorial() {
    const group = new THREE.Group();
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.095, 24, 140), this.mats.opticalGlass);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.022, 12, 120), this.mats.pearlTitanium);
    const ringTilt = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.035, 16, 120), this.mats.frostedGlass);
    ringTilt.rotation.set(0.62, 0.35, 0);

    const orbGeo = new THREE.SphereGeometry(0.085, 20, 20);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const orb = new THREE.Mesh(orbGeo, i % 3 === 0 ? this.mats.rubyMetal : i % 3 === 1 ? this.mats.tealMetal : this.mats.navyMetal);
      orb.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0);
      ringOuter.add(orb);
    }

    group.add(ringOuter, ringInner, ringTilt);
    group.rotation.set(0.45, -0.22, 0.14);
    group.visible = false;
    this.scene.add(group);
    this.groups.act3 = group;
  },

  /* --------------------------------------------------------------------------
     Dual-Theme Studio Environment & PBR Material Calibration
     -------------------------------------------------------------------------- */
  applyThemeVisuals(mix, swapEnv) {
    if (!this.scene || !this.mats || !this.lights) return;

    if (swapEnv) {
      this.scene.environment = this.isLight ? this.lightEnvMap : this.darkEnvMap;
    }

    // Smoothly interpolate scene background & depth fog so transmission refracts accurate light!
    this.scene.background.copy(this.bgDark).lerp(this.bgLight, mix);
    this.scene.fog.color.copy(this.scene.background);
    this.scene.fog.density = lerp(0.045, 0.028, mix);

    this.renderer.toneMappingExposure = lerp(1.16, 1.12, mix);

    // Calibrate lights for Night Cryo-EM vs Day Industrial Alabaster Studio
    this.lights.hemi.intensity = lerp(0.85, 1.45, mix);
    this.lights.key.intensity = lerp(2.1, 2.7, mix);
    this.lights.rimRuby.intensity = lerp(1.65, 0.95, mix);
    this.lights.rimTeal.intensity = lerp(1.55, 0.85, mix);
    this.lights.cursorLight.intensity = lerp(3.4, 2.6, mix);

    // Calibrate PBR metals & glass so Day Mode looks sculpted, high-contrast, never faint!
    this.mats.opticalGlass.attenuationColor.setHex(this.isLight ? 0x2563eb : 0x67e8f9);
    this.mats.opticalGlass.envMapIntensity = lerp(1.85, 2.05, mix);
    this.mats.frostedGlass.attenuationColor.setHex(this.isLight ? 0x0f4c45 : 0x2dd4bf);
    this.mats.frostedGlass.envMapIntensity = lerp(1.9, 2.15, mix);

    this.mats.rubyMetal.color.setHex(this.isLight ? 0x9e2a2b : 0xd94452);
    this.mats.tealMetal.color.setHex(this.isLight ? 0x0c5249 : 0x14b8a6);
    this.mats.navyMetal.color.setHex(this.isLight ? 0x162a47 : 0x3b6ba5);
    this.mats.pearlTitanium.color.setHex(this.isLight ? 0x475569 : 0xdbe5f1);

    this.mats.rnaGlow.emissiveIntensity = lerp(1.3, 0.45, mix);
    this.mats.pulseGlow.emissiveIntensity = lerp(1.45, 0.55, mix);

    if (this.helixBokeh) {
      this.helixBokeh.material.color.setHex(this.isLight ? 0x1e3557 : 0x7dd3fc);
      this.helixBokeh.material.opacity = lerp(0.34, 0.18, mix);
      this.helixBokeh.material.blending = this.isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      this.helixBokeh.material.needsUpdate = true;
    }
  },

  /* --------------------------------------------------------------------------
     Lifecycle, Events & Public Control API
     -------------------------------------------------------------------------- */
  bindEvents() {
    let rTimer = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(rTimer);
      rTimer = window.setTimeout(() => {
        this.resize();
        if (this.paused) this.renderFrame(0);
      }, 80);
    }, { passive: true });

    window.addEventListener("pointermove", (e) => {
      if (this.width <= 0 || this.height <= 0) return;
      this.targetPX = (e.clientX / this.width - 0.5) * 2;
      this.targetPY = (e.clientY / this.height - 0.5) * 2;
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.stopLoop();
      } else if (!this.paused) {
        this.lastTs = performance.now();
        this.startLoop();
      }
    });
  },

  resize() {
    if (!this.renderer || !this.camera) return;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / (this.height || 1);
    this.camera.updateProjectionMatrix();
  },

  setTheme(themeName) {
    this.isLight = themeName === "light";
    this.themeTarget = this.isLight ? 1 : 0;
    this.applyThemeVisuals(this.themeMix, true);
    if (this.paused) {
      this.themeMix = this.themeTarget;
      this.applyThemeVisuals(this.themeMix, true);
      this.renderFrame(0);
    }
  },

  setTimeline(weights, progressArr) {
    if (this.manualAct >= 0) return;
    for (let i = 0; i < 4; i++) {
      this.targetW[i] = weights[i] || 0;
      this.targetP[i] = clamp(progressArr[i] || 0, 0, 1);
    }
    if (this.paused) {
      for (let i = 0; i < 4; i++) {
        this.currW[i] = this.targetW[i];
        this.currP[i] = this.targetP[i];
      }
      this.renderFrame(0);
    }
  },

  setManualAct(idx) {
    this.manualAct = typeof idx === "number" ? idx : -1;
    if (this.manualAct >= 0) {
      for (let i = 0; i < 4; i++) this.targetW[i] = i === this.manualAct ? 1 : 0;
      this.targetP = [0.16, 0.50, 0.45, 0.50];
      if (this.paused) {
        for (let i = 0; i < 4; i++) {
          this.currW[i] = this.targetW[i];
          this.currP[i] = this.targetP[i];
        }
        this.renderFrame(0);
      }
    }
  },

  setPaused(shouldPause) {
    this.paused = Boolean(shouldPause);
    if (this.paused) {
      this.stopLoop();
      this.renderFrame(0);
    } else {
      this.lastTs = performance.now();
      this.startLoop();
    }
  },

  isPaused() { return this.paused; },

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.renderFrame(dt);
      if (!this.paused && !document.hidden) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  },

  stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  },

  /* --------------------------------------------------------------------------
     60fps PBR Frame Update & Scroll Choreography
     -------------------------------------------------------------------------- */
  renderFrame(dt) {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.elapsed += dt;

    // Smooth theme cross-fade
    if (Math.abs(this.themeMix - this.themeTarget) > 0.002) {
      this.themeMix = lerp(this.themeMix, this.themeTarget, dt > 0 ? 1 - Math.exp(-dt * 6.5) : 1);
      this.applyThemeVisuals(this.themeMix, false);
    }

    const pDamp = dt > 0 ? 1 - Math.exp(-dt * 5.8) : 1;
    const sDamp = dt > 0 ? 1 - Math.exp(-dt * 5.2) : 1;
    this.currPX = lerp(this.currPX, this.targetPX, pDamp);
    this.currPY = lerp(this.currPY, this.targetPY, pDamp);

    for (let i = 0; i < 4; i++) {
      this.currW[i] = lerp(this.currW[i], this.targetW[i], sDamp);
      this.currP[i] = lerp(this.currP[i], this.targetP[i], sDamp);
    }

    const isWide = this.width >= 960;
    const [w0, w1, w2, w3] = this.currW;
    const [p0, p1, p2] = this.currP;

    // --- Act 0: Sculptural DNA/RNA Crystal Helix ---
    const g0 = this.groups.act0;
    if (g0) {
      g0.visible = w0 > 0.02;
      if (g0.visible) {
        const flyT = smoothstep(0.42, 1.0, p0);
        g0.position.x = isWide ? lerp(1.55, 0.0, flyT) : 0.0;
        g0.position.y = Math.sin(this.elapsed * 0.45) * 0.12;
        g0.rotation.y = this.elapsed * 0.28 + p0 * 2.4 + this.currPX * 0.35;
        g0.rotation.x = 0.10 + this.currPY * 0.18;
        const sc = clamp(w0 * (1.0 + flyT * 0.42), 0.01, 2.0);
        g0.scale.setScalar(sc);
      }
    }

    // --- Act 1: Exploded-View HIV-1 Lentiviral Capsid & CAR-T Rings ---
    const g1 = this.groups.act1;
    if (g1) {
      g1.visible = w1 > 0.02;
      if (g1.visible) {
        // 0.00-0.33 Assembled Spin -> 0.33-0.68 Precision Radial Exploded View -> 0.68-1.00 Re-assembly/Dissolve
        const explode = smoothstep(0.28, 0.56, p1) * (1.0 - smoothstep(0.76, 1.0, p1) * 0.55);
        g1.position.x = isWide ? lerp(1.38, 1.05, explode) : 0.0;
        g1.position.y = Math.sin(this.elapsed * 0.4) * 0.08;
        g1.scale.setScalar(Math.max(0.01, w1));

        const spin = g1.userData.coreSpin;
        spin.rotation.y = this.elapsed * 0.24 + p1 * 2.2 + this.currPX * 0.34;
        spin.rotation.x = 0.18 + this.currPY * 0.20;

        // Radially explode all 20 detached beveled crystal facets along their exact surface normals!
        for (let i = 0; i < this.capsidFacets.length; i++) {
          const f = this.capsidFacets[i];
          f.group.position.copy(f.basePos).addScaledVector(f.normal, explode * 0.72);
          f.group.rotation.set(
            f.spinAxis.x * explode * 0.28,
            f.spinAxis.y * explode * 0.28,
            f.spinAxis.z * explode * 0.28
          );
        }

        // Push 12 trimer spikes radially farther out than capsid facets
        for (let i = 0; i < this.capsidSpikes.length; i++) {
          const sp = this.capsidSpikes[i];
          sp.group.position.copy(sp.dir).multiplyScalar(1.22 + explode * 1.08);
        }

        if (this.capsidShell) {
          this.capsidShell.scale.setScalar(1.0 + explode * 0.42);
        }
        if (this.capsidRnaGroup) {
          this.capsidRnaGroup.rotation.y = this.elapsed * 0.55;
          this.capsidRnaGroup.scale.setScalar(1.0 + explode * 0.22);
        }
        if (this.capsidCartGroup) {
          this.capsidCartGroup.rotation.y = -this.elapsed * 0.18 + p1 * 1.2;
          this.capsidCartGroup.rotation.x = 0.14 + this.currPY * 0.15;
          this.capsidCartGroup.scale.setScalar(0.92 + explode * 0.16);
        }
      }
    }

    // --- Act 2: Pathway-Aware 3D Multi-Omics Neural Manifold ---
    const g2 = this.groups.act2;
    if (g2) {
      g2.visible = w2 > 0.02;
      if (g2.visible) {
        g2.position.x = isWide ? 1.15 : 0.0;
        g2.rotation.y = this.elapsed * 0.20 + p2 * 2.0 + this.currPX * 0.34;
        g2.rotation.x = 0.22 + this.currPY * 0.16;
        g2.scale.setScalar(Math.max(0.01, w2));

        // Travel glowing pulse beads smoothly along curved fiber-optic TubeGeometry paths
        for (let i = 0; i < this.manifoldPulses.length; i++) {
          const pl = this.manifoldPulses[i];
          const t = (this.elapsed * pl.speed + pl.phase) % 1.0;
          pl.curve.getPointAt(t, pl.mesh.position);
        }
      }
    }

    // --- Act 3: Serene Editorial Glass Ring Backdrop ---
    const g3 = this.groups.act3;
    if (g3) {
      g3.visible = w3 > 0.02;
      if (g3.visible) {
        g3.position.set(isWide ? 0.5 : 0.0, 0.0, -2.0);
        g3.rotation.y = -0.22 + this.elapsed * 0.07 + this.currPX * 0.14;
        g3.rotation.x = 0.45 + this.currPY * 0.10;
        g3.scale.setScalar(Math.max(0.01, w3));
      }
    }

    // --- Smooth Camera Choreography ---
    const sum = w0 + w1 + w2 + w3 || 1;
    const n0 = w0 / sum, n1 = w1 / sum, n2 = w2 / sum, n3 = w3 / sum;
    const fly0 = smoothstep(0.42, 1.0, p0);

    const camZ =
      lerp(lerp(6.4, 4.9, smoothstep(0.0, 0.42, p0)), 2.2, fly0) * n0 +
      lerp(6.2, 5.5, smoothstep(0.0, 0.5, p1)) * n1 +
      lerp(6.4, 5.7, Math.sin(p2 * Math.PI)) * n2 +
      7.6 * n3;

    const camX = this.currPX * 0.42;
    const camY = 0.12 - this.currPY * 0.26;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(isWide ? 0.35 * (n0 + n1) : 0, 0, 0);

    // Move dynamic cursor studio point light directly in front of the active sculpture
    this.lights.cursorLight.position.set(
      (isWide ? 1.1 : 0) + this.currPX * 3.6,
      0.4 - this.currPY * 2.4,
      Math.max(2.0, camZ - 2.2)
    );

    this.renderer.render(this.scene, this.camera);
  }
};
