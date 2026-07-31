/**
 * HANDCRAFT – main.js
 * 3D Gesture Particle Engine + MediaPipe Hand Control
 * ═══════════════════════════════════════════════════════════════════
 */

'use strict';

/* ════════════════════════════════════════════════════════════════
   CONFIG
   ════════════════════════════════════════════════════════════════ */
const CONFIG = {
  TARGET_FPS: 60,
  PARTICLE_COUNT: 12000,
  BASE_RADIUS: 2.8,
  MORPH_LERP: 0.025,      // Shape morphing speed
  ROT_LERP: 0.06,       // Rotation smoothing
  ROT_SENSITIVITY: 3.5,
  EXPAND_LERP: 0.04,       // Expansion speed
  EXPAND_MAX: 2.2,        // Max expansion multiplier
  CAM_FOV: 55,
  CAM_Z: 8.5,
};

/* ════════════════════════════════════════════════════════════════
   MATH HELPERS
   ════════════════════════════════════════════════════════════════ */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (min, max) => Math.random() * (max - min) + min;
const TAU = Math.PI * 2;

// Convert hex "#ff44cc" to [r, g, b] normalized 0–1
function hexToRGB(hex) {
  hex = hex.replace('#', '');
  return [
    parseInt(hex.substring(0, 2), 16) / 255,
    parseInt(hex.substring(2, 4), 16) / 255,
    parseInt(hex.substring(4, 6), 16) / 255,
  ];
}

/* ════════════════════════════════════════════════════════════════
   SHAPE GENERATORS
   Each returns an array of {x, y, z} for N particles
   ════════════════════════════════════════════════════════════════ */
const SHAPES = {
  SPHERE: (count, R) => {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const u = Math.random(), v = Math.random();
      const theta = u * TAU;
      const phi = Math.acos(2 * v - 1);
      const r = R * Math.cbrt(Math.random()); // volumetric fill
      pts.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
      });
    }
    return pts;
  },

  CUBE: (count, R) => {
    const pts = [];
    const half = R * 0.85;
    for (let i = 0; i < count; i++) {
      // Surface of cube – pick a random face
      const face = Math.floor(Math.random() * 6);
      let x, y, z;
      const u = rand(-half, half), v = rand(-half, half);
      switch (face) {
        case 0: x = half; y = u; z = v; break;
        case 1: x = -half; y = u; z = v; break;
        case 2: x = u; y = half; z = v; break;
        case 3: x = u; y = -half; z = v; break;
        case 4: x = u; y = v; z = half; break;
        case 5: x = u; y = v; z = -half; break;
      }
      pts.push({ x, y, z });
    }
    return pts;
  },

  TORUS: (count, R) => {
    const pts = [];
    const majorR = R * 0.75;
    const minorR = R * 0.32;
    for (let i = 0; i < count; i++) {
      const theta = rand(0, TAU);
      const phi = rand(0, TAU);
      const r = minorR + rand(-0.08, 0.08);
      pts.push({
        x: (majorR + r * Math.cos(phi)) * Math.cos(theta),
        y: r * Math.sin(phi),
        z: (majorR + r * Math.cos(phi)) * Math.sin(theta),
      });
    }
    return pts;
  },

  DNA: (count, R) => {
    const pts = [];
    const height = R * 2.5;
    const helixR = R * 0.55;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * height - height / 2;
      const strand = Math.random() < 0.5 ? 0 : Math.PI;
      const angle = (t / height) * TAU * 4 + strand;
      const jitter = rand(0.92, 1.08);
      pts.push({
        x: Math.cos(angle) * helixR * jitter,
        y: t,
        z: Math.sin(angle) * helixR * jitter,
      });
    }
    return pts;
  },

  GALAXY: (count, R) => {
    const pts = [];
    const arms = 4;
    for (let i = 0; i < count; i++) {
      const arm = Math.floor(Math.random() * arms);
      const dist = Math.pow(Math.random(), 0.6) * R * 1.3;
      const angle = (arm / arms) * TAU + dist * 0.8 + rand(-0.3, 0.3);
      const ySpread = (1 - dist / (R * 1.3)) * 0.3 + 0.02;
      pts.push({
        x: Math.cos(angle) * dist,
        y: rand(-ySpread, ySpread),
        z: Math.sin(angle) * dist,
      });
    }
    return pts;
  },

  PYRAMID: (count, R) => {
    const pts = [];
    const h = R * 1.5;
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      const y = -h / 2 + t * h;
      const s = (1 - t) * R * 0.9; // shrink toward top
      // Triangle cross-section
      const face = Math.floor(Math.random() * 4);
      let x, z;
      if (face < 3) {
        const a1 = (face / 3) * TAU + Math.PI / 6;
        const a2 = ((face + 1) / 3) * TAU + Math.PI / 6;
        const blend = Math.random();
        x = lerp(Math.cos(a1), Math.cos(a2), blend) * s;
        z = lerp(Math.sin(a1), Math.sin(a2), blend) * s;
      } else {
        // Bottom face fill
        const angle = rand(0, TAU);
        const r = Math.sqrt(Math.random()) * s;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
      }
      pts.push({ x, y, z });
    }
    return pts;
  },

  STAR: (count, R) => {
    const pts = [];
    const spikes = 5;
    const outerR = R * 1.1;
    const innerR = R * 0.45;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, TAU);
      const spikeAngle = (angle / TAU) * spikes * 2;
      const isSpikeOuter = Math.floor(spikeAngle) % 2 === 0;
      const t = spikeAngle - Math.floor(spikeAngle);
      const r = isSpikeOuter
        ? lerp(outerR, innerR, t) * rand(0.85, 1.15)
        : lerp(innerR, outerR, t) * rand(0.85, 1.15);
      const depth = rand(-0.25, 0.25);
      pts.push({
        x: Math.cos(angle) * r,
        y: depth,
        z: Math.sin(angle) * r,
      });
    }
    return pts;
  },

  HEART: (count, R) => {
    const pts = [];
    const scale = R * 0.16;
    for (let i = 0; i < count; i++) {
      const t = rand(0, TAU);
      const u = Math.random();
      const rScale = Math.cbrt(u);
      // 3D Heart parametric formula
      const rawX = 16 * Math.pow(Math.sin(t), 3);
      const rawY = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const rawZ = rand(-5, 5) * (1 - Math.abs(rawY) / 16);

      // Scaled to match SPHERE / CUBE proportions (2.5x larger than before)
      const s = 0.28 * rScale;
      pts.push({
        x: rawX * scale * s,
        y: rawY * scale * s,
        z: rawZ * scale * s,
      });
    }
    return pts;
  },
};

const SHAPE_NAMES = Object.keys(SHAPES);

/* ════════════════════════════════════════════════════════════════
   HUD CONTROLLER
   ════════════════════════════════════════════════════════════════ */
const HUD = (() => {
  const $ = id => document.getElementById(id);
  const fpsEl = $('fps-counter');
  const particleCountEl = $('particle-count');
  const formationEl = $('formation-name');
  const gestIconEl = $('gesture-icon');
  const gestLabelEl = $('gesture-label');

  let _fpsFrames = 0, _fpsLast = performance.now();

  return {
    tickFPS() {
      _fpsFrames++;
      const now = performance.now();
      if (now - _fpsLast >= 500) {
        fpsEl.textContent = Math.round(_fpsFrames * 1000 / (now - _fpsLast));
        _fpsFrames = 0;
        _fpsLast = now;
      }
    },
    setFormation(name) {
      formationEl.textContent = name;
    },
    setParticleCount(n) {
      particleCountEl.textContent = n.toLocaleString();
    },
    setGesture(icon, label) {
      gestIconEl.textContent = icon;
      gestLabelEl.textContent = label;
    },
  };
})();

/* ════════════════════════════════════════════════════════════════
   PARTICLE FORMATION SYSTEM
   ════════════════════════════════════════════════════════════════ */
class ParticleFormation {
  constructor(scene) {
    this.scene = scene;

    this.count = CONFIG.PARTICLE_COUNT;
    this.currentShape = 'SPHERE';
    this.frozen = false;
    this.expandT = 0;         // 0 = normal, 1 = fully expanded
    this.targetExpand = 0;
    this.autoRotSpeed = 0.08; // Idle auto-rotation

    // Target rotation from gestures
    this.targetRotX = 0;
    this.targetRotY = 0;
    this.currentRotX = 0;
    this.currentRotY = 0;

    // Colors
    this.colors = [hexToRGB('#ff44cc'), hexToRGB('#aa22ff'), hexToRGB('#4488ff')];

    // Build geometry & material
    this._buildParticles();
    this._computeTargetPositions('SPHERE');

    HUD.setFormation('SPHERE');
    HUD.setParticleCount(this.count);
  }

  _buildParticles() {
    const n = this.count;

    // Current position (lerps toward target)
    this.positions = new Float32Array(n * 3);
    // Target position (the shape we're morphing toward)
    this.targets = new Float32Array(n * 3);
    // Per-particle color
    this.colorsArr = new Float32Array(n * 3);
    // Per-particle size
    this.sizes = new Float32Array(n);
    // Expansion direction (outward from origin)
    this.expandDirs = new Float32Array(n * 3);

    // Initialize all positions to sphere
    const initial = SHAPES.SPHERE(n, CONFIG.BASE_RADIUS);
    for (let i = 0; i < n; i++) {
      const p = initial[i];
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;

      this.targets[i * 3] = p.x;
      this.targets[i * 3 + 1] = p.y;
      this.targets[i * 3 + 2] = p.z;

      this.sizes[i] = rand(0.6, 1.4);

      // Color gradient based on distance from center
      const dist = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z) / CONFIG.BASE_RADIUS;
      this._setParticleColor(i, dist);

      // Expand direction = normalize position
      const len = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z) || 1;
      this.expandDirs[i * 3] = p.x / len;
      this.expandDirs[i * 3 + 1] = p.y / len;
      this.expandDirs[i * 3 + 2] = p.z / len;
    }

    // Geometry
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colorsArr, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));

    // Shader Material
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uExpand: { value: 0 },
      },
      vertexShader: `
        attribute vec3  aColor;
        attribute float aSize;
        uniform   float uTime;
        uniform   float uPixelRatio;
        uniform   float uExpand;
        varying   vec3  vColor;
        varying   float vAlpha;

        void main() {
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);

          // Breathing pulse
          float breathe = 1.0 + 0.04 * sin(uTime * 1.5 + position.x * 2.0 + position.y * 2.0);

          gl_PointSize = aSize * uPixelRatio * breathe * (32.0 / -mv.z);
          gl_Position  = projectionMatrix * mv;

          // Slight fade at edges
          float d = length(position) / 5.0;
          vAlpha = 0.6 + 0.4 * (1.0 - clamp(d, 0.0, 1.0));
        }
      `,
      fragmentShader: `
        varying vec3  vColor;
        varying float vAlpha;

        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;

          float soft = 1.0 - smoothstep(0.0, 0.5, d);
          gl_FragColor = vec4(vColor, soft * vAlpha * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.group = new THREE.Group();
    this.points = new THREE.Points(this.geometry, this.material);
    this.group.add(this.points);
    this.scene.add(this.group);
  }

  _setParticleColor(i, t) {
    // Gradient across 3 colors based on t (0–1)
    t = clamp(t, 0, 1);
    let c;
    if (t < 0.5) {
      const f = t / 0.5;
      c = [
        lerp(this.colors[0][0], this.colors[1][0], f),
        lerp(this.colors[0][1], this.colors[1][1], f),
        lerp(this.colors[0][2], this.colors[1][2], f),
      ];
    } else {
      const f = (t - 0.5) / 0.5;
      c = [
        lerp(this.colors[1][0], this.colors[2][0], f),
        lerp(this.colors[1][1], this.colors[2][1], f),
        lerp(this.colors[1][2], this.colors[2][2], f),
      ];
    }
    this.colorsArr[i * 3] = c[0];
    this.colorsArr[i * 3 + 1] = c[1];
    this.colorsArr[i * 3 + 2] = c[2];
  }

  /* Recompute target positions for a new shape */
  _computeTargetPositions(shapeName) {
    const shapeFunc = SHAPES[shapeName];
    if (!shapeFunc) return;

    const pts = shapeFunc(this.count, CONFIG.BASE_RADIUS);
    for (let i = 0; i < this.count; i++) {
      const p = pts[i];
      this.targets[i * 3] = p.x;
      this.targets[i * 3 + 1] = p.y;
      this.targets[i * 3 + 2] = p.z;

      // Update expand direction
      const len = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z) || 1;
      this.expandDirs[i * 3] = p.x / len;
      this.expandDirs[i * 3 + 1] = p.y / len;
      this.expandDirs[i * 3 + 2] = p.z / len;
    }

    this.currentShape = shapeName;
    HUD.setFormation(shapeName);
  }

  /* Cycle to next shape */
  nextShape() {
    const idx = SHAPE_NAMES.indexOf(this.currentShape);
    const next = SHAPE_NAMES[(idx + 1) % SHAPE_NAMES.length];
    this._computeTargetPositions(next);
  }

  /* Set shape directly */
  setShape(shapeName) {
    if (SHAPES[shapeName]) {
      this._computeTargetPositions(shapeName);
    }
  }

  /* Set custom colors */
  setColors(hexArr) {
    this.colors = hexArr.map(hexToRGB);
    this._recolorAll();
  }

  _recolorAll() {
    for (let i = 0; i < this.count; i++) {
      const x = this.positions[i * 3];
      const y = this.positions[i * 3 + 1];
      const z = this.positions[i * 3 + 2];
      const dist = Math.sqrt(x * x + y * y + z * z) / CONFIG.BASE_RADIUS;
      this._setParticleColor(i, dist);
    }
    this.geometry.attributes.aColor.needsUpdate = true;
  }

  /* Set expansion target (fist gesture) */
  setExpand(val) { this.targetExpand = val; }

  /* Toggle freeze */
  setFrozen(v) { this.frozen = v; }

  addRotation(dx, dy) {
    this.targetRotY += dx;
    this.targetRotX += dy;
  }

  /* ── Per-frame update ── */
  update(time, dt) {
    if (this.frozen) {
      // Still render, but don't update positions or rotation
      this.material.uniforms.uTime.value = time;
      return;
    }

    this.material.uniforms.uTime.value = time;

    // Lerp expansion
    this.expandT = lerp(this.expandT, this.targetExpand, CONFIG.EXPAND_LERP);
    this.material.uniforms.uExpand.value = this.expandT;

    // Lerp each particle toward its target + expansion offset
    const positions = this.positions;
    const targets = this.targets;
    const expandDirs = this.expandDirs;
    const expandDist = this.expandT * CONFIG.BASE_RADIUS * CONFIG.EXPAND_MAX;
    const morphSpeed = CONFIG.MORPH_LERP;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      // Target = shape position + expansion
      const tx = targets[i3] + expandDirs[i3] * expandDist;
      const ty = targets[i3 + 1] + expandDirs[i3 + 1] * expandDist;
      const tz = targets[i3 + 2] + expandDirs[i3 + 2] * expandDist;

      positions[i3] = lerp(positions[i3], tx, morphSpeed);
      positions[i3 + 1] = lerp(positions[i3 + 1], ty, morphSpeed);
      positions[i3 + 2] = lerp(positions[i3 + 2], tz, morphSpeed);
    }
    this.geometry.attributes.position.needsUpdate = true;

    // Smooth rotation
    this.currentRotX = lerp(this.currentRotX, this.targetRotX, CONFIG.ROT_LERP);
    this.currentRotY = lerp(this.currentRotY, this.targetRotY, CONFIG.ROT_LERP);

    this.group.rotation.x = this.currentRotX;
    this.group.rotation.y = this.currentRotY;

    // Gentle auto-rotate when no manual input
    this.targetRotY += this.autoRotSpeed * dt;
  }
}

/* ════════════════════════════════════════════════════════════════
   STARFIELD
   ════════════════════════════════════════════════════════════════ */
class StarField {
  constructor(scene) {
    const count = 4000;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const siz = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.random(), v = Math.random();
      const theta = u * TAU, phi = Math.acos(2 * v - 1);
      const r = rand(50, 140);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      siz[i] = rand(0.4, 2.0);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float twinkle = 0.65 + 0.35 * sin(uTime * 2.0 + position.x * 8.0);
          gl_PointSize = aSize * uPixelRatio * twinkle * (250.0 / -mv.z);
          gl_Position  = projectionMatrix * mv;
          vAlpha = twinkle;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = (1.0 - smoothstep(0.2, 0.5, d)) * vAlpha;
          gl_FragColor = vec4(0.85, 0.9, 1.0, a);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    this.points = new THREE.Points(geo, mat);
    scene.add(this.points);
    this.mat = mat;
  }

  update(time) {
    this.mat.uniforms.uTime.value = time;
    this.points.rotation.y = time * 0.003;
  }
}

/* ════════════════════════════════════════════════════════════════
   SCENE MANAGER
   ════════════════════════════════════════════════════════════════ */
class SceneManager {
  constructor() {
    this.canvas = document.getElementById('three-canvas');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: true, alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      CONFIG.CAM_FOV,
      window.innerWidth / window.innerHeight,
      0.1, 300
    );
    this.camera.position.z = CONFIG.CAM_Z;

    // Subtle ambient light
    this.scene.add(new THREE.AmbientLight(0x222244, 0.5));

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  render() { this.renderer.render(this.scene, this.camera); }
}

/* ════════════════════════════════════════════════════════════════
   GESTURE ENGINE – MediaPipe Hands + State Machine
   ════════════════════════════════════════════════════════════════ */
class GestureEngine {
  constructor(callbacks) {
    this.callbacks = callbacks; // { onMove, onPinch, onFist, onOneFinger, onPeace, onNone }
    this.webcamVideo = document.getElementById('webcam-video');
    this.previewCanvas = document.getElementById('webcam-canvas');
    this.previewCtx = this.previewCanvas.getContext('2d');

    this.lastHandX = null;
    this.lastHandY = null;
    this.lastGesture = 'NONE';
    this.pinchCooldown = 0;
    this.peaceCooldown = 0;
  }

  async init() {
    this.hands = new Hands({
      locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
    });
    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    this.hands.onResults(r => this._onResults(r));

    if (typeof Camera !== 'undefined') {
      const camera = new Camera(this.webcamVideo, {
        onFrame: async () => {
          await this.hands.send({ image: this.webcamVideo }).catch(() => { });
        },
        width: 640,
        height: 480
      });
      await camera.start();
    } else {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      this.webcamVideo.srcObject = stream;
      await this.webcamVideo.play();

      const tick = async () => {
        if (this.webcamVideo.readyState >= 2) {
          await this.hands.send({ image: this.webcamVideo }).catch(() => { });
        }
        requestAnimationFrame(tick);
      };
      tick();
    }
  }

  _classifyGesture(lm) {
    const dist3D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

    // Hand scale reference (wrist to middle MCP)
    const handScale = dist3D(lm[0], lm[9]) || 0.1;

    // Responsive finger extension calculation
    const isExtended = (tip, pip, mcp) => {
      const tipToWrist = dist3D(lm[tip], lm[0]);
      const pipToWrist = dist3D(lm[pip], lm[0]);
      const tipToMcp   = dist3D(lm[tip], lm[mcp]);
      const pipToMcp   = dist3D(lm[pip], lm[mcp]);
      return (tipToWrist > pipToWrist * 1.01) && (tipToMcp > pipToMcp * 0.60);
    };

    const indexExt  = isExtended(8, 6, 5);   // Index finger
    const middleExt = isExtended(12, 10, 9);  // Middle finger
    const ringExt   = isExtended(16, 14, 13); // Ring finger
    const pinkyExt  = isExtended(20, 18, 17); // Pinky finger

    // Thumb tip (4) to index tip (8) distance normalized
    const thumbIndexDist = dist3D(lm[4], lm[8]) / handScale;

    // Pinch: Thumb tip and Index tip close together
    if (thumbIndexDist < 0.45) return 'PINCH';

    const allCurled = !indexExt && !middleExt && !ringExt && !pinkyExt;
    if (allCurled) return 'FIST';

    const indexOnly = indexExt && !middleExt && !ringExt && !pinkyExt;
    if (indexOnly) return 'ONE_FINGER';

    const peace = indexExt && middleExt && !ringExt && !pinkyExt;
    if (peace) return 'PEACE';

    // Love gesture 🤟: Index and Pinky extended, Middle and Ring curled
    const love = indexExt && pinkyExt && !middleExt && !ringExt;
    if (love) return 'LOVE';

    return 'OPEN';
  }

  _onResults(results) {
    const ctx = this.previewCtx;
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;

    // Draw mirrored webcam preview cleanly
    ctx.save();
    ctx.translate(w, 0); ctx.scale(-1, 1);
    const imgSource = results.image || (this.webcamVideo.readyState >= 2 ? this.webcamVideo : null);
    if (imgSource) {
      ctx.drawImage(imgSource, 0, 0, w, h);
    }
    ctx.restore();

    if (!results.multiHandLandmarks || !results.multiHandLandmarks.length) {
      this.lastHandX = null; this.lastHandY = null;
      this.lastGesture = 'NONE';
      this.callbacks.onNone();
      HUD.setGesture('🖐', 'No Hand');
      return;
    }

    const lm = results.multiHandLandmarks[0];

    // High-contrast neon skeleton rendering for clear visual feedback
    const hc = (typeof HAND_CONNECTIONS !== 'undefined') ? HAND_CONNECTIONS : [];
    if (typeof drawConnectors !== 'undefined') drawConnectors(ctx, lm, hc, { color: '#00ffcc', lineWidth: 2.5 });
    if (typeof drawLandmarks !== 'undefined') drawLandmarks(ctx, lm, { color: '#ff00cc', fillColor: '#3dffb0', lineWidth: 1, radius: 3 });

    // Classify gesture
    const gesture = this._classifyGesture(lm);

    // Palm position (landmark 9 = middle MCP)
    const handX = 1 - lm[9].x; // mirror
    const handY = lm[9].y;

    // Movement delta
    let dx = 0, dy = 0;
    if (this.lastHandX !== null) {
      dx = (handX - this.lastHandX) * CONFIG.ROT_SENSITIVITY;
      dy = (handY - this.lastHandY) * CONFIG.ROT_SENSITIVITY;
    }
    this.lastHandX = handX;
    this.lastHandY = handY;

    // Cooldown timers
    if (this.pinchCooldown > 0) this.pinchCooldown--;
    if (this.peaceCooldown > 0) this.peaceCooldown--;

    // Dispatch gesture
    switch (gesture) {
      case 'OPEN':
        this.callbacks.onMove(dx, dy, handX, handY);
        HUD.setGesture('✋', 'Rotate & Color');
        break;
      case 'PINCH':
        this.callbacks.onMove(dx, dy, handX, handY);
        if (this.lastGesture !== 'PINCH' && this.pinchCooldown <= 0) {
          this.callbacks.onPinch();
          this.pinchCooldown = 20;
        }
        HUD.setGesture('🤏', 'Morph Shape');
        break;
      case 'FIST':
        this.callbacks.onMove(dx, dy, handX, handY);
        this.callbacks.onFist();
        HUD.setGesture('✊', 'Expanding');
        break;
      case 'ONE_FINGER':
        this.callbacks.onOneFinger();
        HUD.setGesture('☝️', 'Frozen');
        break;
      case 'PEACE':
        this.callbacks.onMove(dx, dy, handX, handY);
        if (this.lastGesture !== 'PEACE' && this.peaceCooldown <= 0) {
          this.callbacks.onPeace();
          this.peaceCooldown = 20;
        }
        HUD.setGesture('✌️', 'Next Shape');
        break;
      case 'LOVE':
        this.callbacks.onMove(dx, dy, handX, handY);
        this.callbacks.onLove();
        HUD.setGesture('🤟', 'Love Heart');
        break;
    }

    this.lastGesture = gesture;

    // Draw palm tracking dot
    const isSpecial = gesture === 'FIST' || gesture === 'PINCH';
    ctx.beginPath();
    ctx.arc((1 - lm[9].x) * w, lm[9].y * h, 6, 0, TAU);
    ctx.fillStyle = isSpecial ? 'rgba(255,68,68,0.9)' : 'rgba(61,255,176,0.9)';
    ctx.shadowColor = isSpecial ? '#ff4444' : '#3dffb0';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

/* ════════════════════════════════════════════════════════════════
   MOUSE FALLBACK
   ════════════════════════════════════════════════════════════════ */
class MouseControl {
  constructor(onDelta) {
    this.dragging = false;
    this.lastX = 0; this.lastY = 0;
    document.addEventListener('mousedown', e => {
      this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY;
    });
    document.addEventListener('mouseup', () => { this.dragging = false; });
    document.addEventListener('mousemove', e => {
      if (!this.dragging) return;
      const dx = (e.clientX - this.lastX) * 0.005;
      const dy = (e.clientY - this.lastY) * 0.005;
      this.lastX = e.clientX; this.lastY = e.clientY;
      onDelta(dx, dy);
    });
  }
}

/* ════════════════════════════════════════════════════════════════
   COLOR PANEL CONTROLLER
   ════════════════════════════════════════════════════════════════ */
class ColorPanelController {
  constructor(onColorChange) {
    this.onColorChange = onColorChange;

    // Preset buttons
    document.querySelectorAll('.color-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.color-preset').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const colors = JSON.parse(btn.dataset.colors);
        this._syncPickers(colors);
        this.onColorChange(colors);
      });
    });

    const applyCustom = () => {
      document.querySelectorAll('.color-preset').forEach(b => b.classList.remove('active'));
      const c1 = document.getElementById('custom-color-1').value;
      const c2 = document.getElementById('custom-color-2').value;
      const c3 = document.getElementById('custom-color-3').value;
      this.onColorChange([c1, c2, c3]);
    };

    // Custom apply button & inputs live update
    const applyBtn = document.getElementById('apply-custom-color');
    if (applyBtn) applyBtn.addEventListener('click', applyCustom);

    ['custom-color-1', 'custom-color-2', 'custom-color-3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', applyCustom);
        el.addEventListener('change', applyCustom);
      }
    });
  }

  _syncPickers(colors) {
    document.getElementById('custom-color-1').value = colors[0];
    document.getElementById('custom-color-2').value = colors[1];
    document.getElementById('custom-color-3').value = colors[2];
  }
}

/* ════════════════════════════════════════════════════════════════
   APP CONTROLLER + 60 FPS LOCKED LOOP
   ════════════════════════════════════════════════════════════════ */
class AppController {
  constructor() {
    this.fpsInterval = 1000 / CONFIG.TARGET_FPS;
    this.then = performance.now();
    this.startTime = this.then;
    this.gestureActive = false;
  }

  async start() {
    const statusEl = document.getElementById('loader-status');

    // 1. Build 3D scene
    statusEl.textContent = 'Building 3D Engine…';
    await new Promise(r => setTimeout(r, 100));
    this.sceneManager = new SceneManager();
    this.stars = new StarField(this.sceneManager.scene);
    this.formation = new ParticleFormation(this.sceneManager.scene);

    // Mouse fallback
    new MouseControl((dx, dy) => {
      if (!this.gestureActive) this.formation.addRotation(dx, dy);
    });

    // Color panel
    new ColorPanelController(colors => {
      this.formation.setColors(colors);
    });

    // 2. MediaPipe
    statusEl.textContent = 'Loading Neural Mesh…';
    await new Promise(r => setTimeout(r, 100));

    // 3. Webcam
    statusEl.textContent = 'Requesting Webcam…';
    try {
      this.gesture = new GestureEngine({
        onMove: (dx, dy, hx, hy) => {
          this.formation.addRotation(
            clamp(dx, -0.15, 0.15),
            clamp(dy, -0.15, 0.15)
          );
          this.formation.setExpand(0); // release expansion
          this.formation.setFrozen(false);
        },
        onPinch: () => {
          this.formation.nextShape();
        },
        onFist: () => {
          this.formation.setExpand(1);
          this.formation.setFrozen(false);
        },
        onOneFinger: () => {
          this.formation.setFrozen(true);
        },
        onPeace: () => {
          this.formation.nextShape();
        },
        onLove: () => {
          this.formation.setShape('HEART');
        },
        onNone: () => {
          this.formation.setExpand(0);
          this.formation.setFrozen(false);
        },
      });
      await this.gesture.init();
      this.gestureActive = true;
    } catch (err) {
      console.warn('[HandCraft] Webcam fallback:', err);
      document.getElementById('cam-fallback')?.classList.remove('hidden');
      document.getElementById('webcam-canvas')?.classList.add('hidden');
    }

    // Launch!
    statusEl.textContent = 'Initializing Neural Mesh…';
    await new Promise(r => setTimeout(r, 300));
    const loader = document.getElementById('loading-screen');
    loader.classList.add('fade-out');
    document.getElementById('app').classList.remove('hidden');
    setTimeout(() => loader.classList.add('hidden'), 800);

    this.then = performance.now();
    this._loop();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());

    const now = performance.now();
    const elapsed = now - this.then;

    if (elapsed >= this.fpsInterval) {
      this.then = now - (elapsed % this.fpsInterval);

      const totalTime = (now - this.startTime) / 1000;
      const dt = elapsed / 1000;

      this.stars.update(totalTime);
      this.formation.update(totalTime, dt);

      HUD.tickFPS();
      this.sceneManager.render();
    }
  }
}

/* ════════════════════════════════════════════════════════════════
   BOOTSTRAP
   ════════════════════════════════════════════════════════════════ */
window.addEventListener('load', () => {
  if (typeof THREE === 'undefined') {
    document.getElementById('loader-error').classList.remove('hidden');
    document.getElementById('loader-error-msg').textContent =
      '⚠ Could not load Three.js. Check your network and reload.';
    return;
  }

  const preview = document.getElementById('webcam-canvas');
  if (preview) { preview.width = 200; preview.height = 150; }

  const app = new AppController();
  app.start().catch(err => {
    console.error('[HandCraft] Fatal:', err);
    document.getElementById('loader-error')?.classList.remove('hidden');
    document.getElementById('loader-error-msg').textContent =
      '⚠ Startup failed: ' + err.message;
  });
});
