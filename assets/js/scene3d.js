/**
 * ============================================================================
 * ZERO-DEPENDENCY WEBGL2 + GLSL 3D CINEMATIC ENGINE (scene3d.js)
 * ============================================================================
 * GPU-accelerated WebGL2 + GLSL 300 es molecular & scrollytelling engine with
 * automatic Canvas 2D fallback. Zero external CDNs or libraries.
 *
 * Features:
 *   - Instanced procedural spheres, cylinders, and translucent Fresnel shells
 *   - Custom GLSL Fresnel liquid-glass rim & Blinn-Phong specular shaders
 *   - 2,000 GPU genomic particles (900 on mobile) with real-time 4-Act morphing
 *   - Spring-damped scroll timeline scrubbing across 4 scientific Acts:
 *       Act 0: Hero DNA/RNA Double Helix Macro Fly-Through
 *       Act 1: Exploded-View HIV-1 Lentiviral Vector & CAR-T Synapse
 *       Act 2: 3D Pathway-Aware BINN & Multi-Omics Neural Manifold
 *       Act 3: Serene Low-Density Architectural Molecular Lattice
 *   - Live dual-theme shader interpolation (Obsidian Dark <-> Crystal Light)
 * ============================================================================
 */
(function () {
  "use strict";

  /* --------------------------------------------------------------------------
     1. Math Helpers (Vec3, Quat, Mat4)
     -------------------------------------------------------------------------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mixColor(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    out[0] = f / (aspect || 1);
    out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function mat4LookAt(out, eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4Multiply(out, a, b) {
    for (let col = 0; col < 4; col++) {
      const b0 = b[col * 4];
      const b1 = b[col * 4 + 1];
      const b2 = b[col * 4 + 2];
      const b3 = b[col * 4 + 3];
      out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  // Unit quaternion rotating +Y axis (0,1,0) onto normalized direction (dx,dy,dz)
  function quatFromUpToDir(dx, dy, dz) {
    if (dy < -0.9998) return [1, 0, 0, 0];
    const qx = dz;
    const qy = 0;
    const qz = -dx;
    const qw = 1 + dy;
    const inv = 1 / (Math.hypot(qx, qy, qz, qw) || 1);
    return [qx * inv, qy * inv, qz * inv, qw * inv];
  }

  function rotateVec3Y(x, y, z, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [x * c - z * s, y, x * s + z * c];
  }

  function rotateVec3Euler(x, y, z, rx, ry, rz) {
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return [x1 * cz - y2 * sz, x1 * sz + y2 * cz, z2];
  }

  /* --------------------------------------------------------------------------
     2. Dual-Theme Scientific Color Palettes (Normalized 0..1 RGB)
     -------------------------------------------------------------------------- */
  const THEME_COLORS = {
    dark: {
      fog: [0.020, 0.031, 0.071],
      crimson: [0.88, 0.31, 0.37],
      crimsonDeep: [0.62, 0.16, 0.17],
      teal: [0.08, 0.72, 0.65],
      cyan: [0.30, 0.73, 0.84],
      gold: [0.90, 0.67, 0.05],
      navy: [0.22, 0.36, 0.56],
      slate: [0.58, 0.65, 0.75],
      rim: [0.46, 0.84, 0.94]
    },
    light: {
      fog: [0.955, 0.968, 0.985],
      crimson: [0.62, 0.165, 0.17],
      crimsonDeep: [0.48, 0.11, 0.12],
      teal: [0.06, 0.34, 0.30],
      cyan: [0.16, 0.50, 0.64],
      gold: [0.68, 0.48, 0.04],
      navy: [0.12, 0.21, 0.34],
      slate: [0.25, 0.34, 0.47],
      rim: [0.14, 0.36, 0.52]
    }
  };

  function getBlendedPalette(tLight) {
    const d = THEME_COLORS.dark;
    const l = THEME_COLORS.light;
    return {
      fog: mixColor(d.fog, l.fog, tLight),
      crimson: mixColor(d.crimson, l.crimson, tLight),
      crimsonDeep: mixColor(d.crimsonDeep, l.crimsonDeep, tLight),
      teal: mixColor(d.teal, l.teal, tLight),
      cyan: mixColor(d.cyan, l.cyan, tLight),
      gold: mixColor(d.gold, l.gold, tLight),
      navy: mixColor(d.navy, l.navy, tLight),
      slate: mixColor(d.slate, l.slate, tLight),
      rim: mixColor(d.rim, l.rim, tLight)
    };
  }

  /* --------------------------------------------------------------------------
     3. Procedural 3D Geometry Generators (Sphere, Cylinder, Fresnel Shell)
     -------------------------------------------------------------------------- */
  function createSphereMesh(latSegs, lonSegs) {
    const verts = [];
    const indices = [];
    for (let y = 0; y <= latSegs; y++) {
      const v = y / latSegs;
      const theta = v * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let x = 0; x <= lonSegs; x++) {
        const u = x / lonSegs;
        const phi = u * Math.PI * 2;
        const nx = sinT * Math.cos(phi);
        const ny = cosT;
        const nz = sinT * Math.sin(phi);
        verts.push(nx, ny, nz, nx, ny, nz);
      }
    }
    for (let y = 0; y < latSegs; y++) {
      for (let x = 0; x < lonSegs; x++) {
        const a = y * (lonSegs + 1) + x;
        const b = a + lonSegs + 1;
        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(indices) };
  }

  function createCylinderMesh(radialSegs) {
    const verts = [];
    const indices = [];
    for (let i = 0; i <= radialSegs; i++) {
      const a = (i / radialSegs) * Math.PI * 2;
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      verts.push(nx, -0.5, nz, nx, 0, nz);
      verts.push(nx,  0.5, nz, nx, 0, nz);
    }
    for (let i = 0; i < radialSegs; i++) {
      const b0 = i * 2;
      const t0 = b0 + 1;
      const b1 = b0 + 2;
      const t1 = b0 + 3;
      indices.push(b0, b1, t0);
      indices.push(t0, b1, t1);
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(indices) };
  }

  /* --------------------------------------------------------------------------
     4. GLSL 300 es Shaders (Liquid-Glass Fresnel, Volumetric Particles, Lines)
     -------------------------------------------------------------------------- */
  const MESH_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec3 aInstPos;
layout(location = 3) in vec3 aInstScale;
layout(location = 4) in vec4 aInstQuat;
layout(location = 5) in vec4 aInstColor;
layout(location = 6) in vec2 aInstMeta;

uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vNormal;
out vec4 vColor;
out vec2 vMeta;

vec3 qrot(vec4 q, vec3 v) {
  vec3 t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

void main() {
  vec3 scaled = aPos * aInstScale;
  vec3 worldPos = qrot(aInstQuat, scaled) + aInstPos;
  vec3 worldNorm = normalize(qrot(aInstQuat, aNorm));

  vWorldPos = worldPos;
  vNormal = worldNorm;
  vColor = aInstColor;
  vMeta = aInstMeta;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

  const MESH_FS = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec4 vColor;
in vec2 vMeta;

uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform vec3 uRimColor;
uniform float uThemeLight;
uniform float uTime;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  float ndotv = max(dot(N, V), 0.0);

  // Fresnel liquid-glass rim & subtle prismatic shift
  float fresnel = pow(1.0 - ndotv, 2.8);
  vec3 keyDir = normalize(vec3(-0.55, 0.78, 0.65));
  vec3 fillDir = normalize(vec3(0.75, -0.35, 0.50));

  float diffKey = max(dot(N, keyDir), 0.0);
  float diffFill = max(dot(N, fillDir), 0.0);
  vec3 H = normalize(keyDir + V);
  float spec = pow(max(dot(N, H), 0.0), 46.0);

  vec3 baseCol = vColor.rgb;
  float emissive = vMeta.x;
  float glassMode = vMeta.y;

  // Iridescent specular rim modulation
  vec3 irid = mix(uRimColor, vec3(0.95, 0.56, 0.64), 0.35 + 0.35 * sin(vWorldPos.y * 1.4 + uTime * 0.7));

  vec3 litDark = baseCol * (0.28 + 0.72 * diffKey + 0.24 * diffFill)
               + irid * fresnel * (0.72 + 0.55 * glassMode)
               + vec3(1.0) * spec * (0.70 + 0.35 * glassMode)
               + baseCol * emissive * 0.42;

  vec3 litLight = baseCol * (0.48 + 0.52 * diffKey + 0.22 * diffFill)
                + mix(baseCol, irid, 0.55) * fresnel * (0.42 + 0.45 * glassMode)
                + vec3(1.0) * spec * 0.58;

  vec3 color = mix(litDark, litLight, uThemeLight);

  // Smooth atmospheric depth fog
  float dist = length(uCamPos - vWorldPos);
  float fogF = smoothstep(5.5, 16.5, dist);
  color = mix(color, uFogColor, fogF * 0.82);

  // Translucent liquid-glass membrane mode uses Fresnel-driven alpha
  float alpha = vColor.a;
  if (glassMode > 0.5) {
    alpha = clamp((0.06 + fresnel * 0.58 + spec * 0.28) * vColor.a, 0.0, 0.85);
  } else {
    alpha = vColor.a * (1.0 - fogF * 0.55);
  }

  fragColor = vec4(color, alpha);
}
`;

  const PARTICLE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColor;
layout(location = 2) in float aSize;

uniform mat4 uViewProj;
uniform float uPixelRatio;
uniform float uViewportScale;

out vec4 vColor;
out float vDepth;

void main() {
  vec4 clipPos = uViewProj * vec4(aPos, 1.0);
  gl_Position = clipPos;
  float w = max(clipPos.w, 0.45);
  vDepth = w;
  vColor = aColor;
  gl_PointSize = clamp((aSize * uViewportScale * uPixelRatio) / w, 1.2, 26.0);
}
`;

  const PARTICLE_FS = `#version 300 es
precision highp float;

in vec4 vColor;
in float vDepth;

uniform float uThemeLight;

out vec4 fragColor;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;

  // Soft volumetric glow kernel in dark mode; crisper crystal mote in light mode
  float halo = exp(-r2 * mix(16.0, 24.0, uThemeLight));
  float core = smoothstep(0.065, 0.0, r2);
  float depthFade = 1.0 - smoothstep(6.5, 16.0, vDepth);
  float alpha = (halo * 0.72 + core * 0.55) * vColor.a * depthFade;

  vec3 col = vColor.rgb + vec3(core * mix(0.45, 0.12, uThemeLight));
  fragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

  const LINE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColor;

uniform mat4 uViewProj;

out vec4 vColor;
out float vDepth;

void main() {
  vec4 clipPos = uViewProj * vec4(aPos, 1.0);
  gl_Position = clipPos;
  vDepth = clipPos.w;
  vColor = aColor;
}
`;

  const LINE_FS = `#version 300 es
precision highp float;

in vec4 vColor;
in float vDepth;

out vec4 fragColor;

void main() {
  float fade = 1.0 - smoothstep(6.2, 16.5, vDepth);
  fragColor = vec4(vColor.rgb, vColor.a * fade);
}
`;

  /* --------------------------------------------------------------------------
     5. Scientific Reference Geometries (Computed Once for Fast 60fps Morphing)
     -------------------------------------------------------------------------- */
  function buildScientificDatasets(particleCount) {
    // --- A. DNA / RNA Double Helix (44 base-pairs, realistic major/minor groove) ---
    const helixPairs = [];
    const steps = 44;
    const turns = 2.7;
    const hRad = 0.88;
    const hLen = 5.4;
    const groove = 2.38;
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      const y = (u - 0.5) * hLen;
      const th = u * Math.PI * 2 * turns;
      helixPairs.push({
        u: u,
        y: y,
        th: th,
        rad: hRad,
        groove: groove,
        bpType: i % 7 === 3 ? 2 : i % 2 // 0=A-T, 1=G-C, 2=RNA-U
      });
    }

    // --- B. Frequency-2 Geodesic Lentiviral Vector Capsid + Explodable Facets ---
    const phi = (1 + Math.sqrt(5)) / 2;
    const baseVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    const baseFaces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    function normVec(v, rad) {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [(v[0] / l) * rad, (v[1] / l) * rad, (v[2] / l) * rad];
    }

    const capRad = 1.16;
    const capVerts = baseVerts.map(function (v) { return normVec(v, capRad); });
    const midCache = Object.create(null);
    function getMid(a, b) {
      const k = a < b ? a + "_" + b : b + "_" + a;
      if (midCache[k] !== undefined) return midCache[k];
      const va = capVerts[a], vb = capVerts[b];
      const idx = capVerts.length;
      capVerts.push(normVec([(va[0] + vb[0]) * 0.5, (va[1] + vb[1]) * 0.5, (va[2] + vb[2]) * 0.5], capRad));
      midCache[k] = idx;
      return idx;
    }

    // Store exploded facet triangles grouped by their parent icosahedral face normal!
    const capFacets = [];
    baseFaces.forEach(function (f) {
      const v0 = capVerts[f[0]], v1 = capVerts[f[1]], v2 = capVerts[f[2]];
      const normal = normVec([(v0[0] + v1[0] + v2[0]) / 3, (v0[1] + v1[1] + v2[1]) / 3, (v0[2] + v1[2] + v2[2]) / 3], 1.0);
      const a = getMid(f[0], f[1]);
      const b = getMid(f[1], f[2]);
      const c = getMid(f[2], f[0]);
      const subTris = [
        [f[0], a, c],
        [f[1], b, a],
        [f[2], c, b],
        [a, b, c]
      ];
      capFacets.push({ normal: normal, subTris: subTris });
    });

    // 12 gp120/gp41 surface glycoprotein spikes on pentamer hubs
    const spikes = [];
    for (let i = 0; i < 12; i++) {
      const dir = normVec(baseVerts[i], 1.0);
      spikes.push({ dir: dir, tint: i % 2 });
    }

    // Dual coiled internal ssRNA viral genome strands
    const rnaStrands = [[], []];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 22; i++) {
        const u = i / 21;
        const ang = u * Math.PI * 3.4 + s * Math.PI;
        const r = 0.24 + Math.sin(u * Math.PI) * 0.34;
        rnaStrands[s].push([Math.cos(ang) * r, (u - 0.5) * 1.28, Math.sin(ang) * r]);
      }
    }

    // 16 CAR-T Chimeric Antigen Receptor synapse nodes engaging on the right flank
    const cartNodes = [];
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const theta = -0.75 + col * 0.42;
      const phiAng = -0.58 + row * 0.38;
      const r = 2.48 + (i % 2) * 0.18;
      cartNodes.push([
        Math.cos(phiAng) * Math.cos(theta) * r + 0.55,
        Math.sin(phiAng) * r,
        Math.cos(phiAng) * Math.sin(theta) * r
      ]);
    }

    // --- C. Act 3 Multi-Omics 6-Pillar BINN & Statistical Manifold ---
    const binnInputs = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 1.65 + (i % 3) * 0.22;
      binnInputs.push([Math.cos(a) * r, -1.05 + (i % 2) * 0.14, Math.sin(a) * r]);
    }
    const binnPillars = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      binnPillars.push({
        pos: [Math.cos(a) * 1.15, 0.10 + (i % 2) * 0.14, Math.sin(a) * 1.15],
        tint: i % 4
      });
    }
    const binnOutputs = [
      [-0.58, 1.26,  0.22],
      [ 0.00, 1.42, -0.25],
      [ 0.58, 1.26,  0.22]
    ];
    const binnEdges = [];
    for (let i = 0; i < binnInputs.length; i++) {
      const p1 = i % 6;
      const p2 = (i + 2) % 6;
      binnEdges.push({ from: binnInputs[i], to: binnPillars[p1].pos, level: 0, phase: (i * 0.17) % 1 });
      binnEdges.push({ from: binnInputs[i], to: binnPillars[p2].pos, level: 0, phase: (i * 0.29 + 0.3) % 1 });
    }
    for (let j = 0; j < binnPillars.length; j++) {
      binnEdges.push({ from: binnPillars[j].pos, to: binnOutputs[j % 3], level: 1, phase: (j * 0.19) % 1 });
      binnEdges.push({ from: binnPillars[j].pos, to: binnOutputs[(j + 1) % 3], level: 1, phase: (j * 0.31 + 0.5) % 1 });
    }

    // --- D. Act 4 Calm Wide-Field Architectural Molecular Lattice ---
    const latticeNodes = [];
    const latticeEdges = [];
    for (let iy = 0; iy < 4; iy++) {
      for (let ix = 0; ix < 6; ix++) {
        for (let iz = 0; iz < 2; iz++) {
          const x = (ix - 2.5) * 1.85 + (iy % 2) * 0.65;
          const y = (iy - 1.5) * 1.45;
          const z = (iz - 0.5) * 1.9 + Math.sin(ix + iy) * 0.25;
          latticeNodes.push([x, y, z]);
        }
      }
    }
    for (let i = 0; i < latticeNodes.length; i++) {
      for (let j = i + 1; j < latticeNodes.length; j++) {
        const a = latticeNodes[i], b = latticeNodes[j];
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.15) {
          latticeEdges.push([i, j]);
        }
      }
    }

    // --- E. GPU Particle Morph Targets (4 Acts per particle) ---
    const pTargets = {
      act0: new Float32Array(particleCount * 3),
      act1: new Float32Array(particleCount * 3),
      act2: new Float32Array(particleCount * 3),
      act3: new Float32Array(particleCount * 3),
      meta: new Float32Array(particleCount * 3) // size, phase, tintIdx
    };

    for (let i = 0; i < particleCount; i++) {
      // Deterministic Halton/golden-angle quasi-random distribution
      const u = (i + 0.5) / particleCount;
      const gAng = i * 2.399963229728653;
      const h1 = ((i * 73) % 1000) / 1000;
      const h2 = ((i * 197) % 1000) / 1000;

      // Act 0: Helical chromatin dust cloud surrounding the DNA strand
      const r0 = 1.05 + Math.pow(h1, 0.7) * 3.1;
      const y0 = (u - 0.5) * 6.4;
      pTargets.act0[i * 3]     = Math.cos(gAng) * r0 + 0.65;
      pTargets.act0[i * 3 + 1] = y0;
      pTargets.act0[i * 3 + 2] = Math.sin(gAng) * r0;

      // Act 1: Spherical lipid micro-vesicles & immunological cellular halo
      const cosP = 1 - 2 * u;
      const sinP = Math.sqrt(Math.max(0, 1 - cosP * cosP));
      const r1 = 1.55 + h2 * 2.55;
      pTargets.act1[i * 3]     = sinP * Math.cos(gAng) * r1 + 0.55;
      pTargets.act1[i * 3 + 1] = cosP * r1;
      pTargets.act1[i * 3 + 2] = sinP * Math.sin(gAng) * r1;

      // Act 2: Multi-continent cohort genomic manifold & volcano peaks (231k cohort cloud)
      const mx = (h1 - 0.5) * 6.2;
      const mz = (h2 - 0.5) * 5.2;
      const dA = (mx - 0.85) * (mx - 0.85) + (mz - 0.35) * (mz - 0.35);
      const dB = (mx + 0.95) * (mx + 0.95) + (mz + 0.45) * (mz + 0.45);
      const peak = Math.exp(-dA * 0.95) * 1.45 + Math.exp(-dB * 1.1) * 1.25;
      pTargets.act2[i * 3]     = mx + 0.25;
      pTargets.act2[i * 3 + 1] = -1.75 + peak + (u - 0.5) * 0.38;
      pTargets.act2[i * 3 + 2] = mz;

      // Act 3: Serene sparse atmospheric molecular mist
      const r3 = 2.6 + h1 * 4.4;
      pTargets.act3[i * 3]     = Math.cos(gAng) * r3;
      pTargets.act3[i * 3 + 1] = (u - 0.5) * 5.8;
      pTargets.act3[i * 3 + 2] = Math.sin(gAng) * r3 - 1.2;

      pTargets.meta[i * 3]     = 4.2 + (i % 7) * 1.35;
      pTargets.meta[i * 3 + 1] = gAng;
      pTargets.meta[i * 3 + 2] = i % 4;
    }

    return {
      helixPairs: helixPairs,
      capVerts: capVerts,
      capFacets: capFacets,
      spikes: spikes,
      rnaStrands: rnaStrands,
      cartNodes: cartNodes,
      binnInputs: binnInputs,
      binnPillars: binnPillars,
      binnOutputs: binnOutputs,
      binnEdges: binnEdges,
      latticeNodes: latticeNodes,
      latticeEdges: latticeEdges,
      pTargets: pTargets,
      particleCount: particleCount
    };
  }

  /* --------------------------------------------------------------------------
     6. WebGL2 GPU Renderer Backend
     -------------------------------------------------------------------------- */
  const MAX_INSTANCES = 1024;
  const INST_FLOATS = 16; // pos(3) + scale(3) + quat(4) + color(4) + meta(2)
  const MAX_LINE_VERTS = 12000;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function createInstancedVAO(gl, meshData, instBuf) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, meshData.indices, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    const stride = INST_FLOATS * 4;
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(2, 1);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 12);
    gl.vertexAttribDivisor(3, 1);

    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, 24);
    gl.vertexAttribDivisor(4, 1);

    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 40);
    gl.vertexAttribDivisor(5, 1);

    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 2, gl.FLOAT, false, stride, 56);
    gl.vertexAttribDivisor(6, 1);

    gl.bindVertexArray(null);
    return { vao: vao, indexCount: meshData.indices.length };
  }

  /* --------------------------------------------------------------------------
     7. Unified Scene3D Engine (WebGL2 Primary + Automatic Canvas 2D Fallback)
     -------------------------------------------------------------------------- */
  const Engine = {
    canvas: null,
    gl: null,
    ctx2d: null,
    mode: "none", // "webgl2" | "canvas2d"
    width: 1280,
    height: 720,
    dpr: 1,
    paused: false,
    reducedMotion: false,
    rafId: null,
    lastTs: 0,
    elapsed: 0,

    // Dual-theme transition state (0 = dark Obsidian, 1 = light Crystal)
    targetThemeLight: 0,
    currThemeLight: 0,

    // Damped mouse parallax
    targetPX: 0,
    targetPY: 0,
    currPX: 0,
    currPY: 0,

    // Spring-damped 4-Act scroll timeline state
    manualAct: -1, // -1 = Auto scroll-scrubbed movie; 0..3 = user locked scene
    targetWeights: [1, 0, 0, 0],
    currWeights: [1, 0, 0, 0],
    targetP: [0, 0, 0, 0],
    currP: [0, 0, 0, 0],

    // Reusable CPU staging buffers (zero per-frame GC churn)
    sphereData: new Float32Array(MAX_INSTANCES * INST_FLOATS),
    sphereCount: 0,
    cylData: new Float32Array(MAX_INSTANCES * INST_FLOATS),
    cylCount: 0,
    shellData: new Float32Array(32 * INST_FLOATS),
    shellCount: 0,
    lineData: new Float32Array(MAX_LINE_VERTS * 7),
    lineVertCount: 0,
    particleData: null,

    projMat: new Float32Array(16),
    viewMat: new Float32Array(16),
    viewProjMat: new Float32Array(16),

    glRes: null,
    data: null,

    init: function (canvasEl) {
      if (!canvasEl) return;
      this.canvas = canvasEl;

      this.reducedMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.paused = this.reducedMotion;

      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      this.targetThemeLight = isLight ? 1 : 0;
      this.currThemeLight = this.targetThemeLight;

      const isMobile = window.innerWidth < 768;
      const pCount = isMobile ? 900 : 2000;
      this.data = buildScientificDatasets(pCount);
      this.particleData = new Float32Array(pCount * 8); // pos(3) + rgba(4) + size(1)

      if (!this.initWebGL2()) {
        this.initCanvas2DFallback();
      }

      this.resize();
      this.bindEvents();

      if (this.paused) {
        this.renderFrame(0);
      } else {
        this.startLoop();
      }
    },

    initWebGL2: function () {
      let gl = null;
      try {
        gl = this.canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          depth: true,
          powerPreference: "high-performance",
          premultipliedAlpha: true
        });
      } catch (e) {
        gl = null;
      }
      if (!gl) return false;

      const meshProg = createProgram(gl, MESH_VS, MESH_FS);
      const partProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
      const lineProg = createProgram(gl, LINE_VS, LINE_FS);
      if (!meshProg || !partProg || !lineProg) return false;

      const instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, MAX_INSTANCES * INST_FLOATS * 4, gl.DYNAMIC_DRAW);

      const sphereMesh = createSphereMesh(14, 18);
      const cylMesh = createCylinderMesh(10);
      const shellMesh = createSphereMesh(20, 26);

      const sphereVAO = createInstancedVAO(gl, sphereMesh, instBuf);
      const cylVAO = createInstancedVAO(gl, cylMesh, instBuf);
      const shellVAO = createInstancedVAO(gl, shellMesh, instBuf);

      // Particle VAO
      const partVAO = gl.createVertexArray();
      gl.bindVertexArray(partVAO);
      const partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.particleData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
      gl.bindVertexArray(null);

      // Line VAO
      const lineVAO = gl.createVertexArray();
      gl.bindVertexArray(lineVAO);
      const lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.lineData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);

      this.gl = gl;
      this.mode = "webgl2";
      this.glRes = {
        meshProg: meshProg,
        partProg: partProg,
        lineProg: lineProg,
        instBuf: instBuf,
        sphereVAO: sphereVAO,
        cylVAO: cylVAO,
        shellVAO: shellVAO,
        partVAO: partVAO,
        partBuf: partBuf,
        lineVAO: lineVAO,
        lineBuf: lineBuf,
        uMesh: {
          viewProj: gl.getUniformLocation(meshProg, "uViewProj"),
          camPos: gl.getUniformLocation(meshProg, "uCamPos"),
          fogColor: gl.getUniformLocation(meshProg, "uFogColor"),
          rimColor: gl.getUniformLocation(meshProg, "uRimColor"),
          themeLight: gl.getUniformLocation(meshProg, "uThemeLight"),
          time: gl.getUniformLocation(meshProg, "uTime")
        },
        uPart: {
          viewProj: gl.getUniformLocation(partProg, "uViewProj"),
          pixelRatio: gl.getUniformLocation(partProg, "uPixelRatio"),
          viewportScale: gl.getUniformLocation(partProg, "uViewportScale"),
          themeLight: gl.getUniformLocation(partProg, "uThemeLight")
        },
        uLine: {
          viewProj: gl.getUniformLocation(lineProg, "uViewProj")
        }
      };

      return true;
    },

    initCanvas2DFallback: function () {
      this.ctx2d = this.canvas.getContext("2d", { alpha: true });
      this.mode = this.ctx2d ? "canvas2d" : "none";
    },

    bindEvents: function () {
      const self = this;
      let rTimer = null;

      window.addEventListener(
        "resize",
        function () {
          window.clearTimeout(rTimer);
          rTimer = window.setTimeout(function () {
            self.resize();
            if (self.paused) self.renderFrame(0);
          }, 80);
        },
        { passive: true }
      );

      window.addEventListener(
        "pointermove",
        function (e) {
          if (self.width <= 0 || self.height <= 0) return;
          self.targetPX = (e.clientX / self.width - 0.5) * 2;
          self.targetPY = (e.clientY / self.height - 0.5) * 2;
        },
        { passive: true }
      );

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          self.stopLoop();
        } else if (!self.paused) {
          self.lastTs = performance.now();
          self.startLoop();
        }
      });
    },

    resize: function () {
      if (!this.canvas) return;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";
      if (this.gl) {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      } else if (this.ctx2d) {
        this.ctx2d.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    },

    /* ------------------------------------------------------------------------
       Public Control API
       ------------------------------------------------------------------------ */
    setTheme: function (themeName) {
      this.targetThemeLight = themeName === "light" ? 1 : 0;
      if (this.paused) {
        this.currThemeLight = this.targetThemeLight;
        this.renderFrame(0);
      }
    },

    setTimeline: function (weights, actProgress) {
      if (this.manualAct >= 0) return;
      for (let i = 0; i < 4; i++) {
        this.targetWeights[i] = weights[i] || 0;
        this.targetP[i] = clamp(actProgress[i] || 0, 0, 1);
      }
      if (this.paused) {
        for (let i = 0; i < 4; i++) {
          this.currWeights[i] = this.targetWeights[i];
          this.currP[i] = this.targetP[i];
        }
        this.renderFrame(0);
      }
    },

    setManualAct: function (actIndex) {
      this.manualAct = typeof actIndex === "number" ? actIndex : -1;
      if (this.manualAct >= 0) {
        for (let i = 0; i < 4; i++) {
          this.targetWeights[i] = i === this.manualAct ? 1 : 0;
        }
        // Showcase the iconic hero moment of each manually locked Act
        this.targetP[0] = 0.22;
        this.targetP[1] = 0.50; // Exploded lentiviral vector view
        this.targetP[2] = 0.48;
        this.targetP[3] = 0.50;
        if (this.paused) {
          for (let i = 0; i < 4; i++) {
            this.currWeights[i] = this.targetWeights[i];
            this.currP[i] = this.targetP[i];
          }
          this.renderFrame(0);
        }
      }
    },

    setPaused: function (shouldPause) {
      this.paused = Boolean(shouldPause);
      if (this.paused) {
        this.stopLoop();
        this.renderFrame(0);
      } else {
        this.lastTs = performance.now();
        this.startLoop();
      }
    },

    isPaused: function () {
      return this.paused;
    },

    getBackendName: function () {
      return this.mode;
    },

    startLoop: function () {
      if (this.rafId !== null) return;
      const self = this;
      this.lastTs = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - self.lastTs) / 1000));
        self.lastTs = now;
        self.renderFrame(dt);
        if (!self.paused && !document.hidden) {
          self.rafId = window.requestAnimationFrame(frame);
        } else {
          self.rafId = null;
        }
      }
      this.rafId = window.requestAnimationFrame(frame);
    },

    stopLoop: function () {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    /* ------------------------------------------------------------------------
       Instance Staging Helpers
       ------------------------------------------------------------------------ */
    pushSphere: function (x, y, z, r, col, alpha, emissive) {
      if (this.sphereCount >= MAX_INSTANCES || r <= 0.003 || alpha <= 0.01) return;
      const o = this.sphereCount * INST_FLOATS;
      const d = this.sphereData;
      d[o] = x; d[o + 1] = y; d[o + 2] = z;
      d[o + 3] = r; d[o + 4] = r; d[o + 5] = r;
      d[o + 6] = 0; d[o + 7] = 0; d[o + 8] = 0; d[o + 9] = 1;
      d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = alpha;
      d[o + 14] = emissive || 0; d[o + 15] = 0.0;
      this.sphereCount += 1;
    },

    pushCylinder: function (ax, ay, az, bx, by, bz, radius, col, alpha, emissive) {
      if (this.cylCount >= MAX_INSTANCES || radius <= 0.002 || alpha <= 0.01) return;
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.001) return;
      const q = quatFromUpToDir(dx / len, dy / len, dz / len);
      const o = this.cylCount * INST_FLOATS;
      const d = this.cylData;
      d[o] = (ax + bx) * 0.5; d[o + 1] = (ay + by) * 0.5; d[o + 2] = (az + bz) * 0.5;
      d[o + 3] = radius; d[o + 4] = len; d[o + 5] = radius;
      d[o + 6] = q[0]; d[o + 7] = q[1]; d[o + 8] = q[2]; d[o + 9] = q[3];
      d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = alpha;
      d[o + 14] = emissive || 0; d[o + 15] = 0.0;
      this.cylCount += 1;
    },

    pushGlassShell: function (x, y, z, rx, ry, rz, col, alpha) {
      if (this.shellCount >= 32 || alpha <= 0.01) return;
      const o = this.shellCount * INST_FLOATS;
      const d = this.shellData;
      d[o] = x; d[o + 1] = y; d[o + 2] = z;
      d[o + 3] = rx; d[o + 4] = ry; d[o + 5] = rz;
      d[o + 6] = 0; d[o + 7] = 0; d[o + 8] = 0; d[o + 9] = 1;
      d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = alpha;
      d[o + 14] = 0.25; d[o + 15] = 1.0; // glassMode = 1.0 (Fresnel translucent membrane)
      this.shellCount += 1;
    },

    pushLine: function (ax, ay, az, bx, by, bz, col, alpha) {
      if (this.lineVertCount + 2 > MAX_LINE_VERTS || alpha <= 0.01) return;
      const o = this.lineVertCount * 7;
      const d = this.lineData;
      d[o] = ax; d[o + 1] = ay; d[o + 2] = az;
      d[o + 3] = col[0]; d[o + 4] = col[1]; d[o + 5] = col[2]; d[o + 6] = alpha;
      d[o + 7] = bx; d[o + 8] = by; d[o + 9] = bz;
      d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = alpha;
      this.lineVertCount += 2;
    },

    /* ------------------------------------------------------------------------
       Build 4-Act Scene Geometry Each Frame
       ------------------------------------------------------------------------ */
    populateAct0Helix: function (w, p1, pal, isWide) {
      const pairs = this.data.helixPairs;
      const unwind = smoothstep(0.48, 1.0, p1);
      const offsetX = isWide ? lerp(1.22, 0.0, smoothstep(0.38, 0.85, p1)) : 0.0;
      const rotY = this.elapsed * 0.34 + p1 * 2.15 + this.currPX * 0.42;
      const rotX = 0.14 + this.currPY * 0.22;
      const rotZ = lerp(-0.28, -0.04, unwind);
      const scaleW = w;

      let prevA = null;
      let prevB = null;

      for (let i = 0; i < pairs.length; i++) {
        const bp = pairs[i];
        const rad = bp.rad * (1.0 + unwind * 1.45);
        const twist = bp.th * (1.0 - unwind * 0.38);
        const ax0 = Math.cos(twist) * rad;
        const az0 = Math.sin(twist) * rad;
        const bx0 = Math.cos(twist + bp.groove) * rad;
        const bz0 = Math.sin(twist + bp.groove) * rad;
        const y0 = bp.y * (1.0 + unwind * 0.16);

        const pa = rotateVec3Euler(ax0, y0, az0, rotX, rotY, rotZ);
        const pb = rotateVec3Euler(bx0, y0, bz0, rotX, rotY, rotZ);
        pa[0] += offsetX;
        pb[0] += offsetX;

        const rNode = 0.095 * scaleW;
        this.pushSphere(pa[0], pa[1], pa[2], rNode, pal.teal, w, 0.48);
        this.pushSphere(pb[0], pb[1], pb[2], rNode, pal.crimson, w, 0.48);

        if (prevA && prevB) {
          this.pushCylinder(prevA[0], prevA[1], prevA[2], pa[0], pa[1], pa[2], 0.036 * scaleW, pal.teal, w * 0.92, 0.22);
          this.pushCylinder(prevB[0], prevB[1], prevB[2], pb[0], pb[1], pb[2], 0.036 * scaleW, pal.crimson, w * 0.92, 0.22);
        }

        // Base-pair hydrogen-bond rungs dissolve gracefully as helix unwinds during flythrough
        const rungVis = (1.0 - smoothstep(0.56, 0.92, p1)) * w;
        if (rungVis > 0.04) {
          const mx = (pa[0] + pb[0]) * 0.5;
          const my = (pa[1] + pb[1]) * 0.5;
          const mz = (pa[2] + pb[2]) * 0.5;
          const leftCol = bp.bpType === 0 ? pal.crimson : bp.bpType === 1 ? pal.teal : pal.gold;
          const rightCol = bp.bpType === 0 ? pal.gold : bp.bpType === 1 ? pal.cyan : pal.cyan;

          this.pushCylinder(pa[0], pa[1], pa[2], mx, my, mz, 0.022 * rungVis, leftCol, rungVis * 0.85, 0.25);
          this.pushCylinder(mx, my, mz, pb[0], pb[1], pb[2], 0.022 * rungVis, rightCol, rungVis * 0.85, 0.25);
          this.pushSphere(mx, my, mz, 0.042 * rungVis, bp.bpType === 2 ? pal.gold : pal.cyan, rungVis * 0.9, 0.55);
        }

        prevA = pa;
        prevB = pb;
      }
    },

    populateAct1Capsid: function (w, p2, pal, isWide) {
      const capVerts = this.data.capVerts;
      const capFacets = this.data.capFacets;
      const spikes = this.data.spikes;
      const rnaStrands = this.data.rnaStrands;
      const cartNodes = this.data.cartNodes;

      // Exploded-view envelope choreography (Beat 1 assembled -> Beat 2 exploded -> Beat 3 dispersed)
      const explode = smoothstep(0.24, 0.52, p2);
      const disperse = smoothstep(0.68, 1.0, p2);
      const cartEngage = smoothstep(0.26, 0.56, p2) * (1.0 - disperse * 0.65);

      const offsetX = isWide ? lerp(1.18, 0.88, explode) : 0.0;
      const rotY = this.elapsed * 0.26 + p2 * 2.4 + this.currPX * 0.36;
      const rotX = 0.24 + Math.sin(this.elapsed * 0.25) * 0.10 + this.currPY * 0.22;
      const rotZ = 0.10;

      // 1. Geodesic p24 Capsid Facets (radially exploding outward along each icosahedral face normal)
      const facetPush = explode * 0.54 + disperse * 1.35;
      const facetAlpha = w * (1.0 - disperse * 0.55);

      for (let f = 0; f < capFacets.length; f++) {
        const facet = capFacets[f];
        const fn = facet.normal;
        for (let t = 0; t < facet.subTris.length; t++) {
          const tri = facet.subTris[t];
          const pts = [];
          for (let k = 0; k < 3; k++) {
            const v = capVerts[tri[k]];
            const ex = v[0] + fn[0] * facetPush;
            const ey = v[1] + fn[1] * facetPush;
            const ez = v[2] + fn[2] * facetPush;
            const rp = rotateVec3Euler(ex, ey, ez, rotX, rotY, rotZ);
            rp[0] += offsetX;
            pts.push(rp);
          }
          const edgeCol = t === 3 ? pal.cyan : pal.teal;
          this.pushLine(pts[0][0], pts[0][1], pts[0][2], pts[1][0], pts[1][1], pts[1][2], edgeCol, facetAlpha * 0.52);
          this.pushLine(pts[1][0], pts[1][1], pts[1][2], pts[2][0], pts[2][1], pts[2][2], edgeCol, facetAlpha * 0.52);
          this.pushLine(pts[2][0], pts[2][1], pts[2][2], pts[0][0], pts[0][1], pts[0][2], edgeCol, facetAlpha * 0.52);

          // Place gleaming p24 capsomer spheres at facet centers
          if (t === 3) {
            const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
            const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
            const cz = (pts[0][2] + pts[1][2] + pts[2][2]) / 3;
            this.pushSphere(cx, cy, cz, 0.068 * w, pal.teal, facetAlpha * 0.92, 0.4);
          }
        }
      }

      // 2. Outer gp120 / gp41 Envelope Glycoprotein Spikes (exploding farther outward than capsid!)
      const spikeBaseR = 1.18 + explode * 0.88 + disperse * 1.65;
      const spikeTipR = spikeBaseR + 0.40;
      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const b0 = rotateVec3Euler(sp.dir[0] * spikeBaseR, sp.dir[1] * spikeBaseR, sp.dir[2] * spikeBaseR, rotX, rotY, rotZ);
        const t0 = rotateVec3Euler(sp.dir[0] * spikeTipR, sp.dir[1] * spikeTipR, sp.dir[2] * spikeTipR, rotX, rotY, rotZ);
        b0[0] += offsetX;
        t0[0] += offsetX;
        const col = sp.tint === 0 ? pal.crimson : pal.teal;
        this.pushCylinder(b0[0], b0[1], b0[2], t0[0], t0[1], t0[2], 0.026 * w, col, facetAlpha * 0.9, 0.25);
        this.pushSphere(t0[0], t0[1], t0[2], 0.092 * w, col, facetAlpha, 0.62);
      }

      // 3. Translucent Liquid-Glass Lipid Bilayer Envelope Shell + Pulsing Halo Rings
      const shellR = 1.38 + explode * 0.68 + disperse * 0.85;
      const shellAlpha = w * (0.95 - disperse * 0.72);
      this.pushGlassShell(offsetX, 0, 0, shellR, shellR, shellR, pal.cyan, shellAlpha);

      const pulse = 1.0 + Math.sin(this.elapsed * 1.5) * 0.035;
      const haloSpecs = [
        { rad: (1.74 + explode * 0.62) * pulse, rx: rotX + 0.92, ry: rotY * 0.7, rz: 0.35, col: pal.cyan },
        { rad: (1.92 + explode * 0.78) / pulse, rx: rotX - 0.78, ry: -rotY * 0.55, rz: -0.48, col: pal.crimson }
      ];
      for (let h = 0; h < haloSpecs.length; h++) {
        const hs = haloSpecs[h];
        let prevH = null;
        for (let s = 0; s <= 44; s++) {
          const a = (s / 44) * Math.PI * 2;
          const pt = rotateVec3Euler(Math.cos(a) * hs.rad, 0, Math.sin(a) * hs.rad, hs.rx, hs.ry, hs.rz);
          pt[0] += offsetX;
          if (prevH) {
            this.pushLine(prevH[0], prevH[1], prevH[2], pt[0], pt[1], pt[2], hs.col, facetAlpha * 0.34);
          }
          prevH = pt;
        }
      }

      // 4. Dual Coiled Internal Viral ssRNA Genome Strands (gleaming inside the exploded core!)
      const rnaScale = 1.0 + explode * 0.24;
      for (let s = 0; s < rnaStrands.length; s++) {
        const strand = rnaStrands[s];
        const col = s === 0 ? pal.gold : pal.crimson;
        let prevR = null;
        for (let i = 0; i < strand.length; i++) {
          const rp = rotateVec3Euler(
            strand[i][0] * rnaScale,
            strand[i][1] * rnaScale,
            strand[i][2] * rnaScale,
            rotX, rotY * 1.35, rotZ
          );
          rp[0] += offsetX;
          if (prevR) {
            this.pushCylinder(prevR[0], prevR[1], prevR[2], rp[0], rp[1], rp[2], 0.025 * w, col, w * 0.95, 0.55);
          }
          if (i % 3 === 0) {
            this.pushSphere(rp[0], rp[1], rp[2], 0.048 * w, col, w, 0.7);
          }
          prevR = rp;
        }
      }

      // 5. CAR-T Immunological Synapse Receptor Constellation (Engages during Beat 2)
      if (cartEngage > 0.04) {
        for (let i = 0; i < cartNodes.length; i++) {
          const cn = cartNodes[i];
          const pull = lerp(1.38, 1.0, cartEngage);
          const rp = rotateVec3Euler(cn[0] * pull, cn[1] * pull, cn[2] * pull, rotX * 0.5, rotY * 0.45, 0);
          rp[0] += offsetX * 0.55;
          this.pushSphere(rp[0], rp[1], rp[2], 0.075 * cartEngage * w, pal.cyan, cartEngage * w, 0.75);

          // Synapse bridge linking CAR-T receptor to nearest envelope spike direction
          const sp = spikes[i % spikes.length];
          const spTip = rotateVec3Euler(sp.dir[0] * spikeTipR, sp.dir[1] * spikeTipR, sp.dir[2] * spikeTipR, rotX, rotY, rotZ);
          spTip[0] += offsetX;
          if (Math.hypot(rp[0] - spTip[0], rp[1] - spTip[1], rp[2] - spTip[2]) < 2.2) {
            this.pushLine(rp[0], rp[1], rp[2], spTip[0], spTip[1], spTip[2], pal.cyan, cartEngage * w * 0.48);
          }
        }
      }
    },

    populateAct2Manifold: function (w, p3, pal, isWide) {
      const inputs = this.data.binnInputs;
      const pillars = this.data.binnPillars;
      const outputs = this.data.binnOutputs;
      const edges = this.data.binnEdges;

      const offsetX = isWide ? 0.65 : 0.0;
      const rotY = this.elapsed * 0.20 + p3 * 2.1 + this.currPX * 0.34;
      const rotX = 0.28 + this.currPY * 0.18;
      const rotZ = -0.05;

      const xform = function (pt) {
        const r = rotateVec3Euler(pt[0], pt[1], pt[2], rotX, rotY, rotZ);
        r[0] += offsetX;
        return r;
      };

      // 1. 3D Undulating Multi-Omics Statistical Manifold Contour Grid underneath
      const gridN = 9;
      const span = 3.8;
      const waveT = this.elapsed * 0.85;
      const gPts = [];
      for (let gx = 0; gx < gridN; gx++) {
        const row = [];
        for (let gz = 0; gz < gridN; gz++) {
          const nx = (gx / (gridN - 1) - 0.5) * span;
          const nz = (gz / (gridN - 1) - 0.5) * span;
          const d1 = (nx - 0.72) * (nx - 0.72) + (nz - 0.35) * (nz - 0.35);
          const d2 = (nx + 0.78) * (nx + 0.78) + (nz + 0.45) * (nz + 0.45);
          const peak = Math.exp(-d1 * 1.15) * (0.72 + Math.sin(waveT) * 0.1) +
                       Math.exp(-d2 * 1.35) * (0.62 + Math.cos(waveT * 0.8) * 0.1);
          row.push({ pt: xform([nx, -1.78 + peak, nz]), peak: peak });
        }
        gPts.push(row);
      }

      for (let gx = 0; gx < gridN; gx++) {
        for (let gz = 0; gz < gridN; gz++) {
          const c = gPts[gx][gz];
          const col = c.peak > 0.32 ? (gx > gridN / 2 ? pal.crimson : pal.teal) : pal.slate;
          const alpha = (0.14 + c.peak * 0.42) * w;
          if (gx + 1 < gridN) {
            const n = gPts[gx + 1][gz].pt;
            this.pushLine(c.pt[0], c.pt[1], c.pt[2], n[0], n[1], n[2], col, alpha);
          }
          if (gz + 1 < gridN) {
            const n = gPts[gx][gz + 1].pt;
            this.pushLine(c.pt[0], c.pt[1], c.pt[2], n[0], n[1], n[2], col, alpha);
          }
        }
      }

      // 2. Sparse Pathway-Aware Synaptic Edges + Real-Time Traveling Signal Pulses
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const a = xform(e.from);
        const b = xform(e.to);
        const edgeCol = e.level === 1 ? pal.teal : pal.cyan;
        this.pushLine(a[0], a[1], a[2], b[0], b[1], b[2], edgeCol, w * (e.level === 1 ? 0.48 : 0.26));

        // Animated glowing data pulse traveling upward through BINN layers
        const t = (this.elapsed * 0.44 + e.phase) % 1.0;
        const px = lerp(a[0], b[0], t);
        const py = lerp(a[1], b[1], t);
        const pz = lerp(a[2], b[2], t);
        this.pushSphere(px, py, pz, 0.034 * w, e.level === 1 ? pal.gold : pal.cyan, w * 0.95, 0.85);
      }

      // 3. Layer 0: 18 Multi-Tissue Transcriptomic Feature Nodes
      for (let i = 0; i < inputs.length; i++) {
        const p = xform(inputs[i]);
        this.pushSphere(p[0], p[1], p[2], 0.062 * w, i % 2 === 0 ? pal.cyan : pal.slate, w * 0.9, 0.35);
      }

      // 4. Layer 1: 6 Distinct Biological Pillar Hubs (with Liquid-Glass Fresnel Halos)
      const pillarCols = [pal.teal, pal.crimson, pal.cyan, pal.gold];
      for (let i = 0; i < pillars.length; i++) {
        const pil = pillars[i];
        const bob = Math.sin(this.elapsed * 1.1 + i * 1.05) * 0.06;
        const p = xform([pil.pos[0], pil.pos[1] + bob, pil.pos[2]]);
        const col = pillarCols[pil.tint % pillarCols.length];
        this.pushSphere(p[0], p[1], p[2], 0.135 * w, col, w, 0.72);
        this.pushGlassShell(p[0], p[1], p[2], 0.25 * w, 0.25 * w, 0.25 * w, col, w * 0.65);
      }

      // 5. Layer 2: 3 Conformal Clinical Triage & Survival Output Hubs
      for (let i = 0; i < outputs.length; i++) {
        const p = xform(outputs[i]);
        const col = i === 1 ? pal.crimson : pal.teal;
        this.pushSphere(p[0], p[1], p[2], 0.155 * w, col, w, 0.80);
      }
    },

    populateAct3Lattice: function (w, pal) {
      const nodes = this.data.latticeNodes;
      const edges = this.data.latticeEdges;
      const rotY = this.elapsed * 0.075 + this.currPX * 0.16;
      const rotX = 0.15 + this.currPY * 0.10;
      const calm = w * 0.46; // Deliberately restrained so editorial text is 100% crisp

      const xformed = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const drift = Math.sin(this.elapsed * 0.45 + i * 0.4) * 0.06;
        const rp = rotateVec3Euler(n[0], n[1] + drift, n[2], rotX, rotY, 0.03);
        xformed.push(rp);
        const col = i % 3 === 0 ? pal.teal : i % 3 === 1 ? pal.crimson : pal.cyan;
        this.pushSphere(rp[0], rp[1], rp[2], 0.048 * w, col, calm, 0.25);
      }
      for (let i = 0; i < edges.length; i++) {
        const a = xformed[edges[i][0]];
        const b = xformed[edges[i][1]];
        this.pushLine(a[0], a[1], a[2], b[0], b[1], b[2], pal.slate, calm * 0.45);
      }
    },

    populateMorphingParticles: function (pal) {
      const count = this.data.particleCount;
      const pt = this.data.pTargets;
      const w0 = this.currWeights[0];
      const w1 = this.currWeights[1];
      const w2 = this.currWeights[2];
      const w3 = this.currWeights[3];
      const wSum = w0 + w1 + w2 + w3 || 1;
      const n0 = w0 / wSum, n1 = w1 / wSum, n2 = w2 / wSum, n3 = w3 / wSum;

      const rotY = this.elapsed * 0.08 + this.currPX * 0.22;
      const explodeBoost = 1.0 + smoothstep(0.24, 0.56, this.currP[1]) * 0.34 * n1;
      const alphaScale = lerp(0.72, 0.32, n3); // Calmer in Act 4 editorial zone
      const paletteChoices = [pal.teal, pal.cyan, pal.crimson, pal.gold];

      const out = this.particleData;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const bx = pt.act0[i3] * n0 + pt.act1[i3] * n1 * explodeBoost + pt.act2[i3] * n2 + pt.act3[i3] * n3;
        const by = pt.act0[i3 + 1] * n0 + pt.act1[i3 + 1] * n1 * explodeBoost + pt.act2[i3 + 1] * n2 + pt.act3[i3 + 1] * n3;
        const bz = pt.act0[i3 + 2] * n0 + pt.act1[i3 + 2] * n1 * explodeBoost + pt.act2[i3 + 2] * n2 + pt.act3[i3 + 2] * n3;

        const phase = pt.meta[i3 + 1];
        const driftY = Math.sin(this.elapsed * 0.45 + phase) * 0.14;
        const rot = rotateVec3Y(bx, by + driftY, bz, rotY);

        const col = paletteChoices[pt.meta[i3 + 2] | 0];
        const o = i * 8;
        out[o] = rot[0];
        out[o + 1] = rot[1];
        out[o + 2] = rot[2];
        out[o + 3] = col[0];
        out[o + 4] = col[1];
        out[o + 5] = col[2];
        out[o + 6] = alphaScale * (0.45 + 0.35 * Math.sin(this.elapsed * 0.7 + phase));
        out[o + 7] = pt.meta[i3];
      }
    },

    /* ------------------------------------------------------------------------
       Camera Choreography Across 4 Acts (Rockstar / Apple Dolly & Flythrough)
       ------------------------------------------------------------------------ */
    computeCamera: function () {
      const w0 = this.currWeights[0];
      const w1 = this.currWeights[1];
      const w2 = this.currWeights[2];
      const w3 = this.currWeights[3];
      const sum = w0 + w1 + w2 + w3 || 1;
      const n0 = w0 / sum, n1 = w1 / sum, n2 = w2 / sum, n3 = w3 / sum;

      // Act 0 camera: orbits & dollies into the major groove, then executes DNA fly-through zoom!
      const p1 = this.currP[0];
      const flyT = smoothstep(0.45, 1.0, p1);
      const cam0Z = lerp(lerp(6.4, 4.9, smoothstep(0.0, 0.45, p1)), 1.65, flyT);
      const cam0X = lerp(0.0, 0.45, smoothstep(0.0, 0.45, p1)) * (1.0 - flyT);
      const cam0Y = lerp(0.18, -0.05, p1);

      // Act 1 camera: sweeps smoothly around the exploded lentiviral vector & CAR-T synapse
      const p2 = this.currP[1];
      const cam1Z = lerp(6.0, 5.1, smoothstep(0.0, 0.5, p2)) + smoothstep(0.65, 1.0, p2) * 1.2;
      const cam1X = Math.sin(p2 * 1.6) * 0.55;
      const cam1Y = lerp(0.28, -0.18, p2);

      // Act 2 camera: elevated orbital view of 6-pillar BINN & statistical manifold
      const p3 = this.currP[2];
      const cam2Z = lerp(6.4, 5.4, Math.sin(p3 * Math.PI));
      const cam2X = Math.cos(p3 * 1.4) * 0.45;
      const cam2Y = lerp(0.65, 0.25, p3);

      // Act 3 camera: calm wide pull-back over serene molecular lattice
      const cam3X = 0.0, cam3Y = 0.15, cam3Z = 8.4;

      const eye = [
        cam0X * n0 + cam1X * n1 + cam2X * n2 + cam3X * n3 + this.currPX * 0.42,
        cam0Y * n0 + cam1Y * n1 + cam2Y * n2 + cam3Y * n3 - this.currPY * 0.28,
        cam0Z * n0 + cam1Z * n1 + cam2Z * n2 + cam3Z * n3
      ];

      const lookTarget = [
        lerp(0.25, 0.0, flyT) * n0 + 0.15 * n1 + 0.10 * n2,
        0.0,
        0.0
      ];

      const fovy = (44 + flyT * 10 * n0) * (Math.PI / 180);
      return { eye: eye, target: lookTarget, fovy: fovy };
    },

    /* ------------------------------------------------------------------------
       Render Frame (WebGL2 Primary / Canvas 2D Automatic Fallback)
       ------------------------------------------------------------------------ */
    renderFrame: function (dt) {
      if (this.mode === "none" || !this.data) return;

      this.elapsed += dt;

      // Spring-damped interpolation for Rockstar-smooth scroll scrubbing & theme swap
      const damp = dt > 0 ? 1 - Math.exp(-dt * 5.8) : 1;
      const scrollDamp = dt > 0 ? 1 - Math.exp(-dt * 5.0) : 1;
      const themeDamp = dt > 0 ? 1 - Math.exp(-dt * 7.5) : 1;

      this.currPX = lerp(this.currPX, this.targetPX, damp);
      this.currPY = lerp(this.currPY, this.targetPY, damp);
      this.currThemeLight = lerp(this.currThemeLight, this.targetThemeLight, themeDamp);

      for (let i = 0; i < 4; i++) {
        this.currWeights[i] = lerp(this.currWeights[i], this.targetWeights[i], scrollDamp);
        this.currP[i] = lerp(this.currP[i], this.targetP[i], scrollDamp);
      }

      const pal = getBlendedPalette(this.currThemeLight);
      const isWide = this.width >= 940;

      // Reset per-frame staging counts
      this.sphereCount = 0;
      this.cylCount = 0;
      this.shellCount = 0;
      this.lineVertCount = 0;

      if (this.currWeights[0] > 0.015) this.populateAct0Helix(this.currWeights[0], this.currP[0], pal, isWide);
      if (this.currWeights[1] > 0.015) this.populateAct1Capsid(this.currWeights[1], this.currP[1], pal, isWide);
      if (this.currWeights[2] > 0.015) this.populateAct2Manifold(this.currWeights[2], this.currP[2], pal, isWide);
      if (this.currWeights[3] > 0.015) this.populateAct3Lattice(this.currWeights[3], pal);

      const cam = this.computeCamera();

      if (this.mode === "webgl2") {
        this.populateMorphingParticles(pal);
        this.renderWebGL2(cam, pal);
      } else if (this.mode === "canvas2d") {
        this.renderCanvas2DFallback(cam, pal);
      }
    },

    renderWebGL2: function (cam, pal) {
      const gl = this.gl;
      const r = this.glRes;

      mat4Perspective(this.projMat, cam.fovy, this.width / (this.height || 1), 0.1, 40.0);
      mat4LookAt(this.viewMat, cam.eye, cam.target, [0, 1, 0]);
      mat4Multiply(this.viewProjMat, this.projMat, this.viewMat);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // --- Pass 1: Solid Liquid-Glass Shaded Spheres & Cylinders ---
      gl.useProgram(r.meshProg);
      gl.uniformMatrix4fv(r.uMesh.viewProj, false, this.viewProjMat);
      gl.uniform3fv(r.uMesh.camPos, cam.eye);
      gl.uniform3fv(r.uMesh.fogColor, pal.fog);
      gl.uniform3fv(r.uMesh.rimColor, pal.rim);
      gl.uniform1f(r.uMesh.themeLight, this.currThemeLight);
      gl.uniform1f(r.uMesh.time, this.elapsed);

      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      if (this.cylCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, r.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.cylData.subarray(0, this.cylCount * INST_FLOATS));
        gl.bindVertexArray(r.cylVAO.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, r.cylVAO.indexCount, gl.UNSIGNED_SHORT, 0, this.cylCount);
      }

      if (this.sphereCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, r.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sphereData.subarray(0, this.sphereCount * INST_FLOATS));
        gl.bindVertexArray(r.sphereVAO.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, r.sphereVAO.indexCount, gl.UNSIGNED_SHORT, 0, this.sphereCount);
      }

      // --- Pass 2: Dynamic 3D Lines (Geodesic Capsid, Synapse Bridges, Manifold Grid, Lattice) ---
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      if (this.lineVertCount > 0) {
        gl.useProgram(r.lineProg);
        gl.uniformMatrix4fv(r.uLine.viewProj, false, this.viewProjMat);
        gl.bindBuffer(gl.ARRAY_BUFFER, r.lineBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lineData.subarray(0, this.lineVertCount * 7));
        gl.bindVertexArray(r.lineVAO);
        gl.drawArrays(gl.LINES, 0, this.lineVertCount);
      }

      // --- Pass 3: Translucent Fresnel Liquid-Glass Shells (Lipid Envelope & Pillar Halos) ---
      if (this.shellCount > 0) {
        gl.useProgram(r.meshProg);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.bindBuffer(gl.ARRAY_BUFFER, r.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.shellData.subarray(0, this.shellCount * INST_FLOATS));
        gl.bindVertexArray(r.shellVAO.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, r.shellVAO.indexCount, gl.UNSIGNED_SHORT, 0, this.shellCount);
        gl.disable(gl.CULL_FACE);
      }

      // --- Pass 4: Volumetric GPU Genomic Particles (Additive Glow in Dark / Crisp Alpha in Light) ---
      gl.useProgram(r.partProg);
      gl.uniformMatrix4fv(r.uPart.viewProj, false, this.viewProjMat);
      gl.uniform1f(r.uPart.pixelRatio, this.dpr);
      gl.uniform1f(r.uPart.viewportScale, Math.min(this.width, this.height) * 0.0085);
      gl.uniform1f(r.uPart.themeLight, this.currThemeLight);

      if (this.currThemeLight < 0.5) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, r.partBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particleData);
      gl.bindVertexArray(r.partVAO);
      gl.drawArrays(gl.POINTS, 0, this.data.particleCount);

      gl.bindVertexArray(null);
      gl.depthMask(true);
    },

    /* ------------------------------------------------------------------------
       Automatic High-Craft Canvas 2D Fallback (if WebGL2 unavailable)
       ------------------------------------------------------------------------ */
    renderCanvas2DFallback: function (cam, pal) {
      const ctx = this.ctx2d;
      if (!ctx) return;

      mat4Perspective(this.projMat, cam.fovy, this.width / (this.height || 1), 0.1, 40.0);
      mat4LookAt(this.viewMat, cam.eye, cam.target, [0, 1, 0]);
      mat4Multiply(this.viewProjMat, this.projMat, this.viewMat);

      const m = this.viewProjMat;
      const halfW = this.width * 0.5;
      const halfH = this.height * 0.5;

      function project(x, y, z) {
        const cx = m[0] * x + m[4] * y + m[8]  * z + m[12];
        const cy = m[1] * x + m[5] * y + m[9]  * z + m[13];
        const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (cw <= 0.3) return null;
        return { sx: (cx / cw + 1) * halfW, sy: (1 - cy / cw) * halfH, w: cw };
      }

      ctx.clearRect(0, 0, this.width, this.height);

      // Draw staged 3D lines
      for (let i = 0; i < this.lineVertCount; i += 2) {
        const o1 = i * 7, o2 = (i + 1) * 7;
        const p1 = project(this.lineData[o1], this.lineData[o1 + 1], this.lineData[o1 + 2]);
        const p2 = project(this.lineData[o2], this.lineData[o2 + 1], this.lineData[o2 + 2]);
        if (!p1 || !p2) continue;
        const r = Math.round(this.lineData[o1 + 3] * 255);
        const g = Math.round(this.lineData[o1 + 4] * 255);
        const b = Math.round(this.lineData[o1 + 5] * 255);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.strokeStyle = "rgba(" + r + "," + g + "," + b + "," + (this.lineData[o1 + 6] * 0.85).toFixed(3) + ")";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Project & depth-sort staged 3D spheres
      const sorted = [];
      for (let i = 0; i < this.sphereCount; i++) {
        const o = i * INST_FLOATS;
        const p = project(this.sphereData[o], this.sphereData[o + 1], this.sphereData[o + 2]);
        if (!p) continue;
        sorted.push({
          sx: p.sx,
          sy: p.sy,
          w: p.w,
          r: Math.max(1.5, (this.sphereData[o + 3] * this.height * 0.92) / p.w),
          cr: Math.round(this.sphereData[o + 10] * 255),
          cg: Math.round(this.sphereData[o + 11] * 255),
          cb: Math.round(this.sphereData[o + 12] * 255),
          a: this.sphereData[o + 13]
        });
      }
      sorted.sort(function (a, b) { return b.w - a.w; });

      for (let i = 0; i < sorted.length; i++) {
        const s = sorted[i];
        const grad = ctx.createRadialGradient(s.sx - s.r * 0.3, s.sy - s.r * 0.3, s.r * 0.08, s.sx, s.sy, s.r);
        grad.addColorStop(0, "rgba(255,255,255,0.88)");
        grad.addColorStop(0.35, "rgba(" + s.cr + "," + s.cg + "," + s.cb + "," + s.a.toFixed(3) + ")");
        grad.addColorStop(1, "rgba(" + Math.round(s.cr * 0.4) + "," + Math.round(s.cg * 0.4) + "," + Math.round(s.cb * 0.4) + "," + (s.a * 0.8).toFixed(3) + ")");
        ctx.beginPath();
        ctx.arc(s.sx, s.sy, s.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }
  };

  window.Scene3D = Engine;
})();
