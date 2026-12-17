/**
 * ============================================================================
 * ZERO-DEPENDENCY 3D SCIENTIFIC CANVAS ENGINE (scene3d.js)
 * ============================================================================
 * Custom real-time 3D projection, rotation matrix, painter's Z-buffer sorting,
 * depth-of-field attenuation, and specular sphere shading renderer on HTML5
 * <canvas> — zero external CDNs, zero WebGL failures, retina DPR scaling.
 *
 * Four Scroll-Morphing & Selectable Scientific Scenes:
 *   0 — DNA / RNA Double Helix & Viral Genome (Hero)
 *   1 — Lentiviral Vector Capsid & Cellular Lab Field (Research)
 *   2 — 3D Statistical Manifold & Pathway-Aware Neural Graph (Projects)
 *   3 — Minimal Geometric Molecular Lattice (Publications / CV / Skills)
 * ============================================================================
 */
(function () {
  "use strict";

  const PALETTES = {
    dark: {
      isDark: true,
      crimson: [217, 70, 70],
      crimsonDeep: [158, 42, 43],
      teal: [20, 184, 166],
      tealDeep: [15, 107, 94],
      cyan: [77, 187, 213],
      gold: [230, 171, 2],
      slate: [148, 163, 184],
      grid: [148, 163, 184],
      specular: "rgba(255, 255, 255, 0.92)",
      glowBoost: 1.0,
      lineAlphaScale: 1.0,
      nodeAlphaScale: 1.0,
      ambientTop: "rgba(20, 184, 166, 0.08)",
      ambientBottom: "rgba(217, 70, 70, 0.06)"
    },
    light: {
      isDark: false,
      crimson: [158, 42, 43],
      crimsonDeep: [122, 28, 30],
      teal: [15, 76, 69],
      tealDeep: [12, 60, 54],
      cyan: [43, 142, 173],
      gold: [176, 122, 8],
      slate: [30, 53, 87],
      grid: [30, 53, 87],
      specular: "rgba(255, 255, 255, 0.85)",
      glowBoost: 0.0,
      lineAlphaScale: 0.85,
      nodeAlphaScale: 0.94,
      ambientTop: "rgba(15, 76, 69, 0.055)",
      ambientBottom: "rgba(158, 42, 43, 0.04)"
    }
  };

  function rgba(rgb, alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a.toFixed(3) + ")";
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /* --------------------------------------------------------------------------
     3D Geometry Builders (Computed Once at Startup)
     -------------------------------------------------------------------------- */

  // Scene 0: DNA / RNA Double Helix + Chromatin Particles
  function buildHelixGeometry() {
    const steps = 38;
    const turns = 2.35;
    const radius = 0.72;
    const height = 4.15;
    const groovePhase = 2.38; // Realistic B-DNA major/minor groove asymmetry
    const pairs = [];

    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      const y = (u - 0.5) * height;
      const theta = u * Math.PI * 2 * turns;
      const a = {
        x: Math.cos(theta) * radius,
        y: y,
        z: Math.sin(theta) * radius
      };
      const b = {
        x: Math.cos(theta + groovePhase) * radius,
        y: y,
        z: Math.sin(theta + groovePhase) * radius
      };
      // Deterministic base-pair coding: 0=A-T (crimson/gold), 1=G-C (teal/cyan), 2=RNA-U accent
      const bpType = i % 7 === 3 ? 2 : i % 2;
      pairs.push({ a: a, b: b, bpType: bpType, u: u });
    }

    const particles = [];
    for (let i = 0; i < 42; i++) {
      const phi = (i * 2.399963) % (Math.PI * 2); // Golden angle distribution
      const r = 1.15 + ((i * 37) % 100) / 100 * 1.45;
      const py = (((i * 53) % 100) / 100 - 0.5) * 4.4;
      particles.push({
        x: Math.cos(phi) * r,
        y: py,
        z: Math.sin(phi) * r,
        size: 1.5 + ((i * 19) % 10) * 0.22,
        speed: 0.25 + ((i * 13) % 10) * 0.04,
        phase: i * 0.7,
        tint: i % 3
      });
    }

    return { pairs: pairs, particles: particles };
  }

  // Scene 1: Frequency-2 Geodesic Lentiviral Vector Capsid + Envelope Halos + RNA Core
  function buildCapsidGeometry() {
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    function normalize(v, rad) {
      const len = Math.hypot(v[0], v[1], v[2]) || 1;
      return { x: (v[0] / len) * rad, y: (v[1] / len) * rad, z: (v[2] / len) * rad };
    }

    const radius = 1.18;
    const vertices = rawVerts.map(function (v) {
      return normalize(v, radius);
    });
    const pentamerCount = vertices.length; // First 12 vertices host CAR-T / envelope glycoprotein spikes

    const midpointCache = Object.create(null);
    function getMidpoint(i1, i2) {
      const key = i1 < i2 ? i1 + "_" + i2 : i2 + "_" + i1;
      if (midpointCache[key] !== undefined) return midpointCache[key];
      const a = vertices[i1];
      const b = vertices[i2];
      const m = normalize([(a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5], radius);
      const idx = vertices.length;
      vertices.push(m);
      midpointCache[key] = idx;
      return idx;
    }

    const edgeSet = Object.create(null);
    const edges = [];
    function addEdge(i1, i2) {
      const key = i1 < i2 ? i1 + "_" + i2 : i2 + "_" + i1;
      if (!edgeSet[key]) {
        edgeSet[key] = true;
        edges.push([i1, i2]);
      }
    }

    // Subdivide each icosahedral face into 4 geodesic triangles
    faces.forEach(function (f) {
      const a = getMidpoint(f[0], f[1]);
      const b = getMidpoint(f[1], f[2]);
      const c = getMidpoint(f[2], f[0]);
      const subFaces = [
        [f[0], a, c],
        [f[1], b, a],
        [f[2], c, b],
        [a, b, c]
      ];
      subFaces.forEach(function (sf) {
        addEdge(sf[0], sf[1]);
        addEdge(sf[1], sf[2]);
        addEdge(sf[2], sf[0]);
      });
    });

    // Glycoprotein / CAR-T receptor spikes on the 12 pentamer hubs
    const spikes = [];
    for (let i = 0; i < pentamerCount; i++) {
      const base = vertices[i];
      const scaleOut = 1.32;
      spikes.push({
        baseIndex: i,
        tip: { x: base.x * scaleOut, y: base.y * scaleOut, z: base.z * scaleOut },
        tint: i % 2 === 0 ? "teal" : "crimson"
      });
    }

    // Dual internal ssRNA helical fragments inside viral core
    const rnaStrands = [[], []];
    for (let s = 0; s < 2; s++) {
      const phaseOffset = s * Math.PI;
      for (let i = 0; i < 20; i++) {
        const u = i / 19;
        const a = u * Math.PI * 3.2 + phaseOffset;
        const r = 0.28 + Math.sin(u * Math.PI) * 0.28;
        rnaStrands[s].push({
          x: Math.cos(a) * r,
          y: (u - 0.5) * 1.15,
          z: Math.sin(a) * r
        });
      }
    }

    return {
      vertices: vertices,
      pentamerCount: pentamerCount,
      edges: edges,
      spikes: spikes,
      rnaStrands: rnaStrands
    };
  }

  // Scene 2: 3D Statistical Manifold & Pathway-Aware Neural Network (BINN)
  function buildManifoldGeometry() {
    const gridN = 10;
    const span = 2.6;
    const surfacePts = [];

    for (let gx = 0; gx < gridN; gx++) {
      const row = [];
      for (let gz = 0; gz < gridN; gz++) {
        const nx = (gx / (gridN - 1) - 0.5) * span;
        const nz = (gz / (gridN - 1) - 0.5) * span;
        row.push({ nx: nx, nz: nz });
      }
      surfacePts.push(row);
    }

    // 3-layer BINN neural pathway architecture floating above the manifold
    const layers = [
      // Layer 0: 8 input multi-omics / gene features
      Array.from({ length: 8 }, function (_, i) {
        const a = (i / 8) * Math.PI * 2;
        return { x: Math.cos(a) * 1.25, y: 0.55, z: Math.sin(a) * 1.1, layer: 0, tint: i % 2 === 0 ? "cyan" : "slate" };
      }),
      // Layer 1: 6 biological pathway pillars
      Array.from({ length: 6 }, function (_, i) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const tints = ["teal", "crimson", "cyan", "gold", "teal", "crimson"];
        return { x: Math.cos(a) * 0.85, y: -0.25, z: Math.sin(a) * 0.85, layer: 1, tint: tints[i] };
      }),
      // Layer 2: 2 clinical triage & causal survival hubs
      [
        { x: -0.34, y: -1.05, z: 0.14, layer: 2, tint: "crimson" },
        { x: 0.34, y: -1.05, z: -0.14, layer: 2, tint: "teal" }
      ]
    ];

    const nodes = layers[0].concat(layers[1], layers[2]);
    const connections = [];

    // Sparse biologically constrained connections (Layer 0 -> Layer 1)
    for (let i = 0; i < 8; i++) {
      const p1 = 8 + (i % 6);
      const p2 = 8 + ((i + 2) % 6);
      connections.push({ from: i, to: p1, pulseOffset: i * 0.13 });
      connections.push({ from: i, to: p2, pulseOffset: i * 0.19 + 0.4 });
    }
    // Pathway hubs -> Clinical output hubs (Layer 1 -> Layer 2)
    for (let j = 0; j < 6; j++) {
      connections.push({ from: 8 + j, to: 14 + (j % 2), pulseOffset: j * 0.17 });
      if (j % 2 === 0) {
        connections.push({ from: 8 + j, to: 15, pulseOffset: j * 0.21 + 0.5 });
      }
    }

    return { gridN: gridN, surfacePts: surfacePts, nodes: nodes, connections: connections };
  }

  // Scene 3: Calm Low-Density 3D Molecular Lattice
  function buildLatticeGeometry() {
    const nodes = [];
    const edges = [];
    const cols = 5;
    const rows = 4;
    const depth = 2;

    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < depth; iz++) {
          const offset = (iy % 2) * 0.55;
          const x = (ix - (cols - 1) * 0.5) * 1.45 + offset - 0.25;
          const y = (iy - (rows - 1) * 0.5) * 1.15;
          const z = (iz - 0.5) * 1.35 + Math.sin(ix + iy) * 0.25;
          nodes.push({
            x: x,
            y: y,
            z: z,
            tint: (ix + iy + iz) % 3
          });
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(
          nodes[i].x - nodes[j].x,
          nodes[i].y - nodes[j].y,
          nodes[i].z - nodes[j].z
        );
        if (d < 1.62) {
          edges.push([i, j]);
        }
      }
    }

    return { nodes: nodes, edges: edges };
  }

  /* --------------------------------------------------------------------------
     Main Renderer Engine
     -------------------------------------------------------------------------- */
  const Engine = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    theme: "dark",
    targetScene: 0,
    weights: [1, 0, 0, 0],
    paused: false,
    reducedMotion: false,
    rafId: null,
    lastTime: 0,
    elapsed: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPX: 0,
    smoothPY: 0,
    scrollRatio: 0,
    geometries: null,

    init: function (canvasEl) {
      if (!canvasEl) return;
      this.canvas = canvasEl;
      this.ctx = canvasEl.getContext("2d", { alpha: true });
      if (!this.ctx) return;

      this.reducedMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.paused = this.reducedMotion;

      this.geometries = {
        helix: buildHelixGeometry(),
        capsid: buildCapsidGeometry(),
        manifold: buildManifoldGeometry(),
        lattice: buildLatticeGeometry()
      };

      this.theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      this.resize();
      this.bindEvents();

      if (this.paused) {
        this.renderFrame(0);
      } else {
        this.startLoop();
      }
    },

    bindEvents: function () {
      const self = this;
      let resizeTimer = null;

      window.addEventListener(
        "resize",
        function () {
          window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(function () {
            self.resize();
            if (self.paused) self.renderFrame(0);
          }, 90);
        },
        { passive: true }
      );

      window.addEventListener(
        "pointermove",
        function (e) {
          if (self.width <= 0 || self.height <= 0) return;
          self.pointerX = (e.clientX / self.width - 0.5) * 2;
          self.pointerY = (e.clientY / self.height - 0.5) * 2;
        },
        { passive: true }
      );

      window.addEventListener(
        "scroll",
        function () {
          const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          self.scrollRatio = clamp((window.scrollY || window.pageYOffset) / maxScroll, 0, 1);
        },
        { passive: true }
      );

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          self.stopLoop();
        } else if (!self.paused) {
          self.lastTime = performance.now();
          self.startLoop();
        }
      });
    },

    resize: function () {
      if (!this.canvas || !this.ctx) return;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    },

    setTheme: function (themeName) {
      this.theme = themeName === "light" ? "light" : "dark";
      if (this.paused) this.renderFrame(0);
    },

    setScene: function (index) {
      const idx = clamp(Number(index) || 0, 0, 3);
      this.targetScene = idx;
      if (this.paused) {
        this.weights = [0, 0, 0, 0];
        this.weights[idx] = 1;
        this.renderFrame(0);
      }
    },

    setPaused: function (shouldPause) {
      this.paused = Boolean(shouldPause);
      if (this.paused) {
        this.stopLoop();
        this.renderFrame(0);
      } else {
        this.lastTime = performance.now();
        this.startLoop();
      }
    },

    isPaused: function () {
      return this.paused;
    },

    startLoop: function () {
      if (this.rafId !== null) return;
      const self = this;
      this.lastTime = performance.now();
      function tick(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - self.lastTime) / 1000));
        self.lastTime = now;
        self.renderFrame(dt);
        if (!self.paused && !document.hidden) {
          self.rafId = window.requestAnimationFrame(tick);
        } else {
          self.rafId = null;
        }
      }
      this.rafId = window.requestAnimationFrame(tick);
    },

    stopLoop: function () {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    /* ------------------------------------------------------------------------
       3D Transform & Perspective Projection Helpers
       ------------------------------------------------------------------------ */
    makeTransform: function (rx, ry, rz) {
      return {
        sx: Math.sin(rx), cx: Math.cos(rx),
        sy: Math.sin(ry), cy: Math.cos(ry),
        sz: Math.sin(rz), cz: Math.cos(rz)
      };
    },

    projectPoint: function (p, tr, cx, cy, focal, camZ) {
      // Rotate Y -> X -> Z
      const x1 = p.x * tr.cy - p.z * tr.sy;
      const z1 = p.x * tr.sy + p.z * tr.cy;

      const y2 = p.y * tr.cx - z1 * tr.sx;
      const z2 = p.y * tr.sx + z1 * tr.cx;

      const x3 = x1 * tr.cz - y2 * tr.sz;
      const y3 = x1 * tr.sz + y2 * tr.cz;

      const depth = camZ + z2;
      if (depth <= 0.35) return null;

      const scale = focal / depth;
      return {
        sx: cx + x3 * scale,
        sy: cy + y3 * scale,
        z: z2,
        scale: scale,
        // 0 = closest foreground, 1 = farthest background
        dof: clamp((z2 + 2.4) / 4.8, 0, 1)
      };
    },

    /* ------------------------------------------------------------------------
       Primitive Painters (Depth-Sorted Line Segments & Shaded 3D Spheres)
       ------------------------------------------------------------------------ */
    drawPrimitives: function (ctx, list, pal) {
      // Sort farthest (highest z) to nearest (lowest z)
      list.sort(function (a, b) {
        return b.z - a.z;
      });

      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.kind === "line") {
          ctx.beginPath();
          ctx.moveTo(item.x1, item.y1);
          ctx.lineTo(item.x2, item.y2);
          ctx.strokeStyle = rgba(item.color, item.alpha * pal.lineAlphaScale);
          ctx.lineWidth = item.width;
          ctx.lineCap = "round";
          ctx.stroke();
        } else if (item.kind === "sphere") {
          const r = item.r;
          const alpha = item.alpha * pal.nodeAlphaScale;
          if (r < 0.6 || alpha < 0.02) continue;

          // Optional bioluminescent halo in dark mode for close prominent nodes
          if (pal.glowBoost > 0 && item.glow && r > 2.2) {
            const haloR = r * 2.9;
            const haloGrad = ctx.createRadialGradient(item.x, item.y, r * 0.2, item.x, item.y, haloR);
            haloGrad.addColorStop(0, rgba(item.color, alpha * 0.36));
            haloGrad.addColorStop(1, rgba(item.color, 0));
            ctx.beginPath();
            ctx.arc(item.x, item.y, haloR, 0, Math.PI * 2);
            ctx.fillStyle = haloGrad;
            ctx.fill();
          }

          // Specular shaded 3D sphere
          if (r >= 2.1) {
            const grad = ctx.createRadialGradient(
              item.x - r * 0.32,
              item.y - r * 0.32,
              r * 0.08,
              item.x,
              item.y,
              r
            );
            grad.addColorStop(0, pal.specular);
            grad.addColorStop(0.32, rgba(item.color, alpha));
            grad.addColorStop(
              1,
              rgba(
                [
                  Math.max(0, Math.floor(item.color[0] * 0.48)),
                  Math.max(0, Math.floor(item.color[1] * 0.48)),
                  Math.max(0, Math.floor(item.color[2] * 0.48))
                ],
                alpha * 0.92
              )
            );
            ctx.beginPath();
            ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
            ctx.fillStyle = rgba(item.color, alpha);
            ctx.fill();
          }
        }
      }
    },

    /* ------------------------------------------------------------------------
       Scene 0: DNA / RNA Double Helix & Viral Genome
       ------------------------------------------------------------------------ */
    collectHelix: function (drawList, weight, pal) {
      const geo = this.geometries.helix;
      const isWide = this.width >= 940;
      const cx = isWide ? this.width * 0.74 : this.width * 0.56;
      const cy = this.height * 0.50;
      const focal = Math.min(this.width, this.height) * (isWide ? 0.96 : 0.72);
      const camZ = 5.35;
      const densityDim = isWide ? 1.0 : 0.55;

      const rx = 0.14 + this.smoothPY * 0.24;
      const ry = this.elapsed * 0.34 + this.smoothPX * 0.38;
      const rz = -0.31 + this.smoothPX * 0.06;
      const tr = this.makeTransform(rx, ry, rz);

      const projA = [];
      const projB = [];

      for (let i = 0; i < geo.pairs.length; i++) {
        const pair = geo.pairs[i];
        const pa = this.projectPoint(pair.a, tr, cx, cy, focal, camZ);
        const pb = this.projectPoint(pair.b, tr, cx, cy, focal, camZ);
        projA.push(pa);
        projB.push(pb);

        if (pa && pb) {
          const zMid = (pa.z + pb.z) * 0.5;
          const dofMid = (pa.dof + pb.dof) * 0.5;
          const fade = (1 - dofMid * 0.68) * weight * densityDim;

          // Base-pair color coding (A-T crimson/gold, G-C teal/cyan, RNA-U gold/cyan)
          const leftCol = pair.bpType === 0 ? pal.crimson : pair.bpType === 1 ? pal.teal : pal.gold;
          const rightCol = pair.bpType === 0 ? pal.gold : pair.bpType === 1 ? pal.cyan : pal.cyan;

          const mx = (pa.sx + pb.sx) * 0.5;
          const my = (pa.sy + pb.sy) * 0.5;

          // Split hydrogen-bond rung (left half + right half)
          drawList.push({
            kind: "line",
            x1: pa.sx, y1: pa.sy, x2: mx, y2: my,
            z: zMid + 0.02,
            color: leftCol,
            alpha: 0.42 * fade,
            width: Math.max(0.8, 1.8 * (1 - dofMid * 0.5))
          });
          drawList.push({
            kind: "line",
            x1: mx, y1: my, x2: pb.sx, y2: pb.sy,
            z: zMid + 0.02,
            color: rightCol,
            alpha: 0.42 * fade,
            width: Math.max(0.8, 1.8 * (1 - dofMid * 0.5))
          });

          // Subtle hydrogen-bond center node
          drawList.push({
            kind: "sphere",
            x: mx, y: my,
            z: zMid + 0.01,
            r: Math.max(1.2, 2.3 * (1 - dofMid * 0.45)),
            color: pair.bpType === 2 ? pal.gold : pal.cyan,
            alpha: 0.52 * fade,
            glow: false
          });

          // Sugar-phosphate backbone spheres
          drawList.push({
            kind: "sphere",
            x: pa.sx, y: pa.sy,
            z: pa.z,
            r: Math.max(2.0, 5.1 * (1 - pa.dof * 0.55)),
            color: pal.teal,
            alpha: (0.94 - pa.dof * 0.56) * weight * densityDim,
            glow: pa.dof < 0.42
          });
          drawList.push({
            kind: "sphere",
            x: pb.sx, y: pb.sy,
            z: pb.z,
            r: Math.max(2.0, 5.1 * (1 - pb.dof * 0.55)),
            color: pal.crimson,
            alpha: (0.94 - pb.dof * 0.56) * weight * densityDim,
            glow: pb.dof < 0.42
          });
        }

        // Connect sugar-phosphate backbone segments
        if (i > 0) {
          const prevA = projA[i - 1];
          const prevB = projB[i - 1];
          if (prevA && pa) {
            const dA = (prevA.dof + pa.dof) * 0.5;
            drawList.push({
              kind: "line",
              x1: prevA.sx, y1: prevA.sy, x2: pa.sx, y2: pa.sy,
              z: (prevA.z + pa.z) * 0.5 + 0.04,
              color: pal.teal,
              alpha: (0.72 - dA * 0.5) * weight * densityDim,
              width: Math.max(1.1, 2.8 * (1 - dA * 0.45))
            });
          }
          if (prevB && pb) {
            const dB = (prevB.dof + pb.dof) * 0.5;
            drawList.push({
              kind: "line",
              x1: prevB.sx, y1: prevB.sy, x2: pb.sx, y2: pb.sy,
              z: (prevB.z + pb.z) * 0.5 + 0.04,
              color: pal.crimson,
              alpha: (0.72 - dB * 0.5) * weight * densityDim,
              width: Math.max(1.1, 2.8 * (1 - dB * 0.45))
            });
          }
        }
      }

      // Floating genomic chromatin particles
      for (let i = 0; i < geo.particles.length; i++) {
        const pt = geo.particles[i];
        const driftY = Math.sin(this.elapsed * pt.speed + pt.phase) * 0.22;
        const p = this.projectPoint({ x: pt.x, y: pt.y + driftY, z: pt.z }, tr, cx, cy, focal, camZ);
        if (!p) continue;
        const col = pt.tint === 0 ? pal.cyan : pt.tint === 1 ? pal.teal : pal.crimson;
        drawList.push({
          kind: "sphere",
          x: p.sx, y: p.sy,
          z: p.z,
          r: Math.max(1.0, pt.size * (1 - p.dof * 0.45)),
          color: col,
          alpha: (0.48 - p.dof * 0.34) * weight * densityDim,
          glow: false
        });
      }
    },

    /* ------------------------------------------------------------------------
       Scene 1: Lentiviral Vector Capsid & Cellular Lab Field
       ------------------------------------------------------------------------ */
    collectCapsid: function (drawList, weight, pal) {
      const geo = this.geometries.capsid;
      const isWide = this.width >= 940;
      const cx = isWide ? this.width * 0.72 : this.width * 0.52;
      const cy = this.height * 0.50;
      const focal = Math.min(this.width, this.height) * (isWide ? 1.05 : 0.76);
      const camZ = 5.1;
      const densityDim = isWide ? 0.92 : 0.48;

      const rx = 0.28 + Math.sin(this.elapsed * 0.22) * 0.12 + this.smoothPY * 0.26;
      const ry = this.elapsed * 0.24 + this.smoothPX * 0.36;
      const rz = 0.14;
      const tr = this.makeTransform(rx, ry, rz);

      const projVerts = geo.vertices.map(function (v) {
        return Engine.projectPoint(v, tr, cx, cy, focal, camZ);
      });

      // Geodesic icosahedral capsid wireframe edges
      for (let i = 0; i < geo.edges.length; i++) {
        const e = geo.edges[i];
        const a = projVerts[e[0]];
        const b = projVerts[e[1]];
        if (!a || !b) continue;
        const zMid = (a.z + b.z) * 0.5;
        const dof = (a.dof + b.dof) * 0.5;
        drawList.push({
          kind: "line",
          x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy,
          z: zMid,
          color: dof < 0.45 ? pal.teal : pal.slate,
          alpha: (0.48 - dof * 0.34) * weight * densityDim,
          width: Math.max(0.65, 1.45 * (1 - dof * 0.45))
        });
      }

      // Capsid vertices
      for (let i = 0; i < projVerts.length; i++) {
        const p = projVerts[i];
        if (!p) continue;
        const isPentamer = i < geo.pentamerCount;
        drawList.push({
          kind: "sphere",
          x: p.sx, y: p.sy,
          z: p.z,
          r: Math.max(1.4, (isPentamer ? 3.8 : 2.3) * (1 - p.dof * 0.45)),
          color: isPentamer ? pal.cyan : pal.teal,
          alpha: (0.76 - p.dof * 0.48) * weight * densityDim,
          glow: isPentamer && p.dof < 0.45
        });
      }

      // Envelope glycoprotein / CAR-T receptor spikes
      for (let i = 0; i < geo.spikes.length; i++) {
        const sp = geo.spikes[i];
        const base = projVerts[sp.baseIndex];
        const tip = this.projectPoint(sp.tip, tr, cx, cy, focal, camZ);
        if (!base || !tip) continue;
        const col = sp.tint === "crimson" ? pal.crimson : pal.teal;
        drawList.push({
          kind: "line",
          x1: base.sx, y1: base.sy, x2: tip.sx, y2: tip.sy,
          z: (base.z + tip.z) * 0.5,
          color: col,
          alpha: (0.65 - tip.dof * 0.42) * weight * densityDim,
          width: Math.max(0.9, 1.8 * (1 - tip.dof * 0.45))
        });
        drawList.push({
          kind: "sphere",
          x: tip.sx, y: tip.sy,
          z: tip.z - 0.01,
          r: Math.max(2.0, 4.4 * (1 - tip.dof * 0.5)),
          color: col,
          alpha: (0.9 - tip.dof * 0.52) * weight * densityDim,
          glow: tip.dof < 0.45
        });
      }

      // Dual pulsing lipid-envelope orbital halos
      const pulse = 1 + Math.sin(this.elapsed * 1.3) * 0.035;
      const haloConfigs = [
        { rad: 1.72 * pulse, tiltX: 0.95, tiltZ: 0.35, color: pal.cyan },
        { rad: 1.92 / pulse, tiltX: -0.78, tiltZ: -0.52, color: pal.crimson }
      ];
      const haloSegs = 44;

      for (let h = 0; h < haloConfigs.length; h++) {
        const hc = haloConfigs[h];
        const hTr = this.makeTransform(
          rx + hc.tiltX,
          ry * (h === 0 ? 0.7 : -0.55) + this.elapsed * 0.14,
          rz + hc.tiltZ
        );
        let prev = null;
        for (let s = 0; s <= haloSegs; s++) {
          const ang = (s / haloSegs) * Math.PI * 2;
          const pt = this.projectPoint(
            { x: Math.cos(ang) * hc.rad, y: 0, z: Math.sin(ang) * hc.rad },
            hTr, cx, cy, focal, camZ
          );
          if (prev && pt) {
            const d = (prev.dof + pt.dof) * 0.5;
            drawList.push({
              kind: "line",
              x1: prev.sx, y1: prev.sy, x2: pt.sx, y2: pt.sy,
              z: (prev.z + pt.z) * 0.5,
              color: hc.color,
              alpha: (0.28 - d * 0.18) * weight * densityDim,
              width: 1.15
            });
          }
          prev = pt;
        }
      }

      // Internal coiled viral ssRNA strands
      for (let s = 0; s < geo.rnaStrands.length; s++) {
        const strand = geo.rnaStrands[s];
        const col = s === 0 ? pal.gold : pal.crimson;
        let prev = null;
        for (let i = 0; i < strand.length; i++) {
          const pt = this.projectPoint(strand[i], tr, cx, cy, focal, camZ);
          if (prev && pt) {
            drawList.push({
              kind: "line",
              x1: prev.sx, y1: prev.sy, x2: pt.sx, y2: pt.sy,
              z: (prev.z + pt.z) * 0.5,
              color: col,
              alpha: 0.45 * weight * densityDim,
              width: 1.5
            });
          }
          prev = pt;
        }
      }

      // Subtle architectural lab depth micro-grid along lower horizon plane
      const gridTr = this.makeTransform(0.32 + this.smoothPY * 0.08, this.smoothPX * 0.12, 0);
      const gridY = 1.95;
      for (let g = -3; g <= 3; g++) {
        const p1 = this.projectPoint({ x: g * 0.72, y: gridY, z: -2.0 }, gridTr, cx, cy, focal, camZ);
        const p2 = this.projectPoint({ x: g * 0.72, y: gridY, z: 2.0 }, gridTr, cx, cy, focal, camZ);
        if (p1 && p2) {
          drawList.push({
            kind: "line",
            x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy,
            z: 2.3,
            color: pal.grid,
            alpha: 0.09 * weight * densityDim,
            width: 0.85
          });
        }
        const q1 = this.projectPoint({ x: -2.16, y: gridY, z: g * 0.65 }, gridTr, cx, cy, focal, camZ);
        const q2 = this.projectPoint({ x: 2.16, y: gridY, z: g * 0.65 }, gridTr, cx, cy, focal, camZ);
        if (q1 && q2) {
          drawList.push({
            kind: "line",
            x1: q1.sx, y1: q1.sy, x2: q2.sx, y2: q2.sy,
            z: 2.3,
            color: pal.grid,
            alpha: 0.09 * weight * densityDim,
            width: 0.85
          });
        }
      }
    },

    /* ------------------------------------------------------------------------
       Scene 2: 3D Statistical Manifold & Pathway-Aware Neural Graph (BINN)
       ------------------------------------------------------------------------ */
    collectManifold: function (drawList, weight, pal) {
      const geo = this.geometries.manifold;
      const isWide = this.width >= 940;
      const cx = isWide ? this.width * 0.70 : this.width * 0.52;
      const cy = this.height * 0.52;
      const focal = Math.min(this.width, this.height) * (isWide ? 0.98 : 0.72);
      const camZ = 5.4;
      const densityDim = isWide ? 0.92 : 0.46;

      const rx = 0.36 + this.smoothPY * 0.22;
      const ry = this.elapsed * 0.20 + this.smoothPX * 0.34;
      const rz = -0.06;
      const tr = this.makeTransform(rx, ry, rz);

      // 3D Coordinate Axes
      const axisLen = 1.65;
      const axes = [
        [{ x: -axisLen, y: 1.05, z: 0 }, { x: axisLen, y: 1.05, z: 0 }, pal.slate],
        [{ x: 0, y: 1.05, z: -axisLen }, { x: 0, y: 1.05, z: axisLen }, pal.slate],
        [{ x: 0, y: 1.18, z: 0 }, { x: 0, y: -1.38, z: 0 }, pal.cyan]
      ];
      for (let i = 0; i < axes.length; i++) {
        const a = this.projectPoint(axes[i][0], tr, cx, cy, focal, camZ);
        const b = this.projectPoint(axes[i][1], tr, cx, cy, focal, camZ);
        if (a && b) {
          drawList.push({
            kind: "line",
            x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy,
            z: (a.z + b.z) * 0.5 + 0.1,
            color: axes[i][2],
            alpha: 0.22 * weight * densityDim,
            width: 1.0
          });
        }
      }

      // Gently animated 3D volcano / Gaussian statistical manifold
      const waveT = this.elapsed * 0.7;
      const gridProj = [];
      for (let gx = 0; gx < geo.gridN; gx++) {
        const row = [];
        for (let gz = 0; gz < geo.gridN; gz++) {
          const base = geo.surfacePts[gx][gz];
          const d1 = (base.nx - 0.48) * (base.nx - 0.48) + (base.nz - 0.28) * (base.nz - 0.28);
          const d2 = (base.nx + 0.56) * (base.nx + 0.56) + (base.nz + 0.38) * (base.nz + 0.38);
          const peak1 = Math.exp(-d1 * 2.2) * (0.68 + Math.sin(waveT) * 0.08);
          const peak2 = Math.exp(-d2 * 2.4) * (0.56 + Math.cos(waveT * 0.85) * 0.08);
          const yVal = 1.05 - peak1 - peak2;
          const p = this.projectPoint({ x: base.nx, y: yVal, z: base.nz }, tr, cx, cy, focal, camZ);
          row.push({ p: p, height: peak1 + peak2, peak1: peak1 });
        }
        gridProj.push(row);
      }

      for (let gx = 0; gx < geo.gridN; gx++) {
        for (let gz = 0; gz < geo.gridN; gz++) {
          const cell = gridProj[gx][gz];
          if (!cell.p) continue;
          const col = cell.height > 0.36 ? (cell.peak1 > 0.22 ? pal.crimson : pal.teal) : pal.slate;
          const alphaBase = (0.16 + cell.height * 0.42) * (1 - cell.p.dof * 0.5) * weight * densityDim;

          if (gx + 1 < geo.gridN && gridProj[gx + 1][gz].p) {
            const n = gridProj[gx + 1][gz].p;
            drawList.push({
              kind: "line",
              x1: cell.p.sx, y1: cell.p.sy, x2: n.sx, y2: n.sy,
              z: (cell.p.z + n.z) * 0.5,
              color: col,
              alpha: alphaBase,
              width: 0.95
            });
          }
          if (gz + 1 < geo.gridN && gridProj[gx][gz + 1].p) {
            const n = gridProj[gx][gz + 1].p;
            drawList.push({
              kind: "line",
              x1: cell.p.sx, y1: cell.p.sy, x2: n.sx, y2: n.sy,
              z: (cell.p.z + n.z) * 0.5,
              color: col,
              alpha: alphaBase,
              width: 0.95
            });
          }
        }
      }

      // Pathway-Aware Neural Network (BINN) floating nodes + animated signal pulses
      const projNodes = geo.nodes.map(function (n, idx) {
        const bob = Math.sin(Engine.elapsed * 0.9 + idx * 0.7) * 0.04;
        return Engine.projectPoint({ x: n.x, y: n.y + bob, z: n.z }, tr, cx, cy, focal, camZ);
      });

      for (let i = 0; i < geo.connections.length; i++) {
        const c = geo.connections[i];
        const a = projNodes[c.from];
        const b = projNodes[c.to];
        if (!a || !b) continue;
        const dof = (a.dof + b.dof) * 0.5;
        drawList.push({
          kind: "line",
          x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy,
          z: (a.z + b.z) * 0.5,
          color: c.to >= 14 ? pal.teal : pal.cyan,
          alpha: (0.38 - dof * 0.24) * weight * densityDim,
          width: c.to >= 14 ? 1.35 : 1.0
        });

        // Traveling luminous signal pulse along active pathway edge
        const pt = (this.elapsed * 0.36 + c.pulseOffset) % 1;
        drawList.push({
          kind: "sphere",
          x: lerp(a.sx, b.sx, pt),
          y: lerp(a.sy, b.sy, pt),
          z: lerp(a.z, b.z, pt) - 0.02,
          r: 2.1,
          color: c.to >= 14 ? pal.gold : pal.cyan,
          alpha: (0.72 - dof * 0.4) * weight * densityDim,
          glow: false
        });
      }

      for (let i = 0; i < geo.nodes.length; i++) {
        const p = projNodes[i];
        if (!p) continue;
        const node = geo.nodes[i];
        const col = pal[node.tint] || pal.teal;
        const baseR = node.layer === 2 ? 6.2 : node.layer === 1 ? 4.8 : 3.4;
        drawList.push({
          kind: "sphere",
          x: p.sx, y: p.sy,
          z: p.z,
          r: Math.max(2.0, baseR * (1 - p.dof * 0.45)),
          color: col,
          alpha: (0.92 - p.dof * 0.48) * weight * densityDim,
          glow: node.layer >= 1 && p.dof < 0.5
        });
      }
    },

    /* ------------------------------------------------------------------------
       Scene 3: Calm Low-Density 3D Molecular Lattice (Dense Academic Sections)
       ------------------------------------------------------------------------ */
    collectLattice: function (drawList, weight, pal) {
      const geo = this.geometries.lattice;
      const cx = this.width * 0.52;
      const cy = this.height * 0.50;
      const focal = Math.min(this.width, this.height) * 0.92;
      const camZ = 6.2;
      const calmDim = 0.52; // Intentionally serene so publications & CV timeline stay ultra-legible

      const rx = 0.16 + this.smoothPY * 0.14;
      const ry = this.elapsed * 0.09 + this.smoothPX * 0.18;
      const rz = 0.04;
      const tr = this.makeTransform(rx, ry, rz);

      const proj = geo.nodes.map(function (n, idx) {
        const drift = Math.sin(Engine.elapsed * 0.45 + idx * 0.5) * 0.05;
        return Engine.projectPoint({ x: n.x, y: n.y + drift, z: n.z }, tr, cx, cy, focal, camZ);
      });

      for (let i = 0; i < geo.edges.length; i++) {
        const e = geo.edges[i];
        const a = proj[e[0]];
        const b = proj[e[1]];
        if (!a || !b) continue;
        const dof = (a.dof + b.dof) * 0.5;
        drawList.push({
          kind: "line",
          x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy,
          z: (a.z + b.z) * 0.5,
          color: pal.slate,
          alpha: (0.28 - dof * 0.18) * weight * calmDim,
          width: 0.9
        });
      }

      for (let i = 0; i < proj.length; i++) {
        const p = proj[i];
        if (!p) continue;
        const tint = geo.nodes[i].tint;
        const col = tint === 0 ? pal.teal : tint === 1 ? pal.crimson : pal.cyan;
        drawList.push({
          kind: "sphere",
          x: p.sx, y: p.sy,
          z: p.z,
          r: Math.max(1.6, 3.3 * (1 - p.dof * 0.45)),
          color: col,
          alpha: (0.62 - p.dof * 0.38) * weight * calmDim,
          glow: false
        });
      }
    },

    /* ------------------------------------------------------------------------
       Frame Render Cycle
       ------------------------------------------------------------------------ */
    renderFrame: function (dt) {
      if (!this.ctx || !this.geometries) return;
      const ctx = this.ctx;
      const pal = PALETTES[this.theme] || PALETTES.dark;

      this.elapsed += dt;

      // Damped pointer parallax & cross-scene morph weights
      const damp = dt > 0 ? 1 - Math.exp(-dt * 5.2) : 1;
      this.smoothPX = lerp(this.smoothPX, this.pointerX, damp);
      this.smoothPY = lerp(this.smoothPY, this.pointerY, damp);

      const morphDamp = dt > 0 ? 1 - Math.exp(-dt * 4.2) : 1;
      for (let i = 0; i < 4; i++) {
        const target = i === this.targetScene ? 1 : 0;
        this.weights[i] = lerp(this.weights[i], target, morphDamp);
        if (Math.abs(this.weights[i] - target) < 0.002) {
          this.weights[i] = target;
        }
      }

      ctx.clearRect(0, 0, this.width, this.height);

      // Subtle atmospheric radial depth glow matched to theme
      const topGrad = ctx.createRadialGradient(
        this.width * 0.78, this.height * 0.16, 10,
        this.width * 0.78, this.height * 0.16, Math.max(this.width, this.height) * 0.55
      );
      topGrad.addColorStop(0, pal.ambientTop);
      topGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      const botGrad = ctx.createRadialGradient(
        this.width * 0.18, this.height * 0.84, 10,
        this.width * 0.18, this.height * 0.84, Math.max(this.width, this.height) * 0.48
      );
      botGrad.addColorStop(0, pal.ambientBottom);
      botGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      const drawList = [];

      if (this.weights[0] > 0.01) this.collectHelix(drawList, this.weights[0], pal);
      if (this.weights[1] > 0.01) this.collectCapsid(drawList, this.weights[1], pal);
      if (this.weights[2] > 0.01) this.collectManifold(drawList, this.weights[2], pal);
      if (this.weights[3] > 0.01) this.collectLattice(drawList, this.weights[3], pal);

      this.drawPrimitives(ctx, drawList, pal);
    }
  };

  window.Scene3D = Engine;
})();
