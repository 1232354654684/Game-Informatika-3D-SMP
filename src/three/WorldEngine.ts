import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BuildingStyle, ZoneData } from '../types/game';

export interface WorldEngineCallbacks {
  onNearZoneChange: (zoneId: string | null) => void;
  onSelectZoneIn3D: (zoneId: string) => void;
  onJumpTriggered?: () => void;
}

interface ZoneAnchor {
  zone: ZoneData;
  group: THREE.Group;
  npcGroup: THREE.Group;
  crystal: THREE.Mesh;
  ringMesh: THREE.Mesh;
  buildingRadius: number;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _moveDir = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _colorTmp = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createBlockyFaceTexture(
  skinHex: string,
  eyeHex: string,
  visorHex?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 128, 128);

  if (visorHex) {
    ctx.fillStyle = visorHex;
    ctx.fillRect(14, 34, 100, 28);
  }

  // Eyes
  ctx.fillStyle = eyeHex;
  ctx.fillRect(28, 42, 18, 18);
  ctx.fillRect(82, 42, 18, 18);

  // Eye shine
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(32, 45, 6, 6);
  ctx.fillRect(86, 45, 6, 6);

  // Friendly smile
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(44, 82, 40, 8);
  ctx.fillRect(38, 76, 8, 8);
  ctx.fillRect(82, 76, 8, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function createGroundTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle blocky pixel grass variation
  const greens = ['#22c55e', '#4ade80', '#86efac', '#34d399'];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = greens[(x * 3 + y * 5) % greens.length];
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x * 32, y * 32, 30, 30);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

function createSignTexture(
  zoneNumber: number,
  name: string,
  grade: number,
  accentHex: string,
  isPopulated: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  // Card background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 160);

  // Top accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 22);

  // Border
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);

  // Kicker
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(
    `ZONA ${zoneNumber} · KELAS ${grade}${isPopulated ? '' : ' · TEMPLATE'}`,
    28,
    60
  );

  // Main Zone Name
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  const truncated = name.length > 26 ? name.slice(0, 25) + '…' : name;
  ctx.fillText(truncated, 28, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export class WorldEngine {
  private container: HTMLElement;
  private zones: ZoneData[];
  private callbacks: WorldEngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Player rig
  private playerGroup = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();
  private playerVelocityY = 0;
  private isGrounded = true;
  private walkPhase = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private joystickVec = { x: 0, y: 0 };
  private cameraYaw = 0;
  private isDraggingCamera = false;
  private lastPointerX = 0;
  private pointerDownPos = { x: 0, y: 0 };

  // World entities
  private zoneAnchors: ZoneAnchor[] = [];
  private clickableTargets: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastNearZoneId: string | null = null;
  private unlockedSet = new Set<string>(['zona-1']);
  private completedSet = new Set<string>();
  private floatingClouds: THREE.Group[] = [];

  // Cleanup tracking
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    zones: ZoneData[],
    callbacks: WorldEngineCallbacks
  ) {
    this.container = container;
    this.zones = zones;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#bae6fd');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog('#bae6fd', 42, 105);

    // Environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.1, 180);
    this.camera.position.set(0, 7, 13);

    this.setupLighting();
    this.buildTerrain();
    this.buildCentralPlaza();
    this.buildFoliageAndClouds();
    this.buildPlayer();
    this.buildZones();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.85);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sun.position.set(24, 38, 18);
    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      const d = 36;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 90;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.4);
    rim.position.set(-20, 14, -22);
    this.scene.add(rim);
  }

  private buildTerrain() {
    // Ocean base extending toward horizon
    const oceanGeo = new THREE.PlaneGeometry(240, 240);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.25,
      metalness: 0.1,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.55;
    this.scene.add(ocean);
    this.disposables.push(oceanGeo, oceanMat);

    // Sandy coastal ring
    const sandGeo = new THREE.CylinderGeometry(41, 44, 0.7, 32);
    const sandMat = new THREE.MeshStandardMaterial({
      color: '#fde68a',
      roughness: 0.9,
      metalness: 0,
    });
    const sand = new THREE.Mesh(sandGeo, sandMat);
    sand.position.y = -0.4;
    sand.receiveShadow = true;
    this.scene.add(sand);
    this.disposables.push(sandGeo, sandMat);

    // Main green blocky grass island
    const grassTex = createGroundTileTexture();
    grassTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const islandGeo = new THREE.CylinderGeometry(37, 38.5, 0.8, 32);
    const islandMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.85,
      metalness: 0,
    });
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.position.y = -0.4;
    island.receiveShadow = true;
    this.scene.add(island);
    this.disposables.push(grassTex, islandGeo, islandMat);
  }

  private buildCentralPlaza() {
    // Central circular stone plaza where player spawns
    const plazaGroup = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(7.2, 7.6, 0.12, 24);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.65,
      metalness: 0.05,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.04;
    base.receiveShadow = true;
    plazaGroup.add(base);

    const ringGeo = new THREE.CylinderGeometry(3.2, 3.2, 0.15, 24);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.4,
      metalness: 0.2,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.05;
    plazaGroup.add(ring);

    // Central Informatika Obelisk Monument (4 parts)
    const pedestalGeo = new THREE.BoxGeometry(1.8, 0.6, 1.8);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.4,
      metalness: 0.3,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = 0.4;
    pedestal.castShadow = true;
    plazaGroup.add(pedestal);

    const pillarGeo = new THREE.BoxGeometry(0.9, 2.2, 0.9);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      roughness: 0.3,
      metalness: 0.4,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 1.8;
    pillar.castShadow = true;
    plazaGroup.add(pillar);

    const crownGeo = new THREE.OctahedronGeometry(0.65, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.2,
      metalness: 0.7,
      emissive: '#eab308',
      emissiveIntensity: 0.25,
    });
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = 3.6;
    plazaGroup.add(crown);

    this.scene.add(plazaGroup);
    this.disposables.push(
      baseGeo,
      baseMat,
      ringGeo,
      ringMat,
      pedestalGeo,
      pedestalMat,
      pillarGeo,
      pillarMat,
      crownGeo,
      crownMat
    );
  }

  private buildFoliageAndClouds() {
    // Instanced low-poly blocky trees around outer perimeter
    const treePositions: Array<{ x: number; z: number; s: number }> = [];
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const radius = 31 + (i % 3) * 1.8;
      treePositions.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        s: 0.85 + (i % 4) * 0.14,
      });
    }

    const trunkGeo = new THREE.BoxGeometry(0.65, 1.8, 0.65);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#78350f',
      roughness: 0.9,
      metalness: 0,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    trunks.castShadow = !this.isSoftwareGl;

    const crownGeo = new THREE.BoxGeometry(2.1, 2.0, 2.1);
    const crownMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.8,
      metalness: 0,
    });
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    crowns.castShadow = !this.isSoftwareGl;

    const leafPalette = ['#16a34a', '#22c55e', '#15803d', '#10b981'];
    treePositions.forEach((p, idx) => {
      _dummyPos.set(p.x, 0.9 * p.s, p.z);
      _dummyQuat.identity();
      _dummyScale.set(p.s, p.s, p.s);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      trunks.setMatrixAt(idx, _dummyMatrix);

      _dummyPos.set(p.x, 2.4 * p.s, p.z);
      _dummyScale.set(p.s, p.s * 1.05, p.s);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      crowns.setMatrixAt(idx, _dummyMatrix);
      crowns.setColorAt(idx, _colorTmp.set(leafPalette[idx % leafPalette.length]));
    });

    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);
    this.disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

    // Blocky clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      metalness: 0,
    });
    const cloudBlockGeo = new THREE.BoxGeometry(3.2, 1.1, 2.2);
    this.disposables.push(cloudMat, cloudBlockGeo);

    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      const b1 = new THREE.Mesh(cloudBlockGeo, cloudMat);
      const b2 = new THREE.Mesh(cloudBlockGeo, cloudMat);
      b2.scale.set(0.65, 0.9, 0.75);
      b2.position.set(1.4, 0.45, 0.2);
      const b3 = new THREE.Mesh(cloudBlockGeo, cloudMat);
      b3.scale.set(0.55, 0.75, 0.7);
      b3.position.set(-1.3, 0.25, -0.2);
      cg.add(b1, b2, b3);
      const ang = (i / 8) * Math.PI * 2;
      cg.position.set(Math.cos(ang) * 28, 17 + (i % 3) * 2.5, Math.sin(ang) * 28);
      this.scene.add(cg);
      this.floatingClouds.push(cg);
    }
  }

  private buildPlayer() {
    this.playerGroup.position.set(0, 0, 5.5);

    const skinMat = new THREE.MeshStandardMaterial({
      color: '#fde68a',
      roughness: 0.75,
      metalness: 0,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.55,
      metalness: 0.1,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.75,
      metalness: 0.05,
    });
    const packMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.5,
      metalness: 0.2,
    });
    const faceTex = createBlockyFaceTexture('#fde68a', '#0f172a', '#38bdf8');
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.7,
      metalness: 0,
    });

    // Legs (bottom-center pivot at hip y = 0.75)
    const legGeo = new THREE.BoxGeometry(0.32, 0.75, 0.34);
    const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    leftLegMesh.position.y = -0.375;
    leftLegMesh.castShadow = true;
    this.leftLegPivot.position.set(-0.19, 0.75, 0);
    this.leftLegPivot.add(leftLegMesh);

    const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rightLegMesh.position.y = -0.375;
    rightLegMesh.castShadow = true;
    this.rightLegPivot.position.set(0.19, 0.75, 0);
    this.rightLegPivot.add(rightLegMesh);

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.76, 0.8, 0.42);
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 1.15;
    torso.castShadow = true;

    // Backpack accent
    const packGeo = new THREE.BoxGeometry(0.54, 0.62, 0.24);
    const pack = new THREE.Mesh(packGeo, packMat);
    pack.position.set(0, 1.18, 0.3);
    pack.castShadow = true;

    // Arms (pivoted at shoulders y = 1.48)
    const armGeo = new THREE.BoxGeometry(0.26, 0.72, 0.28);
    const leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
    leftArmMesh.position.y = -0.32;
    leftArmMesh.castShadow = true;
    this.leftArmPivot.position.set(-0.54, 1.48, 0);
    this.leftArmPivot.add(leftArmMesh);

    const rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
    rightArmMesh.position.y = -0.32;
    rightArmMesh.castShadow = true;
    this.rightArmPivot.position.set(0.54, 1.48, 0);
    this.rightArmPivot.add(rightArmMesh);

    // Blocky Head
    const headGeo = new THREE.BoxGeometry(0.66, 0.66, 0.66);
    const headMats = [
      skinMat,
      skinMat,
      skinMat,
      skinMat,
      skinMat,
      faceMat, // -Z is forward facing direction
    ];
    const head = new THREE.Mesh(headGeo, headMats);
    head.position.y = 1.92;
    head.castShadow = true;

    // Contact shadow plane under feet
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.3, 1.3);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.03;

    this.playerGroup.add(
      this.leftLegPivot,
      this.rightLegPivot,
      torso,
      pack,
      this.leftArmPivot,
      this.rightArmPivot,
      head,
      contactShadow
    );
    this.scene.add(this.playerGroup);

    this.disposables.push(
      skinMat,
      shirtMat,
      pantsMat,
      packMat,
      faceTex,
      faceMat,
      legGeo,
      torsoGeo,
      packGeo,
      armGeo,
      headGeo,
      shadowTex,
      shadowGeo,
      shadowMat
    );
  }

  private createZoneBuildingMesh(
    style: BuildingStyle,
    accentHex: string
  ): THREE.Group {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.7,
      metalness: 0.05,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.35,
      metalness: 0.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.15,
      metalness: 0.6,
    });

    // Plinth foundation
    const plinthGeo = new THREE.BoxGeometry(5.2, 0.4, 5.2);
    const plinth = new THREE.Mesh(plinthGeo, darkMat);
    plinth.position.y = 0.2;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    group.add(plinth);

    // Main blocky hall
    const bodyGeo = new THREE.BoxGeometry(4.2, 2.8, 3.8);
    const body = new THREE.Mesh(bodyGeo, baseMat);
    body.position.y = 1.8;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Door & window trim
    const doorGeo = new THREE.BoxGeometry(1.1, 1.6, 0.2);
    const door = new THREE.Mesh(doorGeo, accentMat);
    door.position.set(0, 1.2, 1.92);
    group.add(door);

    const winGeo = new THREE.BoxGeometry(0.85, 0.85, 0.2);
    const winL = new THREE.Mesh(winGeo, glassMat);
    winL.position.set(-1.3, 2.0, 1.92);
    const winR = new THREE.Mesh(winGeo, glassMat);
    winR.position.set(1.3, 2.0, 1.92);
    group.add(winL, winR);

    // Style-specific roof & architectural motif
    const roofGeo = new THREE.BoxGeometry(4.6, 0.5, 4.2);
    const roof = new THREE.Mesh(roofGeo, accentMat);
    roof.position.y = 3.45;
    roof.castShadow = true;
    group.add(roof);

    if (style === 'gear-tower' || style === 'logic-gate') {
      const spireGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
      const spire = new THREE.Mesh(spireGeo, accentMat);
      spire.position.y = 4.4;
      spire.rotation.y = Math.PI / 4;
      spire.castShadow = true;
      group.add(spire);
      this.disposables.push(spireGeo);
    } else if (style === 'data-lab' || style === 'ai-dome') {
      const domeGeo = new THREE.CylinderGeometry(1.4, 1.8, 1.2, 8);
      const dome = new THREE.Mesh(domeGeo, glassMat);
      dome.position.y = 4.3;
      group.add(dome);
      this.disposables.push(domeGeo);
    } else if (style === 'cyber-fortress' || style === 'arena-colosseum') {
      // Castle battlements
      const turretGeo = new THREE.BoxGeometry(0.9, 1.2, 0.9);
      const offsets = [
        [-1.8, -1.6],
        [1.8, -1.6],
        [-1.8, 1.6],
        [1.8, 1.6],
      ];
      offsets.forEach(([ox, oz]) => {
        const t = new THREE.Mesh(turretGeo, darkMat);
        t.position.set(ox, 4.2, oz);
        t.castShadow = true;
        group.add(t);
      });
      this.disposables.push(turretGeo);
    } else {
      // Antenna / signal mast
      const mastGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.8, 8);
      const mast = new THREE.Mesh(mastGeo, darkMat);
      mast.position.y = 4.6;
      group.add(mast);
      this.disposables.push(mastGeo);
    }

    this.disposables.push(
      baseMat,
      accentMat,
      darkMat,
      glassMat,
      plinthGeo,
      bodyGeo,
      doorGeo,
      winGeo,
      roofGeo
    );

    return group;
  }

  private createBlockyNPC(shirtHex: string): THREE.Group {
    const npc = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({
      color: '#fed7aa',
      roughness: 0.75,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: shirtHex,
      roughness: 0.55,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.75,
    });
    const faceTex = createBlockyFaceTexture('#fed7aa', '#0f172a');
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.7,
    });

    const legGeo = new THREE.BoxGeometry(0.28, 0.65, 0.3);
    const lLeg = new THREE.Mesh(legGeo, pantsMat);
    lLeg.position.set(-0.17, 0.325, 0);
    const rLeg = new THREE.Mesh(legGeo, pantsMat);
    rLeg.position.set(0.17, 0.325, 0);

    const torsoGeo = new THREE.BoxGeometry(0.68, 0.72, 0.38);
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 1.01;
    torso.castShadow = true;

    const headGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const head = new THREE.Mesh(headGeo, [
      skinMat,
      skinMat,
      skinMat,
      skinMat,
      faceMat,
      skinMat,
    ]);
    head.position.y = 1.7;
    head.castShadow = true;

    npc.add(lLeg, rLeg, torso, head);
    this.disposables.push(
      skinMat,
      shirtMat,
      pantsMat,
      faceTex,
      faceMat,
      legGeo,
      torsoGeo,
      headGeo
    );
    return npc;
  }

  private buildZones() {
    // Stepping-stone pathways from center to the 3 primary populated zones
    const stoneGeo = new THREE.BoxGeometry(1.1, 0.08, 1.1);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.8,
    });
    this.disposables.push(stoneGeo, stoneMat);

    this.zones.forEach((zone) => {
      const zoneGroup = new THREE.Group();
      zoneGroup.position.set(zone.position.x, 0, zone.position.z);

      // Face toward center plaza
      const lookAngle = Math.atan2(-zone.position.x, -zone.position.z);
      zoneGroup.rotation.y = lookAngle;

      const building = this.createZoneBuildingMesh(
        zone.buildingStyle,
        zone.accentHex
      );
      building.traverse((obj) => {
        obj.userData.zoneId = zone.id;
      });
      zoneGroup.add(building);

      // Signboard above entrance
      const signTex = createSignTexture(
        zone.number,
        zone.name,
        zone.grade,
        zone.accentHex,
        zone.isPopulated
      );
      signTex.anisotropy = Math.min(
        4,
        this.renderer.capabilities.getMaxAnisotropy()
      );
      const signGeo = new THREE.PlaneGeometry(4.4, 1.38);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(0, 3.9, 2.15);
      signMesh.userData.zoneId = zone.id;
      zoneGroup.add(signMesh);

      // NPC standing in front-right of building
      const npcGroup = this.createBlockyNPC(zone.npc.avatarColor);
      npcGroup.position.set(1.85, 0, 3.15);
      npcGroup.traverse((obj) => {
        obj.userData.zoneId = zone.id;
      });
      zoneGroup.add(npcGroup);

      // Floating beacon crystal above NPC
      const crystalGeo = new THREE.OctahedronGeometry(0.32, 0);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: zone.accentHex,
        emissive: zone.accentHex,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.5,
      });
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.set(1.85, 2.7, 3.15);
      crystal.userData.zoneId = zone.id;
      zoneGroup.add(crystal);

      // Interaction ground ring around NPC/entrance
      const ringGeo = new THREE.RingGeometry(1.1, 1.4, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: zone.accentHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(0.8, 0.04, 3.3);
      zoneGroup.add(ringMesh);

      // Stepping stones for populated zones
      if (zone.isPopulated) {
        for (let step = 1; step <= 5; step++) {
          const t = step / 6;
          const stone = new THREE.Mesh(stoneGeo, stoneMat);
          stone.position.set(
            zone.position.x * t,
            0.03,
            zone.position.z * t
          );
          stone.receiveShadow = true;
          this.scene.add(stone);
        }
      }

      this.scene.add(zoneGroup);
      this.clickableTargets.push(building, npcGroup, signMesh, crystal);
      this.zoneAnchors.push({
        zone,
        group: zoneGroup,
        npcGroup,
        crystal,
        ringMesh,
        buildingRadius: 3.1,
      });

      this.disposables.push(
        signTex,
        signGeo,
        signMat,
        crystalGeo,
        crystalMat,
        ringGeo,
        ringMat
      );
    });
  }

  public syncProgression(unlockedZones: string[], completedZones: string[]) {
    this.unlockedSet = new Set(unlockedZones);
    this.completedSet = new Set(completedZones);

    this.zoneAnchors.forEach((anchor) => {
      const isUnlocked = this.unlockedSet.has(anchor.zone.id);
      const isDone = this.completedSet.has(anchor.zone.id);
      const crystalMat = anchor.crystal.material as THREE.MeshStandardMaterial;
      const ringMat = anchor.ringMesh.material as THREE.MeshBasicMaterial;

      if (isDone) {
        crystalMat.color.set('#facc15');
        crystalMat.emissive.set('#eab308');
        ringMat.color.set('#22c55e');
        ringMat.opacity = 0.75;
      } else if (isUnlocked) {
        crystalMat.color.set(anchor.zone.accentHex);
        crystalMat.emissive.set(anchor.zone.accentHex);
        ringMat.color.set(anchor.zone.accentHex);
        ringMat.opacity = 0.65;
      } else {
        crystalMat.color.set('#94a3b8');
        crystalMat.emissive.set('#475569');
        ringMat.color.set('#94a3b8');
        ringMat.opacity = 0.25;
      }
    });
  }

  public setJoystickVector(x: number, y: number) {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  public triggerJump() {
    if (this.isGrounded) {
      this.playerVelocityY = 7.2;
      this.isGrounded = false;
      this.callbacks.onJumpTriggered?.();
    }
  }

  public teleportToZone(zoneId: string) {
    const anchor = this.zoneAnchors.find((a) => a.zone.id === zoneId);
    if (!anchor) return;
    // Place player nicely in front of the building entrance
    const angle = anchor.group.rotation.y;
    const dist = 5.6;
    this.playerGroup.position.set(
      anchor.zone.position.x + Math.sin(angle) * dist,
      0,
      anchor.zone.position.z + Math.cos(angle) * dist
    );
    this.playerGroup.rotation.y = angle;
    this.cameraYaw = angle;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    // Ignore movement keys if typing in an input
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    this.keys[e.code] = true;
    if (e.code === 'Space') {
      this.triggerJump();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.isDraggingCamera = true;
    this.lastPointerX = e.clientX;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    this.cameraYaw -= dx * 0.006;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDraggingCamera) return;
    this.isDraggingCamera = false;

    // Detect clean click/tap (not drag) to pick 3D building/NPC
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist < 8) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableTargets, true);
      if (hits.length > 0) {
        const zoneId = hits[0].object.userData.zoneId as string | undefined;
        if (zoneId) {
          this.callbacks.onSelectZoneIn3D(zoneId);
        }
      }
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private updatePlayer(dt: number, elapsed: number) {
    // Combine keyboard + virtual joystick
    let inputX = this.joystickVec.x;
    let inputZ = this.joystickVec.y;

    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;

    const len = Math.hypot(inputX, inputZ);
    if (len > 1) {
      inputX /= len;
      inputZ /= len;
    }

    const speed = 9.2;
    const isMoving = len > 0.08;

    if (isMoving) {
      // Transform input relative to camera yaw
      const sinY = Math.sin(this.cameraYaw);
      const cosY = Math.cos(this.cameraYaw);
      const worldX = inputX * cosY + inputZ * sinY;
      const worldZ = -inputX * sinY + inputZ * cosY;

      _moveDir.set(worldX, 0, worldZ).normalize();
      const nextX = this.playerGroup.position.x + _moveDir.x * speed * dt;
      const nextZ = this.playerGroup.position.z + _moveDir.z * speed * dt;

      // Keep inside grassy island boundary (radius 34.5)
      const radialDist = Math.hypot(nextX, nextZ);
      let clampedX = nextX;
      let clampedZ = nextZ;
      if (radialDist > 34.5) {
        clampedX = (nextX / radialDist) * 34.5;
        clampedZ = (nextZ / radialDist) * 34.5;
      }

      // Soft collision push-out against building cores
      for (const anchor of this.zoneAnchors) {
        const dx = clampedX - anchor.zone.position.x;
        const dz = clampedZ - anchor.zone.position.z;
        const d = Math.hypot(dx, dz);
        if (d < anchor.buildingRadius && d > 0.001) {
          clampedX =
            anchor.zone.position.x + (dx / d) * anchor.buildingRadius;
          clampedZ =
            anchor.zone.position.z + (dz / d) * anchor.buildingRadius;
        }
      }

      this.playerGroup.position.x = clampedX;
      this.playerGroup.position.z = clampedZ;

      // Smoothly rotate character toward movement direction (-Z is face forward)
      const targetYaw = Math.atan2(-_moveDir.x, -_moveDir.z);
      let diff = targetYaw - this.playerGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerGroup.rotation.y += diff * (1 - Math.exp(-12 * dt));

      // Limb swing
      this.walkPhase += dt * 11;
      const swing = Math.sin(this.walkPhase) * 0.65;
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.8;
      this.rightArmPivot.rotation.x = swing * 0.8;
    } else {
      // Settle limbs smoothly back to idle
      const settle = Math.exp(-10 * dt);
      this.leftLegPivot.rotation.x *= settle;
      this.rightLegPivot.rotation.x *= settle;
      this.leftArmPivot.rotation.x *= settle;
      this.rightArmPivot.rotation.x *= settle;
    }

    // Vertical jump physics
    if (!this.isGrounded || this.playerGroup.position.y > 0) {
      this.playerVelocityY -= 20 * dt;
      this.playerGroup.position.y += this.playerVelocityY * dt;
      if (this.playerGroup.position.y <= 0) {
        this.playerGroup.position.y = 0;
        this.playerVelocityY = 0;
        this.isGrounded = true;
      }
    }

    // Animate NPCs, beacon crystals, and clouds
    for (let i = 0; i < this.zoneAnchors.length; i++) {
      const a = this.zoneAnchors[i];
      a.crystal.rotation.y = elapsed * 1.8 + i;
      a.crystal.position.y = 2.65 + Math.sin(elapsed * 2.5 + i) * 0.16;
      a.npcGroup.position.y = Math.max(0, Math.sin(elapsed * 3 + i) * 0.05);
    }

    for (let i = 0; i < this.floatingClouds.length; i++) {
      const c = this.floatingClouds[i];
      c.position.x += dt * 0.35;
      if (c.position.x > 46) c.position.x = -46;
    }

    // Proximity check to nearest Zone entrance
    let nearestId: string | null = null;
    let nearestDist = 6.2;
    for (const a of this.zoneAnchors) {
      const d = Math.hypot(
        this.playerGroup.position.x - a.zone.position.x,
        this.playerGroup.position.z - a.zone.position.z
      );
      if (d < nearestDist) {
        nearestDist = d;
        nearestId = a.zone.id;
      }
    }
    if (nearestId !== this.lastNearZoneId) {
      this.lastNearZoneId = nearestId;
      this.callbacks.onNearZoneChange(nearestId);
    }
  }

  private updateCamera(dt: number) {
    const camDist = 9.5;
    const camHeight = 5.4;
    const targetX =
      this.playerGroup.position.x + Math.sin(this.cameraYaw) * camDist;
    const targetZ =
      this.playerGroup.position.z + Math.cos(this.cameraYaw) * camDist;
    const targetY = this.playerGroup.position.y + camHeight;

    _camTargetPos.set(targetX, targetY, targetZ);
    const alpha = 1 - Math.exp(-8 * dt);
    this.camera.position.lerp(_camTargetPos, alpha);

    _camLookTarget.set(
      this.playerGroup.position.x,
      this.playerGroup.position.y + 1.5,
      this.playerGroup.position.z
    );
    this.camera.lookAt(_camLookTarget);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this.updatePlayer(dt, elapsed);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
