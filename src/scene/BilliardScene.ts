import * as THREE from 'three';
import {
  BALL_RADIUS,
  HALF_LENGTH,
  HALF_WIDTH,
  POCKETS,
  TABLE_LENGTH,
  TABLE_WIDTH,
} from '../game/config';
import { AimPreview, BallState, CameraMode, CatMood } from '../game/types';

interface SparkleParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

interface CatRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  rightPaw: THREE.Group;
  tailSegments: THREE.Group[];
  partyHat: THREE.Group;
  auraRing: THREE.Mesh;
  mood: CatMood;
  moodTimer: number;
  blinkTimer: number;
  hopPhase: number;
  pawWavePhase: number;
}

export interface SceneCallbacks {
  onAimAngleChange: (angle: number) => void;
  onPlaceCueBall: (x: number, z: number, confirm: boolean) => void;
  onBallHover: (ball: BallState | null) => void;
}

function createFeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 256, 40, 512, 256, 560);
  grad.addColorStop(0, '#166059');
  grad.addColorStop(0.55, '#0e4743');
  grad.addColorStop(1, '#082c2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 512;
    const alpha = Math.random() * 0.045;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,240,220,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 2, 1);
  }

  ctx.strokeStyle = 'rgba(243, 210, 156, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 26);
  ctx.lineTo(256, 486);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 78, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();

  ctx.save();
  ctx.translate(512, 256);
  ctx.strokeStyle = 'rgba(244, 198, 170, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(246, 214, 168, 0.18)';
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HAPPY BIRTHDAY', 0, -6);
  ctx.font = '500 11px sans-serif';
  ctx.fillText('SAYANG', 0, 15);
  ctx.restore();

  ctx.fillStyle = 'rgba(243, 210, 156, 0.45)';
  ctx.beginPath();
  ctx.arc(768, 256, 5, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Procedural fluffy dark grey-brown tabby coat for Mochi's head:
 * - Warm sandy-grey/taupe cheeks & ears blending into smoky dark charcoal crown/back
 * - Iconic black tabby "M" forehead markings & dramatic cheek tear-stripes
 * - Creamy-white chin & muzzle mask (aligned to Three.js SphereGeometry +Z front at u=0.25)
 */
function createMochiHeadTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base smoky dark-charcoal tabby fur
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#3a3432');
  baseGrad.addColorStop(0.32, '#5a5047');
  baseGrad.addColorStop(0.6, '#968773');
  baseGrad.addColorStop(1, '#cfc5b6');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Warm sandy-taupe facial mask centered at +Z (x = 64)
  const faceX = w * 0.25;
  const faceGrad = ctx.createRadialGradient(faceX, h * 0.52, 8, faceX, h * 0.52, 76);
  faceGrad.addColorStop(0, '#c8b89e');
  faceGrad.addColorStop(0.55, '#9d8d78');
  faceGrad.addColorStop(1, 'rgba(72, 63, 56, 0)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft creamy-white muzzle & chin patch
  const muzzleGrad = ctx.createRadialGradient(faceX, h * 0.62, 4, faceX, h * 0.63, 36);
  muzzleGrad.addColorStop(0, '#f4efe6');
  muzzleGrad.addColorStop(0.65, '#e5ddd0');
  muzzleGrad.addColorStop(1, 'rgba(229, 221, 208, 0)');
  ctx.fillStyle = muzzleGrad;
  ctx.beginPath();
  ctx.arc(faceX, h * 0.63, 38, 0, Math.PI * 2);
  ctx.fill();

  // Pale cream rings right around Mochi's wide kitten eyes
  ctx.fillStyle = 'rgba(242, 235, 222, 0.72)';
  ctx.beginPath();
  ctx.ellipse(faceX - 18, h * 0.48, 12, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(faceX + 18, h * 0.48, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark charcoal tabby "M" stripes on forehead & crown
  ctx.strokeStyle = '#221e1e';
  ctx.lineCap = 'round';

  // Center 3 forehead stripes sweeping up over crown
  for (const offset of [-11, 0, 11]) {
    ctx.lineWidth = offset === 0 ? 4.2 : 3.6;
    ctx.beginPath();
    ctx.moveTo(faceX + offset, h * 0.43);
    ctx.quadraticCurveTo(faceX + offset * 0.75, h * 0.28, faceX + offset * 0.45, h * 0.1);
    ctx.stroke();
  }
  // Outer "M" arches above brows
  for (const side of [-1, 1]) {
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(faceX + side * 22, h * 0.41);
    ctx.quadraticCurveTo(faceX + side * 16, h * 0.27, faceX + side * 8, h * 0.16);
    ctx.stroke();

    // Classic tabby tear-stripes sweeping back from outer eye corners across cheeks
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(faceX + side * 26, h * 0.5);
    ctx.quadraticCurveTo(faceX + side * 42, h * 0.54, faceX + side * 56, h * 0.51);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(faceX + side * 24, h * 0.56);
    ctx.quadraticCurveTo(faceX + side * 40, h * 0.62, faceX + side * 54, h * 0.6);
    ctx.stroke();
  }

  // Dark back-of-head swirled mackerel tabby stripes
  ctx.strokeStyle = 'rgba(28, 25, 26, 0.7)';
  for (let i = 0; i < 6; i++) {
    const sy = 50 + i * 28;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(135, sy);
    ctx.quadraticCurveTo(192, sy + (i % 2 === 0 ? 12 : -10), 252, sy + 4);
    ctx.stroke();
  }

  // Fluffy fur hair strokes across the coat
  for (let i = 0; i < 650; i++) {
    const fx = Math.random() * w;
    const fy = Math.random() * h;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255, 248, 236, 0.14)'
        : i % 3 === 1
          ? 'rgba(34, 29, 28, 0.16)'
          : 'rgba(155, 138, 114, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (Math.random() - 0.5) * 4, fy + 5 + Math.random() * 5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural fluffy smoky charcoal & silver-brown tabby torso coat with creamy-white front chest
 */
function createMochiBodyTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Fluffy charcoal-grey/brown tabby base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#363233');
  grad.addColorStop(0.45, '#544c47');
  grad.addColorStop(0.85, '#7e7368');
  grad.addColorStop(1, '#c8bfb2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dark swirled classic tabby blotches & stripes along flanks & back
  ctx.strokeStyle = 'rgba(26, 23, 24, 0.72)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const y = 32 + i * 24;
    ctx.lineWidth = 7 + (i % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 18, 175, y - 16, w, y + 6);
    ctx.stroke();
  }

  // Soft smoky silver-taupe tabby highlights between dark stripes
  ctx.strokeStyle = 'rgba(164, 150, 134, 0.32)';
  for (let i = 0; i < 7; i++) {
    const y = 44 + i * 26;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(90, y - 12, 180, y + 14, w, y);
    ctx.stroke();
  }

  // Creamy-white fluffy chest & belly centered on +Z front (x = 64)
  const frontX = w * 0.25;
  const chestGrad = ctx.createRadialGradient(frontX, h * 0.54, 8, frontX, h * 0.56, 56);
  chestGrad.addColorStop(0, '#eee8de');
  chestGrad.addColorStop(0.58, '#d4cab9');
  chestGrad.addColorStop(1, 'rgba(92, 82, 74, 0)');
  ctx.fillStyle = chestGrad;
  ctx.fillRect(0, 0, w, h);

  // Fluffy fur hair strokes
  for (let i = 0; i < 700; i++) {
    const fx = Math.random() * w;
    const fy = Math.random() * h;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 238, 228, 0.13)' : 'rgba(24, 21, 22, 0.18)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (Math.random() - 0.5) * 4, fy + 7);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Iconic bold black-ringed tabby leg & paw texture (matches Mochi's striped front legs!)
 */
function createMochiStripedLegTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#6e6459');
  grad.addColorStop(0.5, '#b6a892');
  grad.addColorStop(0.85, '#ddd3c0');
  grad.addColorStop(1, '#ece4d5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Crisp black tiger rings wrapping down the leg
  ctx.fillStyle = '#201d1d';
  for (const y of [16, 36, 56, 76, 94]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w * 0.5, y + 6, w, y);
    ctx.lineTo(w, y + 8);
    ctx.quadraticCurveTo(w * 0.5, y + 14, 0, y + 8);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBallTexture(ball: BallState): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (ball.number === 0) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fffdf9');
    grad.addColorStop(0.5, '#faf2e6');
    grad.addColorStop(1, '#ede0ce');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = '#e2b677';
    ctx.beginPath();
    ctx.arc(128, 128, 10, 0, Math.PI * 2);
    ctx.arc(384, 128, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    if (ball.stripe) {
      ctx.fillStyle = '#fdf8f1';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = ball.color;
      ctx.fillRect(0, 58, 512, 140);
      ctx.fillStyle = '#f2d29b';
      ctx.fillRect(0, 54, 512, 5);
      ctx.fillRect(0, 197, 512, 5);
    } else if (ball.crown) {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, '#d89b3c');
      grad.addColorStop(0.35, '#fbe19d');
      grad.addColorStop(0.65, '#f2b8c6');
      grad.addColorStop(1, '#d39536');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
    } else {
      ctx.fillStyle = ball.color;
      ctx.fillRect(0, 0, 512, 256);
    }

    // Classic glossy billiard number medallion (clean, no currency!)
    const centers = [128, 384];
    for (const cx of centers) {
      ctx.fillStyle = '#fffaf2';
      ctx.beginPath();
      ctx.arc(cx, 128, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ball.crown ? '#d4983a' : 'rgba(24, 16, 32, 0.22)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#1f1529';
      ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ball.number), cx, 130);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Helper to create a luminous 3D ribbon beam lying flat over the felt.
 */
function createBeamMesh(color: string, opacity: number, width: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(1, width);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return mesh;
}

function positionBeam(
  mesh: THREE.Mesh,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  y: number
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.015) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.scale.set(len, 1, 1);
}

export class BilliardScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: SceneCallbacks;

  private ballMeshes = new Map<string, THREE.Mesh>();
  private ballShadows = new Map<string, THREE.Mesh>();
  private pocketRingMeshes: THREE.Mesh[] = [];
  private jackpotHalo!: THREE.Mesh;
  private jackpotCrown!: THREE.Group;
  private targetHalo!: THREE.Mesh;
  private placementRing!: THREE.Mesh;

  // Aiming visuals (crisp glowing 3D laser ribbons)
  private cueGroup!: THREE.Group;
  private cueStickMesh!: THREE.Group;
  private aimBeam!: THREE.Mesh;
  private targetBeam!: THREE.Mesh;
  private bankBeam!: THREE.Mesh;
  private deflectionBeam!: THREE.Mesh;
  private ghostBallMesh!: THREE.Mesh;
  private cutArcMesh!: THREE.Mesh;

  // Cat companion & Birthday Salon props
  private cat!: CatRig;
  private candleFlame!: THREE.Mesh;
  private candleLight!: THREE.PointLight;

  // Ambient dust + burst sparkles
  private dustPoints!: THREE.Points;
  private sparkles: SparkleParticle[] = [];
  private sparkleGeo = new THREE.OctahedronGeometry(0.032, 0);

  // Camera interpolation
  private cameraMode: CameraMode = 'lounge';
  private desiredCamPos = new THREE.Vector3(0, 3.85, 3.65);
  private desiredCamLook = new THREE.Vector3(-0.04, 0.02, -0.06);
  private currentCamLook = new THREE.Vector3(-0.04, 0.02, -0.06);

  // Pointer interaction state
  private raycaster = new THREE.Raycaster();
  private tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_RADIUS);
  private pointerNdc = new THREE.Vector2();
  private isDraggingAim = false;
  private isBallInHand = false;
  private isShotRunning = false;
  private currentCuePos = new THREE.Vector3(-1.15, BALL_RADIUS, 0.05);
  private currentBallsSnapshot: BallState[] = [];

  // Cue strike animation
  private cuePullback = 0;
  private strikeAnimProgress = -1;
  private lastAimAngle = 0;

  private clock = new THREE.Clock();
  private rafId = 0;
  private onFrameCallback: ((dt: number) => void) | null = null;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#0d0914', 0.042);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    this.camera.position.copy(this.desiredCamPos);
    this.camera.lookAt(this.desiredCamLook);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.setupLights();
    this.buildLoungeEnvironment();
    this.buildPoolTable();
    this.buildAimGuides();
    this.buildBirthdayCat();
    this.buildBirthdaySalonProps();
    this.buildAmbientDust();

    this.bindEvents();
    this.setCameraMode('lounge');
  }

  public startLoop(onFrame: (dt: number) => void) {
    this.onFrameCallback = onFrame;
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      if (this.onFrameCallback) {
        this.onFrameCallback(dt);
      }

      this.updateCamera(dt, elapsed);
      this.updateCatAnimation(dt, elapsed);
      this.updateCueStrikeAnimation(dt);
      this.updateAmbientAndSparkles(dt, elapsed);
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight('#fff4e6', '#1e122b', 0.88);
    this.scene.add(hemi);

    const mainSpot = new THREE.SpotLight('#fff6e8', 42, 18, Math.PI * 0.38, 0.52, 1.25);
    mainSpot.position.set(0, 6.2, 0.35);
    mainSpot.castShadow = true;
    mainSpot.shadow.mapSize.width = 1024;
    mainSpot.shadow.mapSize.height = 1024;
    mainSpot.shadow.camera.near = 2;
    mainSpot.shadow.camera.far = 12;
    mainSpot.shadow.bias = -0.0005;
    this.scene.add(mainSpot);

    const roseRim = new THREE.PointLight('#f7a8c4', 9.5, 10);
    roseRim.position.set(-3.2, 2.4, -2.1);
    this.scene.add(roseRim);

    const goldRim = new THREE.PointLight('#f5cf8b', 10.5, 10);
    goldRim.position.set(3.2, 2.5, 1.9);
    this.scene.add(goldRim);

    const catLight = new THREE.PointLight('#ffecd9', 6.0, 4.8);
    catLight.position.set(-1.9, 1.85, -1.7);
    this.scene.add(catLight);
  }

  private buildLoungeEnvironment() {
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#110b19',
      roughness: 0.72,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.82;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const rugGeo = new THREE.RingGeometry(2.8, 3.65, 48);
    const rugMat = new THREE.MeshStandardMaterial({
      color: '#2c1931',
      roughness: 0.92,
      metalness: 0.04,
    });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = -0.81;
    this.scene.add(rug);
  }

  private buildPoolTable() {
    const tableGroup = new THREE.Group();

    const feltGeo = new THREE.PlaneGeometry(TABLE_LENGTH + 0.16, TABLE_WIDTH + 0.16);
    const feltMat = new THREE.MeshStandardMaterial({
      map: createFeltTexture(),
      roughness: 0.85,
      metalness: 0.04,
    });
    const felt = new THREE.Mesh(feltGeo, feltMat);
    felt.rotation.x = -Math.PI / 2;
    felt.position.y = 0;
    felt.receiveShadow = true;
    tableGroup.add(felt);

    const woodMat = new THREE.MeshStandardMaterial({
      color: '#2f1a20',
      roughness: 0.32,
      metalness: 0.16,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      color: '#0e4e49',
      roughness: 0.76,
      metalness: 0.05,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#e8c488',
      roughness: 0.22,
      metalness: 0.88,
    });
    const roseGoldMat = new THREE.MeshStandardMaterial({
      color: '#ebaab7',
      roughness: 0.24,
      metalness: 0.84,
    });

    const railHeight = 0.16;
    const railThick = 0.26;
    const outerL = TABLE_LENGTH + railThick * 2;
    const outerW = TABLE_WIDTH + railThick * 2;

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(outerL - 0.12, 0.34, outerW - 0.12),
      woodMat
    );
    cabinet.position.y = -0.18;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    tableGroup.add(cabinet);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(outerL - 0.08, 0.032, outerW - 0.08),
      brassMat
    );
    trim.position.y = -0.05;
    tableGroup.add(trim);

    const legOffsets = [
      [-HALF_LENGTH + 0.28, -HALF_WIDTH + 0.24],
      [HALF_LENGTH - 0.28, -HALF_WIDTH + 0.24],
      [-HALF_LENGTH + 0.28, HALF_WIDTH - 0.24],
      [HALF_LENGTH - 0.28, HALF_WIDTH - 0.24],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.64, 16), woodMat);
      leg.position.set(lx, -0.5, lz);
      leg.castShadow = true;
      tableGroup.add(leg);

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.09, 16), brassMat);
      foot.position.set(lx, -0.78, lz);
      tableGroup.add(foot);
    }

    const halfSegLen = HALF_LENGTH - 0.24;
    const zSides = [-1, 1];
    const xSides = [-1, 1];

    for (const zs of zSides) {
      for (const xs of xSides) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(halfSegLen, railHeight, railThick),
          woodMat
        );
        rail.position.set(xs * (HALF_LENGTH / 2 + 0.02), railHeight / 2 - 0.01, zs * (HALF_WIDTH + railThick / 2));
        rail.castShadow = true;
        rail.receiveShadow = true;
        tableGroup.add(rail);

        const cush = new THREE.Mesh(
          new THREE.BoxGeometry(halfSegLen - 0.05, 0.11, 0.06),
          cushionMat
        );
        cush.position.set(xs * (HALF_LENGTH / 2 + 0.02), 0.055, zs * (HALF_WIDTH + 0.025));
        cush.receiveShadow = true;
        tableGroup.add(cush);

        for (let d = 1; d <= 3; d++) {
          const t = d / 4;
          const dx = xs * (0.16 + t * (HALF_LENGTH - 0.34));
          const sight = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), brassMat);
          sight.scale.set(1.2, 0.3, 0.8);
          sight.position.set(dx, railHeight - 0.005, zs * (HALF_WIDTH + railThick * 0.55));
          tableGroup.add(sight);
        }
      }
    }

    const shortSegLen = TABLE_WIDTH - 0.3;
    for (const xs of xSides) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(railThick, railHeight, shortSegLen),
        woodMat
      );
      rail.position.set(xs * (HALF_LENGTH + railThick / 2), railHeight / 2 - 0.01, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      tableGroup.add(rail);

      const cush = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.11, shortSegLen - 0.04),
        cushionMat
      );
      cush.position.set(xs * (HALF_LENGTH + 0.025), 0.055, 0);
      cush.receiveShadow = true;
      tableGroup.add(cush);

      for (const dz of [-0.52, 0, 0.52]) {
        const sight = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), brassMat);
        sight.scale.set(0.8, 0.3, 1.2);
        sight.position.set(xs * (HALF_LENGTH + railThick * 0.55), railHeight - 0.005, dz);
        tableGroup.add(sight);
      }
    }

    // Sculpted outer brass corner accents positioned cleanly OUTSIDE each corner pocket
    for (const xs of xSides) {
      for (const zs of zSides) {
        const outerCorner = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, railHeight + 0.008, 0.28),
          woodMat
        );
        outerCorner.position.set(
          xs * (HALF_LENGTH + 0.14),
          railHeight / 2 - 0.01,
          zs * (HALF_WIDTH + 0.14)
        );
        outerCorner.castShadow = true;
        tableGroup.add(outerCorner);

        const cornerArc = new THREE.Mesh(
          new THREE.TorusGeometry(0.185, 0.026, 10, 24, Math.PI * 0.72),
          brassMat
        );
        cornerArc.rotation.x = Math.PI / 2;
        // Orient the gold corner casting around the outside lip of each corner pocket
        const baseAngle =
          xs < 0 && zs < 0
            ? Math.PI * 0.88
            : xs > 0 && zs < 0
              ? Math.PI * 1.38
              : xs > 0 && zs > 0
                ? -Math.PI * 0.12
                : Math.PI * 0.38;
        cornerArc.rotation.z = baseAngle;
        cornerArc.position.set(
          xs * (HALF_LENGTH - 0.02),
          railHeight - 0.004,
          zs * (HALF_WIDTH - 0.02)
        );
        tableGroup.add(cornerArc);
      }
    }

    // Pockets — authentically recessed flush into the velvet felt!
    this.pocketRingMeshes = [];
    for (const pocket of POCKETS) {
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(pocket.radius * 0.96, pocket.radius * 0.88, 0.055, 28),
        new THREE.MeshBasicMaterial({ color: '#040207' })
      );
      hole.position.set(pocket.x, -0.022, pocket.z);
      tableGroup.add(hole);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(pocket.radius * 0.98, 0.024, 12, 32),
        pocket.isCorner ? brassMat : roseGoldMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(pocket.x, 0.016, pocket.z);
      tableGroup.add(rim);

      const glowRingMat = new THREE.MeshBasicMaterial({
        color: '#f8d294',
        transparent: true,
        opacity: 0.18,
      });
      const glowRing = new THREE.Mesh(
        new THREE.RingGeometry(pocket.radius * 0.98, pocket.radius * 1.32, 32),
        glowRingMat
      );
      glowRing.rotation.x = -Math.PI / 2;
      glowRing.position.set(pocket.x, 0.011, pocket.z);
      tableGroup.add(glowRing);
      this.pocketRingMeshes.push(glowRing);
    }

    // Jackpot Halo + Floating 3D Golden Crown over Ball #10
    this.jackpotHalo = new THREE.Mesh(
      new THREE.RingGeometry(BALL_RADIUS * 1.15, BALL_RADIUS * 1.72, 32),
      new THREE.MeshBasicMaterial({
        color: '#f7d17e',
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      })
    );
    this.jackpotHalo.rotation.x = -Math.PI / 2;
    this.jackpotHalo.position.y = 0.008;
    tableGroup.add(this.jackpotHalo);

    this.jackpotCrown = new THREE.Group();
    const crownBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.012, 8, 20),
      brassMat
    );
    crownBand.rotation.x = Math.PI / 2;
    this.jackpotCrown.add(crownBand);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 4), brassMat);
      spike.position.set(Math.cos(a) * 0.05, 0.032, Math.sin(a) * 0.05);
      this.jackpotCrown.add(spike);
      const pearl = new THREE.Mesh(
        new THREE.SphereGeometry(0.01, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#fff3db' })
      );
      pearl.position.set(Math.cos(a) * 0.05, 0.064, Math.sin(a) * 0.05);
      this.jackpotCrown.add(pearl);
    }
    tableGroup.add(this.jackpotCrown);

    this.targetHalo = new THREE.Mesh(
      new THREE.RingGeometry(BALL_RADIUS * 1.2, BALL_RADIUS * 1.58, 32),
      new THREE.MeshBasicMaterial({
        color: '#f8b4cb',
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      })
    );
    this.targetHalo.rotation.x = -Math.PI / 2;
    this.targetHalo.position.y = 0.009;
    this.targetHalo.visible = false;
    tableGroup.add(this.targetHalo);

    this.placementRing = new THREE.Mesh(
      new THREE.RingGeometry(BALL_RADIUS * 1.3, BALL_RADIUS * 1.8, 36),
      new THREE.MeshBasicMaterial({
        color: '#88f0db',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.placementRing.rotation.x = -Math.PI / 2;
    this.placementRing.position.y = 0.011;
    this.placementRing.visible = false;
    tableGroup.add(this.placementRing);

    this.scene.add(tableGroup);
  }

  private buildAimGuides() {
    this.cueGroup = new THREE.Group();
    this.cueStickMesh = new THREE.Group();

    const shaftLength = 1.85;
    const shaftGeo = new THREE.CylinderGeometry(0.013, 0.028, shaftLength, 16);
    shaftGeo.rotateZ(Math.PI / 2);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: '#f1dfc2',
      roughness: 0.28,
      metalness: 0.08,
    });
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.x = -shaftLength / 2 - 0.14;
    shaft.castShadow = true;
    this.cueStickMesh.add(shaft);

    const buttGeo = new THREE.CylinderGeometry(0.025, 0.031, 0.72, 16);
    buttGeo.rotateZ(Math.PI / 2);
    const buttMat = new THREE.MeshStandardMaterial({
      color: '#4e1d2c',
      roughness: 0.26,
      metalness: 0.18,
    });
    const butt = new THREE.Mesh(buttGeo, buttMat);
    butt.position.x = -1.62;
    butt.castShadow = true;
    this.cueStickMesh.add(butt);

    const ringMat = new THREE.MeshStandardMaterial({
      color: '#efc48c',
      roughness: 0.2,
      metalness: 0.88,
    });
    for (const rx of [-1.25, -1.96, -0.155]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.022, 16), ringMat);
      r.rotation.z = Math.PI / 2;
      r.scale.set(1, rx === -0.155 ? 0.5 : 1, rx === -0.155 ? 0.5 : 1);
      r.position.x = rx;
      this.cueStickMesh.add(r);
    }

    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.013, 0.022, 12),
      new THREE.MeshStandardMaterial({ color: '#78c9e0', roughness: 0.8 })
    );
    tip.rotation.z = Math.PI / 2;
    tip.position.x = -0.132;
    this.cueStickMesh.add(tip);

    this.cueStickMesh.rotation.z = -0.055;
    this.cueGroup.add(this.cueStickMesh);
    this.scene.add(this.cueGroup);

    // Luminous 3D laser ribbon guides (much clearer than 1px WebGL lines!)
    this.aimBeam = createBeamMesh('#fff1d6', 0.78, 0.014);
    this.targetBeam = createBeamMesh('#ffadc9', 0.92, 0.018);
    this.bankBeam = createBeamMesh('#f7cf7c', 0.68, 0.012);
    this.deflectionBeam = createBeamMesh('#86e8d9', 0.52, 0.01);
    this.scene.add(this.aimBeam, this.targetBeam, this.bankBeam, this.deflectionBeam);

    // Ghost ball impact indicator
    this.ghostBallMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS * 0.96, 20, 16),
      new THREE.MeshBasicMaterial({
        color: '#fff4e0',
        transparent: true,
        opacity: 0.3,
      })
    );
    const ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(BALL_RADIUS * 0.9, BALL_RADIUS * 1.12, 28),
      new THREE.MeshBasicMaterial({
        color: '#ffebd0',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      })
    );
    ghostRing.rotation.x = -Math.PI / 2;
    ghostRing.position.y = -BALL_RADIUS + 0.01;
    this.ghostBallMesh.add(ghostRing);
    this.ghostBallMesh.visible = false;
    this.scene.add(this.ghostBallMesh);

    // Cut-angle luminous wedge sector at ghost-ball impact
    this.cutArcMesh = new THREE.Mesh(
      new THREE.CircleGeometry(BALL_RADIUS * 2.4, 24, 0, Math.PI / 6),
      new THREE.MeshBasicMaterial({
        color: '#f8cc82',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.cutArcMesh.rotation.x = -Math.PI / 2;
    this.cutArcMesh.visible = false;
    this.scene.add(this.cutArcMesh);
  }

  private buildBirthdayCat() {
    const root = new THREE.Group();
    root.position.set(-1.52, 0.14, -HALF_WIDTH - 0.38);
    root.rotation.y = 0.42;

    const cushionMat = new THREE.MeshStandardMaterial({
      color: '#963b5f',
      roughness: 0.85,
      metalness: 0.06,
    });
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.12, 24), cushionMat);
    cushion.position.y = 0.04;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    root.add(cushion);

    const cushionTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.018, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#ecc486', roughness: 0.25, metalness: 0.85 })
    );
    cushionTrim.rotation.x = Math.PI / 2;
    cushionTrim.position.y = 0.05;
    root.add(cushionTrim);

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 36),
      new THREE.MeshBasicMaterial({
        color: '#f8d288',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.02;
    root.add(auraRing);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.1;
    root.add(bodyGroup);

    // Mochi's authentic fluffy grey-brown tabby materials!
    const headFurMat = new THREE.MeshStandardMaterial({
      map: createMochiHeadTexture(),
      roughness: 0.84,
      metalness: 0.02,
    });
    const bodyFurMat = new THREE.MeshStandardMaterial({
      map: createMochiBodyTexture(),
      roughness: 0.86,
      metalness: 0.02,
    });
    const stripedLegMat = new THREE.MeshStandardMaterial({
      map: createMochiStripedLegTexture(),
      roughness: 0.82,
      metalness: 0.02,
    });
    const creamRuffMat = new THREE.MeshStandardMaterial({
      color: '#e8e0d2',
      roughness: 0.88,
      metalness: 0.02,
    });
    const sandyFurMat = new THREE.MeshStandardMaterial({
      color: '#b7a58d',
      roughness: 0.85,
      metalness: 0.02,
    });
    const darkCharcoalMat = new THREE.MeshStandardMaterial({
      color: '#342f2e',
      roughness: 0.86,
      metalness: 0.02,
    });
    const innerEarCreamMat = new THREE.MeshStandardMaterial({
      color: '#dfd0b8',
      roughness: 0.82,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: '#8f5d57',
      roughness: 0.42,
    });
    const eyelinerMat = new THREE.MeshStandardMaterial({
      color: '#181416',
      roughness: 0.35,
    });
    const irisMat = new THREE.MeshStandardMaterial({
      color: '#aeb58d', // Mochi's wide pale olive-hazel kitten eyes!
      roughness: 0.12,
      metalness: 0.15,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: '#110f12' });
    const pawPadMat = new THREE.MeshStandardMaterial({ color: '#5c4b49', roughness: 0.65 });

    // Plush, fluffy round kitten torso with tabby coat
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), bodyFurMat);
    torso.scale.set(1.02, 1.12, 1.08);
    torso.position.y = 0.21;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Fluffy creamy-white chest ruff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), creamRuffMat);
    chest.scale.set(1.08, 0.95, 0.88);
    chest.position.set(0, 0.22, 0.16);
    bodyGroup.add(chest);

    // Subtle soft rose-gold birthday collar + bell
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.017, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#d87a98', roughness: 0.42 })
    );
    collar.rotation.x = Math.PI / 2 + 0.18;
    collar.position.set(0, 0.36, 0.04);
    bodyGroup.add(collar);

    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#f3cc7c', roughness: 0.2, metalness: 0.9 })
    );
    bell.position.set(0, 0.33, 0.18);
    bodyGroup.add(bell);

    // Striped tabby left front leg + creamy-beige kitten paw
    const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 8, 12), stripedLegMat);
    leftLeg.position.set(-0.105, 0.1, 0.175);
    leftLeg.rotation.x = 0.24;
    bodyGroup.add(leftLeg);

    const leftPaw = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), creamRuffMat);
    leftPaw.scale.set(0.95, 0.62, 1.2);
    leftPaw.position.set(-0.105, 0.048, 0.21);
    bodyGroup.add(leftPaw);

    // Striped tabby right front leg (waves excitedly when you score!)
    const rightPaw = new THREE.Group();
    rightPaw.position.set(0.115, 0.17, 0.155);
    const pawArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.115, 8, 12), stripedLegMat);
    pawArm.position.set(0, -0.065, 0.045);
    pawArm.rotation.x = 0.42;
    rightPaw.add(pawArm);
    const rightPawTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), creamRuffMat);
    rightPawTip.scale.set(0.95, 0.68, 1.12);
    rightPawTip.position.set(0, -0.115, 0.092);
    rightPaw.add(rightPawTip);
    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), pawPadMat);
    pawPad.position.set(0, -0.115, 0.125);
    rightPaw.add(pawPad);
    bodyGroup.add(rightPaw);

    // ==================== MOCHI'S FLUFFY TABBY KITTEN HEAD ====================
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.48, 0.05);
    bodyGroup.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 26, 22), headFurMat);
    head.scale.set(1.12, 0.94, 0.98);
    head.castShadow = true;
    headGroup.add(head);

    // Fluffy sandy-grey cheek ruffs (gives Mochi that super fluffy kitten silhouette!)
    for (const side of [-1, 1]) {
      const fluffCheek = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), sandyFurMat);
      fluffCheek.scale.set(1.15, 0.78, 0.82);
      fluffCheek.position.set(side * 0.145, -0.045, 0.065);
      headGroup.add(fluffCheek);
    }

    // Soft creamy-white kitten whisker pads & chin
    for (const side of [-1, 1]) {
      const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), creamRuffMat);
      muzzlePad.scale.set(1.1, 0.82, 0.85);
      muzzlePad.position.set(side * 0.036, -0.042, 0.165);
      headGroup.add(muzzlePad);
    }

    // Big, wide triangular kitten ears with dark charcoal backs/rims & sandy-cream tufts
    const makeEar = (side: -1 | 1) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.14, 0.135, -0.01);
      earGroup.rotation.z = -side * 0.34;
      earGroup.rotation.y = side * 0.16;

      // Dark outer ear shell
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.084, 0.175, 4), darkCharcoalMat);
      outer.rotation.y = Math.PI / 4;
      outer.scale.set(1.12, 1.0, 0.65);
      outer.position.y = 0.065;
      earGroup.add(outer);

      // Warm sandy-cream inner ear fluff
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.125, 4), innerEarCreamMat);
      inner.rotation.y = Math.PI / 4;
      inner.scale.set(1.05, 1.0, 0.55);
      inner.position.set(0, 0.052, 0.024);
      earGroup.add(inner);

      return earGroup;
    };

    const leftEar = makeEar(-1);
    const rightEar = makeEar(1);
    headGroup.add(leftEar, rightEar);

    // Big expressive olive-hazel kitten eyes with crisp black eyeliner rings & catchlights!
    const makeMochiEye = (side: -1 | 1) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.078, 0.022, 0.166);

      // Black eyeliner rim
      const liner = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 10, 22), eyelinerMat);
      liner.position.z = 0.006;
      eyeGroup.add(liner);

      // Pale olive-hazel iris
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 14), irisMat);
      iris.scale.set(1.0, 1.04, 0.72);
      eyeGroup.add(iris);

      // Wide curious dark pupil
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), pupilMat);
      pupil.scale.set(0.88, 1.08, 0.5);
      pupil.position.z = 0.022;
      eyeGroup.add(pupil);

      // Primary + secondary bright white catchlights
      const shineBig = new THREE.Mesh(
        new THREE.SphereGeometry(0.011, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      shineBig.position.set(-0.012, 0.014, 0.032);
      eyeGroup.add(shineBig);

      const shineSmall = new THREE.Mesh(
        new THREE.SphereGeometry(0.0055, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      shineSmall.position.set(0.012, -0.01, 0.032);
      eyeGroup.add(shineSmall);

      return eyeGroup;
    };

    const leftEye = makeMochiEye(-1);
    const rightEye = makeMochiEye(1);
    headGroup.add(leftEye, rightEye);

    // Dusty-terracotta kitten nose with dark outline
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), noseMat);
    nose.scale.set(1.25, 0.85, 0.8);
    nose.position.set(0, -0.018, 0.192);
    headGroup.add(nose);

    // Cute cat "w" mouth
    const mouthMat = new THREE.MeshBasicMaterial({ color: '#3b2b2c' });
    const smileL = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0038, 6, 12, Math.PI), mouthMat);
    smileL.position.set(-0.016, -0.038, 0.186);
    smileL.rotation.z = Math.PI;
    const smileR = smileL.clone();
    smileR.position.x = 0.016;
    headGroup.add(smileL, smileR);

    // Long bright-white wispy kitten whiskers + cute brow whiskers!
    const whiskerMat = new THREE.MeshBasicMaterial({ color: '#f7f3ec' });
    for (const side of [-1, 1]) {
      for (const angle of [-0.22, -0.06, 0.09, 0.24]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0014, 0.18, 6), whiskerMat);
        w.rotation.z = Math.PI / 2 + side * angle;
        w.rotation.y = -side * 0.18;
        w.position.set(side * 0.145, -0.036 + angle * 0.045, 0.155);
        headGroup.add(w);
      }
      // Cute long white brow whiskers above each eye
      const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.001, 0.09, 5), whiskerMat);
      brow.rotation.z = side * -0.55;
      brow.position.set(side * 0.085, 0.095, 0.145);
      headGroup.add(brow);
    }

    // Mini tilted birthday party hat tucked neatly so Mochi's tabby forehead "M" shines!
    const partyHat = new THREE.Group();
    partyHat.position.set(0.01, 0.185, -0.02);
    partyHat.rotation.z = -0.12;
    partyHat.rotation.x = -0.06;

    const hatCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.062, 0.155, 18),
      new THREE.MeshStandardMaterial({
        color: '#f29cb8',
        roughness: 0.28,
        metalness: 0.45,
      })
    );
    hatCone.position.y = 0.075;
    partyHat.add(hatCone);

    const hatBrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.013, 10, 20),
      new THREE.MeshStandardMaterial({ color: '#f3cf86', roughness: 0.25, metalness: 0.8 })
    );
    hatBrim.rotation.x = Math.PI / 2;
    partyHat.add(hatBrim);

    const pomPom = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#fff4dc', roughness: 0.7 })
    );
    pomPom.position.y = 0.16;
    partyHat.add(pomPom);

    headGroup.add(partyHat);

    // Plush, fluffy ringed tabby tail!
    const tailSegments: THREE.Group[] = [];
    let parent: THREE.Object3D = bodyGroup;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      if (i === 0) {
        seg.position.set(0.15, 0.12, -0.18);
        seg.rotation.x = -0.35;
      } else {
        seg.position.set(0, 0.11, 0);
      }
      const piece = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.044 - i * 0.004, 0.095, 8, 10),
        i % 2 === 0 ? darkCharcoalMat : stripedLegMat
      );
      piece.position.y = 0.055;
      seg.add(piece);
      parent.add(seg);
      tailSegments.push(seg);
      parent = seg;
    }

    this.scene.add(root);

    this.cat = {
      root,
      bodyGroup,
      headGroup,
      leftEar,
      rightEar,
      leftEye,
      rightEye,
      rightPaw,
      tailSegments,
      partyHat,
      auraRing,
      mood: 'idle',
      moodTimer: 0,
      blinkTimer: 2.5,
      hopPhase: 0,
      pawWavePhase: 0,
    };
  }

  /**
   * Adds a chic Parisian birthday cupcake (with flickering candle) + rose-gold Botox Glow Elixir vial
   * on a brass salon tray on the upper-right rail side to balance Mochi on the upper-left!
   */
  private buildBirthdaySalonProps() {
    const group = new THREE.Group();
    group.position.set(1.52, 0.14, -HALF_WIDTH - 0.36);

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#ecc688',
      roughness: 0.2,
      metalness: 0.88,
    });

    // Brass tray coaster
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.03, 28), brassMat);
    tray.position.y = 0.015;
    tray.receiveShadow = true;
    group.add(tray);

    const trayInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.032, 28),
      new THREE.MeshStandardMaterial({ color: '#2b1932', roughness: 0.5 })
    );
    trayInner.position.y = 0.016;
    group.add(trayInner);

    // Mini Birthday Cupcake with pink frosting & glowing candle
    const cupcake = new THREE.Group();
    cupcake.position.set(-0.09, 0.03, 0.03);
    const wrapper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.072, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: '#d78ba8', roughness: 0.7 })
    );
    wrapper.position.y = 0.05;
    cupcake.add(wrapper);

    const frosting = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#fff3e8', roughness: 0.45 })
    );
    frosting.scale.set(1, 0.72, 1);
    frosting.position.y = 0.11;
    cupcake.add(frosting);

    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: '#f5b8cd', roughness: 0.35 })
    );
    candle.position.y = 0.21;
    cupcake.add(candle);

    this.candleFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.052, 10),
      new THREE.MeshBasicMaterial({ color: '#ffe18c' })
    );
    this.candleFlame.position.y = 0.295;
    cupcake.add(this.candleFlame);

    this.candleLight = new THREE.PointLight('#ffcf78', 2.4, 2.2);
    this.candleLight.position.set(-0.09, 0.35, 0.03);
    group.add(this.candleLight);
    group.add(cupcake);

    // Mini Wrapped Birthday Mystery Gift Box with Gold Ribbon (zero spoiler!)
    const giftBox = new THREE.Group();
    giftBox.position.set(0.12, 0.03, -0.04);
    giftBox.rotation.y = 0.35;

    const boxBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.13, 0.145),
      new THREE.MeshStandardMaterial({ color: '#e88aa9', roughness: 0.32, metalness: 0.18 })
    );
    boxBody.position.y = 0.065;
    boxBody.castShadow = true;
    giftBox.add(boxBody);

    const boxLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.158, 0.032, 0.158),
      new THREE.MeshStandardMaterial({ color: '#f3a4be', roughness: 0.28, metalness: 0.22 })
    );
    boxLid.position.y = 0.135;
    giftBox.add(boxLid);

    const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.155, 0.024), brassMat);
    ribbonA.position.y = 0.078;
    const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.155, 0.162), brassMat);
    ribbonB.position.y = 0.078;
    giftBox.add(ribbonA, ribbonB);

    const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 14), brassMat);
    bowL.position.set(-0.02, 0.165, 0);
    bowL.rotation.y = 0.4;
    const bowR = bowL.clone();
    bowR.position.x = 0.02;
    bowR.rotation.y = -0.4;
    giftBox.add(bowL, bowR);

    group.add(giftBox);
    this.scene.add(group);
  }

  private buildAmbientDust() {
    const count = 96;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = 0.2 + Math.random() * 3.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#f8d8a2',
      size: 0.044,
      transparent: true,
      opacity: 0.44,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  public syncBalls(balls: BallState[]) {
    this.currentBallsSnapshot = balls;

    const activeIds = new Set(balls.map((b) => b.id));
    for (const [id, mesh] of this.ballMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.ballMeshes.delete(id);
        const sh = this.ballShadows.get(id);
        if (sh) {
          this.scene.remove(sh);
          this.ballShadows.delete(id);
        }
      }
    }

    const sphereGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 22);
    const shadowGeo = new THREE.CircleGeometry(BALL_RADIUS * 1.05, 18);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#031211',
      transparent: true,
      opacity: 0.34,
    });

    for (const ball of balls) {
      let mesh = this.ballMeshes.get(ball.id);
      if (!mesh) {
        const tex = createBallTexture(ball);
        const mat = new THREE.MeshPhysicalMaterial({
          map: tex,
          roughness: ball.crown ? 0.12 : 0.16,
          metalness: ball.crown ? 0.35 : 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          emissive: ball.crown ? new THREE.Color('#6b4815') : new THREE.Color('#000000'),
          emissiveIntensity: ball.crown ? 0.3 : 0,
        });
        mesh = new THREE.Mesh(sphereGeo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { ballId: ball.id };
        this.scene.add(mesh);
        this.ballMeshes.set(ball.id, mesh);

        if (!this.ballShadows.has(ball.id)) {
          const shadow = new THREE.Mesh(shadowGeo, shadowMat.clone());
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.y = 0.003;
          this.scene.add(shadow);
          this.ballShadows.set(ball.id, shadow);
        }
      }

      const shadow = this.ballShadows.get(ball.id)!;

      if (ball.potted) {
        const drop = ball.dropProgress ?? 1;
        if (drop >= 1) {
          mesh.visible = false;
          shadow.visible = false;
        } else {
          mesh.visible = true;
          shadow.visible = false;
          mesh.position.set(ball.x, BALL_RADIUS - drop * 0.24, ball.z);
          const s = Math.max(0.2, 1 - drop * 0.65);
          mesh.scale.setScalar(s);
        }
      } else {
        mesh.visible = true;
        mesh.scale.setScalar(1);
        const prevX = mesh.position.x;
        const prevZ = mesh.position.z;
        mesh.position.set(ball.x, BALL_RADIUS, ball.z);

        const dx = ball.x - prevX;
        const dz = ball.z - prevZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.0005 && dist < 0.8) {
          const axis = new THREE.Vector3(dz / dist, 0, -dx / dist).normalize();
          const angle = dist / BALL_RADIUS;
          mesh.rotateOnWorldAxis(axis, angle);
        }

        shadow.visible = true;
        shadow.position.set(ball.x + 0.015, 0.003, ball.z + 0.015);

        if (ball.number === 0) {
          this.currentCuePos.set(ball.x, BALL_RADIUS, ball.z);
        }
        if (ball.crown) {
          this.jackpotHalo.visible = true;
          this.jackpotHalo.position.set(ball.x, 0.008, ball.z);
          this.jackpotCrown.visible = true;
          this.jackpotCrown.position.x = ball.x;
          this.jackpotCrown.position.z = ball.z;
        }
      }
    }

    const crownBall = balls.find((b) => b.crown);
    if (!crownBall || crownBall.potted) {
      this.jackpotHalo.visible = false;
      this.jackpotCrown.visible = false;
    }
  }

  public updateAimDisplay(
    preview: AimPreview,
    options: {
      visible: boolean;
      powerPct: number;
      ballInHand: boolean;
      luckyPawActive: boolean;
    }
  ) {
    this.isBallInHand = options.ballInHand;
    this.isShotRunning = !options.visible && !options.ballInHand;
    this.cuePullback = options.powerPct / 100;
    this.lastAimAngle = preview.aimAngle;

    this.placementRing.visible = options.ballInHand;
    if (options.ballInHand) {
      this.placementRing.position.set(this.currentCuePos.x, 0.011, this.currentCuePos.z);
    }

    const showAim = options.visible && !options.ballInHand;
    this.cueGroup.visible = showAim || this.strikeAnimProgress >= 0;
    this.ghostBallMesh.visible = showAim && Boolean(preview.ghostBall);

    if (!showAim) {
      this.aimBeam.visible = false;
      this.targetBeam.visible = false;
      this.bankBeam.visible = false;
      this.deflectionBeam.visible = false;
      this.cutArcMesh.visible = false;
    }

    // Keep pocket rings subtle & uniform — no auto-aim pocket lock highlight!
    for (let i = 0; i < this.pocketRingMeshes.length; i++) {
      const mat = this.pocketRingMeshes[i].material as THREE.MeshBasicMaterial;
      mat.opacity = 0.14;
      mat.color.set('#f8d294');
    }

    if (showAim && preview.targetBallId) {
      const targetBall = this.currentBallsSnapshot.find((b) => b.id === preview.targetBallId);
      if (targetBall && !targetBall.potted) {
        this.targetHalo.visible = true;
        this.targetHalo.position.set(targetBall.x, 0.009, targetBall.z);
      } else {
        this.targetHalo.visible = false;
      }
    } else {
      this.targetHalo.visible = false;
    }

    if (this.cueGroup.visible) {
      this.cueGroup.position.set(preview.cueStart.x, BALL_RADIUS + 0.012, preview.cueStart.z);
      this.cueGroup.rotation.y = -preview.aimAngle;
      if (this.strikeAnimProgress < 0) {
        const pullOffset = this.cuePullback * 0.58;
        this.cueStickMesh.position.x = -pullOffset;
      }
    }

    if (!showAim) return;

    const beamY = 0.018;
    positionBeam(
      this.aimBeam,
      preview.cueStart.x,
      preview.cueStart.z,
      preview.cueEnd.x,
      preview.cueEnd.z,
      beamY
    );

    if (preview.ghostBall) {
      this.ghostBallMesh.position.set(preview.ghostBall.x, BALL_RADIUS, preview.ghostBall.z);
    }

    if (preview.targetBallId && preview.targetTrajectoryEnd) {
      const targetBall = this.currentBallsSnapshot.find((b) => b.id === preview.targetBallId);
      if (targetBall) {
        // Short 8-Ball-Pool-style direction stub (0.36 units) — player must judge the cut to the pocket!
        const tdx = preview.targetTrajectoryEnd.x - targetBall.x;
        const tdz = preview.targetTrajectoryEnd.z - targetBall.z;
        const tLen = Math.hypot(tdx, tdz);
        const stubLen = Math.min(tLen, 0.36);
        const stubEndX = targetBall.x + (tLen > 0.001 ? (tdx / tLen) * stubLen : 0);
        const stubEndZ = targetBall.z + (tLen > 0.001 ? (tdz / tLen) * stubLen : 0);

        positionBeam(
          this.targetBeam,
          targetBall.x,
          targetBall.z,
          stubEndX,
          stubEndZ,
          beamY + 0.002
        );
        const tMat = this.targetBeam.material as THREE.MeshBasicMaterial;
        tMat.color.set(options.luckyPawActive ? '#ffe082' : '#f2c8d8');

        // Render cut-angle arc wedge between aim direction and object ball travel direction
        if (preview.ghostBall && preview.cutAngleDeg && preview.cutAngleDeg >= 4) {
          const objAngle = Math.atan2(tdz, tdx);
          let diff = objAngle - preview.aimAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const absDiff = Math.min(Math.PI * 0.48, Math.abs(diff));
          const startA = diff >= 0 ? -preview.aimAngle - absDiff : -preview.aimAngle;
          this.cutArcMesh.geometry.dispose();
          this.cutArcMesh.geometry = new THREE.CircleGeometry(BALL_RADIUS * 2.1, 20, startA, absDiff);
          this.cutArcMesh.position.set(preview.ghostBall.x, 0.014, preview.ghostBall.z);
          this.cutArcMesh.visible = true;
        } else {
          this.cutArcMesh.visible = false;
        }
      }
    } else {
      this.targetBeam.visible = false;
      this.cutArcMesh.visible = false;
    }

    // No free bank-shot reflection laser!
    this.bankBeam.visible = false;

    if (preview.ghostBall && preview.cueDeflectionEnd) {
      const ddx = preview.cueDeflectionEnd.x - preview.ghostBall.x;
      const ddz = preview.cueDeflectionEnd.z - preview.ghostBall.z;
      const dLen = Math.hypot(ddx, ddz);
      const defStub = Math.min(dLen, 0.22);
      positionBeam(
        this.deflectionBeam,
        preview.ghostBall.x,
        preview.ghostBall.z,
        preview.ghostBall.x + (dLen > 0.001 ? (ddx / dLen) * defStub : 0),
        preview.ghostBall.z + (dLen > 0.001 ? (ddz / dLen) * defStub : 0),
        beamY - 0.001
      );
    } else {
      this.deflectionBeam.visible = false;
    }

    const auraMat = this.cat.auraRing.material as THREE.MeshBasicMaterial;
    auraMat.opacity = options.luckyPawActive ? 0.78 : 0;
  }

  public triggerCueStrike(powerPct: number) {
    this.cuePullback = powerPct / 100;
    this.strikeAnimProgress = 0;
  }

  public setCatMood(mood: CatMood, duration = 2.4) {
    this.cat.mood = mood;
    this.cat.moodTimer = duration;
    if (mood === 'happy' || mood === 'ecstatic') {
      this.cat.hopPhase = 0.001;
    }
    if (mood === 'paw' || mood === 'ecstatic') {
      this.cat.pawWavePhase = 0.001;
    }
  }

  public spawnPocketSparkles(x: number, z: number, jackpot = false) {
    const count = jackpot ? 38 : 20;
    const colors = jackpot
      ? ['#ffe49e', '#f5b8d0', '#ffffff', '#f0bc5e']
      : ['#f7c6d8', '#f5d494', '#fff7e8'];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sparkleGeo, mat);
      mesh.position.set(x, 0.08, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.4 + Math.random() * (jackpot ? 1.85 : 1.25);
      this.scene.add(mesh);

      this.sparkles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 1.45 + Math.random() * (jackpot ? 2.2 : 1.4),
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.65,
        rotSpeed: (Math.random() - 0.5) * 10,
      });
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;
    const isPortrait = aspect < 0.85;

    if (isPortrait) {
      // Native mobile vertical portrait framing: table runs vertically down the tall phone screen!
      const targetFov = aspect < 0.55 ? 48 : 45;
      if (this.camera.fov !== targetFov) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      if (mode === 'lounge') {
        // Now that bottom bar is gone, table fills the tall phone viewport richly!
        this.desiredCamPos.set(-4.35, 6.95, -0.15);
        this.desiredCamLook.set(-0.08, 0.0, -0.14);
      } else if (mode === 'overhead') {
        this.desiredCamPos.set(-0.85, 8.35, -0.12);
        this.desiredCamLook.set(-0.05, 0.0, -0.12);
      } else {
        const backX = this.currentCuePos.x - Math.cos(this.lastAimAngle) * 2.2;
        const backZ = this.currentCuePos.z - Math.sin(this.lastAimAngle) * 2.2;
        this.desiredCamPos.set(
          Math.max(-3.8, Math.min(3.8, backX)),
          1.95,
          Math.max(-2.9, Math.min(2.9, backZ))
        );
        this.desiredCamLook.set(
          this.currentCuePos.x + Math.cos(this.lastAimAngle) * 1.1,
          0.08,
          this.currentCuePos.z + Math.sin(this.lastAimAngle) * 1.1
        );
      }
      return;
    }

    // Desktop / Landscape framing
    const desktopFov = aspect < 1.25 ? 46 : 42;
    if (this.camera.fov !== desktopFov) {
      this.camera.fov = desktopFov;
      this.camera.updateProjectionMatrix();
    }

    if (mode === 'lounge') {
      const zoomOut = aspect < 1.35 ? 1.14 : 1.0;
      this.desiredCamPos.set(0.0, 3.85 * zoomOut, 3.65 * zoomOut);
      this.desiredCamLook.set(0.0, 0.02, -0.06);
    } else if (mode === 'overhead') {
      this.desiredCamPos.set(0, 5.45, 0.35);
      this.desiredCamLook.set(0, 0, 0);
    } else {
      const backX = this.currentCuePos.x - Math.cos(this.lastAimAngle) * 2.1;
      const backZ = this.currentCuePos.z - Math.sin(this.lastAimAngle) * 2.1;
      this.desiredCamPos.set(
        Math.max(-3.6, Math.min(3.6, backX)),
        1.55,
        Math.max(-2.7, Math.min(2.7, backZ))
      );
      this.desiredCamLook.set(
        this.currentCuePos.x + Math.cos(this.lastAimAngle) * 1.1,
        0.08,
        this.currentCuePos.z + Math.sin(this.lastAimAngle) * 1.1
      );
    }
  }

  private updateCamera(dt: number, _elapsed: number) {
    if (this.cameraMode === 'dramatic') {
      const backX = this.currentCuePos.x - Math.cos(this.lastAimAngle) * 2.15;
      const backZ = this.currentCuePos.z - Math.sin(this.lastAimAngle) * 2.15;
      this.desiredCamPos.set(
        Math.max(-3.5, Math.min(3.5, backX)),
        1.52,
        Math.max(-2.6, Math.min(2.6, backZ))
      );
      this.desiredCamLook.set(
        this.currentCuePos.x + Math.cos(this.lastAimAngle) * 1.05,
        0.06,
        this.currentCuePos.z + Math.sin(this.lastAimAngle) * 1.05
      );
    }

    const lerpAmt = 1 - Math.exp(-5.4 * dt);
    this.camera.position.lerp(this.desiredCamPos, lerpAmt);
    this.currentCamLook.lerp(this.desiredCamLook, lerpAmt);
    this.camera.lookAt(this.currentCamLook);
  }

  private updateCueStrikeAnimation(dt: number) {
    if (this.strikeAnimProgress < 0) return;
    this.strikeAnimProgress += dt * 7.5;
    if (this.strikeAnimProgress >= 1) {
      this.strikeAnimProgress = -1;
      this.cueStickMesh.position.x = 0;
      return;
    }
    const startX = -this.cuePullback * 0.58;
    const t = this.strikeAnimProgress;
    this.cueStickMesh.position.x = THREE.MathUtils.lerp(startX, 0.08, Math.min(1, t * 1.4));
  }

  private updateCatAnimation(dt: number, elapsed: number) {
    const cat = this.cat;

    if (cat.moodTimer > 0) {
      cat.moodTimer -= dt;
      if (cat.moodTimer <= 0) {
        cat.mood = 'idle';
      }
    }

    const breathe = Math.sin(elapsed * 2.4) * 0.015;
    cat.bodyGroup.scale.set(1 + breathe * 0.6, 1 + breathe, 1 + breathe * 0.6);

    if (cat.hopPhase > 0) {
      cat.hopPhase += dt * (cat.mood === 'ecstatic' ? 5.2 : 3.8);
      const jumpY = Math.sin(cat.hopPhase * Math.PI) * (cat.mood === 'ecstatic' ? 0.26 : 0.16);
      cat.bodyGroup.position.y = 0.1 + Math.max(0, jumpY);
      if (cat.hopPhase >= (cat.mood === 'ecstatic' ? 2 : 1)) {
        cat.hopPhase = 0;
        cat.bodyGroup.position.y = 0.1;
      }
    } else {
      cat.bodyGroup.position.y = 0.1;
    }

    const localCue = cat.root.worldToLocal(this.currentCuePos.clone());
    const targetYaw = Math.max(-0.85, Math.min(0.85, Math.atan2(localCue.x, localCue.z)));
    const targetPitch = Math.max(-0.28, Math.min(0.32, -localCue.y * 0.15 + 0.12));
    cat.headGroup.rotation.y = THREE.MathUtils.lerp(cat.headGroup.rotation.y, targetYaw, dt * 5);
    cat.headGroup.rotation.x = THREE.MathUtils.lerp(cat.headGroup.rotation.x, targetPitch, dt * 5);

    const earTwitch = Math.sin(elapsed * 3.1) > 0.94 ? 0.16 : 0;
    const moodPerk = cat.mood === 'happy' || cat.mood === 'ecstatic' || cat.mood === 'paw' ? 0.12 : 0;
    cat.leftEar.rotation.z = 0.34 - moodPerk + earTwitch;
    cat.rightEar.rotation.z = -0.34 + moodPerk - earTwitch * 0.5;

    cat.blinkTimer -= dt;
    if (cat.blinkTimer <= 0) {
      cat.blinkTimer = 2.6 + Math.random() * 2.8;
    }
    const isBlinking = cat.blinkTimer < 0.13;
    const eyeScaleY = isBlinking ? 0.12 : cat.mood === 'ecstatic' ? 1.18 : 1;
    cat.leftEye.scale.y = eyeScaleY;
    cat.rightEye.scale.y = eyeScaleY;

    if (cat.pawWavePhase > 0) {
      cat.pawWavePhase += dt * 4.5;
      cat.rightPaw.rotation.x = -1.25 - Math.sin(cat.pawWavePhase * Math.PI * 2) * 0.35;
      cat.rightPaw.rotation.z = -0.25;
      if (cat.pawWavePhase >= 1.5) {
        cat.pawWavePhase = 0;
      }
    } else {
      cat.rightPaw.rotation.x = THREE.MathUtils.lerp(cat.rightPaw.rotation.x, 0, dt * 6);
      cat.rightPaw.rotation.z = THREE.MathUtils.lerp(cat.rightPaw.rotation.z, 0, dt * 6);
    }

    const tailSpeed = cat.mood === 'happy' || cat.mood === 'ecstatic' ? 6.5 : this.isShotRunning ? 4.8 : 2.3;
    const tailAmp = cat.mood === 'happy' || cat.mood === 'ecstatic' ? 0.32 : 0.18;
    cat.tailSegments.forEach((seg, idx) => {
      seg.rotation.z = Math.sin(elapsed * tailSpeed - idx * 0.65) * tailAmp;
    });

    cat.auraRing.rotation.z = elapsed * 0.9;
  }

  private updateAmbientAndSparkles(dt: number, elapsed: number) {
    this.dustPoints.rotation.y = elapsed * 0.03;
    this.dustPoints.position.y = Math.sin(elapsed * 0.5) * 0.06;

    // Flickering birthday cupcake candle!
    if (this.candleFlame) {
      const flicker = 0.92 + Math.sin(elapsed * 16) * 0.09 + Math.cos(elapsed * 23) * 0.06;
      this.candleFlame.scale.set(flicker, 0.95 + Math.sin(elapsed * 19) * 0.12, flicker);
      this.candleLight.intensity = 2.1 + Math.sin(elapsed * 14) * 0.45;
    }

    // Floating spinning golden crown over #10 Jackpot Ball!
    if (this.jackpotCrown.visible) {
      this.jackpotCrown.position.y = BALL_RADIUS * 2.1 + Math.sin(elapsed * 3.4) * 0.035;
      this.jackpotCrown.rotation.y = elapsed * 1.4;
    }

    if (this.jackpotHalo.visible) {
      const s = 1 + Math.sin(elapsed * 3.8) * 0.12;
      this.jackpotHalo.scale.setScalar(s);
    }
    if (this.targetHalo.visible) {
      const s = 1 + Math.sin(elapsed * 5.5) * 0.08;
      this.targetHalo.scale.setScalar(s);
    }
    if (this.placementRing.visible) {
      const s = 1 + Math.sin(elapsed * 5) * 0.12;
      this.placementRing.scale.setScalar(s);
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const p = this.sparkles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.sparkles.splice(i, 1);
        continue;
      }
      p.vy -= 3.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;
      const t = 1 - p.life / p.maxLife;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
      p.mesh.scale.setScalar(0.5 + t * 0.9);
    }
  }

  private getTablePointFromEvent(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.tablePlane, hit) ? hit : null;
  }

  private updateHoveredBall(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const meshes = Array.from(this.ballMeshes.values()).filter((m) => m.visible);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData?.ballId as string | undefined;
      const ball = this.currentBallsSnapshot.find((b) => b.id === id && b.number !== 0) ?? null;
      this.callbacks.onBallHover(ball);
    } else {
      this.callbacks.onBallHover(null);
    }
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.isShotRunning) return;
    const pt = this.getTablePointFromEvent(e.clientX, e.clientY);
    if (!pt) return;

    if (this.isBallInHand) {
      this.callbacks.onPlaceCueBall(pt.x, pt.z, false);
      this.isDraggingAim = true;
      return;
    }

    this.isDraggingAim = true;
    const angle = Math.atan2(pt.z - this.currentCuePos.z, pt.x - this.currentCuePos.x);
    this.callbacks.onAimAngleChange(angle);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDraggingAim) {
      this.updateHoveredBall(e.clientX, e.clientY);
      return;
    }
    const pt = this.getTablePointFromEvent(e.clientX, e.clientY);
    if (!pt) return;

    if (this.isBallInHand) {
      this.callbacks.onPlaceCueBall(pt.x, pt.z, false);
      return;
    }

    const dx = pt.x - this.currentCuePos.x;
    const dz = pt.z - this.currentCuePos.z;
    if (Math.hypot(dx, dz) > 0.06) {
      this.callbacks.onAimAngleChange(Math.atan2(dz, dx));
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.isDraggingAim) return;
    this.isDraggingAim = false;
    if (this.isBallInHand) {
      const pt = this.getTablePointFromEvent(e.clientX, e.clientY);
      if (pt) {
        this.callbacks.onPlaceCueBall(pt.x, pt.z, true);
      }
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.setCameraMode(this.cameraMode);
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.style.cursor = 'crosshair';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('resize', this.handleResize);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
