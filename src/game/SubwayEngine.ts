import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { computeEffectiveStats } from './catalog';
import {
  activateSkateboard,
  advanceTutorialStep,
  checkObstacleCollision,
  computeCityPhase,
  computeRunSpeed,
  createInitialRunner,
  laneToWorldX,
  planInfinitySection,
  resolveCollision,
  stepPickupMagnet,
  stepRunnerPhysics,
} from './engineMath';
import {
  RunnerRig,
  buildBuildingGroup,
  buildCharacterRig,
  buildObstacleMesh,
  buildPickupMesh,
  buildTreeGroup,
} from './models';
import { ProceduralTextures, createProceduralTextures } from './textures';
import {
  CityTheme,
  GameMode,
  GamePhase,
  HudSnapshot,
  LANE_WIDTH,
  NATURAL_PALETTE,
  ObstacleEntity,
  ObstacleKind,
  PickupEntity,
  PlayerSave,
  RunOutcome,
  RunnerState,
  TUTORIAL_TARGET_DISTANCE,
} from './types';

interface ObstacleView {
  entity: ObstacleEntity;
  mesh: THREE.Group;
}

interface PickupView {
  entity: PickupEntity;
  mesh: THREE.Group;
}

interface ScenerySlot {
  group: THREE.Group;
  modernGroup: THREE.Group;
  futureGroup: THREE.Group;
  z: number;
  side: -1 | 1;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunFinished: (payload: {
    mode: GameMode;
    outcome: RunOutcome;
    distance: number;
    coinsRun: number;
    cityReached: CityTheme;
  }) => void;
  onBoardChargeUsed: () => void;
  onBoardChargeFound: () => void;
}

const PARTICLE_COUNT = 72;
const WORLD_TILE_LENGTH = 160;
const _tmpVec = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpColor = new THREE.Color();
const _modernFogColor = new THREE.Color(0xbce2f6);
const _futureFogColor = new THREE.Color(0xc5ebe6);
const _modernSkyTint = new THREE.Color(0x52a6de);
const _futureSkyTint = new THREE.Color(0x5fb6c7);
const _blendedColor = new THREE.Color();

export class SubwayEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private sound: SoundEngine;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;
  private save: PlayerSave;

  private phase: GamePhase = 'title';
  private mode: GameMode = 'infinity';
  private outcome: RunOutcome = 'none';
  private runner: RunnerState = createInitialRunner('infinity');
  private runnerRig: RunnerRig;

  private obstacles: ObstacleView[] = [];
  private pickups: PickupView[] = [];
  private scenerySlots: ScenerySlot[] = [];
  private skyMat: THREE.MeshBasicMaterial;
  private trackMat: THREE.MeshStandardMaterial;
  private grassMat: THREE.MeshStandardMaterial;
  private platformMat: THREE.MeshStandardMaterial;
  private laneGuideGroup: THREE.Group;
  private sunLight: THREE.DirectionalLight;

  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  private rngState = { seed: 20261220 };
  private nextEntityId = 1;
  private sectionIndex = 0;
  private nextSectionDist = 14;
  private tutorialSpawnStage = 0;
  private stepAccum = 0;
  private cameraTrauma = 0;
  private damageBanner = '';
  private damageBannerTimer = 0;
  private lastHudPush = 0;
  private runTimeTitle = 0;
  private isNewBestLive = false;
  private bestAtRunStart = 0;

  private frameId = 0;
  private lastFrameMs = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private lastTapTime = 0;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  // Optional direct DOM refs for 60Hz bar updates without React re-render
  private skateBarEl: HTMLElement | null = null;
  private magnetBarEl: HTMLElement | null = null;

  constructor(container: HTMLElement, initialSave: PlayerSave, callbacks: EngineCallbacks) {
    this.container = container;
    this.save = initialSave;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();
    this.sound.setMuted(initialSave.settings.muted);
    this.sound.setVolume(initialSave.settings.sfxVolume);

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _modernSkyTint.clone();
    this.scene.fog = new THREE.Fog(0xbce2f6, 56, 158);

    // Mandatory studio environment map for crisp metallic rails, coins, & glass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720),
      0.2,
      260,
    );
    this.camera.position.set(0, 4.9, 8.2);
    this.camera.lookAt(0, 1.8, -14);

    // Balanced daylight warm/cool 3-point rig (strictly natural sunlit tones)
    const hemi = new THREE.HemisphereLight(0x88c8f0, 0x997d5c, 0.58);
    hemi.position.set(0, 50, 0);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(NATURAL_PALETTE.sunLight, 1.9);
    this.sunLight.position.set(24, 24, 14);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.left = -18;
      this.sunLight.shadow.camera.right = 18;
      this.sunLight.shadow.camera.top = 24;
      this.sunLight.shadow.camera.bottom = -16;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 75;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight(0xaad9f5, 0.45);
    rimLight.position.set(-14, 10, -24);
    this.scene.add(rimLight);

    // Sky dome
    const skyGeo = new THREE.SphereGeometry(190, 24, 16);
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyDomeModern,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(skyDome);

    // Ground tracks, rails, platforms, embankments
    const trackGeo = new THREE.PlaneGeometry(LANE_WIDTH * 3 + 1.2, WORLD_TILE_LENGTH);
    this.trackMat = new THREE.MeshStandardMaterial({
      map: this.textures.trackBed,
      bumpMap: this.textures.trackBump,
      bumpScale: 0.06,
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.04,
    });
    const trackMesh = new THREE.Mesh(trackGeo, this.trackMat);
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, 0, -56);
    trackMesh.receiveShadow = true;
    this.scene.add(trackMesh);

    // Brushed steel rails (2 per lane)
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x899499,
      roughness: 0.28,
      metalness: 0.85,
    });
    for (const lane of [-1, 0, 1]) {
      const cx = laneToWorldX(lane);
      for (const offset of [-0.72, 0.72]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, WORLD_TILE_LENGTH), railMat);
        rail.position.set(cx + offset, 0.055, -56);
        this.scene.add(rail);
      }
    }

    // Subtle high-readability lane center guide lines (toggleable in Settings)
    this.laneGuideGroup = new THREE.Group();
    const guideMat = new THREE.MeshBasicMaterial({
      color: 0xf4e8c9,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    for (const divider of [-LANE_WIDTH * 0.5, LANE_WIDTH * 0.5]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.08, WORLD_TILE_LENGTH), guideMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(divider, 0.025, -56);
      this.laneGuideGroup.add(line);
    }
    this.laneGuideGroup.visible = initialSave.settings.laneGuides;
    this.scene.add(this.laneGuideGroup);

    // Raised concrete platforms on both sides with warm yellow safety edge
    this.platformMat = new THREE.MeshStandardMaterial({
      map: this.textures.platformSlab,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.04,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: NATURAL_PALETTE.platformEdge,
      roughness: 0.65,
      metalness: 0.08,
    });
    for (const side of [-1, 1] as const) {
      const platX = side * (LANE_WIDTH * 1.5 + 2.55);
      const plat = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.55, WORLD_TILE_LENGTH), this.platformMat);
      plat.position.set(platX, 0.275, -56);
      plat.receiveShadow = true;
      this.scene.add(plat);

      const safety = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.57, WORLD_TILE_LENGTH), edgeMat);
      safety.position.set(side * (LANE_WIDTH * 1.5 + 0.7), 0.285, -56);
      this.scene.add(safety);
    }

    // Lush green park embankments stretching into horizon fog
    this.grassMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassGround,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.02,
    });
    for (const side of [-1, 1] as const) {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, WORLD_TILE_LENGTH + 40), this.grassMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(side * 51, 0.01, -56);
      ground.receiveShadow = true;
      this.scene.add(ground);
    }

    // Pooled instanced particle ring buffer (Zero GC!)
    const pGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        color: new THREE.Color(0xf0bd36),
      });
      _tmpMat.makeTranslation(0, -50, 0);
      this.particleMesh.setMatrixAt(i, _tmpMat);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xf0bd36));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Build initial character rig
    this.runnerRig = buildCharacterRig(
      initialSave.selectedCharacter,
      initialSave.equippedBoard,
      initialSave.equippedShoes,
      this.textures.contactShadow,
    );
    this.scene.add(this.runnerRig.root);

    // Build looping dynamic city scenery slots (Modern + Future dual-swappable groups)
    this.initScenerySlots();

    // Pre-seed scenic coins & parked distant train on title screen for rich vista
    this.populateTitleShowcase();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Listeners
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('dblclick', this.handleDoubleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.pushHud(true);
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  public bindBarRefs(skateBar: HTMLElement | null, magnetBar: HTMLElement | null): void {
    this.skateBarEl = skateBar;
    this.magnetBarEl = magnetBar;
  }

  public updateSave(nextSave: PlayerSave): void {
    const needsRigRebuild =
      nextSave.selectedCharacter !== this.save.selectedCharacter ||
      nextSave.equippedBoard !== this.save.equippedBoard ||
      nextSave.equippedShoes !== this.save.equippedShoes;

    this.save = nextSave;
    this.sound.setMuted(nextSave.settings.muted);
    this.sound.setVolume(nextSave.settings.sfxVolume);
    this.laneGuideGroup.visible = nextSave.settings.laneGuides;

    if (needsRigRebuild) {
      const prevPos = this.runnerRig.root.position.clone();
      this.scene.remove(this.runnerRig.root);
      this.runnerRig = buildCharacterRig(
        nextSave.selectedCharacter,
        nextSave.equippedBoard,
        nextSave.equippedShoes,
        this.textures.contactShadow,
      );
      this.runnerRig.root.position.copy(prevPos);
      this.scene.add(this.runnerRig.root);
    }

    this.pushHud(true);
  }

  public startRun(mode: GameMode): void {
    this.clearDynamicEntities();
    this.mode = mode;
    this.phase = 'playing';
    this.outcome = 'none';
    this.runner = createInitialRunner(mode);
    this.bestAtRunStart = this.save.highDistance;
    this.isNewBestLive = false;
    this.sectionIndex = 0;
    this.nextSectionDist = 8;
    this.tutorialSpawnStage = 0;
    this.cameraTrauma = 0;
    this.damageBanner = '';
    this.damageBannerTimer = 0;
    this.rngState = { seed: (Date.now() & 0xffffff) || 42 };
    document.body.dataset.state = 'playing';

    if (mode === 'tutorial') {
      this.spawnTutorialRunway();
    } else {
      this.spawnNextInfinitySection();
      this.spawnNextInfinitySection();
    }

    this.updateCityAtmosphere(0);
    this.pushHud(true);
  }

  public returnToTitle(): void {
    this.clearDynamicEntities();
    this.phase = 'title';
    this.outcome = 'none';
    this.runner = createInitialRunner('infinity');
    this.runnerRig.skateboardGroup.visible = false;
    this.runnerRig.shieldRing.visible = false;
    this.runnerRig.root.position.set(0, 0, 0);
    this.populateTitleShowcase();
    this.updateCityAtmosphere(0);
    document.body.dataset.state = 'title';
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      document.body.dataset.state = 'paused';
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrameMs = performance.now();
      document.body.dataset.state = 'playing';
      this.pushHud(true);
    }
  }

  public triggerAction(action: 'left' | 'right' | 'jump' | 'slide' | 'skateboard'): void {
    if (this.phase !== 'playing') return;
    if (action === 'left') {
      if (this.runner.targetLane > -1) {
        this.runner.targetLane -= 1;
        this.sound.playLaneSwitch();
        if (this.mode === 'tutorial') advanceTutorialStep(this.runner, 'lane');
      }
    } else if (action === 'right') {
      if (this.runner.targetLane < 1) {
        this.runner.targetLane += 1;
        this.sound.playLaneSwitch();
        if (this.mode === 'tutorial') advanceTutorialStep(this.runner, 'lane');
      }
    } else if (action === 'jump') {
      this.runner.jumpBufferTimer = 0.14;
    } else if (action === 'slide') {
      this.runner.slideBufferTimer = 0.14;
    } else if (action === 'skateboard') {
      this.tryActivateSkateboard();
    }
  }

  private tryActivateSkateboard(): void {
    const stats = computeEffectiveStats(this.save);
    // In tutorial mode, always allow a practice skateboard activation
    const charges = this.mode === 'tutorial' ? Math.max(1, this.save.boardCharges) : this.save.boardCharges;
    const res = activateSkateboard(this.runner, stats.skateboardDuration, charges);
    if (res.activated) {
      this.sound.playSkateboardOn();
      this.spawnBurst(this.runner.x, this.runner.y + 0.35, 0, 14, 0xf2c14e);
      if (this.mode !== 'tutorial' && res.consumedCharge) {
        this.callbacks.onBoardChargeUsed();
      }
      if (this.mode === 'tutorial') {
        advanceTutorialStep(this.runner, 'skateboard');
      }
      this.showBanner('Skateboard Active · +1 Heart');
      this.pushHud(true);
    } else if (!this.runner.skateboardActive && charges <= 0) {
      this.showBanner('No Board Charges · Visit Shop');
      this.pushHud(true);
    }
  }

  private showBanner(text: string): void {
    this.damageBanner = text;
    this.damageBannerTimer = 1.6;
  }

  private initScenerySlots(): void {
    const countPerSide = 8;
    const spacing = 19;
    for (let i = 0; i < countPerSide; i++) {
      for (const side of [-1, 1] as const) {
        const group = new THREE.Group();
        const z = -i * spacing + 14;
        group.position.set(side * 12.2, 0, z);

        // Modern group: warm brick/sandstone mid-rise + green oak trees
        const modernGroup = new THREE.Group();
        const mBuilding = buildBuildingGroup('modern', i + (side === 1 ? 1 : 0), this.textures);
        mBuilding.position.set(side * 3.8, 0, 0);
        modernGroup.add(mBuilding);

        const mTreeA = buildTreeGroup(i);
        mTreeA.position.set(-side * 3.2, 0.52, -4.5);
        mTreeA.scale.setScalar(0.95 + (i % 3) * 0.12);
        modernGroup.add(mTreeA);

        const mTreeB = buildTreeGroup(i + 2);
        mTreeB.position.set(-side * 3.4, 0.52, 4.5);
        mTreeB.scale.setScalar(0.88 + ((i + 1) % 3) * 0.12);
        modernGroup.add(mTreeB);

        // Future group: sunlit eco-tower + terrace shrubs
        const futureGroup = new THREE.Group();
        const fBuilding = buildBuildingGroup('future', i + (side === 1 ? 2 : 0), this.textures);
        fBuilding.position.set(side * 4.0, 0, 0);
        futureGroup.add(fBuilding);

        const fTree = buildTreeGroup(i + 1);
        fTree.position.set(-side * 3.1, 0.52, 0);
        fTree.scale.setScalar(0.92);
        futureGroup.add(fTree);

        // Sleek timber/teal transit canopy lamp
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.14, 4.6, 8),
          new THREE.MeshStandardMaterial({ color: 0xced6d1, roughness: 0.3, metalness: 0.45 }),
        );
        pole.position.set(-side * 4.1, 2.8, -5.2);
        futureGroup.add(pole);
        const solarWing = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 0.1, 1.1),
          new THREE.MeshStandardMaterial({ color: 0x3b8f8c, roughness: 0.25, metalness: 0.4 }),
        );
        solarWing.position.set(-side * 3.5, 5.1, -5.2);
        solarWing.rotation.z = side * 0.22;
        futureGroup.add(solarWing);

        futureGroup.visible = false;
        group.add(modernGroup);
        group.add(futureGroup);
        this.scene.add(group);
        this.scenerySlots.push({ group, modernGroup, futureGroup, z, side });
      }
    }
  }

  private populateTitleShowcase(): void {
    // Rich living vista with welcoming coin arc + side parked sunlit train
    for (let i = 0; i < 6; i++) {
      this.spawnPickup('coin', 0, laneToWorldX(0), 0.95 + Math.sin(i * 0.6) * 0.35, -8 - i * 3.2);
    }
    this.spawnObstacle('train_static', -1, -24, 0, 'modern');
    this.spawnObstacle('train_static', 1, -46, 0, 'modern');
  }

  private spawnTutorialRunway(): void {
    // Friendly spaced lessons: coin guide -> jump barrier -> overhead slide sign -> coin meadow -> train preview
    for (let i = 0; i < 5; i++) {
      this.spawnPickup('coin', -1, laneToWorldX(-1), 0.9, -18 - i * 3.4);
      this.spawnPickup('coin', 1, laneToWorldX(1), 0.9, -36 - i * 3.4);
    }
    this.spawnObstacle('low_barrier', 0, -68, 0, 'modern');
    for (let i = 0; i < 5; i++) {
      const y = i === 2 ? 2.45 : i === 1 || i === 3 ? 1.8 : 0.95;
      this.spawnPickup('coin', 0, laneToWorldX(0), y, -62 - i * 3.0);
    }
    this.spawnObstacle('overhead_sign', 0, -104, 0, 'modern');
    for (let i = 0; i < 4; i++) {
      this.spawnPickup('coin', 0, laneToWorldX(0), 0.65, -99 - i * 3.2);
    }
    // Pure scenic coin ribbon
    for (let i = 0; i < 10; i++) {
      const lane = i < 5 ? 0 : 1;
      this.spawnPickup('coin', lane, laneToWorldX(lane), 0.95, -124 - i * 3.8);
    }
    // Skateboard bonus pickup + showcase incoming train on side lane
    this.spawnPickup('board_charge', 0, 0, 1.0, -168);
    this.spawnObstacle('train_incoming', -1, -210, 9.5, 'modern');
    this.spawnObstacle('train_static', 1, -238, 0, 'future');
    for (let i = 0; i < 6; i++) {
      this.spawnPickup('coin', 0, 0, 0.95, -215 - i * 4.2);
    }
  }

  private spawnNextInfinitySection(): void {
    const plan = planInfinitySection(this.sectionIndex, this.runner.distance + 60, this.rngState);
    const startZ = -Math.max(46, this.nextSectionDist - this.runner.distance);
    for (const o of plan.obstacles) {
      this.spawnObstacle(o.kind, o.lane, startZ - o.zOffset, o.speed, plan.cityTheme);
    }
    for (const p of plan.pickups) {
      this.spawnPickup(p.kind, p.lane, laneToWorldX(p.lane), p.y, startZ - p.zOffset);
    }
    this.sectionIndex += 1;
    this.nextSectionDist += plan.length;
  }

  private spawnObstacle(
    kind: ObstacleKind,
    lane: number,
    z: number,
    speed: number,
    cityTheme: CityTheme,
  ): void {
    const id = this.nextEntityId++;
    const variant = id % 3;
    const isTrain = kind === 'train_static' || kind === 'train_incoming';
    const entity: ObstacleEntity = {
      id,
      kind,
      lane,
      z,
      length: isTrain ? 11.2 : 0.95,
      speed,
      height: isTrain ? 3.1 : kind === 'overhead_sign' ? 1.25 : 1.15,
      bottomY: kind === 'overhead_sign' ? 1.25 : 0,
      hit: false,
      cleared: false,
      cityTheme,
      colorVariant: variant,
    };
    const mesh = buildObstacleMesh(kind, cityTheme, variant, this.textures);
    mesh.position.set(laneToWorldX(lane), 0, z);
    this.scene.add(mesh);
    this.obstacles.push({ entity, mesh });
  }

  private spawnPickup(
    kind: 'coin' | 'magnet' | 'board_charge',
    lane: number,
    x: number,
    y: number,
    z: number,
  ): void {
    const id = this.nextEntityId++;
    const entity: PickupEntity = {
      id,
      kind,
      lane,
      x,
      y,
      z,
      collected: false,
      phase: id * 0.45,
    };
    const mesh = buildPickupMesh(kind);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.pickups.push({ entity, mesh });
  }

  private clearDynamicEntities(): void {
    for (const o of this.obstacles) {
      this.scene.remove(o.mesh);
    }
    for (const p of this.pickups) {
      this.scene.remove(p.mesh);
    }
    this.obstacles = [];
    this.pickups = [];
  }

  private spawnBurst(x: number, y: number, z: number, count: number, hexColor: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_COUNT;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.8;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.0 + Math.random() * 4.5;
      p.vz = Math.sin(angle) * spd - 2;
      p.maxLife = 0.4 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.scale = 0.65 + Math.random() * 0.85;
      p.color.setHex(hexColor);
    }
  }

  private updateParticles(dt: number): void {
    let anyChange = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChange = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _tmpMat.makeTranslation(0, -50, 0);
        this.particleMesh.setMatrixAt(i, _tmpMat);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _tmpVec.set(p.x, p.y, p.z);
      _tmpScale.set(s, s, s);
      _tmpMat.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.particleMesh.setMatrixAt(i, _tmpMat);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyChange) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateCityAtmosphere(blend: number): void {
    if (this.scene.fog instanceof THREE.Fog) {
      _blendedColor.copy(_modernFogColor).lerp(_futureFogColor, blend);
      this.scene.fog.color.copy(_blendedColor);
    }
    if (this.scene.background instanceof THREE.Color) {
      _blendedColor.copy(_modernSkyTint).lerp(_futureSkyTint, blend);
      this.scene.background.copy(_blendedColor);
    }
    const targetTex = blend >= 0.5 ? this.textures.skyDomeFuture : this.textures.skyDomeModern;
    if (this.skyMat.map !== targetTex) {
      this.skyMat.map = targetTex;
      this.skyMat.needsUpdate = true;
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, 0.05);

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'playing') {
      this.updateGameplay(dt);
    }

    this.updateParticles(dt);
    this.updateDirectBars();
    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush > 110) {
      this.pushHud(false);
    }

    this.scheduleNextFrame();
  }

  private updateTitleScene(dt: number): void {
    this.runTimeTitle += dt;
    // Live World Camera Tour: gentle sunlit drift around standing hero runner
    const swayX = Math.sin(this.runTimeTitle * 0.42) * 2.2;
    const swayY = 4.1 + Math.sin(this.runTimeTitle * 0.28) * 0.3;
    this.camera.position.set(swayX, swayY, 7.6);
    this.camera.lookAt(0, 1.85, -16);

    // Subtle idle breathing & coin rotation
    this.runnerRig.torso.position.y = 0.82 + Math.sin(this.runTimeTitle * 2.4) * 0.025;
    this.runnerRig.leftArm.rotation.x = Math.sin(this.runTimeTitle * 2.1) * 0.09;
    this.runnerRig.rightArm.rotation.x = -Math.sin(this.runTimeTitle * 2.1) * 0.09;
    this.runnerRig.leftLeg.rotation.x = 0;
    this.runnerRig.rightLeg.rotation.x = 0;
    this.runnerRig.bodyPivot.rotation.set(0, Math.sin(this.runTimeTitle * 0.7) * 0.14, 0);

    for (const p of this.pickups) {
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.position.y = p.entity.y + Math.sin(this.runTimeTitle * 3 + p.entity.phase) * 0.12;
    }
  }

  private updateGameplay(dt: number): void {
    // Hitstop pauses simulation physics briefly while camera shake/particles continue
    if (this.runner.hitstopTimer > 0) {
      this.runner.hitstopTimer = Math.max(0, this.runner.hitstopTimer - dt);
      this.applyCamera(dt);
      return;
    }

    if (this.damageBannerTimer > 0) {
      this.damageBannerTimer -= dt;
      if (this.damageBannerTimer <= 0) {
        this.damageBanner = '';
        this.pushHud(true);
      }
    }

    const stats = computeEffectiveStats(this.save);
    this.runner.runTime += dt;
    this.runner.speed = this.mode === 'tutorial'
      ? Math.min(18.5, 13.5 + this.runner.distance * 0.015)
      : computeRunSpeed(this.runner.distance, this.runner.skateboardActive, stats.speedBonusPct);

    const prevDist = this.runner.distance;
    const travel = this.runner.speed * dt;
    this.runner.distance += travel;

    if (this.mode === 'infinity' && this.runner.distance > this.bestAtRunStart && this.bestAtRunStart > 0 && !this.isNewBestLive) {
      this.isNewBestLive = true;
      this.showBanner('New High Distance Record!');
    }

    // Dynamic seamless city transition
    const cityPhase = computeCityPhase(this.runner.distance);
    if (this.runner.cityTheme !== cityPhase.cityTheme) {
      this.runner.cityTheme = cityPhase.cityTheme;
      this.showBanner(
        cityPhase.cityTheme === 'future'
          ? 'Entering Future City'
          : 'Entering Modern City',
      );
      this.pushHud(true);
    }
    this.runner.cityBlend = cityPhase.cityBlend;
    this.updateCityAtmosphere(this.runner.cityBlend);

    // Runner physics (lane switch, jump, coyote, buffer, slide, timers)
    const phys = stepRunnerPhysics(this.runner, dt, stats.jumpMultiplier);
    if (phys.jumped) {
      this.sound.playJump();
      this.spawnBurst(this.runner.x, 0.15, 0, 5, 0xd8cbb6);
      if (this.mode === 'tutorial') advanceTutorialStep(this.runner, 'jump');
    }
    if (phys.landed) {
      this.sound.playLand();
      this.spawnBurst(this.runner.x, 0.12, 0, 6, 0xcab89e);
    }
    if (phys.slid) {
      this.sound.playSlide();
      if (this.mode === 'tutorial') advanceTutorialStep(this.runner, 'slide');
    }

    // Scroll textures seamlessly
    this.textures.trackBed.offset.y = (this.textures.trackBed.offset.y - travel * 0.135) % 1;
    this.textures.trackBump.offset.y = this.textures.trackBed.offset.y;
    this.textures.platformSlab.offset.y = (this.textures.platformSlab.offset.y - travel * 0.115) % 1;
    this.textures.grassGround.offset.y = (this.textures.grassGround.offset.y - travel * 0.145) % 1;

    // Recycle scenery slots & morph Modern -> Future gracefully off-horizon
    for (const slot of this.scenerySlots) {
      slot.z += travel;
      if (slot.z > 24) {
        slot.z -= 152;
        const showFuture = this.runner.cityTheme === 'future';
        slot.modernGroup.visible = !showFuture;
        slot.futureGroup.visible = showFuture;
      }
      slot.group.position.z = slot.z;
    }

    // Spawn ahead in Infinity Way
    if (this.mode === 'infinity' && this.runner.distance + 95 >= this.nextSectionDist) {
      this.spawnNextInfinitySection();
    }

    // Update obstacles & check collisions
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const view = this.obstacles[i];
      const o = view.entity;
      o.z += travel + o.speed * dt;
      view.mesh.position.z = o.z;

      if (checkObstacleCollision(this.runner, o)) {
        const res = resolveCollision(this.runner, o);
        if (res === 'shield_absorbed') {
          this.sound.playShieldBreak();
          this.cameraTrauma = 0.65;
          this.spawnBurst(this.runner.x, this.runner.y + 0.9, 0, 22, 0xf2c14e);
          this.showBanner('Skateboard Absorbed Hit');
          this.scene.remove(view.mesh);
          this.obstacles.splice(i, 1);
          this.pushHud(true);
          continue;
        } else if (res === 'heart_lost') {
          this.sound.playHit();
          this.cameraTrauma = 0.85;
          this.spawnBurst(this.runner.x, this.runner.y + 0.9, 0, 18, 0xc85a3f);
          this.showBanner('1 Heart Left — Watch Ahead!');
          this.pushHud(true);
        } else if (res === 'fatal_crash') {
          this.sound.playHit();
          this.cameraTrauma = 1.0;
          this.spawnBurst(this.runner.x, this.runner.y + 1.0, 0, 28, 0xc85a3f);
          this.finishRun('crash');
          return;
        }
      }

      if (o.z > 22) {
        this.scene.remove(view.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Update pickups & magnet attraction
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const view = this.pickups[i];
      const p = view.entity;
      p.z += travel;
      view.mesh.rotation.y += dt * 3.1;
      const collected = stepPickupMagnet(this.runner, p, dt, stats.magnetRadius);
      view.mesh.position.set(p.x, p.y + Math.sin(this.runner.runTime * 4 + p.phase) * 0.08, p.z);

      if (collected) {
        if (p.kind === 'coin') {
          this.runner.comboCount += 1;
          this.runner.comboTimer = 1.6;
          const mult = Math.max(1, Math.round(stats.coinMultiplier));
          this.runner.coinsRun += mult;
          this.sound.playCoin(this.runner.comboCount);
          this.spawnBurst(p.x, p.y, p.z, 6, 0xf2c14e);
          if (this.mode === 'tutorial') advanceTutorialStep(this.runner, 'coin');
        } else if (p.kind === 'magnet') {
          this.runner.magnetTimer = 9;
          this.runner.magnetMaxDuration = 9;
          this.sound.playPowerup();
          this.spawnBurst(p.x, p.y, p.z, 14, 0xc85a3f);
          this.showBanner('Coin Magnet Active');
          this.pushHud(true);
        } else if (p.kind === 'board_charge') {
          this.sound.playPowerup();
          this.spawnBurst(p.x, p.y, p.z, 14, 0x3b968e);
          this.callbacks.onBoardChargeFound();
          this.showBanner('+1 Skateboard Charge');
          this.pushHud(true);
        }
        this.scene.remove(view.mesh);
        this.pickups.splice(i, 1);
        continue;
      }

      if (p.z > 14) {
        this.scene.remove(view.mesh);
        this.pickups.splice(i, 1);
      }
    }

    // Check tutorial completion
    if (this.mode === 'tutorial') {
      advanceTutorialStep(this.runner, 'distance');
      if (this.runner.distance >= TUTORIAL_TARGET_DISTANCE && prevDist < TUTORIAL_TARGET_DISTANCE) {
        this.sound.playVictory();
        this.finishRun('tutorial_complete');
        return;
      }
    }

    // Animate runner rig (distance-synced gait!)
    this.animateRunnerRig(dt);
    this.applyCamera(dt);

    // Subtle footstep cadence when grounded & not sliding/boarding
    if (this.runner.grounded && !this.runner.sliding && !this.runner.skateboardActive) {
      this.stepAccum += travel;
      if (this.stepAccum > 3.6) {
        this.stepAccum = 0;
        this.sound.playStep();
      }
    }
  }

  private finishRun(outcome: RunOutcome): void {
    this.phase = 'gameover';
    this.outcome = outcome;
    document.body.dataset.state = 'gameover';
    const finalDist = Math.round(this.runner.distance);
    this.callbacks.onRunFinished({
      mode: this.mode,
      outcome,
      distance: finalDist,
      coinsRun: this.runner.coinsRun,
      cityReached: this.runner.cityTheme,
    });
    this.pushHud(true);
  }

  private animateRunnerRig(dt: number): void {
    const r = this.runner;
    const rig = this.runnerRig;

    rig.root.position.set(r.x, r.y, 0);
    // Keep contact shadow anchored to ground plane below runner
    rig.contactShadow.position.y = 0.03 - r.y;
    const shadowScale = Math.max(0.42, 1 - r.y * 0.16);
    rig.contactShadow.scale.setScalar(shadowScale);

    // Blink briefly during post-hit invulnerability
    const blinkHide = r.invulnTimer > 0 && Math.floor(r.invulnTimer * 14) % 2 === 0;
    rig.bodyPivot.visible = !blinkHide;

    // Skateboard & extra heart shield ring visibility
    rig.skateboardGroup.visible = r.skateboardActive;
    rig.shieldRing.visible = r.skateboardActive;
    if (r.skateboardActive) {
      rig.shieldRing.rotation.z += dt * 2.4;
      const pulse = 0.96 + Math.sin(r.runTime * 7) * 0.04;
      rig.shieldRing.scale.setScalar(pulse);
    }

    // Lean smoothly toward target lane
    const leanZ = THREE.MathUtils.clamp((r.x - laneToWorldX(r.targetLane)) * 0.18, -0.28, 0.28);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, leanZ, 12, dt);

    if (r.sliding) {
      rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, 0.56, 16, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.58, 14, dt);
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, -0.05, 16, dt);
    } else if (r.skateboardActive) {
      rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, 1.0, 14, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.08, 12, dt);
      rig.bodyPivot.position.y = 0.15;
      rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0.45, 10, dt);
      rig.leftLeg.rotation.x = 0.25;
      rig.rightLeg.rotation.x = -0.25;
      rig.leftArm.rotation.z = 0.4;
      rig.rightArm.rotation.z = -0.4;
      return;
    } else {
      rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, 1.0, 14, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, r.grounded ? 0.08 : -0.1, 10, dt);
      rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0, 12, dt);
      rig.bodyPivot.position.y = 0;
    }

    const stride = r.distance * 0.92;
    const swing = r.grounded ? Math.sin(stride) * 0.72 : 0.45;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.85;
    rig.rightArm.rotation.x = swing * 0.85;
    rig.leftArm.rotation.z = 0;
    rig.rightArm.rotation.z = 0;
    rig.torso.position.y = 0.82 + Math.abs(Math.cos(stride)) * (r.grounded ? 0.065 : 0.01);
  }

  private applyCamera(dt: number): void {
    const r = this.runner;
    const targetCamX = r.x * 0.56;
    const targetCamY = 4.65 + r.y * 0.42;
    const targetCamZ = r.skateboardActive ? 8.1 : 7.5;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 7, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6, dt);

    const shakeOn = this.save.settings.cameraShake;
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.2);
      if (shakeOn) {
        const amt = this.cameraTrauma * this.cameraTrauma * 0.48;
        this.camera.position.x += (Math.random() - 0.5) * amt;
        this.camera.position.y += (Math.random() - 0.5) * amt;
      }
    }

    // Dynamic subtle FOV speed widen
    const targetFov = 56 + ((r.speed - 18.5) / 18) * 7 + (r.skateboardActive ? 3.5 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(r.x * 0.42, 1.85 + r.y * 0.25, -14);
  }

  private updateDirectBars(): void {
    if (this.skateBarEl) {
      const ratio = this.runner.skateboardActive && this.runner.skateboardMaxDuration > 0
        ? Math.max(0, Math.min(1, this.runner.skateboardTimer / this.runner.skateboardMaxDuration))
        : 0;
      this.skateBarEl.style.transform = `scaleX(${ratio})`;
    }
    if (this.magnetBarEl) {
      const ratio = this.runner.magnetTimer > 0 && this.runner.magnetMaxDuration > 0
        ? Math.max(0, Math.min(1, this.runner.magnetTimer / this.runner.magnetMaxDuration))
        : 0;
      this.magnetBarEl.style.transform = `scaleX(${ratio})`;
    }
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100) return;
    this.lastHudPush = now;
    const dist = Math.round(this.runner.distance);
    this.callbacks.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      outcome: this.outcome,
      distance: dist,
      bestDistance: Math.max(this.save.highDistance, this.mode === 'infinity' ? dist : 0),
      isNewBest: this.isNewBestLive,
      coinsRun: this.runner.coinsRun,
      totalCoins: this.save.coins + (this.phase === 'playing' ? this.runner.coinsRun : 0),
      baseHearts: this.runner.baseHearts,
      maxBaseHearts: this.runner.maxBaseHearts,
      skateboardActive: this.runner.skateboardActive,
      skateboardRatio: this.runner.skateboardActive
        ? this.runner.skateboardTimer / Math.max(1, this.runner.skateboardMaxDuration)
        : 0,
      skateboardSec: this.runner.skateboardTimer,
      boardCharges: this.save.boardCharges,
      magnetActive: this.runner.magnetTimer > 0,
      magnetRatio: this.runner.magnetTimer / Math.max(1, this.runner.magnetMaxDuration),
      cityTheme: this.runner.cityTheme,
      speedKmh: Math.round(this.runner.speed * 2.4),
      comboCount: this.runner.comboCount,
      tutorialStep: this.runner.tutorialStep,
      tutorialProgress: this.runner.tutorialProgress,
      muted: this.save.settings.muted,
      selectedCharacter: this.save.selectedCharacter,
      damageBanner: this.damageBanner,
    });
  }

  private handleResize(): void {
    const w = this.container.clientWidth || 1280;
    const h = Math.max(1, this.container.clientHeight || 720);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const code = e.code;

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startRun('infinity');
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.sound.setMuted(!this.save.settings.muted);
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'ArrowLeft' || code === 'KeyA') {
      e.preventDefault();
      this.triggerAction('left');
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      e.preventDefault();
      this.triggerAction('right');
    } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
      e.preventDefault();
      this.triggerAction('jump');
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      this.triggerAction('slide');
    } else if (code === 'KeyE' || code === 'KeyB' || code === 'ShiftLeft' || code === 'ShiftRight') {
      e.preventDefault();
      this.triggerAction('skateboard');
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    this.touchActive = true;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;

    // Double-tap anywhere on screen activates Skateboard!
    const now = performance.now();
    if (now - this.lastTapTime < 310) {
      this.triggerAction('skateboard');
      this.lastTapTime = 0;
    } else {
      this.lastTapTime = now;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.touchActive || this.phase !== 'playing') return;
    this.touchActive = false;
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.triggerAction(dx > 0 ? 'right' : 'left');
    } else {
      this.triggerAction(dy > 0 ? 'slide' : 'jump');
    }
  };

  private handleDoubleClick = (): void => {
    if (this.phase === 'playing') {
      this.triggerAction('skateboard');
    }
  };

  private handleBlur = (): void => {
    this.touchActive = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden && this.phase === 'playing') {
      this.togglePause();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('dblclick', this.handleDoubleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.textures.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
