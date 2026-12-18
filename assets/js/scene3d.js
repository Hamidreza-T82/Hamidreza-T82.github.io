/**
 * ============================================================================
 * OPTICAL SCULPTURAL WEBGL2 + GLSL 300 es 3D ENGINE (scene3d.js)
 * ============================================================================
 * Built cleanly from scratch — zero external CDNs or libraries, with graceful
 * high-craft Canvas 2D fallback if WebGL2 context creation is unavailable.
 *
 * Optical & Shader Architecture:
 *   - 3-point studio lighting + live cursor-tracked 3D studio point light
 *   - Chromatic Schlick Fresnel Dispersion (R/G/B spectral edge refraction)
 *   - Subsurface Scattering approximation (wrap + back-translucency)
 *   - Smooth 600ms dual-theme shader morphing (Cryo-EM Obsidian <-> Alabaster Crystal)
 *   - 5 Procedural Sculptural Mesh VAOs:
 *       1. High-tessellation smooth optical sphere
 *       2. Smooth rounded optical capsule / spline ribbon rod
 *       3. Beveled 3D crystal geodesic icosahedron plate (watertight -> exploded!)
 *       4. High-res translucent Fresnel lipid membrane / refractive halo shell
 *       5. Faceted optical crystal octahedron jewel
 *   - 1,800 GPU Depth-of-Field Bokeh Particles (750 on mobile) morphing across:
 *       Ch 0: Macro Optical DNA/RNA Double Helix Fly-Through
 *       Ch 1: Exploded-View HIV-1 Lentiviral Vector & CAR-T Synapse
 *       Ch 2: 3D 6-Pillar BINN & Multi-Continent Genomic Manifold
 *       Ch 3: Serene Low-Density Architectural Crystal Lattice
 * ============================================================================
 */
(function () {
  "use strict";

  /* --------------------------------------------------------------------------
     1. Core 3D Math (Vec3, Quat, Basis->Quat, Mat4)
     -------------------------------------------------------------------------- */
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

  function mix3(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  function normalize3(x, y, z) {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function dot3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    out[0] = f / (aspect || 1); out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function mat4LookAt(out, eye, center, up) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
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
      const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
      out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function quatFromUpToDir(dx, dy, dz) {
    if (dy < -0.9998) return [1, 0, 0, 0];
    const qx = dz, qy = 0, qz = -dx, qw = 1 + dy;
    const inv = 1 / (Math.hypot(qx, qy, qz, qw) || 1);
    return [qx * inv, qy * inv, qz * inv, qw * inv];
  }

  function quatMultiply(a, b) {
    return [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
    ];
  }

  function quatFromEuler(rx, ry, rz) {
    const cx = Math.cos(rx * 0.5), sx = Math.sin(rx * 0.5);
    const cy = Math.cos(ry * 0.5), sy = Math.sin(ry * 0.5);
    const cz = Math.cos(rz * 0.5), sz = Math.sin(rz * 0.5);
    // Intrinsic Y -> X -> Z matching rotateVec3Euler
    const qY = [0, sy, 0, cy];
    const qX = [sx, 0, 0, cx];
    const qZ = [0, 0, sz, cz];
    return quatMultiply(qZ, quatMultiply(qX, qY));
  }

  // Convert right-handed orthonormal columns [X, Y, Z] into unit quaternion
  function basisToQuat(X, Y, Z) {
    const m00 = X[0], m01 = Y[0], m02 = Z[0];
    const m10 = X[1], m11 = Y[1], m12 = Z[1];
    const m20 = X[2], m21 = Y[2], m22 = Z[2];
    const tr = m00 + m11 + m22;
    let qx, qy, qz, qw;
    if (tr > 0) {
      const s = Math.sqrt(tr + 1.0) * 2;
      qw = 0.25 * s;
      qx = (m21 - m12) / s;
      qy = (m02 - m20) / s;
      qz = (m10 - m01) / s;
    } else if (m00 > m11 && m00 > m22) {
      const s = Math.sqrt(1.0 + m00 - m11 - m22) * 2;
      qw = (m21 - m12) / s;
      qx = 0.25 * s;
      qy = (m01 + m10) / s;
      qz = (m02 + m20) / s;
    } else if (m11 > m22) {
      const s = Math.sqrt(1.0 + m11 - m00 - m22) * 2;
      qw = (m02 - m20) / s;
      qx = (m01 + m10) / s;
      qy = 0.25 * s;
      qz = (m12 + m21) / s;
    } else {
      const s = Math.sqrt(1.0 + m22 - m00 - m11) * 2;
      qw = (m10 - m01) / s;
      qx = (m02 + m20) / s;
      qy = (m12 + m21) / s;
      qz = 0.25 * s;
    }
    const inv = 1 / (Math.hypot(qx, qy, qz, qw) || 1);
    return [qx * inv, qy * inv, qz * inv, qw * inv];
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
     2. Dual-Theme Optical Crystal Material Palettes
        Night: Cryo-EM Obsidian Optics | Day: Alabaster Optical Glass Studio
     -------------------------------------------------------------------------- */
  const MATERIALS = {
    night: {
      fog: [0.012, 0.020, 0.043],
      ruby: [0.90, 0.28, 0.35],
      rubyDeep: [0.62, 0.16, 0.17],
      teal: [0.08, 0.72, 0.65],
      cyan: [0.34, 0.80, 0.95],
      gold: [0.93, 0.72, 0.18],
      titanium: [0.58, 0.68, 0.82],
      quartz: [0.24, 0.44, 0.62],
      contour: [0.55, 0.86, 0.98]
    },
    day: {
      fog: [0.925, 0.949, 0.976],
      ruby: [0.62, 0.165, 0.17],       // Deep Editorial NPG Ruby Glass
      rubyDeep: [0.46, 0.10, 0.12],
      teal: [0.047, 0.32, 0.286],      // Deep Emerald-Pine Quartz
      cyan: [0.145, 0.39, 0.68],       // Optical Sapphire Glass
      gold: [0.70, 0.49, 0.07],        // Brushed Warm Amber
      titanium: [0.086, 0.165, 0.28],  // Midnight Optical Navy Titanium
      quartz: [0.16, 0.26, 0.40],      // Cool Architectural Quartz
      contour: [0.086, 0.165, 0.28]    // Crisp Dark-Navy Fresnel Contour
    }
  };

  function samplePalette(t) {
    const n = MATERIALS.night, d = MATERIALS.day;
    return {
      fog: mix3(n.fog, d.fog, t),
      ruby: mix3(n.ruby, d.ruby, t),
      rubyDeep: mix3(n.rubyDeep, d.rubyDeep, t),
      teal: mix3(n.teal, d.teal, t),
      cyan: mix3(n.cyan, d.cyan, t),
      gold: mix3(n.gold, d.gold, t),
      titanium: mix3(n.titanium, d.titanium, t),
      quartz: mix3(n.quartz, d.quartz, t),
      contour: mix3(n.contour, d.contour, t)
    };
  }

  /* --------------------------------------------------------------------------
     3. Procedural Sculptural 3D Meshes (Sphere, Capsule, Beveled Plate, Octa)
     -------------------------------------------------------------------------- */
  function buildSphereMesh(lat, lon) {
    const verts = [];
    const idx = [];
    for (let y = 0; y <= lat; y++) {
      const th = (y / lat) * Math.PI;
      const st = Math.sin(th), ct = Math.cos(th);
      for (let x = 0; x <= lon; x++) {
        const ph = (x / lon) * Math.PI * 2;
        const nx = st * Math.cos(ph), ny = ct, nz = st * Math.sin(ph);
        verts.push(nx, ny, nz, nx, ny, nz);
      }
    }
    for (let y = 0; y < lat; y++) {
      for (let x = 0; x < lon; x++) {
        const a = y * (lon + 1) + x, b = a + lon + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  // Smooth rounded-end optical capsule along Y in [-0.5, +0.5], unit radius
  function buildCapsuleMesh(radial, capRings) {
    const verts = [];
    const idx = [];
    const halfCyl = 0.42;
    const capR = 0.08; // Slight rounded bevel at ends when scaled longitudinally

    function pushRing(yPos, ringR, ny) {
      const horiz = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
      for (let i = 0; i <= radial; i++) {
        const a = (i / radial) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        verts.push(ca * ringR, yPos, sa * ringR, ca * horiz, ny, sa * horiz);
      }
    }

    const totalRings = capRings * 2 + 2;
    for (let r = 0; r <= capRings; r++) {
      const a = (r / capRings) * (Math.PI * 0.5);
      pushRing(-halfCyl - Math.cos(a) * capR, Math.sin(a), -Math.cos(a));
    }
    for (let r = 0; r <= capRings; r++) {
      const a = (r / capRings) * (Math.PI * 0.5);
      pushRing(halfCyl + Math.sin(a) * capR, Math.cos(a), Math.sin(a));
    }

    const stride = radial + 1;
    for (let ring = 0; ring < totalRings - 1; ring++) {
      for (let i = 0; i < radial; i++) {
        const a = ring * stride + i;
        const b = a + stride;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  // Sculpted, beveled 3D equilateral triangular crystal capsid plate (+Y normal)
  function buildBeveledPlateMesh() {
    const verts = [];
    const idx = [];
    const outerR = 0.94;
    const innerR = 0.78;
    const topY = 0.055;
    const midY = 0.012;
    const botY = -0.045;

    function triPts(rad, y) {
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        pts.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
      }
      return pts;
    }

    const topPts = triPts(innerR, topY);
    const midPts = triPts(outerR, midY);
    const botPts = triPts(innerR * 0.92, botY);

    function addTri(a, b, c) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const cr = cross3(u, v);
      const n = normalize3(cr[0], cr[1], cr[2]);
      const base = verts.length / 6;
      verts.push(a[0], a[1], a[2], n[0], n[1], n[2]);
      verts.push(b[0], b[1], b[2], n[0], n[1], n[2]);
      verts.push(c[0], c[1], c[2], n[0], n[1], n[2]);
      idx.push(base, base + 1, base + 2);
    }

    // Outer top face (+Y) & inner bottom face (-Y)
    addTri(topPts[0], topPts[2], topPts[1]);
    addTri(botPts[0], botPts[1], botPts[2]);

    // Sculpted beveled side facets catching studio & cursor specular light
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      addTri(topPts[i], midPts[i], midPts[j]);
      addTri(topPts[i], midPts[j], topPts[j]);
      addTri(midPts[i], botPts[i], botPts[j]);
      addTri(midPts[i], botPts[j], midPts[j]);
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  // Faceted optical crystal octahedron jewel
  function buildOctahedronMesh() {
    const p = [
      [0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]
    ];
    const faces = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]
    ];
    const verts = [];
    const idx = [];
    faces.forEach(function (f) {
      const a = p[f[0]], b = p[f[1]], c = p[f[2]];
      const cr = cross3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      const n = normalize3(cr[0], cr[1], cr[2]);
      const base = verts.length / 6;
      verts.push(a[0], a[1], a[2], n[0], n[1], n[2]);
      verts.push(b[0], b[1], b[2], n[0], n[1], n[2]);
      verts.push(c[0], c[1], c[2], n[0], n[1], n[2]);
      idx.push(base, base + 1, base + 2);
    });
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  /* --------------------------------------------------------------------------
     4. GLSL 300 es Shaders (Optical Crystal Fresnel, Cursor Point Light, Bokeh)
     -------------------------------------------------------------------------- */
  const OPTICAL_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec3 aInstPos;
layout(location = 3) in vec3 aInstScale;
layout(location = 4) in vec4 aInstQuat;
layout(location = 5) in vec4 aInstColor;
layout(location = 6) in vec4 aInstMat;

uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vNormal;
out vec4 vColor;
out vec4 vMat;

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
  vMat = aInstMat;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

  const OPTICAL_FS = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec4 vColor;
in vec4 vMat;

uniform vec3 uCamPos;
uniform vec3 uCursorLightPos;
uniform vec3 uFogColor;
uniform vec3 uContourColor;
uniform float uThemeMix;
uniform float uTime;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  float ndotv = max(dot(N, V), 0.0);

  // Material properties: x=subsurface, y=glassiness, z=metallic, w=emissive
  float sssAmt = vMat.x;
  float glassMode = vMat.y;
  float metallic = vMat.z;
  float emissive = vMat.w;

  // 3-Point Studio Lighting + Live Cursor-Tracked Point Light
  vec3 keyDir = normalize(vec3(-0.48, 0.84, 0.62));
  vec3 rimDir = normalize(vec3(0.76, -0.28, -0.58));
  vec3 curVec = uCursorLightPos - vWorldPos;
  float curDist = length(curVec);
  vec3 curDir = curVec / max(curDist, 0.001);
  float curAtten = 1.0 / (1.0 + 0.14 * curDist * curDist);

  float diffKey = max(dot(N, keyDir), 0.0);
  float diffRim = max(dot(N, rimDir), 0.0);
  float diffCur = max(dot(N, curDir), 0.0) * curAtten;

  // Wrap diffuse + back-translucency subsurface scattering approximation
  float wrapKey = clamp((dot(N, keyDir) + 0.42) / 1.42, 0.0, 1.0);
  float backScatter = pow(clamp(dot(V, -keyDir + N * 0.45), 0.0, 1.0), 2.4) * sssAmt;

  // Studio + Cursor Blinn-Phong specular highlights
  float shininess = mix(42.0, 96.0, metallic);
  vec3 Hkey = normalize(keyDir + V);
  vec3 Hcur = normalize(curDir + V);
  float specKey = pow(max(dot(N, Hkey), 0.0), shininess);
  float specCur = pow(max(dot(N, Hcur), 0.0), shininess * 0.85) * curAtten;

  // Chromatic Schlick Fresnel Dispersion (subtle R/G/B wavelength shift on edges)
  float oneMinusV = 1.0 - ndotv;
  vec3 chromFresnel = vec3(
    pow(oneMinusV, 2.25),
    pow(oneMinusV, 2.85),
    pow(oneMinusV, 3.55)
  );
  float waveShift = 0.5 + 0.5 * sin(vWorldPos.y * 1.5 + vWorldPos.x * 0.9 + uTime * 0.6);
  vec3 spectralNight = mix(vec3(0.36, 0.84, 0.98), vec3(0.96, 0.42, 0.52), waveShift);
  vec3 spectralDay = mix(vec3(0.10, 0.34, 0.64), vec3(0.62, 0.18, 0.24), waveShift);

  vec3 baseCol = vColor.rgb;

  // --- Night Material: Cryo-EM Obsidian Bio-Crystal ---
  vec3 nightAmbient = baseCol * (0.20 + 0.52 * wrapKey + 0.18 * diffRim + 0.42 * diffCur);
  vec3 nightSSS = baseCol * backScatter * 0.72 + baseCol * emissive * 0.42;
  vec3 nightFresnel = (chromFresnel * spectralNight) * (0.68 + 0.65 * glassMode);
  vec3 nightSpec = mix(vec3(0.95, 0.98, 1.0), baseCol + vec3(0.35), metallic) * (specKey * 0.78 + specCur * 0.95);
  vec3 colNight = nightAmbient + nightSSS + nightFresnel + nightSpec;

  // --- Day Material: Alabaster Optical Crystal, Brushed Titanium & Quartz ---
  // High-contrast crisp dark-navy contour shading + jewel depth + bright white studio catchlights
  float aoApprox = 0.66 + 0.34 * diffKey;
  vec3 dayBody = baseCol * (0.34 + 0.62 * diffKey + 0.16 * diffRim + 0.32 * diffCur) * aoApprox;
  vec3 daySSS = mix(baseCol, spectralDay, 0.35) * backScatter * 0.42;
  vec3 dayContour = mix(uContourColor, spectralDay, 0.45) * chromFresnel * (0.58 + 0.42 * glassMode);
  vec3 daySpec = vec3(1.0) * (specKey * 0.92 + specCur * 1.05);
  vec3 colDay = mix(dayBody + daySSS, dayContour, clamp(chromFresnel.g * 0.46, 0.0, 0.55)) + daySpec;

  vec3 color = mix(colNight, colDay, uThemeMix);

  // Subtle atmospheric studio depth fog
  float dist = length(uCamPos - vWorldPos);
  float fogF = smoothstep(5.8, 17.5, dist);
  color = mix(color, uFogColor, fogF * 0.78);

  // Translucent optical membrane mode vs crystal solid mode
  float alpha = vColor.a;
  if (glassMode > 0.5) {
    float rimA = chromFresnel.g * mix(0.62, 0.52, uThemeMix) + (specKey + specCur) * 0.36;
    alpha = clamp((0.055 + rimA) * vColor.a, 0.0, 0.88);
  } else {
    alpha = vColor.a * (1.0 - fogF * 0.48);
  }

  fragColor = vec4(color, alpha);
}
`;

  const BOKEH_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColor;
layout(location = 2) in float aSize;

uniform mat4 uViewProj;
uniform float uPixelRatio;
uniform float uViewportScale;
uniform float uFocusDist;

out vec4 vColor;
out float vDepth;
out float vCoc;

void main() {
  vec4 clipPos = uViewProj * vec4(aPos, 1.0);
  gl_Position = clipPos;
  float w = max(clipPos.w, 0.45);
  float coc = clamp(abs(w - uFocusDist) * 0.22, 0.0, 1.0);
  vDepth = w;
  vCoc = coc;
  vColor = aColor;
  float ptSize = (aSize * (1.0 + coc * 1.15) * uViewportScale * uPixelRatio) / w;
  gl_PointSize = clamp(ptSize, 1.5, 30.0);
}
`;

  const BOKEH_FS = `#version 300 es
precision highp float;

in vec4 vColor;
in float vDepth;
in float vCoc;

uniform float uThemeMix;

out vec4 fragColor;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float r = length(uv) * 2.0;
  if (r > 1.0) discard;

  // Optical circular bokeh aperture disc with soft ring rim when out of focus
  float edgeSoft = mix(0.18, 0.42, vCoc);
  float disc = 1.0 - smoothstep(1.0 - edgeSoft, 1.0, r);
  float ring = smoothstep(0.52, 0.82, r) * disc * vCoc * 0.55;
  float core = (1.0 - smoothstep(0.0, 0.45, r)) * (1.0 - vCoc * 0.55);

  float depthFade = 1.0 - smoothstep(6.8, 17.5, vDepth);
  float energy = disc * 0.48 + ring + core * 0.48;
  float alpha = energy * vColor.a * depthFade * mix(1.0, 0.72, uThemeMix);

  vec3 col = vColor.rgb + vec3(core * mix(0.40, 0.10, uThemeMix));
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
  float fade = 1.0 - smoothstep(6.2, 17.0, vDepth);
  fragColor = vec4(vColor.rgb, vColor.a * fade);
}
`;

  /* --------------------------------------------------------------------------
     5. Scientific Sculpture Reference Datasets
     -------------------------------------------------------------------------- */
  function buildSculptureData(particleCount) {
    // Chapter 0: Optical DNA/RNA Double Helix (48 smooth steps, realistic B-DNA groove)
    const helix = [];
    const steps = 48;
    const turns = 2.85;
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      helix.push({
        u: u,
        y: (u - 0.5) * 5.65,
        th: u * Math.PI * 2 * turns,
        rad: 0.90,
        groove: 2.38,
        bpType: i % 7 === 3 ? 2 : i % 2 // 0=A-T, 1=G-C, 2=RNA-U
      });
    }

    // Chapter 1: Regular Icosahedron 20 Beveled Crystal Capsid Plates + 12 Trimer Spikes
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawV = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map(function (v) { return normalize3(v[0], v[1], v[2]); });

    const icoFaces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    const capRad = 1.18;
    const plates = icoFaces.map(function (f, idx) {
      const a = rawV[f[0]], b = rawV[f[1]], c = rawV[f[2]];
      const centerDir = normalize3(a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]);
      // Distance from origin to equilateral face plane on unit icosahedron (~0.79465)
      const planeDist = dot3(a, centerDir);
      // Circumradius of face triangle on scaled icosahedron
      const v0 = [a[0] * capRad, a[1] * capRad, a[2] * capRad];
      const fc = [centerDir[0] * planeDist * capRad, centerDir[1] * planeDist * capRad, centerDir[2] * planeDist * capRad];
      const toV0 = [v0[0] - fc[0], v0[1] - fc[1], v0[2] - fc[2]];
      const circumR = Math.hypot(toV0[0], toV0[1], toV0[2]);
      const X = normalize3(toV0[0], toV0[1], toV0[2]);
      const Y = centerDir;
      const Z = normalize3(cross3(X, Y)[0], cross3(X, Y)[1], cross3(X, Y)[2]);
      return {
        baseDist: planeDist * capRad,
        normal: centerDir,
        localQuat: basisToQuat(X, Y, Z),
        circumR: circumR,
        tint: idx % 3
      };
    });

    // 12 precision gp120/gp41 trimer spikes mounted on pentamer vertices
    const spikes = rawV.map(function (dir, i) {
      return { dir: dir, tint: i % 2 };
    });

    // Dual coiled internal viral ssRNA strands
    const rna = [[], []];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 24; i++) {
        const u = i / 23;
        const ang = u * Math.PI * 3.5 + s * Math.PI;
        const r = 0.22 + Math.sin(u * Math.PI) * 0.34;
        rna[s].push([Math.cos(ang) * r, (u - 0.5) * 1.32, Math.sin(ang) * r]);
      }
    }

    // 14 orbiting CAR-T chimeric antigen receptor Y-nodes on right synapse arc
    const cartNodes = [];
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const az = -0.82 + (i % 5) * 0.36;
      const el = -0.68 + Math.floor(i / 5) * 0.62;
      const dist = 2.48 + (i % 2) * 0.18;
      cartNodes.push({
        pos: [
          Math.cos(el) * Math.cos(az) * dist + 0.52,
          Math.sin(el) * dist,
          Math.cos(el) * Math.sin(az) * dist
        ],
        u: u
      });
    }

    // Chapter 2: 6-Pillar BINN & Multi-Omics Neural Manifold
    const binnInputs = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 1.72 + (i % 3) * 0.22;
      binnInputs.push([Math.cos(a) * r, -1.08 + (i % 2) * 0.14, Math.sin(a) * r]);
    }
    const binnPillars = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      binnPillars.push({
        pos: [Math.cos(a) * 1.18, 0.08 + (i % 2) * 0.16, Math.sin(a) * 1.18],
        tint: i % 4
      });
    }
    const binnOutputs = [
      [-0.60, 1.30,  0.22],
      [ 0.00, 1.48, -0.24],
      [ 0.60, 1.30,  0.22]
    ];
    const binnEdges = [];
    for (let i = 0; i < binnInputs.length; i++) {
      binnEdges.push({ from: binnInputs[i], to: binnPillars[i % 6].pos, level: 0, phase: (i * 0.17) % 1 });
      binnEdges.push({ from: binnInputs[i], to: binnPillars[(i + 2) % 6].pos, level: 0, phase: (i * 0.29 + 0.4) % 1 });
    }
    for (let j = 0; j < 6; j++) {
      binnEdges.push({ from: binnPillars[j].pos, to: binnOutputs[j % 3], level: 1, phase: (j * 0.19) % 1 });
      binnEdges.push({ from: binnPillars[j].pos, to: binnOutputs[(j + 1) % 3], level: 1, phase: (j * 0.37 + 0.5) % 1 });
    }

    // Chapter 3: Serene Low-Density Architectural Crystal Lattice
    const latticeNodes = [];
    const latticeEdges = [];
    for (let iy = 0; iy < 4; iy++) {
      for (let ix = 0; ix < 6; ix++) {
        for (let iz = 0; iz < 2; iz++) {
          latticeNodes.push([
            (ix - 2.5) * 1.92 + (iy % 2) * 0.68,
            (iy - 1.5) * 1.52,
            (iz - 0.5) * 2.0 + Math.sin(ix + iy) * 0.24
          ]);
        }
      }
    }
    for (let i = 0; i < latticeNodes.length; i++) {
      for (let j = i + 1; j < latticeNodes.length; j++) {
        const a = latticeNodes[i], b = latticeNodes[j];
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.2) {
          latticeEdges.push([i, j]);
        }
      }
    }

    // Bokeh GPU Particle Morph Targets Across All 4 Chapters
    const pTargets = {
      ch0: new Float32Array(particleCount * 3),
      ch1: new Float32Array(particleCount * 3),
      ch2: new Float32Array(particleCount * 3),
      ch3: new Float32Array(particleCount * 3),
      meta: new Float32Array(particleCount * 3)
    };

    for (let i = 0; i < particleCount; i++) {
      const u = (i + 0.5) / particleCount;
      const gAng = i * 2.399963229728653;
      const h1 = ((i * 73) % 1000) / 1000;
      const h2 = ((i * 197) % 1000) / 1000;

      // Ch 0: Chromatin optical bokeh cloud around DNA helix
      const r0 = 1.15 + Math.pow(h1, 0.72) * 3.35;
      pTargets.ch0[i * 3]     = Math.cos(gAng) * r0 + 0.62;
      pTargets.ch0[i * 3 + 1] = (u - 0.5) * 6.8;
      pTargets.ch0[i * 3 + 2] = Math.sin(gAng) * r0;

      // Ch 1: Micro-vesicles & CAR-T cellular synapse bokeh field
      const cosP = 1 - 2 * u;
      const sinP = Math.sqrt(Math.max(0, 1 - cosP * cosP));
      const r1 = 1.65 + h2 * 2.65;
      pTargets.ch1[i * 3]     = sinP * Math.cos(gAng) * r1 + 0.55;
      pTargets.ch1[i * 3 + 1] = cosP * r1;
      pTargets.ch1[i * 3 + 2] = sinP * Math.sin(gAng) * r1;

      // Ch 2: 231k multi-continent prospective cohort genomic manifold cloud
      const mx = (h1 - 0.5) * 6.4;
      const mz = (h2 - 0.5) * 5.2;
      const dA = (mx - 0.85) * (mx - 0.85) + (mz - 0.35) * (mz - 0.35);
      const dB = (mx + 0.95) * (mx + 0.95) + (mz + 0.45) * (mz + 0.45);
      const pk = Math.exp(-dA * 0.95) * 1.48 + Math.exp(-dB * 1.1) * 1.28;
      pTargets.ch2[i * 3]     = mx + 0.25;
      pTargets.ch2[i * 3 + 1] = -1.78 + pk + (u - 0.5) * 0.36;
      pTargets.ch2[i * 3 + 2] = mz;

      // Ch 3: Serene sparse optical dust
      const r3 = 2.8 + h1 * 4.6;
      pTargets.ch3[i * 3]     = Math.cos(gAng) * r3;
      pTargets.ch3[i * 3 + 1] = (u - 0.5) * 6.2;
      pTargets.ch3[i * 3 + 2] = Math.sin(gAng) * r3 - 1.4;

      pTargets.meta[i * 3]     = 4.6 + (i % 7) * 1.45;
      pTargets.meta[i * 3 + 1] = gAng;
      pTargets.meta[i * 3 + 2] = i % 4;
    }

    return {
      helix: helix,
      plates: plates,
      spikes: spikes,
      rna: rna,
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
     6. WebGL2 Program & Instanced VAO Setup
     -------------------------------------------------------------------------- */
  const MAX_INST = 1024;
  const INST_FLOATS = 18; // pos(3) + scale(3) + quat(4) + color(4) + mat(4)
  const MAX_LINES = 10000;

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

  function linkProgram(gl, vsSrc, fsSrc) {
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

  function makeInstancedVAO(gl, mesh, instBuf) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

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
    gl.vertexAttribPointer(6, 4, gl.FLOAT, false, stride, 56);
    gl.vertexAttribDivisor(6, 1);

    gl.bindVertexArray(null);
    return { vao: vao, count: mesh.indices.length };
  }

  /* --------------------------------------------------------------------------
     7. Unified Optical 3D Engine Controller
     -------------------------------------------------------------------------- */
  const Engine = {
    canvas: null,
    gl: null,
    ctx2d: null,
    mode: "none",
    width: 1280,
    height: 720,
    dpr: 1,
    paused: false,
    reducedMotion: false,
    rafId: null,
    lastTs: 0,
    elapsed: 0,

    // Smooth 600ms dual-theme interpolation (0 = Cryo-EM Night, 1 = Alabaster Day)
    themeFrom: 0,
    themeTarget: 0,
    themeMix: 0,
    themeAnimT: 1,

    // Smooth cursor parallax & live 3D studio point light tracking
    targetPX: 0,
    targetPY: 0,
    currPX: 0,
    currPY: 0,

    // Spring-damped 4-Chapter scroll state
    manualChapter: -1,
    targetW: [1, 0, 0, 0],
    currW: [1, 0, 0, 0],
    targetP: [0, 0, 0, 0],
    currP: [0, 0, 0, 0],

    // Pre-allocated staging arrays (zero GC churn per frame)
    sphereBuf: new Float32Array(MAX_INST * INST_FLOATS),
    sphereN: 0,
    capsuleBuf: new Float32Array(MAX_INST * INST_FLOATS),
    capsuleN: 0,
    plateBuf: new Float32Array(64 * INST_FLOATS),
    plateN: 0,
    octaBuf: new Float32Array(256 * INST_FLOATS),
    octaN: 0,
    shellBuf: new Float32Array(48 * INST_FLOATS),
    shellN: 0,
    lineBufData: new Float32Array(MAX_LINES * 7),
    lineVertN: 0,
    particleBufData: null,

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

      const isDay = document.documentElement.getAttribute("data-theme") === "light";
      this.themeFrom = isDay ? 1 : 0;
      this.themeTarget = this.themeFrom;
      this.themeMix = this.themeFrom;
      this.themeAnimT = 1;

      const pCount = window.innerWidth < 768 ? 750 : 1800;
      this.data = buildSculptureData(pCount);
      this.particleBufData = new Float32Array(pCount * 8);

      if (!this.bootWebGL2()) {
        this.bootCanvas2DFallback();
      }

      this.resize();
      this.bindEvents();

      if (this.paused) {
        this.renderFrame(0);
      } else {
        this.startLoop();
      }
    },

    bootWebGL2: function () {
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

      const opticalProg = linkProgram(gl, OPTICAL_VS, OPTICAL_FS);
      const bokehProg = linkProgram(gl, BOKEH_VS, BOKEH_FS);
      const lineProg = linkProgram(gl, LINE_VS, LINE_FS);
      if (!opticalProg || !bokehProg || !lineProg) return false;

      const instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, MAX_INST * INST_FLOATS * 4, gl.DYNAMIC_DRAW);

      const sphereVAO = makeInstancedVAO(gl, buildSphereMesh(16, 22), instBuf);
      const capsuleVAO = makeInstancedVAO(gl, buildCapsuleMesh(12, 3), instBuf);
      const plateVAO = makeInstancedVAO(gl, buildBeveledPlateMesh(), instBuf);
      const octaVAO = makeInstancedVAO(gl, buildOctahedronMesh(), instBuf);
      const shellVAO = makeInstancedVAO(gl, buildSphereMesh(24, 32), instBuf);

      const bokehVAO = gl.createVertexArray();
      gl.bindVertexArray(bokehVAO);
      const bokehBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bokehBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.particleBufData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
      gl.bindVertexArray(null);

      const lineVAO = gl.createVertexArray();
      gl.bindVertexArray(lineVAO);
      const lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.lineBufData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);

      this.gl = gl;
      this.mode = "webgl2";
      this.glRes = {
        opticalProg: opticalProg,
        bokehProg: bokehProg,
        lineProg: lineProg,
        instBuf: instBuf,
        sphereVAO: sphereVAO,
        capsuleVAO: capsuleVAO,
        plateVAO: plateVAO,
        octaVAO: octaVAO,
        shellVAO: shellVAO,
        bokehVAO: bokehVAO,
        bokehBuf: bokehBuf,
        lineVAO: lineVAO,
        lineBuf: lineBuf,
        uOpt: {
          viewProj: gl.getUniformLocation(opticalProg, "uViewProj"),
          camPos: gl.getUniformLocation(opticalProg, "uCamPos"),
          cursorLightPos: gl.getUniformLocation(opticalProg, "uCursorLightPos"),
          fogColor: gl.getUniformLocation(opticalProg, "uFogColor"),
          contourColor: gl.getUniformLocation(opticalProg, "uContourColor"),
          themeMix: gl.getUniformLocation(opticalProg, "uThemeMix"),
          time: gl.getUniformLocation(opticalProg, "uTime")
        },
        uBokeh: {
          viewProj: gl.getUniformLocation(bokehProg, "uViewProj"),
          pixelRatio: gl.getUniformLocation(bokehProg, "uPixelRatio"),
          viewportScale: gl.getUniformLocation(bokehProg, "uViewportScale"),
          focusDist: gl.getUniformLocation(bokehProg, "uFocusDist"),
          themeMix: gl.getUniformLocation(bokehProg, "uThemeMix")
        },
        uLine: {
          viewProj: gl.getUniformLocation(lineProg, "uViewProj")
        }
      };

      return true;
    },

    bootCanvas2DFallback: function () {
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
       Public API (Synchronized Theme Cross-Fade, Timeline & Controls)
       ------------------------------------------------------------------------ */
    setTheme: function (themeName) {
      const next = themeName === "light" ? 1 : 0;
      if (next !== this.themeTarget) {
        this.themeFrom = this.themeMix;
        this.themeTarget = next;
        this.themeAnimT = 0;
      }
      if (this.paused) {
        this.themeMix = next;
        this.themeAnimT = 1;
        this.renderFrame(0);
      }
    },

    setTimeline: function (weights, progressArr) {
      if (this.manualChapter >= 0) return;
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

    setManualChapter: function (idx) {
      this.manualChapter = typeof idx === "number" ? idx : -1;
      if (this.manualChapter >= 0) {
        for (let i = 0; i < 4; i++) {
          this.targetW[i] = i === this.manualChapter ? 1 : 0;
        }
        this.targetP[0] = 0.18;
        this.targetP[1] = 0.50; // Iconic exploded lentiviral vector view
        this.targetP[2] = 0.48;
        this.targetP[3] = 0.50;
        if (this.paused) {
          for (let i = 0; i < 4; i++) {
            this.currW[i] = this.targetW[i];
            this.currP[i] = this.targetP[i];
          }
          this.renderFrame(0);
        }
      }
    },

    setPaused: function (p) {
      this.paused = Boolean(p);
      if (this.paused) {
        this.stopLoop();
        this.renderFrame(0);
      } else {
        this.lastTs = performance.now();
        this.startLoop();
      }
    },

    isPaused: function () { return this.paused; },
    getBackend: function () { return this.mode; },

    startLoop: function () {
      if (this.rafId !== null) return;
      const self = this;
      this.lastTs = performance.now();
      function loop(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - self.lastTs) / 1000));
        self.lastTs = now;
        self.renderFrame(dt);
        if (!self.paused && !document.hidden) {
          self.rafId = window.requestAnimationFrame(loop);
        } else {
          self.rafId = null;
        }
      }
      this.rafId = window.requestAnimationFrame(loop);
    },

    stopLoop: function () {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    /* ------------------------------------------------------------------------
       Instance Staging Methods
       ------------------------------------------------------------------------ */
    pushInst: function (buf, countKey, maxN, px, py, pz, sx, sy, sz, q, col, a, sss, glass, metal, emit) {
      const idx = this[countKey];
      if (idx >= maxN || a <= 0.01) return;
      const o = idx * INST_FLOATS;
      buf[o] = px; buf[o + 1] = py; buf[o + 2] = pz;
      buf[o + 3] = sx; buf[o + 4] = sy; buf[o + 5] = sz;
      buf[o + 6] = q[0]; buf[o + 7] = q[1]; buf[o + 8] = q[2]; buf[o + 9] = q[3];
      buf[o + 10] = col[0]; buf[o + 11] = col[1]; buf[o + 12] = col[2]; buf[o + 13] = a;
      buf[o + 14] = sss; buf[o + 15] = glass; buf[o + 16] = metal; buf[o + 17] = emit;
      this[countKey] = idx + 1;
    },

    pushSphere: function (x, y, z, r, col, a, sss, metal, emit) {
      if (r <= 0.003) return;
      this.pushInst(this.sphereBuf, "sphereN", MAX_INST, x, y, z, r, r, r, [0, 0, 0, 1], col, a, sss, 0.0, metal, emit);
    },

    pushCapsule: function (ax, ay, az, bx, by, bz, r, col, a, sss, metal, emit) {
      if (r <= 0.002) return;
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.001) return;
      const q = quatFromUpToDir(dx / len, dy / len, dz / len);
      this.pushInst(
        this.capsuleBuf, "capsuleN", MAX_INST,
        (ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5,
        r, len, r, q, col, a, sss, 0.0, metal, emit
      );
    },

    pushPlate: function (x, y, z, rad, thick, q, col, a, metal, emit) {
      this.pushInst(this.plateBuf, "plateN", 64, x, y, z, rad, thick, rad, q, col, a, 0.55, 0.25, metal, emit);
    },

    pushOcta: function (x, y, z, r, q, col, a, metal, emit) {
      this.pushInst(this.octaBuf, "octaN", 256, x, y, z, r, r * 1.25, r, q, col, a, 0.65, 0.15, metal, emit);
    },

    pushShell: function (x, y, z, r, col, a) {
      this.pushInst(this.shellBuf, "shellN", 48, x, y, z, r, r, r, [0, 0, 0, 1], col, a, 0.85, 1.0, 0.2, 0.2);
    },

    pushLine: function (ax, ay, az, bx, by, bz, col, a) {
      if (this.lineVertN + 2 > MAX_LINES || a <= 0.01) return;
      const o = this.lineVertN * 7;
      const d = this.lineBufData;
      d[o] = ax; d[o + 1] = ay; d[o + 2] = az;
      d[o + 3] = col[0]; d[o + 4] = col[1]; d[o + 5] = col[2]; d[o + 6] = a;
      d[o + 7] = bx; d[o + 8] = by; d[o + 9] = bz;
      d[o + 10] = col[0]; d[o + 11] = col[1]; d[o + 12] = col[2]; d[o + 13] = a;
      this.lineVertN += 2;
    },

    /* ------------------------------------------------------------------------
       4 Sculptural Scientific Chapters
       ------------------------------------------------------------------------ */
    buildChapter0Helix: function (w, p, pal, isWide) {
      const steps = this.data.helix;
      const unwind = smoothstep(0.46, 1.0, p);
      const offsetX = isWide ? lerp(1.26, 0.0, smoothstep(0.36, 0.86, p)) : 0.0;
      const rotY = this.elapsed * 0.30 + p * 2.25 + this.currPX * 0.38;
      const rotX = 0.14 + this.currPY * 0.20;
      const rotZ = lerp(-0.30, -0.04, unwind);

      let prevA = null;
      let prevB = null;

      for (let i = 0; i < steps.length; i++) {
        const bp = steps[i];
        const rad = bp.rad * (1.0 + unwind * 1.55);
        const tw = bp.th * (1.0 - unwind * 0.36);
        const y0 = bp.y * (1.0 + unwind * 0.14);

        const pa = rotateVec3Euler(Math.cos(tw) * rad, y0, Math.sin(tw) * rad, rotX, rotY, rotZ);
        const pb = rotateVec3Euler(Math.cos(tw + bp.groove) * rad, y0, Math.sin(tw + bp.groove) * rad, rotX, rotY, rotZ);
        pa[0] += offsetX;
        pb[0] += offsetX;

        // Sculptural thick optical-glass sugar-phosphate ribbons + glossy phosphate beads
        this.pushSphere(pa[0], pa[1], pa[2], 0.105 * w, pal.teal, w, 0.85, 0.35, 0.45);
        this.pushSphere(pb[0], pb[1], pb[2], 0.105 * w, pal.ruby, w, 0.85, 0.35, 0.45);

        if (prevA && prevB) {
          this.pushCapsule(prevA[0], prevA[1], prevA[2], pa[0], pa[1], pa[2], 0.062 * w, pal.teal, w * 0.96, 0.85, 0.30, 0.25);
          this.pushCapsule(prevB[0], prevB[1], prevB[2], pb[0], pb[1], pb[2], 0.062 * w, pal.ruby, w * 0.96, 0.85, 0.30, 0.25);
        }

        // Faceted optical crystal base-pair bridges (dissolve cleanly during flythrough unwind)
        const rungVis = (1.0 - smoothstep(0.54, 0.92, p)) * w;
        if (rungVis > 0.04) {
          const mx = (pa[0] + pb[0]) * 0.5, my = (pa[1] + pb[1]) * 0.5, mz = (pa[2] + pb[2]) * 0.5;
          const colL = bp.bpType === 0 ? pal.ruby : bp.bpType === 1 ? pal.teal : pal.gold;
          const colR = bp.bpType === 0 ? pal.gold : bp.bpType === 1 ? pal.cyan : pal.cyan;

          this.pushCapsule(pa[0], pa[1], pa[2], mx, my, mz, 0.032 * rungVis, colL, rungVis * 0.9, 0.80, 0.45, 0.30);
          this.pushCapsule(mx, my, mz, pb[0], pb[1], pb[2], 0.032 * rungVis, colR, rungVis * 0.9, 0.80, 0.45, 0.30);
          this.pushSphere(mx, my, mz, 0.052 * rungVis, bp.bpType === 2 ? pal.gold : pal.cyan, rungVis, 0.75, 0.60, 0.55);
        }

        prevA = pa;
        prevB = pb;
      }
    },

    buildChapter1Capsid: function (w, p, pal, isWide) {
      const plates = this.data.plates;
      const spikes = this.data.spikes;
      const rna = this.data.rna;
      const cart = this.data.cartNodes;

      // Beat 1 (0..0.33) intact -> Beat 2 (0.33..0.66) 3D exploded -> Beat 3 (0.66..1.0) dissolved vectors
      const explode = smoothstep(0.24, 0.52, p);
      const disperse = smoothstep(0.68, 1.0, p);
      const cartEngage = smoothstep(0.26, 0.54, p) * (1.0 - disperse * 0.6);

      const offsetX = isWide ? lerp(1.22, 0.92, explode) : 0.0;
      const rotY = this.elapsed * 0.24 + p * 2.3 + this.currPX * 0.34;
      const rotX = 0.22 + Math.sin(this.elapsed * 0.24) * 0.09 + this.currPY * 0.20;
      const rotZ = 0.08;
      const rootQuat = quatFromEuler(rotX, rotY, rotZ);

      // 1. 20 Sculpted Beveled 3D Crystal Capsid Plates (watertight icosahedron -> radial exploded view!)
      const platePush = explode * 0.62 + disperse * 1.45;
      const plateAlpha = w * (0.94 - disperse * 0.55);
      const plateScale = 1.0 - disperse * 0.36;

      for (let i = 0; i < plates.length; i++) {
        const pl = plates[i];
        const dist = pl.baseDist + platePush;
        const rp = rotateVec3Euler(pl.normal[0] * dist, pl.normal[1] * dist, pl.normal[2] * dist, rotX, rotY, rotZ);
        rp[0] += offsetX;
        const worldQ = quatMultiply(rootQuat, pl.localQuat);
        const col = pl.tint === 0 ? pal.teal : pl.tint === 1 ? pal.quartz : pal.titanium;
        this.pushPlate(rp[0], rp[1], rp[2], pl.circumR * plateScale * w, 1.05 * w, worldQ, col, plateAlpha, 0.65, 0.22);
      }

      // 2. 12 Precision Metallic & Ruby gp120/gp41 Envelope Trimer Spikes (radial outer layer!)
      const spikeBaseR = 1.24 + explode * 0.94 + disperse * 1.75;
      const spikeTipR = spikeBaseR + 0.44;
      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const b = rotateVec3Euler(sp.dir[0] * spikeBaseR, sp.dir[1] * spikeBaseR, sp.dir[2] * spikeBaseR, rotX, rotY, rotZ);
        const t = rotateVec3Euler(sp.dir[0] * spikeTipR, sp.dir[1] * spikeTipR, sp.dir[2] * spikeTipR, rotX, rotY, rotZ);
        b[0] += offsetX;
        t[0] += offsetX;
        const col = sp.tint === 0 ? pal.ruby : pal.teal;
        this.pushCapsule(b[0], b[1], b[2], t[0], t[1], t[2], 0.032 * w, pal.titanium, plateAlpha * 0.95, 0.2, 0.85, 0.15);
        this.pushSphere(t[0], t[1], t[2], 0.105 * w, col, plateAlpha, 0.78, 0.55, 0.60);
      }

      // 3. Translucent Chromatic Fresnel Lipid Bilayer Shell + Precision Orbital Telemetry Rings
      const shellR = 1.46 + explode * 0.72 + disperse * 0.85;
      this.pushShell(offsetX, 0, 0, shellR, pal.cyan, w * (0.95 - disperse * 0.75));

      const pulse = 1.0 + Math.sin(this.elapsed * 1.4) * 0.03;
      const rings = [
        { rad: (1.82 + explode * 0.64) * pulse, rx: rotX + 0.94, ry: rotY * 0.68, rz: 0.34, col: pal.cyan },
        { rad: (2.02 + explode * 0.82) / pulse, rx: rotX - 0.76, ry: -rotY * 0.52, rz: -0.46, col: pal.ruby }
      ];
      for (let r = 0; r < rings.length; r++) {
        const rg = rings[r];
        let prev = null;
        for (let s = 0; s <= 48; s++) {
          const a = (s / 48) * Math.PI * 2;
          const pt = rotateVec3Euler(Math.cos(a) * rg.rad, 0, Math.sin(a) * rg.rad, rg.rx, rg.ry, rg.rz);
          pt[0] += offsetX;
          if (prev) this.pushLine(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], rg.col, plateAlpha * 0.34);
          prev = pt;
        }
      }

      // 4. Dual Coiled Luminous Internal ssRNA Genome Strands
      const rnaScale = 1.0 + explode * 0.25;
      for (let s = 0; s < rna.length; s++) {
        const strand = rna[s];
        const col = s === 0 ? pal.gold : pal.ruby;
        let prev = null;
        for (let i = 0; i < strand.length; i++) {
          const pt = rotateVec3Euler(strand[i][0] * rnaScale, strand[i][1] * rnaScale, strand[i][2] * rnaScale, rotX, rotY * 1.35, rotZ);
          pt[0] += offsetX;
          if (prev) this.pushCapsule(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.034 * w, col, w * 0.96, 0.85, 0.3, 0.65);
          if (i % 3 === 0) this.pushSphere(pt[0], pt[1], pt[2], 0.056 * w, col, w, 0.8, 0.4, 0.75);
          prev = pt;
        }
      }

      // 5. Orbiting CAR-T Chimeric Antigen Receptor Synapse Nodes (Beat 2 Engagement)
      if (cartEngage > 0.04) {
        const spinQ = quatFromEuler(this.elapsed * 0.5, this.elapsed * 0.8, 0);
        for (let i = 0; i < cart.length; i++) {
          const cn = cart[i].pos;
          const pull = lerp(1.36, 1.0, cartEngage);
          const rp = rotateVec3Euler(cn[0] * pull, cn[1] * pull, cn[2] * pull, rotX * 0.45, rotY * 0.42, 0);
          rp[0] += offsetX * 0.52;
          this.pushOcta(rp[0], rp[1], rp[2], 0.092 * cartEngage * w, spinQ, pal.cyan, cartEngage * w, 0.65, 0.75);

          const sp = spikes[i % spikes.length];
          const spTip = rotateVec3Euler(sp.dir[0] * spikeTipR, sp.dir[1] * spikeTipR, sp.dir[2] * spikeTipR, rotX, rotY, rotZ);
          spTip[0] += offsetX;
          if (Math.hypot(rp[0] - spTip[0], rp[1] - spTip[1], rp[2] - spTip[2]) < 2.25) {
            this.pushLine(rp[0], rp[1], rp[2], spTip[0], spTip[1], spTip[2], pal.cyan, cartEngage * w * 0.46);
          }
        }
      }
    },

    buildChapter2Manifold: function (w, p, pal, isWide) {
      const inputs = this.data.binnInputs;
      const pillars = this.data.binnPillars;
      const outputs = this.data.binnOutputs;
      const edges = this.data.binnEdges;

      const offsetX = isWide ? 0.68 : 0.0;
      const rotY = this.elapsed * 0.20 + p * 2.15 + this.currPX * 0.34;
      const rotX = 0.26 + this.currPY * 0.18;
      const rotZ = -0.05;

      function xf(pt) {
        const r = rotateVec3Euler(pt[0], pt[1], pt[2], rotX, rotY, rotZ);
        r[0] += offsetX;
        return r;
      }

      // 1. Subtle 3D Genomic Volcano Manifold Surface Contours underneath
      const gN = 9;
      const span = 4.0;
      const waveT = this.elapsed * 0.85;
      const grid = [];
      for (let gx = 0; gx < gN; gx++) {
        const row = [];
        for (let gz = 0; gz < gN; gz++) {
          const nx = (gx / (gN - 1) - 0.5) * span;
          const nz = (gz / (gN - 1) - 0.5) * span;
          const d1 = (nx - 0.74) * (nx - 0.74) + (nz - 0.36) * (nz - 0.36);
          const d2 = (nx + 0.80) * (nx + 0.80) + (nz + 0.46) * (nz + 0.46);
          const pk = Math.exp(-d1 * 1.1) * (0.76 + Math.sin(waveT) * 0.1) +
                     Math.exp(-d2 * 1.3) * (0.64 + Math.cos(waveT * 0.8) * 0.1);
          row.push({ pt: xf([nx, -1.82 + pk, nz]), pk: pk });
        }
        grid.push(row);
      }

      for (let gx = 0; gx < gN; gx++) {
        for (let gz = 0; gz < gN; gz++) {
          const c = grid[gx][gz];
          const col = c.pk > 0.32 ? (gx > gN / 2 ? pal.ruby : pal.teal) : pal.titanium;
          const a = (0.14 + c.pk * 0.42) * w;
          if (gx + 1 < gN) {
            const n = grid[gx + 1][gz].pt;
            this.pushLine(c.pt[0], c.pt[1], c.pt[2], n[0], n[1], n[2], col, a);
          }
          if (gz + 1 < gN) {
            const n = grid[gx][gz + 1].pt;
            this.pushLine(c.pt[0], c.pt[1], c.pt[2], n[0], n[1], n[2], col, a);
          }
        }
      }

      // 2. Sculpted Optical Fiber Synaptic Conduits + Glowing Energy Pulses
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const a = xf(e.from), b = xf(e.to);
        if (e.level === 1) {
          this.pushCapsule(a[0], a[1], a[2], b[0], b[1], b[2], 0.018 * w, pal.teal, w * 0.68, 0.7, 0.4, 0.35);
        } else {
          this.pushLine(a[0], a[1], a[2], b[0], b[1], b[2], pal.cyan, w * 0.32);
        }

        const t = (this.elapsed * 0.46 + e.phase) % 1.0;
        this.pushSphere(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), 0.040 * w, e.level === 1 ? pal.gold : pal.cyan, w, 0.9, 0.2, 0.9);
      }

      // 3. 18 Transcriptomic Gene Nodes (Layer 0)
      for (let i = 0; i < inputs.length; i++) {
        const pt = xf(inputs[i]);
        this.pushSphere(pt[0], pt[1], pt[2], 0.068 * w, i % 2 === 0 ? pal.cyan : pal.titanium, w * 0.92, 0.7, 0.55, 0.35);
      }

      // 4. 6 Glowing Biological Pillar Hubs with Refractive Glass Halo Shells (Layer 1)
      const pillarCols = [pal.teal, pal.ruby, pal.cyan, pal.gold];
      for (let i = 0; i < pillars.length; i++) {
        const pil = pillars[i];
        const bob = Math.sin(this.elapsed * 1.15 + i * 1.05) * 0.06;
        const pt = xf([pil.pos[0], pil.pos[1] + bob, pil.pos[2]]);
        const col = pillarCols[pil.tint % pillarCols.length];
        this.pushSphere(pt[0], pt[1], pt[2], 0.145 * w, col, w, 0.85, 0.45, 0.72);
        this.pushShell(pt[0], pt[1], pt[2], 0.28 * w, col, w * 0.75);
      }

      // 5. 3 Conformal Clinical Survival Crystal Jewels (Layer 2)
      const crystalQ = quatFromEuler(this.elapsed * 0.35, this.elapsed * 0.65, 0.2);
      for (let i = 0; i < outputs.length; i++) {
        const pt = xf(outputs[i]);
        const col = i === 1 ? pal.ruby : pal.teal;
        this.pushOcta(pt[0], pt[1], pt[2], 0.175 * w, crystalQ, col, w, 0.7, 0.75);
        this.pushShell(pt[0], pt[1], pt[2], 0.30 * w, col, w * 0.6);
      }
    },

    buildChapter3Lattice: function (w, pal) {
      const nodes = this.data.latticeNodes;
      const edges = this.data.latticeEdges;
      const rotY = this.elapsed * 0.065 + this.currPX * 0.14;
      const rotX = 0.14 + this.currPY * 0.09;
      const calm = w * 0.44;
      const q = quatFromEuler(0.25, this.elapsed * 0.22, 0.1);

      const pts = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const drift = Math.sin(this.elapsed * 0.42 + i * 0.42) * 0.06;
        const rp = rotateVec3Euler(n[0], n[1] + drift, n[2], rotX, rotY, 0.03);
        pts.push(rp);
        const col = i % 3 === 0 ? pal.teal : i % 3 === 1 ? pal.ruby : pal.cyan;
        this.pushOcta(rp[0], rp[1], rp[2], 0.056 * w, q, col, calm, 0.65, 0.28);
      }
      for (let i = 0; i < edges.length; i++) {
        const a = pts[edges[i][0]], b = pts[edges[i][1]];
        this.pushLine(a[0], a[1], a[2], b[0], b[1], b[2], pal.titanium, calm * 0.40);
      }
    },

    buildBokehParticles: function (pal) {
      const count = this.data.particleCount;
      const pt = this.data.pTargets;
      const sum = this.currW[0] + this.currW[1] + this.currW[2] + this.currW[3] || 1;
      const n0 = this.currW[0] / sum, n1 = this.currW[1] / sum, n2 = this.currW[2] / sum, n3 = this.currW[3] / sum;

      const rotY = this.elapsed * 0.075 + this.currPX * 0.20;
      const cY = Math.cos(rotY), sY = Math.sin(rotY);
      const explodeBoost = 1.0 + smoothstep(0.24, 0.56, this.currP[1]) * 0.36 * n1;
      const alphaScale = lerp(0.76, 0.30, n3);
      const cols = [pal.teal, pal.cyan, pal.ruby, pal.gold];

      const out = this.particleBufData;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const bx = pt.ch0[i3] * n0 + pt.ch1[i3] * n1 * explodeBoost + pt.ch2[i3] * n2 + pt.ch3[i3] * n3;
        const by = pt.ch0[i3 + 1] * n0 + pt.ch1[i3 + 1] * n1 * explodeBoost + pt.ch2[i3 + 1] * n2 + pt.ch3[i3 + 1] * n3;
        const bz = pt.ch0[i3 + 2] * n0 + pt.ch1[i3 + 2] * n1 * explodeBoost + pt.ch2[i3 + 2] * n2 + pt.ch3[i3 + 2] * n3;

        const ph = pt.meta[i3 + 1];
        const dy = Math.sin(this.elapsed * 0.44 + ph) * 0.14;
        const rx = bx * cY - bz * sY;
        const rz = bx * sY + bz * cY;
        const col = cols[pt.meta[i3 + 2] | 0];
        const o = i * 8;
        out[o] = rx;
        out[o + 1] = by + dy;
        out[o + 2] = rz;
        out[o + 3] = col[0];
        out[o + 4] = col[1];
        out[o + 5] = col[2];
        out[o + 6] = alphaScale * (0.42 + 0.34 * Math.sin(this.elapsed * 0.65 + ph));
        out[o + 7] = pt.meta[i3];
      }
    },

    /* ------------------------------------------------------------------------
       Cinematic 4-Chapter Camera Choreography (Dolly, Orbit, Roll & FOV Breath)
       ------------------------------------------------------------------------ */
    computeCamera: function () {
      const sum = this.currW[0] + this.currW[1] + this.currW[2] + this.currW[3] || 1;
      const n0 = this.currW[0] / sum, n1 = this.currW[1] / sum, n2 = this.currW[2] / sum, n3 = this.currW[3] / sum;

      // Ch 0: Sculptural Hero -> Macro Helical Axis Fly-Through
      const p0 = this.currP[0];
      const flyT = smoothstep(0.44, 1.0, p0);
      const c0Z = lerp(lerp(6.4, 4.85, smoothstep(0.0, 0.44, p0)), 1.55, flyT);
      const c0X = lerp(0.0, 0.48, smoothstep(0.0, 0.44, p0)) * (1.0 - flyT);
      const c0Y = lerp(0.16, -0.06, p0);

      // Ch 1: Exploded-View Lentiviral Orbit
      const p1 = this.currP[1];
      const c1Z = lerp(6.1, 5.15, smoothstep(0.0, 0.5, p1)) + smoothstep(0.66, 1.0, p1) * 1.15;
      const c1X = Math.sin(p1 * 1.65) * 0.58;
      const c1Y = lerp(0.26, -0.16, p1);

      // Ch 2: 6-Pillar Multi-Omics Neural Manifold Sweep
      const p2 = this.currP[2];
      const c2Z = lerp(6.5, 5.45, Math.sin(p2 * Math.PI));
      const c2X = Math.cos(p2 * 1.35) * 0.46;
      const c2Y = lerp(0.68, 0.24, p2);

      // Ch 3: Serene Pull-Back Lattice
      const c3X = 0.0, c3Y = 0.14, c3Z = 8.6;

      const eye = [
        c0X * n0 + c1X * n1 + c2X * n2 + c3X * n3 + this.currPX * 0.44,
        c0Y * n0 + c1Y * n1 + c2Y * n2 + c3Y * n3 - this.currPY * 0.28,
        c0Z * n0 + c1Z * n1 + c2Z * n2 + c3Z * n3
      ];

      const target = [
        lerp(0.28, 0.0, flyT) * n0 + 0.16 * n1 + 0.12 * n2,
        0.0,
        0.0
      ];

      // Subtle roll banking during fly-through
      const roll = Math.sin(flyT * Math.PI) * 0.08 * n0;
      const up = [Math.sin(roll), Math.cos(roll), 0];
      const fovy = (43 + flyT * 11 * n0) * (Math.PI / 180);

      // Live Cursor-Tracked 3D Studio Point Light positioned dynamically in front of sculpture
      const cursorLightPos = [
        target[0] + this.currPX * 3.8,
        target[1] - this.currPY * 2.6 + 0.6,
        Math.max(1.8, eye[2] - 2.3)
      ];

      return { eye: eye, target: target, up: up, fovy: fovy, focusDist: eye[2], cursorLightPos: cursorLightPos };
    },

    /* ------------------------------------------------------------------------
       Frame Loop & WebGL2 / Fallback Execution
       ------------------------------------------------------------------------ */
    renderFrame: function (dt) {
      if (this.mode === "none" || !this.data) return;
      this.elapsed += dt;

      // Smooth 600ms cubic dual-theme shader cross-fade
      if (this.themeAnimT < 1) {
        this.themeAnimT = Math.min(1, this.themeAnimT + dt / 0.6);
        const eased = this.themeAnimT < 0.5
          ? 4 * this.themeAnimT * this.themeAnimT * this.themeAnimT
          : 1 - Math.pow(-2 * this.themeAnimT + 2, 3) / 2;
        this.themeMix = lerp(this.themeFrom, this.themeTarget, eased);
      } else {
        this.themeMix = this.themeTarget;
      }

      const pDamp = dt > 0 ? 1 - Math.exp(-dt * 6.0) : 1;
      const sDamp = dt > 0 ? 1 - Math.exp(-dt * 5.2) : 1;
      this.currPX = lerp(this.currPX, this.targetPX, pDamp);
      this.currPY = lerp(this.currPY, this.targetPY, pDamp);

      for (let i = 0; i < 4; i++) {
        this.currW[i] = lerp(this.currW[i], this.targetW[i], sDamp);
        this.currP[i] = lerp(this.currP[i], this.targetP[i], sDamp);
      }

      const pal = samplePalette(this.themeMix);
      const isWide = this.width >= 960;

      this.sphereN = 0;
      this.capsuleN = 0;
      this.plateN = 0;
      this.octaN = 0;
      this.shellN = 0;
      this.lineVertN = 0;

      if (this.currW[0] > 0.015) this.buildChapter0Helix(this.currW[0], this.currP[0], pal, isWide);
      if (this.currW[1] > 0.015) this.buildChapter1Capsid(this.currW[1], this.currP[1], pal, isWide);
      if (this.currW[2] > 0.015) this.buildChapter2Manifold(this.currW[2], this.currP[2], pal, isWide);
      if (this.currW[3] > 0.015) this.buildChapter3Lattice(this.currW[3], pal);

      const cam = this.computeCamera();

      if (this.mode === "webgl2") {
        this.buildBokehParticles(pal);
        this.drawWebGL2(cam, pal);
      } else if (this.mode === "canvas2d") {
        this.drawCanvas2DFallback(cam);
      }
    },

    drawWebGL2: function (cam, pal) {
      const gl = this.gl;
      const r = this.glRes;

      mat4Perspective(this.projMat, cam.fovy, this.width / (this.height || 1), 0.1, 42.0);
      mat4LookAt(this.viewMat, cam.eye, cam.target, cam.up);
      mat4Multiply(this.viewProjMat, this.projMat, this.viewMat);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // --- Pass 1: Sculptural Solid Optical Meshes (Capsules, Spheres, Beveled Capsid Plates, Crystal Octahedra) ---
      gl.useProgram(r.opticalProg);
      gl.uniformMatrix4fv(r.uOpt.viewProj, false, this.viewProjMat);
      gl.uniform3fv(r.uOpt.camPos, cam.eye);
      gl.uniform3fv(r.uOpt.cursorLightPos, cam.cursorLightPos);
      gl.uniform3fv(r.uOpt.fogColor, pal.fog);
      gl.uniform3fv(r.uOpt.contourColor, pal.contour);
      gl.uniform1f(r.uOpt.themeMix, this.themeMix);
      gl.uniform1f(r.uOpt.time, this.elapsed);

      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      function drawInstBatch(vaoInfo, cpuData, count) {
        if (count <= 0) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, r.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cpuData.subarray(0, count * INST_FLOATS));
        gl.bindVertexArray(vaoInfo.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, vaoInfo.count, gl.UNSIGNED_SHORT, 0, count);
      }

      drawInstBatch(r.capsuleVAO, this.capsuleBuf, this.capsuleN);
      drawInstBatch(r.sphereVAO, this.sphereBuf, this.sphereN);
      drawInstBatch(r.octaVAO, this.octaBuf, this.octaN);

      // Beveled crystal capsid plates rendered double-sided so inner exploded faces also catch cursor light!
      gl.disable(gl.CULL_FACE);
      drawInstBatch(r.plateVAO, this.plateBuf, this.plateN);

      // --- Pass 2: Precision Scientific Telemetry & Synaptic Filaments ---
      gl.depthMask(false);
      if (this.lineVertN > 0) {
        gl.useProgram(r.lineProg);
        gl.uniformMatrix4fv(r.uLine.viewProj, false, this.viewProjMat);
        gl.bindBuffer(gl.ARRAY_BUFFER, r.lineBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lineBufData.subarray(0, this.lineVertN * 7));
        gl.bindVertexArray(r.lineVAO);
        gl.drawArrays(gl.LINES, 0, this.lineVertN);
      }

      // --- Pass 3: Translucent Chromatic Fresnel Lipid Membrane Shells (Back + Front Dual Pass) ---
      if (this.shellN > 0) {
        gl.useProgram(r.opticalProg);
        gl.enable(gl.CULL_FACE);
        gl.bindBuffer(gl.ARRAY_BUFFER, r.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.shellBuf.subarray(0, this.shellN * INST_FLOATS));
        gl.bindVertexArray(r.shellVAO.vao);
        gl.cullFace(gl.FRONT);
        gl.drawElementsInstanced(gl.TRIANGLES, r.shellVAO.count, gl.UNSIGNED_SHORT, 0, this.shellN);
        gl.cullFace(gl.BACK);
        gl.drawElementsInstanced(gl.TRIANGLES, r.shellVAO.count, gl.UNSIGNED_SHORT, 0, this.shellN);
        gl.disable(gl.CULL_FACE);
      }

      // --- Pass 4: Optical Depth-of-Field Bokeh GPU Particles ---
      gl.useProgram(r.bokehProg);
      gl.uniformMatrix4fv(r.uBokeh.viewProj, false, this.viewProjMat);
      gl.uniform1f(r.uBokeh.pixelRatio, this.dpr);
      gl.uniform1f(r.uBokeh.viewportScale, Math.min(this.width, this.height) * 0.0088);
      gl.uniform1f(r.uBokeh.focusDist, cam.focusDist);
      gl.uniform1f(r.uBokeh.themeMix, this.themeMix);

      if (this.themeMix < 0.5) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, r.bokehBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particleBufData);
      gl.bindVertexArray(r.bokehVAO);
      gl.drawArrays(gl.POINTS, 0, this.data.particleCount);

      gl.bindVertexArray(null);
      gl.depthMask(true);
    },

    /* ------------------------------------------------------------------------
       High-Craft Canvas 2D Fallback (Only if WebGL2 Unavailable)
       ------------------------------------------------------------------------ */
    drawCanvas2DFallback: function (cam) {
      const ctx = this.ctx2d;
      if (!ctx) return;

      mat4Perspective(this.projMat, cam.fovy, this.width / (this.height || 1), 0.1, 42.0);
      mat4LookAt(this.viewMat, cam.eye, cam.target, cam.up);
      mat4Multiply(this.viewProjMat, this.projMat, this.viewMat);

      const m = this.viewProjMat;
      const hw = this.width * 0.5, hh = this.height * 0.5;
      function proj(x, y, z) {
        const cx = m[0] * x + m[4] * y + m[8]  * z + m[12];
        const cy = m[1] * x + m[5] * y + m[9]  * z + m[13];
        const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (cw <= 0.35) return null;
        return { sx: (cx / cw + 1) * hw, sy: (1 - cy / cw) * hh, w: cw };
      }

      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.lineVertN; i += 2) {
        const o1 = i * 7, o2 = (i + 1) * 7;
        const p1 = proj(this.lineBufData[o1], this.lineBufData[o1 + 1], this.lineBufData[o1 + 2]);
        const p2 = proj(this.lineBufData[o2], this.lineBufData[o2 + 1], this.lineBufData[o2 + 2]);
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.strokeStyle =
          "rgba(" + Math.round(this.lineBufData[o1 + 3] * 255) + "," +
          Math.round(this.lineBufData[o1 + 4] * 255) + "," +
          Math.round(this.lineBufData[o1 + 5] * 255) + "," +
          (this.lineBufData[o1 + 6] * 0.85).toFixed(3) + ")";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      const nodes = [];
      function collectBuf(buf, count) {
        for (let i = 0; i < count; i++) {
          const o = i * INST_FLOATS;
          const p = proj(buf[o], buf[o + 1], buf[o + 2]);
          if (!p) continue;
          nodes.push({
            sx: p.sx, sy: p.sy, w: p.w,
            r: Math.max(1.8, (buf[o + 3] * hh * 1.8) / p.w),
            cr: Math.round(buf[o + 10] * 255),
            cg: Math.round(buf[o + 11] * 255),
            cb: Math.round(buf[o + 12] * 255),
            a: buf[o + 13]
          });
        }
      }
      collectBuf(this.sphereBuf, this.sphereN);
      collectBuf(this.octaBuf, this.octaN);
      collectBuf(this.plateBuf, this.plateN);

      nodes.sort(function (a, b) { return b.w - a.w; });
      for (let i = 0; i < nodes.length; i++) {
        const s = nodes[i];
        const g = ctx.createRadialGradient(s.sx - s.r * 0.3, s.sy - s.r * 0.3, s.r * 0.08, s.sx, s.sy, s.r);
        g.addColorStop(0, "rgba(255,255,255,0.92)");
        g.addColorStop(0.38, "rgba(" + s.cr + "," + s.cg + "," + s.cb + "," + s.a.toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + Math.round(s.cr * 0.4) + "," + Math.round(s.cg * 0.4) + "," + Math.round(s.cb * 0.4) + "," + (s.a * 0.78).toFixed(3) + ")");
        ctx.beginPath();
        ctx.arc(s.sx, s.sy, s.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
    }
  };

  window.Scene3D = Engine;
})();
