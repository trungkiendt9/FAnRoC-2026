import * as THREE from 'three';
import { DroneRole, TeamColor } from '../types/fanroc';
import {
  createArenaFloorTexture,
  createContactShadowTexture,
  createGoalSignTexture,
  createRoleBadgeTexture,
} from './materials';

export const ARENA_HALF_X = 16; // Length: -16 (Red) to +16 (Blue), total 32m
export const ARENA_HALF_Z = 8.5; // Width: -8.5 to +8.5, total 17m
export const ARENA_HEIGHT = 7.5; // Ceiling height: 7.5m
export const DRONE_RADIUS = 0.45;
export const GOAL_RADIUS = 1.35;
export const GOAL_CENTER_Y = 3.1;
export const RED_GOAL_X = -13.2; // Inside Red Zone (defended by Red, attacked by Blue)
export const BLUE_GOAL_X = 13.2; // Inside Blue Zone (defended by Blue, attacked by Red)

export interface DroneVisualRig {
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  propellers: THREE.Mesh[];
  statusBeaconMat: THREE.MeshStandardMaterial;
  equatorMat: THREE.MeshStandardMaterial;
  strikerHalo?: THREE.Mesh;
  contactShadow: THREE.Mesh;
  roleSprite: THREE.Sprite;
}

export function createDroneSoccerActor(
  team: TeamColor,
  role: DroneRole,
  isPlayer: boolean,
  shadowTex: THREE.Texture
): DroneVisualRig {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const teamHex = team === 'red' ? 0xef4444 : 0x3b82f6;
  const teamCss = team === 'red' ? '#ef4444' : '#3b82f6';
  const cageColor = isPlayer ? 0x1e293b : 0x0f172a;

  // 1. Geodesic Protective Outer Cage (Primary silhouette)
  const cageGeo = new THREE.IcosahedronGeometry(DRONE_RADIUS, 1);
  const cageWire = new THREE.WireframeGeometry(cageGeo);
  const cageLines = new THREE.LineSegments(
    cageWire,
    new THREE.LineBasicMaterial({ color: cageColor, transparent: true, opacity: 0.92 })
  );
  bodyTiltGroup.add(cageLines);

  // Structural geodesic ring ribs for solid 3D thickness
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.35,
  });
  const meridianA = new THREE.Mesh(new THREE.TorusGeometry(DRONE_RADIUS, 0.022, 8, 32), ribMat);
  meridianA.castShadow = true;
  bodyTiltGroup.add(meridianA);

  const meridianB = new THREE.Mesh(new THREE.TorusGeometry(DRONE_RADIUS, 0.022, 8, 32), ribMat);
  meridianB.rotation.y = Math.PI / 2;
  meridianB.castShadow = true;
  bodyTiltGroup.add(meridianB);

  // 2. Team Equator LED Bumper Ring (Secondary read)
  const equatorMat = new THREE.MeshStandardMaterial({
    color: teamHex,
    emissive: teamHex,
    emissiveIntensity: isPlayer ? 0.9 : 0.65,
    roughness: 0.25,
    metalness: 0.2,
  });
  const equatorRing = new THREE.Mesh(
    new THREE.TorusGeometry(DRONE_RADIUS * 1.01, 0.032, 10, 36),
    equatorMat
  );
  equatorRing.rotation.x = Math.PI / 2;
  equatorRing.castShadow = true;
  bodyTiltGroup.add(equatorRing);

  // 3. Central Carbon Chassis & Battery Pod
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x0b1120,
    roughness: 0.72,
    metalness: 0.25,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.28), chassisMat);
  chassis.castShadow = true;
  bodyTiltGroup.add(chassis);

  const batteryMat = new THREE.MeshStandardMaterial({
    color: teamHex,
    roughness: 0.35,
    metalness: 0.5,
  });
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.18), batteryMat);
  battery.position.y = -0.07;
  bodyTiltGroup.add(battery);

  // 4. Four Motor Arms + Brushed Metal Motor Bells + Spinning Propellers
  const motorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });
  const propMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? 0xfacc15 : 0x94a3b8,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity: 0.85,
  });
  const blurDiscMat = new THREE.MeshBasicMaterial({
    color: teamHex,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const propellers: THREE.Mesh[] = [];
  const armAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  const armDist = 0.23;

  armAngles.forEach((ang) => {
    const ax = Math.cos(ang) * armDist;
    const az = Math.sin(ang) * armDist;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, armDist * 1.15), chassisMat);
    arm.position.set(ax * 0.5, 0, az * 0.5);
    arm.rotation.y = -ang;
    bodyTiltGroup.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.05, 12), motorMat);
    motor.position.set(ax, 0.025, az);
    bodyTiltGroup.add(motor);

    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.008, 0.026), propMat);
    prop.position.set(ax, 0.056, az);
    bodyTiltGroup.add(prop);
    propellers.push(prop);

    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), blurDiscMat);
    blurDisc.rotation.x = -Math.PI / 2;
    blurDisc.position.set(ax, 0.055, az);
    bodyTiltGroup.add(blurDisc);
  });

  // 5. Front Nose Direction Bar (+Z local forward) so pilot knows heading
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.1,
  });
  const noseBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.05), noseMat);
  noseBar.position.set(0, 0.02, -DRONE_RADIUS * 0.92);
  bodyTiltGroup.add(noseBar);

  // 6. Rear Offside/Status Beacon
  const statusBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), statusBeaconMat);
  beacon.position.set(0, 0.12, DRONE_RADIUS * 0.88);
  bodyTiltGroup.add(beacon);

  // 7. Striker Crown Halo (Điều 3: Striker được nền tảng gắn nhãn trên drone)
  let strikerHalo: THREE.Mesh | undefined;
  if (role === 'striker') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.4,
    });
    strikerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 28), haloMat);
    strikerHalo.rotation.x = Math.PI / 2;
    strikerHalo.position.y = DRONE_RADIUS + 0.12;
    bodyTiltGroup.add(strikerHalo);
  }

  // 8. Role Floating Sprite Badge
  const badgeLabel = isPlayer
    ? `BẠN (${role.toUpperCase()})`
    : role === 'striker'
      ? 'STRIKER'
      : role === 'keeper'
        ? 'KEEPER'
        : 'SWEEPER';
  const badgeTex = createRoleBadgeTexture(badgeLabel, isPlayer ? '#facc15' : teamCss);
  const spriteMat = new THREE.SpriteMaterial({
    map: badgeTex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const roleSprite = new THREE.Sprite(spriteMat);
  roleSprite.position.set(0, DRONE_RADIUS + 0.44, 0);
  roleSprite.scale.set(1.15, 0.43, 1);
  root.add(roleSprite);

  // 9. Ground Contact Shadow Disc (dynamically projected onto y = 0.02 in update loop)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;

  return {
    root,
    bodyTiltGroup,
    propellers,
    statusBeaconMat,
    equatorMat,
    strikerHalo,
    contactShadow,
    roleSprite,
  };
}

export function createGoalStructure(team: TeamColor): THREE.Group {
  // Note: Red Goal sits at x = RED_GOAL_X (-13.2). Its FRONT face points +X (towards center court).
  // Blue Goal sits at x = BLUE_GOAL_X (+13.2). Its FRONT face points -X (towards center court).
  const group = new THREE.Group();
  const teamColor = team === 'red' ? 0xef4444 : 0x3b82f6;
  const teamCss = team === 'red' ? '#ef4444' : '#3b82f6';
  const frontDirSign = team === 'red' ? 1 : -1;

  // 1. Overhead Suspension & Floor Anchor Pillars
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.85,
  });
  const pillarLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, ARENA_HEIGHT, 12), metalMat);
  pillarLeft.position.set(0, ARENA_HEIGHT / 2, -GOAL_RADIUS - 0.35);
  pillarLeft.castShadow = true;
  group.add(pillarLeft);

  const pillarRight = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, ARENA_HEIGHT, 12), metalMat);
  pillarRight.position.set(0, ARENA_HEIGHT / 2, GOAL_RADIUS + 0.35);
  pillarRight.castShadow = true;
  group.add(pillarRight);

  // Horizontal mounting brackets
  const bracketL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.55), metalMat);
  bracketL.position.set(0, GOAL_CENTER_Y, -GOAL_RADIUS - 0.12);
  group.add(bracketL);

  const bracketR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.55), metalMat);
  bracketR.position.set(0, GOAL_CENTER_Y, GOAL_RADIUS + 0.12);
  group.add(bracketR);

  // 2. Main Cushioned Goal Ring (Torus rotated to face along X axis)
  const outerPadMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
    metalness: 0.2,
  });
  const goalRing = new THREE.Mesh(
    new THREE.TorusGeometry(GOAL_RADIUS, 0.16, 16, 48),
    outerPadMat
  );
  goalRing.position.set(0, GOAL_CENTER_Y, 0);
  goalRing.rotation.y = Math.PI / 2;
  goalRing.castShadow = true;
  group.add(goalRing);

  // 3. Luminous FRONT Entry Ring (Facing center court -> valid entry side per Hình 3)
  const frontLedMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.3,
  });
  const frontLedRing = new THREE.Mesh(
    new THREE.TorusGeometry(GOAL_RADIUS * 0.97, 0.055, 12, 48),
    frontLedMat
  );
  frontLedRing.position.set(frontDirSign * 0.15, GOAL_CENTER_Y, 0);
  frontLedRing.rotation.y = Math.PI / 2;
  group.add(frontLedRing);

  // 4. Rear Indicator Ring (Dark amber/slate ring on BACK side so players avoid entering from behind)
  const backRingMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.7,
    metalness: 0.3,
  });
  const backRing = new THREE.Mesh(
    new THREE.TorusGeometry(GOAL_RADIUS * 0.97, 0.045, 10, 36),
    backRingMat
  );
  backRing.position.set(-frontDirSign * 0.15, GOAL_CENTER_Y, 0);
  backRing.rotation.y = Math.PI / 2;
  group.add(backRing);

  // Translucent goal plane disc (subtle shimmer inside the ring)
  const planeMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(GOAL_RADIUS - 0.1, 32), planeMat);
  innerDisc.position.set(0, GOAL_CENTER_Y, 0);
  innerDisc.rotation.y = Math.PI / 2;
  group.add(innerDisc);

  // 5. Overhead Goal Label Sign
  const signTex = createGoalSignTexture(
    team === 'red' ? 'KHUNG THÀNH ĐỎ' : 'KHUNG THÀNH XANH',
    team === 'red' ? 'ĐỘI XANH GHI BÀN →' : '← ĐỘI ĐỎ GHI BÀN',
    teamCss
  );
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.8),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  signMesh.position.set(0, GOAL_CENTER_Y + GOAL_RADIUS + 0.75, 0);
  signMesh.rotation.y = frontDirSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  group.add(signMesh);

  return group;
}

export interface ArenaEnvironmentRefs {
  group: THREE.Group;
  centerLineAlertMat: THREE.MeshBasicMaterial;
}

export function createArenaEnvironment(maxAnisotropy: number): ArenaEnvironmentRefs {
  const group = new THREE.Group();

  // 1. Extended Gymnasium Floor (surrounding the competition court)
  const hallFloorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.85,
    metalness: 0.08,
  });
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), hallFloorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.y = -0.02;
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // 2. Official Competition Pitch Floor
  const floorTex = createArenaFloorTexture(maxAnisotropy);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.68,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF_X * 2, ARENA_HALF_Z * 2),
    pitchMat
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0;
  pitch.receiveShadow = true;
  group.add(pitch);

  // 3. Luminous Center Offside Line Strip (lights up amber when offside is active)
  const centerLineAlertMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.35,
  });
  const centerStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, ARENA_HALF_Z * 2 - 0.8),
    centerLineAlertMat
  );
  centerStrip.rotation.x = -Math.PI / 2;
  centerStrip.position.y = 0.015;
  group.add(centerStrip);

  // 4. Perimeter Safety Netting Cage & Alloy Posts (Drone Soccer official arena net)
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.32,
    metalness: 0.82,
  });
  const postPositions: Array<[number, number]> = [
    [-ARENA_HALF_X, -ARENA_HALF_Z],
    [0, -ARENA_HALF_Z],
    [ARENA_HALF_X, -ARENA_HALF_Z],
    [-ARENA_HALF_X, ARENA_HALF_Z],
    [0, ARENA_HALF_Z],
    [ARENA_HALF_X, ARENA_HALF_Z],
    [-ARENA_HALF_X, 0],
    [ARENA_HALF_X, 0],
  ];

  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, ARENA_HEIGHT, 10),
      postMat
    );
    post.position.set(px, ARENA_HEIGHT / 2, pz);
    post.castShadow = true;
    group.add(post);
  });

  // Top perimeter truss frame
  const topBeamLongGeo = new THREE.BoxGeometry(ARENA_HALF_X * 2, 0.18, 0.18);
  [-ARENA_HALF_Z, ARENA_HALF_Z].forEach((zPos) => {
    const beam = new THREE.Mesh(topBeamLongGeo, postMat);
    beam.position.set(0, ARENA_HEIGHT, zPos);
    group.add(beam);
  });
  const topBeamShortGeo = new THREE.BoxGeometry(0.18, 0.18, ARENA_HALF_Z * 2);
  [-ARENA_HALF_X, ARENA_HALF_X].forEach((xPos) => {
    const beam = new THREE.Mesh(topBeamShortGeo, postMat);
    beam.position.set(xPos, ARENA_HEIGHT, 0);
    group.add(beam);
  });

  // Safety Net Wireframe Cage (subtle, translucent so camera never obscures action)
  const netMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.08,
  });
  const sideWallGeo = new THREE.PlaneGeometry(ARENA_HALF_X * 2, ARENA_HEIGHT, 32, 8);
  const backWall = new THREE.Mesh(sideWallGeo, netMat);
  backWall.position.set(0, ARENA_HEIGHT / 2, -ARENA_HALF_Z);
  group.add(backWall);

  const frontWall = new THREE.Mesh(sideWallGeo, netMat);
  frontWall.position.set(0, ARENA_HEIGHT / 2, ARENA_HALF_Z);
  group.add(frontWall);

  const endWallGeo = new THREE.PlaneGeometry(ARENA_HALF_Z * 2, ARENA_HEIGHT, 18, 8);
  const leftNet = new THREE.Mesh(endWallGeo, netMat);
  leftNet.rotation.y = Math.PI / 2;
  leftNet.position.set(-ARENA_HALF_X, ARENA_HEIGHT / 2, 0);
  group.add(leftNet);

  const rightNet = new THREE.Mesh(endWallGeo, netMat);
  rightNet.rotation.y = Math.PI / 2;
  rightNet.position.set(ARENA_HALF_X, ARENA_HEIGHT / 2, 0);
  group.add(rightNet);

  // 5. Red & Blue Goals
  const redGoal = createGoalStructure('red');
  redGoal.position.set(RED_GOAL_X, 0, 0);
  group.add(redGoal);

  const blueGoal = createGoalStructure('blue');
  blueGoal.position.set(BLUE_GOAL_X, 0, 0);
  group.add(blueGoal);

  // 6. Pilot Areas behind each end (Hình 1)
  const createPilotZone = (xCenter: number, colorHex: number) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.08, 9.5),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7, metalness: 0.15 })
    );
    pad.position.set(xCenter, 0.04, 0);
    pad.receiveShadow = true;
    group.add(pad);

    // Three pilot podium markers
    [-2.8, 0, 2.8].forEach((zOff) => {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, 1.1, 12),
        postMat
      );
      stand.position.set(xCenter, 0.55, zOff);
      stand.castShadow = true;
      group.add(stand);
    });
  };
  createPilotZone(-ARENA_HALF_X - 2.2, 0x991b1b);
  createPilotZone(ARENA_HALF_X + 2.2, 0x1e40af);

  // 7. Overhead Stadium Light Panels (emissive architectural accents)
  const lampPanelMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  [-8, 0, 8].forEach((lx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.1), lampPanelMat);
    lamp.position.set(lx, ARENA_HEIGHT + 2.2, 0);
    group.add(lamp);
  });

  return { group, centerLineAlertMat };
}
