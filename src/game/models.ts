import * as THREE from 'three';
import { getCharacterDef, getShoesDef, getSkateboardDef } from './catalog';
import { ProceduralTextures } from './textures';
import { CharacterId, CityTheme, NATURAL_PALETTE, ObstacleKind } from './types';

export interface RunnerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  skateboardGroup: THREE.Group;
  shieldRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

export function buildCharacterRig(
  characterId: CharacterId,
  boardId: string,
  shoesId: string,
  contactShadowTex: THREE.CanvasTexture,
): RunnerRig {
  const def = getCharacterDef(characterId);
  const boardDef = getSkateboardDef(boardId);
  const shoesDef = getShoesDef(shoesId);
  const p = def.palette;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.62, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: p.jacket, roughness: 0.72, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: p.shirt, roughness: 0.85, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: p.pants, roughness: 0.8, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.78, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: p.accent, roughness: 0.42, metalness: 0.18 });
  const shoeUpperMat = new THREE.MeshStandardMaterial({ color: shoesDef.upperColor, roughness: 0.55, metalness: 0.05 });
  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: shoesDef.soleColor, roughness: 0.82, metalness: 0.02 });
  const shoeStripeMat = new THREE.MeshStandardMaterial({ color: shoesDef.stripeColor, roughness: 0.4, metalness: 0.1 });

  // Torso group pivoted near hips (y = 0.82)
  const torso = new THREE.Group();
  torso.position.y = 0.82;
  bodyPivot.add(torso);

  // Jacket main shell
  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.3), jacketMat);
  torsoMesh.position.y = 0.28;
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Shirt chest panel (seen from front)
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.05), shirtMat);
  shirtFront.position.set(0, 0.29, -0.14);
  torso.add(shirtFront);

  // Accent collar / waist trim
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.32), accentMat);
  belt.position.y = 0.03;
  torso.add(belt);

  // Compact travel backpack (visible from behind chase camera!)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.17), new THREE.MeshStandardMaterial({
    color: p.accent,
    roughness: 0.78,
    metalness: 0.06,
  }));
  pack.position.set(0, 0.31, 0.22);
  pack.castShadow = true;
  torso.add(pack);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.19), new THREE.MeshStandardMaterial({
    color: '#5c4938',
    roughness: 0.68,
  }));
  packFlap.position.set(0, 0.48, 0.22);
  torso.add(packFlap);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 10), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 0.22;
  head.scale.set(0.95, 1.04, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.set(0, 0.24, 0.01);
  headGroup.add(hair);

  if (p.cap) {
    const capMat = new THREE.MeshStandardMaterial({ color: p.cap, roughness: 0.68 });
    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.228, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
    capCrown.position.y = 0.25;
    headGroup.add(capCrown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.2), capMat);
    brim.position.set(0, 0.29, -0.19);
    headGroup.add(brim);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 0.49, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 6, 8), jacketMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    hand.position.y = -0.37;
    arm.add(hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs + Detailed Skateboard Shoes
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0.8, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.44, 6, 8), pantsMat);
    legMesh.position.y = -0.28;
    legMesh.castShadow = true;
    leg.add(legMesh);

    const shoe = new THREE.Group();
    shoe.position.set(0, -0.66, -0.05);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.31), shoeUpperMat);
    upper.position.y = 0.04;
    upper.castShadow = true;
    shoe.add(upper);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.33), shoeSoleMat);
    sole.position.y = -0.03;
    shoe.add(sole);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.04, 0.12), shoeStripeMat);
    stripe.position.set(0, 0.035, 0);
    shoe.add(stripe);
    leg.add(shoe);

    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Composite Skateboard Group (shown when double-tap active!)
  const skateboardGroup = new THREE.Group();
  skateboardGroup.position.set(0, 0.09, 0);
  skateboardGroup.visible = false;

  const deckMat = new THREE.MeshStandardMaterial({ color: boardDef.deckColor, roughness: 0.48, metalness: 0.08 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#4f463c', roughness: 0.92, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: boardDef.trimColor, roughness: 0.4, metalness: 0.18 });
  const metalTruckMat = new THREE.MeshStandardMaterial({ color: '#9aa4a8', roughness: 0.25, metalness: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: boardDef.wheelColor, roughness: 0.35, metalness: 0.12 });

  const deckMain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 1.32), deckMat);
  deckMain.castShadow = true;
  skateboardGroup.add(deckMain);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 1.24), gripMat);
  grip.position.y = 0.026;
  skateboardGroup.add(grip);

  const stripeCenter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 1.28), trimMat);
  stripeCenter.position.y = -0.024;
  skateboardGroup.add(stripeCenter);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.22), deckMat);
  nose.position.set(0, 0.05, -0.74);
  nose.rotation.x = 0.45;
  skateboardGroup.add(nose);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.22), deckMat);
  tail.position.set(0, 0.05, 0.74);
  tail.rotation.x = -0.45;
  skateboardGroup.add(tail);

  for (const tz of [-0.42, 0.42]) {
    const truck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.06), metalTruckMat);
    truck.position.set(0, -0.045, tz);
    skateboardGroup.add(truck);
    for (const wx of [-0.21, 0.21]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 12), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, -0.06, tz);
      skateboardGroup.add(wheel);
    }
  }
  root.add(skateboardGroup);

  // Subtle sunlit amber shield ring around runner when Skateboard extra heart is active
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.04, 8, 32),
    new THREE.MeshStandardMaterial({
      color: '#f2c14e',
      emissive: '#d99b26',
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.45,
      transparent: true,
      opacity: 0.78,
    }),
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.92;
  shieldRing.visible = false;
  root.add(shieldRing);

  // Contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 20),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skateboardGroup,
    shieldRing,
    contactShadow,
  };
}

export function buildTrainMesh(cityTheme: CityTheme, variant: number, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const isFuture = cityTheme === 'future';
  const length = 11.2;

  const modernColors = ['#c85a3f', '#367291', '#4a7f52'];
  const futureColors = ['#ece8df', '#e3efe9', '#e8efe4'];
  const accentColors = isFuture ? ['#2c8a86', '#3d7d9c', '#d99b26'] : ['#f2e8d4', '#e8b42c', '#f2e8d4'];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isFuture ? futureColors[variant % 3] : modernColors[variant % 3],
    roughness: isFuture ? 0.28 : 0.45,
    metalness: isFuture ? 0.24 : 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColors[variant % 3],
    roughness: 0.35,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#6caecc',
    roughness: 0.12,
    metalness: 0.55,
  });
  const bogieMat = new THREE.MeshStandardMaterial({
    color: '#5a5147',
    roughness: 0.8,
    metalness: 0.25,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isFuture ? '#cbd9d4' : '#cfc6b8',
    roughness: 0.58,
    metalness: 0.18,
  });

  // Lower chassis / bogie skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.52, length), bogieMat);
  skirt.position.y = 0.26;
  skirt.castShadow = true;
  group.add(skirt);

  // Main body hull
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.35, length - 0.1), bodyMat);
  body.position.y = 1.68;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, length - 0.4), roofMat);
  roof.position.y = 2.95;
  group.add(roof);

  // Stripe band along sides
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, length - 0.05), trimMat);
  stripe.position.y = 1.05;
  group.add(stripe);

  // Future aerodynamic sloped nose cone; Modern flat angled windshield frame
  const noseMat = isFuture ? bodyMat : roofMat;
  const nose = new THREE.Mesh(
    isFuture ? new THREE.ConeGeometry(1.12, 1.45, 4) : new THREE.BoxGeometry(2.22, 2.28, 0.24),
    noseMat,
  );
  if (isFuture) {
    nose.rotation.x = Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.scale.set(1.4, 1.0, 1.42);
    nose.position.set(0, 1.56, length / 2 + 0.55);
  } else {
    nose.position.set(0, 1.68, length / 2 + 0.04);
  }
  group.add(nose);

  // Front windshield facing player (+Z)
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.92, 0.12), glassMat);
  windshield.position.set(0, 2.02, length / 2 + (isFuture ? 0.34 : 0.15));
  if (isFuture) windshield.rotation.x = -0.35;
  group.add(windshield);

  // Side windows
  for (let i = -2; i <= 2; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 1.45), glassMat);
    win.position.set(0, 1.98, i * 2.0);
    group.add(win);
  }

  // Dual warm amber headlights (clear incoming telegraph!)
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fff6d1',
    emissive: '#f0b93b',
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  for (const hx of [-0.66, 0.66]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12), headMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(hx, 0.95, length / 2 + (isFuture ? 0.5 : 0.16));
    group.add(lamp);
  }

  // Subtle top solar/AC units
  for (const z of [-2.8, 0, 2.8]) {
    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.22, 1.85),
      new THREE.MeshStandardMaterial({
        color: isFuture ? '#3a7a85' : '#b8b0a1',
        roughness: isFuture ? 0.22 : 0.7,
        metalness: isFuture ? 0.48 : 0.12,
      }),
    );
    pod.position.set(0, 3.16, z);
    group.add(pod);
  }

  // Ground contact shadow
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, length + 1.2),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  group.add(sh);

  return group;
}

export function buildObstacleMesh(
  kind: ObstacleKind,
  cityTheme: CityTheme,
  variant: number,
  textures: ProceduralTextures,
): THREE.Group {
  if (kind === 'train_static' || kind === 'train_incoming') {
    return buildTrainMesh(cityTheme, variant, textures);
  }

  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: cityTheme === 'future' ? '#c9d4d0' : '#6f543b',
    roughness: cityTheme === 'future' ? 0.35 : 0.78,
    metalness: cityTheme === 'future' ? 0.38 : 0.08,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    map: textures.barrierStripes,
    roughness: 0.55,
    metalness: 0.05,
  });

  if (kind === 'low_barrier') {
    for (const px of [-0.88, 0.88]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.5), postMat);
      foot.position.set(px, 0.05, 0);
      group.add(foot);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 0.14), postMat);
      post.position.set(px, 0.56, 0);
      post.castShadow = true;
      group.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.44, 0.16), stripeMat);
    board.position.set(0, 0.86, 0);
    board.castShadow = true;
    group.add(board);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.12), postMat);
    rail.position.set(0, 0.36, 0);
    group.add(rail);
  } else if (kind === 'overhead_sign') {
    for (const px of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.18), postMat);
      leg.position.set(px, 1.35, 0);
      leg.castShadow = true;
      group.add(leg);
    }
    const signPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.92, 0.24),
      new THREE.MeshStandardMaterial({
        color: cityTheme === 'future' ? '#2f8282' : '#326d8a',
        roughness: 0.4,
        metalness: 0.15,
      }),
    );
    signPanel.position.set(0, 1.98, 0);
    signPanel.castShadow = true;
    group.add(signPanel);

    const bottomTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.28), stripeMat);
    bottomTrim.position.set(0, 1.46, 0);
    group.add(bottomTrim);

    const topTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.32, 0.12, 0.28),
      new THREE.MeshStandardMaterial({ color: '#e8b42c', roughness: 0.4, metalness: 0.2 }),
    );
    topTrim.position.set(0, 2.48, 0);
    group.add(topTrim);
  }

  return group;
}

export function buildTreeGroup(variant: number): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#755438', roughness: 0.92, metalness: 0.02 });
  const leafColors = ['#356e38', '#428341', '#54964c', '#2e5f32'];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[variant % leafColors.length],
    roughness: 0.85,
    metalness: 0.02,
  });
  const leafLightMat = new THREE.MeshStandardMaterial({
    color: '#62a64e',
    roughness: 0.8,
    metalness: 0.02,
  });

  const trunkH = 2.0 + (variant % 3) * 0.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, trunkH, 7), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  tree.add(trunk);

  const canopyA = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat);
  canopyA.position.set(0, trunkH + 0.85, 0);
  canopyA.scale.set(1.05, 0.92, 1.05);
  canopyA.castShadow = true;
  tree.add(canopyA);

  const canopyB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), leafLightMat);
  canopyB.position.set(0.55, trunkH + 1.25, 0.3);
  tree.add(canopyB);

  const canopyC = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMat);
  canopyC.position.set(-0.52, trunkH + 1.0, -0.35);
  tree.add(canopyC);

  return tree;
}

export function buildBuildingGroup(
  cityTheme: CityTheme,
  variant: number,
  textures: ProceduralTextures,
): THREE.Group {
  const group = new THREE.Group();
  const isFuture = cityTheme === 'future';

  const w = 6.5 + (variant % 3) * 1.4;
  const d = 6.5 + ((variant + 1) % 3) * 1.2;
  const h = isFuture ? 18 + (variant % 4) * 5.5 : 11 + (variant % 4) * 3.8;

  const facadeTex = isFuture
    ? textures.futureFacadeEco
    : variant % 2 === 0
      ? textures.modernFacadeWarm
      : textures.modernFacadeStone;

  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    color: 0xffffff,
    roughness: isFuture ? 0.42 : 0.72,
    metalness: isFuture ? 0.2 : 0.05,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  base.position.y = h / 2;
  base.receiveShadow = true;
  group.add(base);

  // Roofline architectural silhouette
  const capColor = isFuture ? '#e8e4da' : '#b8a894';
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.45, 0.65, d + 0.45),
    new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.65 }),
  );
  cap.position.y = h + 0.32;
  group.add(cap);

  if (isFuture) {
    // Stepped eco-crown + green rooftop garden + warm timber pergola fin
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.62, 2.8, d * 0.62),
      new THREE.MeshStandardMaterial({ color: '#f2efe7', roughness: 0.35, metalness: 0.12 }),
    );
    crown.position.y = h + 1.9;
    group.add(crown);

    const roofGarden = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.85, 0.35, d * 0.85),
      new THREE.MeshStandardMaterial({ color: '#5fa056', roughness: 0.88 }),
    );
    roofGarden.position.y = h + 0.72;
    group.add(roofGarden);

    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, h * 0.85, d + 0.6),
      new THREE.MeshStandardMaterial({ color: '#ba8c5e', roughness: 0.6 }),
    );
    fin.position.set(w / 2 + 0.12, h * 0.45, 0);
    group.add(fin);
  } else {
    // Modern pitched trim or rooftop water tower / skylight box
    const penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.48, 1.8, d * 0.48),
      new THREE.MeshStandardMaterial({ color: '#9c8c78', roughness: 0.78 }),
    );
    penthouse.position.y = h + 1.25;
    group.add(penthouse);
  }

  return group;
}

export function buildPickupMesh(kind: 'coin' | 'magnet' | 'board_charge'): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'coin') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f0bd36',
      emissive: '#c48312',
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.72,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#d9981e',
      roughness: 0.32,
      metalness: 0.62,
    });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.11, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    group.add(rim);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), innerMat);
    core.rotation.x = Math.PI / 2;
    group.add(core);
  } else if (kind === 'magnet') {
    const redMat = new THREE.MeshStandardMaterial({ color: '#c85a3f', roughness: 0.35, metalness: 0.25 });
    const tipMat = new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.22, metalness: 0.85 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 10, 20, Math.PI), redMat);
    arc.rotation.z = Math.PI;
    group.add(arc);
    for (const sx of [-0.36, 0.36]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), tipMat);
      tip.position.set(sx, 0.12, 0);
      group.add(tip);
    }
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.03, 6, 20),
      new THREE.MeshStandardMaterial({ color: '#f0bd36', emissive: '#d99b26', emissiveIntensity: 0.35 }),
    );
    group.add(halo);
  } else {
    // Skateboard Charge Token (mini floating emerald/maple deck medallion)
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.06, 0.92),
      new THREE.MeshStandardMaterial({ color: '#c9975b', roughness: 0.42, metalness: 0.1 }),
    );
    deck.rotation.x = 0.5;
    deck.rotation.z = 0.25;
    group.add(deck);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.08, 0.22),
      new THREE.MeshStandardMaterial({ color: '#3b968e', roughness: 0.35 }),
    );
    stripe.rotation.x = 0.5;
    stripe.rotation.z = 0.25;
    group.add(stripe);
  }
  return group;
}
