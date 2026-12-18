/**
 * ============================================================================
 * MUSEUM-GRADE THREE.JS PBR STUDIO ENGINE (assets/js/scene3d.js)
 * ============================================================================
 * Self-contained local ES module importing strictly from ../vendor/three.module.js
 * (Case-exact match to assets/vendor/three.module.js -> ./three.core.js; zero CDNs).
 *
 * Reliability & Visual Engineering:
 *   - Transparent alpha WebGLRenderer (setClearColor(0x000000, 0), scene.background = null)
 *     composited cleanly at z-index: 1 above the z-index: 0 ambient refractive backdrop
 *     and beneath z-index: 10 transparent page sections & Liquid Glass cards.
 *   - ACESFilmicToneMapping + SRGBColorSpace + DPR capped at 2.0.
 *   - Universally GPU-safe optical MeshPhysicalMaterial (transparent + clearcoat: 1.0 +
 *     iridescence: 0.85–1.0 + envMapIntensity: 2.2 + PMREM studio HDRI) — deliberately avoids
 *     fragile multi-pass transmissionRenderTarget + alpha:true FBO black/invisible bugs.
 *   - Dual Procedural HDR Studio Environment Maps via THREE.PMREMGenerator:
 *       * Night Studio HDRI: Deep obsidian box + white softbox + ruby & cryo-teal rim strips
 *       * Day Studio HDRI:   Alabaster dome + crisp white softboxes + dark-slate (#0F172A)
 *                            negative-fill reflector panels for sculptural crystal contours
 *   - Full try/catch + webglcontextlost resilience: logs exact error via console.error
 *     and automatically activates a crisp 3D-projected Canvas 2D fallback (cloning a fresh
 *     canvas node so getContext('2d') always succeeds) rendering all 4 scientific acts.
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
      Safely wrapped so any HalfFloat FBO quirk falls back to direct studio lights.
   ---------------------------------------------------------------------------- */
function createStudioEnvMap(renderer, isLight) {
  let pmrem = null;
  const disposables = [];
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(isLight ? 0xedf2f9 : 0x050916);

    const domeGeo = new THREE.BoxGeometry(28, 28, 28);
    const domeMat = new THREE.MeshBasicMaterial({
      color: isLight ? new THREE.Color(0xf1f5fb).multiplyScalar(1.28) : new THREE.Color(0x060b1a),
      side: THREE.BackSide
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));
    disposables.push(domeGeo, domeMat);

    function addPanel(w, h, pos, rot, colorHex, intensity) {
      const geo = new THREE.PlaneGeometry(w, h);
      const col = new THREE.Color(colorHex).multiplyScalar(intensity);
      const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
      disposables.push(geo, mat);
    }

    if (!isLight) {
      // NIGHT STUDIO HDRI: Deep obsidian enclosure + bright overhead softbox + ruby & cryo-cyan rims
      addPanel(15, 6, [0, 11.4, 2.5], [Math.PI * 0.5, 0, 0], 0xffffff, 5.2);
      addPanel(10, 5, [-11, 2.2, -1], [0, Math.PI * 0.5, 0], 0xf43f5e, 4.8);
      addPanel(10, 5.5, [11, 1.8, 3], [0, -Math.PI * 0.5, 0], 0x22d3ee, 5.0);
      addPanel(12, 4, [2, -1.5, -11], [0, 0, 0], 0x14b8a6, 4.0);
      addPanel(9, 4, [0, 2.5, 11.2], [0, Math.PI, 0], 0xcbd5e1, 2.4);
      addPanel(16, 16, [0, -11.4, 0], [-Math.PI * 0.5, 0, 0], 0x1e3557, 1.6);
    } else {
      // DAY STUDIO HDRI: Bright alabaster studio + pure-white softboxes + DARK-SLATE NEGATIVE FILL
      // Dark-slate negative-fill flags (#0F172A) carve unmistakable Apple/Lusion contours into glass & metal!
      addPanel(16, 7.5, [0, 11.4, 1.5], [Math.PI * 0.5, 0, 0], 0xffffff, 4.2);
      addPanel(10, 5, [5, 7.5, 9.5], [Math.PI * 0.24, -Math.PI * 0.2, 0], 0xffffff, 3.8);

      // High-contrast dark-slate negative-fill studio reflector panels (#0F172A)
      addPanel(10, 14, [-11.4, 0, 1], [0, Math.PI * 0.5, 0], 0x0f172a, 0.22);
      addPanel(9.5, 13.5, [11.4, -0.5, -1.5], [0, -Math.PI * 0.5, 0], 0x0f172a, 0.26);
      addPanel(16, 7, [0, -11.2, 1.5], [-Math.PI * 0.5, 0, 0], 0x0f172a, 0.34);

      // Jewel crimson, deep sapphire & emerald-pine studio accent strips
      addPanel(5.5, 10, [-9.2, 3, -7.8], [0, Math.PI * 0.3, 0], 0x9e2a2b, 2.5);
      addPanel(5.5, 10, [9.2, 2.5, 7.2], [0, -Math.PI * 0.72, 0], 0x162a47, 2.8);
      addPanel(8, 3.5, [0, 4.2, -11.3], [0, 0, 0], 0x0c5249, 2.3);
    }

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    disposables.forEach((d) => d.dispose());
    return rt;
  } catch (err) {
    console.warn("[Scene3D] PMREM studio envMap unavailable, continuing with direct studio lights:", err);
    if (pmrem) {
      try { pmrem.dispose(); } catch (e) { /* ignore */ }
    }
    disposables.forEach((d) => {
      try { d.dispose(); } catch (e) { /* ignore */ }
    });
    return null;
  }
}

/* ----------------------------------------------------------------------------
   2. Soft Radial Optical Bokeh Sprite Texture (Zero External Image Assets)
   ---------------------------------------------------------------------------- */
function createBokehTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.35, "rgba(255,255,255,0.48)");
    g.addColorStop(0.75, "rgba(255,255,255,0.14)");
    g.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ----------------------------------------------------------------------------
   3. Detached Beveled 3D Triangular Crystal Facets (Exploded HIV-1 Capsid)
   ---------------------------------------------------------------------------- */
function createDetachedCapsidFacets(radius, glassMat, rivetMat, edgeMat) {
  const ico = new THREE.IcosahedronGeometry(radius, 0);
  const posAttr = ico.attributes.position;
  const facets = [];
  const rivetGeo = new THREE.SphereGeometry(0.055, 16, 16);

  for (let i = 0; i < posAttr.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(posAttr, i);
    const b = new THREE.Vector3().fromBufferAttribute(posAttr, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(posAttr, i + 2);

    const centroid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    const normal = centroid.clone().normalize();

    const aOut = a.clone().lerp(centroid, 0.08).addScaledVector(normal, 0.048);
    const bOut = b.clone().lerp(centroid, 0.08).addScaledVector(normal, 0.048);
    const cOut = c.clone().lerp(centroid, 0.08).addScaledVector(normal, 0.048);

    const aMid = a.clone().lerp(centroid, 0.03);
    const bMid = b.clone().lerp(centroid, 0.03);
    const cMid = c.clone().lerp(centroid, 0.03);

    const aIn = a.clone().lerp(centroid, 0.12).addScaledVector(normal, -0.056);
    const bIn = b.clone().lerp(centroid, 0.12).addScaledVector(normal, -0.056);
    const cIn = c.clone().lerp(centroid, 0.12).addScaledVector(normal, -0.056);

    const pts = [aOut, bOut, cOut, aMid, bMid, cMid, aIn, bIn, cIn].map((v) => v.sub(centroid));

    const verts = [];
    function tri(p1, p2, p3) {
      verts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    }

    tri(pts[0], pts[1], pts[2]);
    tri(pts[6], pts[8], pts[7]);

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

    // Crisp precision rim bevel outline so every crystal facet pops in Night & Day
    const edgeLines = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
    holder.add(edgeLines);

    // Metallic p24 hexamer central rivet
    const rivet = new THREE.Mesh(rivetGeo, rivetMat);
    rivet.position.copy(normal).multiplyScalar(0.058);
    holder.add(rivet);

    facets.push({
      group: holder,
      basePos: centroid.clone(),
      normal,
      spinAxis: new THREE.Vector3(((i % 5) - 2) || 1, ((i * 3) % 5) - 2, ((i * 7) % 5) - 2).normalize()
    });
  }

  ico.dispose();
  return facets;
}

/* ----------------------------------------------------------------------------
   4. Main Sculptural Three.js PBR Studio Controller (+ Built-In 2D Fallback)
   ---------------------------------------------------------------------------- */
export const Scene3D = {
  backend: "none", // "three" | "canvas2d" | "none"
  canvas: null,
  ctx2d: null,
  renderer: null,
  scene: null,
  camera: null,
  darkEnvRT: null,
  lightEnvRT: null,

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

  width: 1280,
  height: 720,
  dpr: 1,
  paused: false,
  reducedMotion: false,
  eventsBound: false,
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
    if (!canvasEl) {
      console.error("[Scene3D] Missing #scene-3d-canvas element.");
      return false;
    }
    this.canvas = canvasEl;

    this.reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.paused = this.reducedMotion;
    this.isLight = document.documentElement.getAttribute("data-theme") === "light";
    this.themeTarget = this.isLight ? 1 : 0;
    this.themeMix = this.themeTarget;
    this.targetW = [1, 0, 0, 0];
    this.currW = [1, 0, 0, 0];
    this.targetP = [0, 0, 0, 0];
    this.currP = [0, 0, 0, 0];

    try {
      this.initThree(canvasEl);
      this.backend = "three";
    } catch (err) {
      console.error("[Scene3D] Three.js WebGL initialization failed; activating 2D optical fallback:", err);
      this.activateFallback2D();
    }

    if (this.backend === "none") return false;

    this.resize();
    this.bindEvents();
    // Guarantee Act 1 (Hero DNA/RNA Crystal Helix) paints synchronously on frame 0!
    this.renderFrame(0);

    if (!this.paused) {
      this.startLoop();
    }
    return true;
  },

  initThree(canvasEl) {
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance"
    });

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    // Keep background strictly transparent so body's sculpted Night/Day gradient & z-index:0 mesh shine through!
    this.scene.background = null;

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / (window.innerHeight || 1), 0.1, 60);
    this.camera.position.set(0, 0.1, 5.85);

    // Build Dual Procedural HDR Studio Environment Maps (safely tolerant of FBO restrictions)
    this.darkEnvRT = createStudioEnvMap(this.renderer, false);
    this.lightEnvRT = createStudioEnvMap(this.renderer, true);
    const initialEnv = this.isLight ? this.lightEnvRT : this.darkEnvRT;
    this.scene.environment = initialEnv ? initialEnv.texture : null;

    this.setupLights();
    this.setupMaterials();
    this.buildAct0Helix();
    this.buildAct1Capsid();
    this.buildAct2Manifold();
    this.buildAct3Editorial();

    this.applyThemeVisuals(this.themeMix, true);

    canvasEl.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      console.error("[Scene3D] WebGL context lost; switching to 2D optical fallback.");
      this.activateFallback2D();
    }, false);
  },

  activateFallback2D() {
    this.stopLoop();
    if (this.renderer) {
      try { this.renderer.dispose(); } catch (e) { /* ignore */ }
      this.renderer = null;
    }
    if (this.darkEnvRT) {
      try { this.darkEnvRT.dispose(); } catch (e) { /* ignore */ }
      this.darkEnvRT = null;
    }
    if (this.lightEnvRT) {
      try { this.lightEnvRT.dispose(); } catch (e) { /* ignore */ }
      this.lightEnvRT = null;
    }
    this.scene = null;
    this.camera = null;

    if (!this.canvas) {
      this.backend = "none";
      return;
    }

    // A canvas that already acquired a WebGL context cannot return a 2D context; replace with a fresh node.
    const parent = this.canvas.parentNode;
    if (parent) {
      const fresh = this.canvas.cloneNode(false);
      parent.replaceChild(fresh, this.canvas);
      this.canvas = fresh;
    }

    const ctx = this.canvas.getContext("2d");
    if (!ctx) {
      console.error("[Scene3D] Unable to initialize 2D fallback context.");
      this.backend = "none";
      return;
    }

    this.ctx2d = ctx;
    this.backend = "canvas2d";
    this.resize();
    this.renderFrame(0);
    if (!this.paused) this.startLoop();
  },

  setupLights() {
    const hemi = new THREE.HemisphereLight(0xf1f7ff, 0x0f172a, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(-4.2, 6.2, 5.8);

    const rimRuby = new THREE.DirectionalLight(0xf43f5e, 1.85);
    rimRuby.position.set(-6.0, -2.0, -3.5);

    const rimTeal = new THREE.DirectionalLight(0x22d3ee, 1.9);
    rimTeal.position.set(6.0, 2.2, -2.8);

    const fillFront = new THREE.DirectionalLight(0xe2e8f0, 0.9);
    fillFront.position.set(1.5, -3.5, 5.0);

    // Dynamic Cursor-Tracking Studio PointLight
    const cursorLight = new THREE.PointLight(0xffffff, 4.2, 16, 1.3);
    cursorLight.position.set(1.5, 0.5, 4.0);

    this.scene.add(hemi, key, rimRuby, rimTeal, fillFront, cursorLight);
    this.lights = { hemi, key, rimRuby, rimTeal, fillFront, cursorLight };
  },

  setupMaterials() {
    // Primary Optical Glass Material — ZERO transmission FBO dependency; 100% crisp on EVERY GPU!
    const opticalGlass = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x162a47),
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.62,
      roughness: 0.06,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.90,
      iridescenceIOR: 1.38,
      iridescenceThicknessRange: [140, 520],
      reflectivity: 1.0,
      ior: 1.5,
      envMapIntensity: 2.35
    });

    // Frosted Crystal Glass for Detached HIV-1 Capsid Facets
    const frostedGlass = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x0f3b38),
      emissiveIntensity: 0.20,
      transparent: true,
      opacity: 0.72,
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      iridescence: 0.85,
      iridescenceIOR: 1.42,
      iridescenceThicknessRange: [180, 480],
      reflectivity: 0.95,
      envMapIntensity: 2.25
    });

    // Crisp Precision Edge Lines for Detached Capsid Facets
    const facetEdge = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.55
    });

    // Translucent Thin Lipid Envelope Membrane Shell (no transmission/transparent conflict)
    const membraneGlass = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 1.0,
      iridescenceIOR: 1.33,
      envMapIntensity: 2.4,
      depthWrite: false,
      side: THREE.FrontSide
    });

    // Brushed Bio-Titanium Satin Metals
    const rubyMetal = new THREE.MeshPhysicalMaterial({
      color: 0xe14658,
      emissive: new THREE.Color(0x691420),
      emissiveIntensity: 0.34,
      metalness: 0.78,
      roughness: 0.20,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      iridescence: 0.22,
      envMapIntensity: 2.05
    });

    const navyMetal = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      emissive: new THREE.Color(0x102a54),
      emissiveIntensity: 0.28,
      metalness: 0.80,
      roughness: 0.20,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      iridescence: 0.24,
      envMapIntensity: 2.1
    });

    const tealMetal = new THREE.MeshPhysicalMaterial({
      color: 0x14b8a6,
      emissive: new THREE.Color(0x09453e),
      emissiveIntensity: 0.32,
      metalness: 0.78,
      roughness: 0.20,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      iridescence: 0.25,
      envMapIntensity: 2.1
    });

    const pearlTitanium = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      emissive: new THREE.Color(0x1e293b),
      emissiveIntensity: 0.14,
      metalness: 0.85,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.10,
      iridescence: 0.28,
      envMapIntensity: 2.15
    });

    // Luminous Bio-Core Material (Dual-RNA Core & Fiber-Optic Pulses)
    const rnaGlow = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: new THREE.Color(0xe54858),
      emissiveIntensity: 1.25,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 1.0,
      envMapIntensity: 1.8
    });

    const pulseGlow = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x14b8a6),
      emissiveIntensity: 1.35,
      roughness: 0.14,
      metalness: 0.20,
      clearcoat: 1.0,
      envMapIntensity: 1.8
    });

    this.mats = {
      opticalGlass,
      frostedGlass,
      facetEdge,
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
    const height = 5.85;
    const radius = 1.02;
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

    // Sculptural crystal ribbons enclosing gleaming brushed bio-titanium cores
    const outerTubeA = new THREE.Mesh(new THREE.TubeGeometry(curveA, 200, 0.118, 18, false), this.mats.opticalGlass);
    const outerTubeB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 200, 0.118, 18, false), this.mats.opticalGlass);
    const innerCoreA = new THREE.Mesh(new THREE.TubeGeometry(curveA, 160, 0.048, 12, false), this.mats.tealMetal);
    const innerCoreB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 160, 0.048, 12, false), this.mats.rubyMetal);
    outerTubeA.renderOrder = 2;
    outerTubeB.renderOrder = 2;
    group.add(innerCoreA, innerCoreB, outerTubeA, outerTubeB);

    // 32 Beveled Rounded-Capsule Nucleotide Base-Pair Rungs via InstancedMesh
    const rungCount = 32;
    const capGeo = new THREE.CapsuleGeometry(0.042, 0.68, 6, 14);
    const rubyRungs = new THREE.InstancedMesh(capGeo, this.mats.rubyMetal, rungCount);
    const tealRungs = new THREE.InstancedMesh(capGeo, this.mats.tealMetal, rungCount);
    const pearlRungs = new THREE.InstancedMesh(capGeo, this.mats.pearlTitanium, rungCount);
    const beadGeo = new THREE.SphereGeometry(0.078, 16, 16);
    const centerBeads = new THREE.InstancedMesh(beadGeo, this.mats.opticalGlass, rungCount);

    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let rIdx = 0;
    let tIdx = 0;
    let pIdx = 0;

    for (let i = 0; i < rungCount; i++) {
      const u = (i + 0.5) / rungCount;
      const pA = curveA.getPointAt(u);
      const pB = curveB.getPointAt(u);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const dir = pB.clone().sub(pA);
      const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());

      const q1Mid = pA.clone().lerp(mid, 0.52);
      dummy.position.copy(q1Mid);
      dummy.quaternion.copy(q);
      dummy.scale.set(1, (len * 0.45) / 0.76, 1);
      dummy.updateMatrix();
      if (i % 2 === 0) rubyRungs.setMatrixAt(rIdx++, dummy.matrix);
      else tealRungs.setMatrixAt(tIdx++, dummy.matrix);

      const q2Mid = mid.clone().lerp(pB, 0.48);
      dummy.position.copy(q2Mid);
      dummy.quaternion.copy(q);
      dummy.scale.set(1, (len * 0.45) / 0.76, 1);
      dummy.updateMatrix();
      if (i % 3 === 0) pearlRungs.setMatrixAt(pIdx++, dummy.matrix);
      else if (i % 2 === 0) tealRungs.setMatrixAt(tIdx++, dummy.matrix);
      else rubyRungs.setMatrixAt(rIdx++, dummy.matrix);

      dummy.position.copy(mid);
      dummy.quaternion.identity();
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      centerBeads.setMatrixAt(i, dummy.matrix);
    }

    rubyRungs.count = rIdx;
    tealRungs.count = tIdx;
    pearlRungs.count = pIdx;
    [rubyRungs, tealRungs, pearlRungs, centerBeads].forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
    });
    centerBeads.renderOrder = 2;

    group.add(rubyRungs, tealRungs, pearlRungs, centerBeads);

    // Refined atmospheric optical bokeh motes (max ~220 subtle sprites)
    const moteCount = window.innerWidth < 768 ? 100 : 220;
    const mPos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const ang = i * 2.399963;
      const r = 1.45 + (((i * 37) % 100) / 100) * 2.95;
      mPos[i * 3] = Math.cos(ang) * r;
      mPos[i * 3 + 1] = ((((i * 53) % 100) / 100) - 0.5) * 6.5;
      mPos[i * 3 + 2] = Math.sin(ang) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.14,
      map: createBokehTexture(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.helixBokeh = new THREE.Points(moteGeo, moteMat);
    group.add(this.helixBokeh);

    group.rotation.z = -0.25;
    group.visible = true;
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

    // 1. 20 Detached Beveled Frosted-Glass Capsid Facets (explode radially along normals!)
    this.capsidFacets = createDetachedCapsidFacets(
      1.28,
      this.mats.frostedGlass,
      this.mats.navyMetal,
      this.mats.facetEdge
    );
    this.capsidFacets.forEach((f) => coreSpin.add(f.group));

    // 2. 12 Metallic-Glass gp120/gp41 Envelope Trimer Spikes
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map((v) => new THREE.Vector3(v[0], v[1], v[2]).normalize());

    const stalkGeo = new THREE.CapsuleGeometry(0.028, 0.36, 6, 12);
    const lobeGeo = new THREE.SphereGeometry(0.068, 16, 16);
    const up = new THREE.Vector3(0, 1, 0);

    this.capsidSpikes = rawVerts.map((dir, i) => {
      const spikeGroup = new THREE.Group();
      const stalk = new THREE.Mesh(stalkGeo, this.mats.pearlTitanium);
      stalk.position.y = 0.20;
      spikeGroup.add(stalk);

      const headMat = i % 2 === 0 ? this.mats.rubyMetal : this.mats.tealMetal;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const lobe = new THREE.Mesh(lobeGeo, headMat);
        lobe.position.set(Math.cos(a) * 0.058, 0.42, Math.sin(a) * 0.058);
        spikeGroup.add(lobe);
      }

      spikeGroup.quaternion.setFromUnitVectors(up, dir);
      spikeGroup.position.copy(dir).multiplyScalar(1.26);
      coreSpin.add(spikeGroup);
      return { group: spikeGroup, dir };
    });

    // 3. Translucent Iridescent Lipid Bilayer Envelope Shell
    this.capsidShell = new THREE.Mesh(new THREE.SphereGeometry(1.48, 36, 36), this.mats.membraneGlass);
    this.capsidShell.renderOrder = 3;
    coreSpin.add(this.capsidShell);

    // 4. Glowing Coiled Dual-RNA Helical Core Revealed During Exploded View
    const rnaGroup = new THREE.Group();
    for (let s = 0; s < 2; s++) {
      const pts = [];
      for (let i = 0; i <= 44; i++) {
        const u = i / 44;
        const a = u * Math.PI * 4.2 + s * Math.PI;
        const r = 0.24 + Math.sin(u * Math.PI) * 0.36;
        pts.push(new THREE.Vector3(Math.cos(a) * r, (u - 0.5) * 1.40, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const rnaTube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 110, 0.048, 12, false),
        s === 0 ? this.mats.rnaGlow : this.mats.tealMetal
      );
      rnaGroup.add(rnaTube);
    }
    coreSpin.add(rnaGroup);
    this.capsidRnaGroup = rnaGroup;

    // 5. Orbiting Sculpted CAR-T Receptor Rings
    const cartGroup = new THREE.Group();
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.028, 14, 110), this.mats.opticalGlass);
    ringA.rotation.set(1.12, 0.35, 0.2);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.020, 14, 110), this.mats.pearlTitanium);
    ringB.rotation.set(-0.92, 0.45, -0.4);
    cartGroup.add(ringA, ringB);

    const receptorGeo = new THREE.OctahedronGeometry(0.092, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const node = new THREE.Mesh(receptorGeo, i % 2 === 0 ? this.mats.navyMetal : this.mats.tealMetal);
      node.position.set(Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0);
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
    const hubGlassGeo = new THREE.SphereGeometry(0.32, 32, 32);
    const hubCoreGeo = new THREE.SphereGeometry(0.15, 24, 24);
    const anchorGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const crownGeo = new THREE.OctahedronGeometry(0.28, 0);

    // Clinical Triage & Survival Crown Crystal (Top)
    const crownPos = new THREE.Vector3(0, 1.52, 0);
    const crownOuter = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 32), this.mats.opticalGlass);
    crownOuter.position.copy(crownPos);
    crownOuter.renderOrder = 2;
    const crownInner = new THREE.Mesh(crownGeo, this.mats.rubyMetal);
    crownInner.position.copy(crownPos);
    group.add(crownInner, crownOuter);

    // 6 Sculptural Glass Biological Pillar Hubs arranged in hexagonal ring
    const pillarMats = [
      this.mats.tealMetal, this.mats.rubyMetal, this.mats.navyMetal,
      this.mats.tealMetal, this.mats.rubyMetal, this.mats.pearlTitanium
    ];
    const pillarPositions = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const pos = new THREE.Vector3(Math.cos(a) * 1.52, (i % 2 === 0 ? 0.14 : -0.10), Math.sin(a) * 1.52);
      pillarPositions.push(pos);

      const metalCore = new THREE.Mesh(hubCoreGeo, pillarMats[i]);
      metalCore.position.copy(pos);
      const glassHub = new THREE.Mesh(hubGlassGeo, this.mats.opticalGlass);
      glassHub.position.copy(pos);
      glassHub.renderOrder = 2;
      group.add(metalCore, glassHub);
    }

    // 12 Multi-Tissue Genomic Input Anchor Nodes (Lower Ring)
    const inputPositions = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 2.08 + (i % 2) * 0.28;
      const pos = new THREE.Vector3(Math.cos(a) * r, -1.30 + (i % 2) * 0.16, Math.sin(a) * r);
      inputPositions.push(pos);
      const anchor = new THREE.Mesh(anchorGeo, i % 2 === 0 ? this.mats.navyMetal : this.mats.pearlTitanium);
      anchor.position.copy(pos);
      group.add(anchor);
    }

    // Smooth Curved Fiber-Optic TubeGeometry Arcs + Animated Traveling Pulse Beads
    const pulseGeo = new THREE.SphereGeometry(0.060, 16, 16);
    const curves = [];

    for (let i = 0; i < 12; i++) {
      const src = inputPositions[i];
      const dst = pillarPositions[Math.floor(i / 2)];
      const ctrl = src.clone().lerp(dst, 0.5);
      ctrl.y -= 0.18;
      ctrl.multiplyScalar(1.12);
      const curve = new THREE.CatmullRomCurve3([src, ctrl, dst]);
      curves.push({ curve, phase: (i * 0.13) % 1, speed: 0.34, isUpper: false });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.020, 8, false), this.mats.opticalGlass);
      group.add(tube);
    }

    for (let j = 0; j < 6; j++) {
      const src = pillarPositions[j];
      const ctrl = src.clone().lerp(crownPos, 0.52);
      ctrl.multiplyScalar(1.22);
      const curve = new THREE.CatmullRomCurve3([src, ctrl, crownPos]);
      curves.push({ curve, phase: (j * 0.19) % 1, speed: 0.42, isUpper: true });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.027, 10, false), this.mats.opticalGlass);
      group.add(tube);

      const next = pillarPositions[(j + 1) % 6];
      const latMid = src.clone().lerp(next, 0.5).multiplyScalar(1.14);
      const latCurve = new THREE.CatmullRomCurve3([src, latMid, next]);
      const latTube = new THREE.Mesh(new THREE.TubeGeometry(latCurve, 28, 0.017, 8, false), this.mats.pearlTitanium);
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
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.028, 12, 120), this.mats.pearlTitanium);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.105, 24, 140), this.mats.opticalGlass);
    ringOuter.renderOrder = 2;
    const ringTilt = new THREE.Mesh(new THREE.TorusGeometry(3.38, 0.042, 16, 120), this.mats.frostedGlass);
    ringTilt.rotation.set(0.62, 0.35, 0);
    ringTilt.renderOrder = 2;

    const orbGeo = new THREE.SphereGeometry(0.092, 20, 20);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const orb = new THREE.Mesh(
        orbGeo,
        i % 3 === 0 ? this.mats.rubyMetal : i % 3 === 1 ? this.mats.tealMetal : this.mats.navyMetal
      );
      orb.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0);
      ringOuter.add(orb);
    }

    group.add(ringInner, ringOuter, ringTilt);
    group.rotation.set(0.45, -0.22, 0.14);
    group.visible = false;
    this.scene.add(group);
    this.groups.act3 = group;
  },

  /* --------------------------------------------------------------------------
     Dual-Theme Studio Environment & PBR Material Calibration
     -------------------------------------------------------------------------- */
  applyThemeVisuals(mix, swapEnv) {
    if (this.backend !== "three" || !this.scene || !this.mats || !this.lights || !this.renderer) return;

    if (swapEnv) {
      const envRT = this.isLight ? this.lightEnvRT : this.darkEnvRT;
      this.scene.environment = envRT ? envRT.texture : null;
    }

    this.renderer.toneMappingExposure = lerp(1.18, 1.10, mix);

    // Calibrate lights for Night Cryo-EM vs Day Industrial Alabaster Studio
    this.lights.hemi.intensity = lerp(1.10, 1.55, mix);
    this.lights.key.intensity = lerp(2.45, 2.85, mix);
    this.lights.rimRuby.intensity = lerp(1.85, 1.15, mix);
    this.lights.rimTeal.intensity = lerp(1.90, 1.10, mix);
    this.lights.cursorLight.intensity = lerp(4.2, 2.9, mix);

    // Calibrate Optical Glass & Frosted Crystal so Day Mode pops crisply like smoked Leica glass!
    this.mats.opticalGlass.color.setHex(this.isLight ? 0x243b5a : 0xdbeafe);
    this.mats.opticalGlass.emissive.setHex(this.isLight ? 0x0f172a : 0x162a47);
    this.mats.opticalGlass.emissiveIntensity = lerp(0.24, 0.08, mix);
    this.mats.opticalGlass.opacity = lerp(0.62, 0.56, mix);
    this.mats.opticalGlass.envMapIntensity = lerp(2.35, 2.55, mix);

    this.mats.frostedGlass.color.setHex(this.isLight ? 0x1e3557 : 0xe0f2fe);
    this.mats.frostedGlass.emissive.setHex(this.isLight ? 0x0f2b28 : 0x0f3b38);
    this.mats.frostedGlass.emissiveIntensity = lerp(0.20, 0.06, mix);
    this.mats.frostedGlass.opacity = lerp(0.72, 0.74, mix);
    this.mats.frostedGlass.envMapIntensity = lerp(2.25, 2.45, mix);

    this.mats.facetEdge.color.setHex(this.isLight ? 0x0f172a : 0x7dd3fc);
    this.mats.facetEdge.opacity = lerp(0.55, 0.42, mix);

    this.mats.membraneGlass.color.setHex(this.isLight ? 0x1e3a5f : 0x93c5fd);
    this.mats.membraneGlass.opacity = lerp(0.22, 0.18, mix);

    // Rich Jewel Metals in Day Mode vs Bioluminescent Satin Metals in Night Mode
    this.mats.rubyMetal.color.setHex(this.isLight ? 0x9e2a2b : 0xe14658);
    this.mats.rubyMetal.emissiveIntensity = lerp(0.36, 0.08, mix);

    this.mats.tealMetal.color.setHex(this.isLight ? 0x0c5249 : 0x14b8a6);
    this.mats.tealMetal.emissiveIntensity = lerp(0.34, 0.08, mix);

    this.mats.navyMetal.color.setHex(this.isLight ? 0x162a47 : 0x3b82f6);
    this.mats.navyMetal.emissiveIntensity = lerp(0.30, 0.06, mix);

    this.mats.pearlTitanium.color.setHex(this.isLight ? 0x334155 : 0xe2e8f0);
    this.mats.pearlTitanium.emissiveIntensity = lerp(0.14, 0.04, mix);

    this.mats.rnaGlow.emissiveIntensity = lerp(1.30, 0.42, mix);
    this.mats.pulseGlow.emissiveIntensity = lerp(1.40, 0.50, mix);

    if (this.helixBokeh) {
      this.helixBokeh.material.color.setHex(this.isLight ? 0x1e3557 : 0x7dd3fc);
      this.helixBokeh.material.opacity = lerp(0.40, 0.24, mix);
      this.helixBokeh.material.blending = this.isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      this.helixBokeh.material.needsUpdate = true;
    }
  },

  /* --------------------------------------------------------------------------
     Lifecycle, Events & Public Control API
     -------------------------------------------------------------------------- */
  bindEvents() {
    if (this.eventsBound) return;
    this.eventsBound = true;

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
      } else if (!this.paused && this.backend !== "none") {
        this.lastTs = performance.now();
        this.startLoop();
      }
    });
  },

  resize() {
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.backend === "three" && this.renderer && this.camera) {
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.width, this.height, false);
      this.camera.aspect = this.width / (this.height || 1);
      this.camera.updateProjectionMatrix();
    } else if (this.backend === "canvas2d" && this.canvas && this.ctx2d) {
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx2d.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  },

  setTheme(themeName) {
    this.isLight = themeName === "light";
    this.themeTarget = this.isLight ? 1 : 0;
    if (this.backend === "three") {
      this.applyThemeVisuals(this.themeMix, true);
    }
    if (this.paused || this.backend === "canvas2d") {
      if (this.paused) this.themeMix = this.themeTarget;
      if (this.backend === "three") this.applyThemeVisuals(this.themeMix, true);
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
    } else if (this.backend !== "none") {
      this.lastTs = performance.now();
      this.startLoop();
    }
  },

  isPaused() { return this.paused; },
  getBackend() { return this.backend; },

  startLoop() {
    if (this.rafId !== null || this.backend === "none") return;
    this.lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.renderFrame(dt);
      if (!this.paused && !document.hidden && this.backend !== "none") {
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
     60fps Frame Update (Three.js PBR Primary + Canvas 2D Fallback)
     -------------------------------------------------------------------------- */
  renderFrame(dt) {
    this.elapsed += dt;

    if (Math.abs(this.themeMix - this.themeTarget) > 0.002) {
      this.themeMix = lerp(this.themeMix, this.themeTarget, dt > 0 ? 1 - Math.exp(-dt * 6.5) : 1);
      if (this.backend === "three") this.applyThemeVisuals(this.themeMix, false);
    }

    const pDamp = dt > 0 ? 1 - Math.exp(-dt * 5.8) : 1;
    const sDamp = dt > 0 ? 1 - Math.exp(-dt * 5.2) : 1;
    this.currPX = lerp(this.currPX, this.targetPX, pDamp);
    this.currPY = lerp(this.currPY, this.targetPY, pDamp);

    for (let i = 0; i < 4; i++) {
      this.currW[i] = lerp(this.currW[i], this.targetW[i], sDamp);
      this.currP[i] = lerp(this.currP[i], this.targetP[i], sDamp);
    }

    if (this.backend === "three") {
      try {
        this.renderThreeFrame();
      } catch (err) {
        console.error("[Scene3D] WebGL render error; switching to 2D optical fallback:", err);
        this.activateFallback2D();
      }
    } else if (this.backend === "canvas2d") {
      this.renderCanvas2DFrame();
    }
  },

  renderThreeFrame() {
    if (!this.renderer || !this.scene || !this.camera) return;

    const isWide = this.width >= 960;
    const [w0, w1, w2, w3] = this.currW;
    const [p0, p1, p2] = this.currP;

    // --- Act 0: Sculptural DNA/RNA Crystal Helix ---
    const g0 = this.groups.act0;
    if (g0) {
      g0.visible = w0 > 0.02;
      if (g0.visible) {
        const flyT = smoothstep(0.42, 1.0, p0);
        g0.position.x = isWide ? lerp(1.48, 0.0, flyT) : 0.0;
        g0.position.y = Math.sin(this.elapsed * 0.45) * 0.12;
        g0.rotation.y = this.elapsed * 0.30 + p0 * 2.4 + this.currPX * 0.38;
        g0.rotation.x = 0.10 + this.currPY * 0.20;
        const sc = clamp(w0 * (1.0 + flyT * 0.40), 0.01, 2.0);
        g0.scale.setScalar(sc);
      }
    }

    // --- Act 1: Exploded-View HIV-1 Lentiviral Capsid & CAR-T Rings ---
    const g1 = this.groups.act1;
    if (g1) {
      g1.visible = w1 > 0.02;
      if (g1.visible) {
        const explode = smoothstep(0.28, 0.56, p1) * (1.0 - smoothstep(0.76, 1.0, p1) * 0.55);
        g1.position.x = isWide ? lerp(1.38, 1.02, explode) : 0.0;
        g1.position.y = Math.sin(this.elapsed * 0.4) * 0.08;
        g1.scale.setScalar(Math.max(0.01, w1));

        const spin = g1.userData.coreSpin;
        spin.rotation.y = this.elapsed * 0.24 + p1 * 2.2 + this.currPX * 0.36;
        spin.rotation.x = 0.18 + this.currPY * 0.22;

        for (let i = 0; i < this.capsidFacets.length; i++) {
          const f = this.capsidFacets[i];
          f.group.position.copy(f.basePos).addScaledVector(f.normal, explode * 0.74);
          f.group.rotation.set(
            f.spinAxis.x * explode * 0.28,
            f.spinAxis.y * explode * 0.28,
            f.spinAxis.z * explode * 0.28
          );
        }

        for (let i = 0; i < this.capsidSpikes.length; i++) {
          const sp = this.capsidSpikes[i];
          sp.group.position.copy(sp.dir).multiplyScalar(1.26 + explode * 1.08);
        }

        if (this.capsidShell) this.capsidShell.scale.setScalar(1.0 + explode * 0.42);
        if (this.capsidRnaGroup) {
          this.capsidRnaGroup.rotation.y = this.elapsed * 0.55;
          this.capsidRnaGroup.scale.setScalar(1.0 + explode * 0.24);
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
    const n0 = w0 / sum;
    const n1 = w1 / sum;
    const n2 = w2 / sum;
    const n3 = w3 / sum;
    const fly0 = smoothstep(0.42, 1.0, p0);

    const camZ =
      lerp(lerp(5.85, 4.7, smoothstep(0.0, 0.42, p0)), 2.25, fly0) * n0 +
      lerp(6.0, 5.4, smoothstep(0.0, 0.5, p1)) * n1 +
      lerp(6.2, 5.5, Math.sin(p2 * Math.PI)) * n2 +
      7.4 * n3;

    const camX = this.currPX * 0.42;
    const camY = 0.10 - this.currPY * 0.26;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(isWide ? 0.28 * (n0 + n1) : 0, 0, 0);

    this.lights.cursorLight.position.set(
      (isWide ? 1.15 : 0) + this.currPX * 3.8,
      0.4 - this.currPY * 2.4,
      Math.max(2.0, camZ - 2.1)
    );

    this.renderer.render(this.scene, this.camera);
  },

  /* --------------------------------------------------------------------------
     High-Craft 3D-Projected Canvas 2D Fallback (All 4 Acts, Dual Night/Day)
     -------------------------------------------------------------------------- */
  renderCanvas2DFrame() {
    const ctx = this.ctx2d;
    if (!ctx) return;
    const W = this.width;
    const H = this.height;
    ctx.clearRect(0, 0, W, H);

    const isWide = W >= 960;
    const pal = this.isLight
      ? {
          ruby: "rgba(158, 42, 43, ",
          teal: "rgba(12, 82, 73, ",
          navy: "rgba(22, 42, 71, ",
          glass: "rgba(30, 53, 87, ",
          spec: "rgba(255, 255, 255, "
        }
      : {
          ruby: "rgba(229, 72, 88, ",
          teal: "rgba(20, 184, 166, ",
          navy: "rgba(96, 165, 250, ",
          glass: "rgba(219, 234, 254, ",
          spec: "rgba(255, 255, 255, "
        };

    const focal = Math.min(W, H) * 0.78;
    const [w0, w1, w2, w3] = this.currW;
    const [p0, p1, p2] = this.currP;

    const project = (x, y, z, cx, cy, rx, ry) => {
      const cyR = Math.cos(ry), syR = Math.sin(ry);
      const x1 = x * cyR + z * syR;
      const z1 = -x * syR + z * cyR;
      const cxR = Math.cos(rx), sxR = Math.sin(rx);
      const y2 = y * cxR - z1 * sxR;
      const z2 = y * sxR + z1 * cxR;
      const depth = 6.2 - z2;
      const s = focal / Math.max(1.2, depth);
      return { x: cx + x1 * s, y: cy - y2 * s, s, z: z2 };
    };

    // Act 0 Fallback: Projected 3D Double Helix
    if (w0 > 0.03) {
      const cx = (isWide ? W * 0.67 : W * 0.5) + this.currPX * 26;
      const cy = H * 0.5 + this.currPY * 18;
      const ry = this.elapsed * 0.45 + p0 * 2.4 + this.currPX * 0.4;
      const rx = 0.14 + this.currPY * 0.2;
      const nodes = [];
      const steps = 34;

      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1);
        const y = (u - 0.5) * 4.4;
        const th = u * Math.PI * 5.0;
        const a = project(Math.cos(th) * 0.95, y, Math.sin(th) * 0.95, cx, cy, rx, ry);
        const b = project(Math.cos(th + 2.38) * 0.95, y, Math.sin(th + 2.38) * 0.95, cx, cy, rx, ry);
        nodes.push({ z: (a.z + b.z) * 0.5, a, b, i });
      }
      nodes.sort((u, v) => u.z - v.z);

      ctx.save();
      ctx.globalAlpha = clamp(w0, 0, 1);
      nodes.forEach(({ a, b, i }) => {
        const depthA = clamp((a.z + 2.2) / 4.0, 0.25, 0.95);
        ctx.strokeStyle = (i % 2 === 0 ? pal.ruby : pal.teal) + (depthA * 0.65).toFixed(2) + ")";
        ctx.lineWidth = Math.max(1.5, a.s * 0.035);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        [
          { pt: a, col: pal.teal },
          { pt: b, col: pal.ruby }
        ].forEach(({ pt, col }) => {
          const r = Math.max(3, pt.s * 0.075);
          const g = ctx.createRadialGradient(pt.x - r * 0.3, pt.y - r * 0.3, r * 0.1, pt.x, pt.y, r);
          g.addColorStop(0, pal.spec + "0.9)");
          g.addColorStop(0.5, col + "0.78)");
          g.addColorStop(1, pal.glass + "0.15)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      ctx.restore();
    }

    // Act 1 Fallback: Exploding Geodesic Viral Capsid + Orbiting CAR-T Ring
    if (w1 > 0.03) {
      const cx = (isWide ? W * 0.66 : W * 0.5) + this.currPX * 24;
      const cy = H * 0.5 + this.currPY * 16;
      const explode = smoothstep(0.28, 0.56, p1) * (1.0 - smoothstep(0.76, 1.0, p1) * 0.55);
      const ry = this.elapsed * 0.35 + p1 * 2.2 + this.currPX * 0.4;
      const rx = 0.22 + this.currPY * 0.2;
      const phi = (1 + Math.sqrt(5)) / 2;
      const verts = [
        [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
        [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
        [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
      ].map((v) => {
        const l = Math.hypot(v[0], v[1], v[2]);
        const r = 1.25 + explode * 0.85;
        return project((v[0] / l) * r, (v[1] / l) * r, (v[2] / l) * r, cx, cy, rx, ry);
      });

      ctx.save();
      ctx.globalAlpha = clamp(w1, 0, 1);
      ctx.strokeStyle = pal.glass + "0.42)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < verts.length; i++) {
        for (let j = i + 1; j < verts.length; j++) {
          const dx = verts[i].x - verts[j].x;
          const dy = verts[i].y - verts[j].y;
          if (Math.hypot(dx, dy) < Math.min(W, H) * (0.28 + explode * 0.14)) {
            ctx.beginPath();
            ctx.moveTo(verts[i].x, verts[i].y);
            ctx.lineTo(verts[j].x, verts[j].y);
            ctx.stroke();
          }
        }
      }
      verts.forEach((pt, idx) => {
        const r = Math.max(4, pt.s * 0.085);
        ctx.fillStyle = (idx % 2 === 0 ? pal.ruby : pal.teal) + "0.82)";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Act 2 Fallback: 6-Pillar Multi-Omics Neural Manifold
    if (w2 > 0.03) {
      const cx = (isWide ? W * 0.65 : W * 0.5) + this.currPX * 20;
      const cy = H * 0.5 + this.currPY * 14;
      const ry = this.elapsed * 0.28 + p2 * 1.8 + this.currPX * 0.35;
      const rx = 0.25 + this.currPY * 0.15;
      const crown = project(0, 1.45, 0, cx, cy, rx, ry);
      const hubs = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        hubs.push(project(Math.cos(a) * 1.45, i % 2 === 0 ? 0.12 : -0.1, Math.sin(a) * 1.45, cx, cy, rx, ry));
      }

      ctx.save();
      ctx.globalAlpha = clamp(w2, 0, 1);
      ctx.strokeStyle = pal.teal + "0.45)";
      ctx.lineWidth = 1.6;
      hubs.forEach((h, i) => {
        const nx = hubs[(i + 1) % 6];
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(crown.x, crown.y);
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(nx.x, nx.y);
        ctx.stroke();

        ctx.fillStyle = (i % 2 === 0 ? pal.teal : pal.ruby) + "0.78)";
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(6, h.s * 0.13), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = pal.ruby + "0.86)";
      ctx.beginPath();
      ctx.arc(crown.x, crown.y, Math.max(8, crown.s * 0.17), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Act 3 Fallback: Serene Editorial Glass Ring
    if (w3 > 0.03) {
      const cx = (isWide ? W * 0.54 : W * 0.5) + this.currPX * 16;
      const cy = H * 0.52 + this.currPY * 12;
      const rx = Math.min(W, H) * 0.34;
      ctx.save();
      ctx.globalAlpha = clamp(w3 * 0.65, 0, 1);
      ctx.strokeStyle = pal.glass + "0.35)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, rx * 0.42, -0.22 + Math.sin(this.elapsed * 0.15) * 0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
};

// Expose controller on window for clean inspection/debugging while keeping ES module export primary
if (typeof window !== "undefined") {
  window.Scene3D = Scene3D;
}
