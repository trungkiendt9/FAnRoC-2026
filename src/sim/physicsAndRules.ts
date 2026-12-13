import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import {
  DroneRole,
  GamePhase,
  HudSnapshot,
  MatchConfig,
  RuleLogEntry,
  TeamColor,
} from '../types/fanroc';
import {
  ARENA_HALF_X,
  ARENA_HALF_Z,
  ARENA_HEIGHT,
  BLUE_GOAL_X,
  DRONE_RADIUS,
  GOAL_CENTER_Y,
  GOAL_RADIUS,
  RED_GOAL_X,
} from './models';

export interface DroneState {
  id: string;
  team: TeamColor;
  role: DroneRole;
  isPlayer: boolean;
  position: THREE.Vector3;
  prevPosition: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number; // radians; 0 = facing -Z, -PI/2 = facing +X, +PI/2 = facing -X
  tiltPitch: number;
  tiltRoll: number;
  propPhase: number;
  goalEntrySide: 'none' | 'front' | 'back';
  goalBlockTimer: number;
  hitFlashTimer: number;
  boostCooldown: number;
  aiPhaseOffset: number;
}

export interface ParticleBurst {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  color: number;
}

export interface InputState {
  up: boolean; // W
  down: boolean; // S
  yawLeft: boolean; // A
  yawRight: boolean; // D
  forward: boolean; // ArrowUp
  backward: boolean; // ArrowDown
  strafeLeft: boolean; // ArrowLeft
  strafeRight: boolean; // ArrowRight
  boost: boolean; // Space
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _desiredVel = new THREE.Vector3();
const _diff = new THREE.Vector3();
const _target = new THREE.Vector3();

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class DroneSoccerSimulation {
  public config: MatchConfig;
  public drones: DroneState[] = [];
  public particles: ParticleBurst[] = [];
  public phase: GamePhase = 'title';
  public countdownTimer = 3.0;
  public timeRemaining = 180;
  public currentSet = 1;
  public redScore = 0;
  public blueScore = 0;
  public redSetWins = 0;
  public blueSetWins = 0;
  public redOffside = false;
  public blueOffside = false;
  public redWarnings = 0;
  public blueWarnings = 0;
  public validGoalsByPlayer = 0;
  public invalidAttemptsByPlayer = 0;
  public cameraShake = 0;
  public hitstopTimer = 0;
  public gamepadConnected = false;
  public setHistory: Array<{ set: number; red: number; blue: number }> = [];
  public winner: 'red' | 'blue' | 'draw' | null = null;
  public winReason = '';
  public recentLogs: RuleLogEntry[] = [];
  public lastBanner: HudSnapshot['lastBanner'] = null;

  private lastCountdownInt = 4;
  private tickWarnAccum = 0;
  private logSeq = 0;
  private penaltyShootoutRound = 1;
  private penaltyTurn: TeamColor = 'red';
  private penaltyRedGoals = 0;
  private penaltyBlueGoals = 0;
  private phaseBeforePause: GamePhase = 'playing';

  constructor(initialConfig: MatchConfig) {
    this.config = { ...initialConfig };
    this.setupTitleDemo();
  }

  public pauseMatch(): void {
    if (
      this.phase === 'playing' ||
      this.phase === 'overtime' ||
      this.phase === 'penalty_shootout'
    ) {
      this.phaseBeforePause = this.phase;
      this.phase = 'paused';
    }
  }

  public resumeMatch(): void {
    if (this.phase === 'paused') {
      this.phase = this.phaseBeforePause;
    }
  }

  public setupTitleDemo(): void {
    this.phase = 'title';
    this.redScore = 0;
    this.blueScore = 0;
    this.redSetWins = 0;
    this.blueSetWins = 0;
    this.redOffside = false;
    this.blueOffside = false;
    this.redWarnings = 0;
    this.blueWarnings = 0;
    this.setHistory = [];
    this.recentLogs = [];
    this.lastBanner = null;
    this.winner = null;
    this.winReason = '';
    this.spawnDrones('match_3v3_single', 'striker', true);
  }

  public startMatch(config: MatchConfig): void {
    this.config = { ...config };
    this.currentSet = 1;
    this.redScore = 0;
    this.blueScore = 0;
    this.redSetWins = 0;
    this.blueSetWins = 0;
    this.redOffside = false;
    this.blueOffside = false;
    this.redWarnings = 0;
    this.blueWarnings = 0;
    this.validGoalsByPlayer = 0;
    this.invalidAttemptsByPlayer = 0;
    this.setHistory = [];
    this.recentLogs = [];
    this.winner = null;
    this.winReason = '';
    this.penaltyShootoutRound = 1;
    this.penaltyTurn = 'red';
    this.penaltyRedGoals = 0;
    this.penaltyBlueGoals = 0;

    this.timeRemaining =
      config.examMode === 'penalty_1v1' ? 15 : config.durationSeconds;

    this.spawnDrones(config.examMode, config.playerRole, false);
    this.phase = 'countdown';
    this.countdownTimer = 3.0;
    this.lastCountdownInt = 4;
    this.pushLog('info', undefined, 'Trọng tài bấm "Bắt đầu" — Chuẩn bị xuất phát!');
    this.setBanner('CHUẨN BỊ XUẤT PHÁT', 'Các drone vào vị trí theo quy định (Điều 21.3)', 'amber');
    soundEngine.startRotorHum();
  }

  public spawnDronesForNextSet(newPlayerRole?: DroneRole): void {
    if (newPlayerRole) {
      this.config.playerRole = newPlayerRole;
    }
    this.redScore = 0;
    this.blueScore = 0;
    this.redOffside = false;
    this.blueOffside = false;
    if (this.phase === 'overtime') {
      this.timeRemaining = 60;
    } else if (this.phase === 'penalty_shootout') {
      this.timeRemaining = 15;
    } else {
      this.timeRemaining = this.config.durationSeconds;
    }
    this.spawnDrones(
      this.phase === 'penalty_shootout' ? 'penalty_1v1' : this.config.examMode,
      this.config.playerRole,
      false
    );
    this.phase = 'countdown';
    this.countdownTimer = 3.0;
    this.lastCountdownInt = 4;
  }

  private spawnDrones(examMode: MatchConfig['examMode'], playerRole: DroneRole, allAi: boolean): void {
    this.drones = [];
    const makeDrone = (
      id: string,
      team: TeamColor,
      role: DroneRole,
      isPlayer: boolean,
      x: number,
      y: number,
      z: number
    ): DroneState => ({
      id,
      team,
      role,
      isPlayer,
      position: new THREE.Vector3(x, y, z),
      prevPosition: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(),
      yaw: team === 'red' ? -Math.PI / 2 : Math.PI / 2,
      tiltPitch: 0,
      tiltRoll: 0,
      propPhase: Math.random() * Math.PI * 2,
      goalEntrySide: 'none',
      goalBlockTimer: 0,
      hitFlashTimer: 0,
      boostCooldown: 0,
      aiPhaseOffset: Math.random() * Math.PI * 2,
    });

    if (examMode === 'screening_1v1') {
      // Điều 20: Thí sinh vị trí Striker đối đầu 1v1 với Bot NPC
      this.drones.push(makeDrone('red-striker', 'red', 'striker', !allAi, -4.5, 2.2, 0));
      this.drones.push(makeDrone('blue-npc', 'blue', 'keeper', false, 10.5, 3.0, 0));
    } else if (examMode === 'penalty_1v1') {
      // Điều 25: Striker 1v1 Keeper đối phương trong 15 giây
      const attackerTeam = this.phase === 'penalty_shootout' ? this.penaltyTurn : 'red';
      if (attackerTeam === 'red') {
        this.drones.push(makeDrone('red-striker', 'red', 'striker', !allAi, -3.5, 2.8, 0));
        this.drones.push(makeDrone('blue-keeper', 'blue', 'keeper', false, 11.4, 3.1, 0));
      } else {
        this.drones.push(makeDrone('blue-striker', 'blue', 'striker', false, 3.5, 2.8, 0));
        this.drones.push(makeDrone('red-keeper', 'red', 'keeper', !allAi, -11.4, 3.1, 0));
      }
    } else {
      // 3v3: Red (Striker, Keeper, Sweeper) vs Blue (Striker, Keeper, Sweeper) — Hình 1
      this.drones.push(
        makeDrone('red-striker', 'red', 'striker', !allAi && playerRole === 'striker', -3.6, 2.2, 0),
        makeDrone('red-sweeper', 'red', 'sweeper', !allAi && playerRole === 'sweeper', -8.0, 2.4, -3.2),
        makeDrone('red-keeper', 'red', 'keeper', !allAi && playerRole === 'keeper', -11.6, 3.1, 0),
        makeDrone('blue-striker', 'blue', 'striker', false, 3.6, 2.2, 0),
        makeDrone('blue-sweeper', 'blue', 'sweeper', false, 8.0, 2.4, 3.2),
        makeDrone('blue-keeper', 'blue', 'keeper', false, 11.6, 3.1, 0)
      );
    }
  }

  public getPlayerDrone(): DroneState | undefined {
    return this.drones.find((d) => d.isPlayer);
  }

  public resetPlayerOrientation(): void {
    const p = this.getPlayerDrone();
    if (p) {
      p.yaw = p.team === 'red' ? -Math.PI / 2 : Math.PI / 2;
    }
  }

  private pushLog(
    type: RuleLogEntry['type'],
    team: TeamColor | undefined,
    message: string
  ): void {
    this.logSeq += 1;
    this.recentLogs = [
      {
        id: `log-${this.logSeq}`,
        timeStr: formatClock(this.timeRemaining),
        type,
        team,
        message,
      },
      ...this.recentLogs.slice(0, 14),
    ];
  }

  private setBanner(
    text: string,
    subtext: string | undefined,
    tone: NonNullable<HudSnapshot['lastBanner']>['tone']
  ): void {
    this.lastBanner = {
      text,
      subtext,
      tone,
      timestamp: performance.now(),
    };
  }

  public step(rawDt: number, input: InputState, timeElapsed: number): void {
    const dt = Math.min(rawDt, 0.05);

    // Update particles regardless of hitstop
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.position.addScaledVector(p.velocity, dt);
      p.velocity.multiplyScalar(0.95);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);

    if (this.phase === 'paused' || this.phase === 'finished' || this.phase === 'halftime') {
      soundEngine.updateRotorHum(0, false);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Countdown handling
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const ceilVal = Math.ceil(this.countdownTimer);
      if (ceilVal !== this.lastCountdownInt && ceilVal >= 1 && ceilVal <= 3) {
        this.lastCountdownInt = ceilVal;
        soundEngine.playCountdownBeep(false);
      }
      // Spin propellers idle
      this.drones.forEach((d) => {
        d.propPhase += dt * 32;
      });
      if (this.countdownTimer <= 0) {
        this.phase =
          this.config.examMode === 'penalty_1v1' && this.setHistory.length > 0
            ? 'penalty_shootout'
            : this.setHistory.length >= 3 && this.redSetWins === this.blueSetWins
              ? 'overtime'
              : 'playing';
        soundEngine.playWhistle(false);
        this.setBanner('BẮT ĐẦU!', 'Thi đấu liên tục — Không dừng sau bàn thắng', 'emerald');
      }
      return;
    }

    // Read Gamepad API if connected
    const effectiveInput = this.mergeGamepadInput(input);

    // Match clock (only when playing, overtime, or penalty_shootout)
    if (this.phase === 'playing' || this.phase === 'overtime' || this.phase === 'penalty_shootout') {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.handlePeriodEnd();
        return;
      }
    }

    // Update each drone
    for (const drone of this.drones) {
      drone.prevPosition.copy(drone.position);
      drone.hitFlashTimer = Math.max(0, drone.hitFlashTimer - dt);
      drone.boostCooldown = Math.max(0, drone.boostCooldown - dt);

      if (drone.isPlayer && this.phase !== 'title') {
        this.updatePlayerDrone(drone, effectiveInput, dt);
      } else {
        this.updateAiDrone(drone, dt, timeElapsed);
      }

      // Arena bounds & goal rim collisions
      this.constrainToArenaAndGoals(drone);

      // Spin propellers scaled by speed
      const speed = drone.velocity.length();
      drone.propPhase += dt * (28 + speed * 3.5);
    }

    // Drone-to-drone collisions (Điều 23.1)
    this.resolveDroneCollisions();

    // Check Goal Scoring, Offside & Goal Blocking (Điều 22, 23.3)
    if (this.phase !== 'title') {
      this.checkGoalsAndOffside(dt);
    } else {
      // In title screen demo, still resolve offside so AI keeps flowing naturally
      this.checkDemoFlow();
    }

    // Update subtle rotor sound for player
    const player = this.getPlayerDrone();
    if (player && this.phase !== 'title') {
      soundEngine.updateRotorHum(player.velocity.length() / 12, true);
    } else {
      soundEngine.updateRotorHum(0, false);
    }
  }

  private mergeGamepadInput(kb: InputState): InputState {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      this.gamepadConnected = false;
      return kb;
    }
    const pads = navigator.getGamepads();
    const pad = pads ? Array.from(pads).find((p) => p && p.connected) : undefined;
    if (!pad) {
      this.gamepadConnected = false;
      return kb;
    }
    this.gamepadConnected = true;
    const dz = 0.18;
    const ax0 = pad.axes[0] ?? 0; // Yaw
    const ax1 = pad.axes[1] ?? 0; // Throttle (up = -1)
    const ax2 = pad.axes[2] ?? 0; // Strafe
    const ax3 = pad.axes[3] ?? 0; // Forward/Back (up = -1)

    return {
      up: kb.up || ax1 < -dz,
      down: kb.down || ax1 > dz,
      yawLeft: kb.yawLeft || ax0 < -dz,
      yawRight: kb.yawRight || ax0 > dz,
      forward: kb.forward || ax3 < -dz,
      backward: kb.backward || ax3 > dz,
      strafeLeft: kb.strafeLeft || ax2 < -dz,
      strafeRight: kb.strafeRight || ax2 > dz,
      boost: kb.boost || Boolean(pad.buttons[0]?.pressed || pad.buttons[5]?.pressed),
    };
  }

  private updatePlayerDrone(drone: DroneState, input: InputState, dt: number): void {
    const isAssisted = this.config.flightMode === 'assisted';
    const yawRate = isAssisted ? 2.4 : 2.85;
    const accel = isAssisted ? 26 : 21;
    const maxSpeed = isAssisted ? 11.2 : 14.0;
    const hDamp = isAssisted ? 4.4 : 1.75;
    const vDamp = isAssisted ? 5.5 : 2.1;

    // Yaw control (A/D)
    if (input.yawLeft) drone.yaw += yawRate * dt;
    if (input.yawRight) drone.yaw -= yawRate * dt;

    // Forward vector from yaw (-Z when yaw = 0)
    _fwd.set(-Math.sin(drone.yaw), 0, -Math.cos(drone.yaw));
    _right.set(Math.cos(drone.yaw), 0, -Math.sin(drone.yaw));

    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveX = (input.strafeRight ? 1 : 0) - (input.strafeLeft ? 1 : 0);
    const moveY = (input.up ? 1 : 0) - (input.down ? 1 : 0);

    _desiredVel.set(0, 0, 0);
    _desiredVel.addScaledVector(_fwd, moveZ);
    _desiredVel.addScaledVector(_right, moveX);
    if (_desiredVel.lengthSq() > 1) _desiredVel.normalize();

    let boostMult = 1.0;
    if (input.boost && drone.boostCooldown <= 0 && _desiredVel.lengthSq() > 0.05) {
      boostMult = 1.65;
      drone.boostCooldown = 1.25;
      this.spawnBurst(drone.position, 0xfacc15, 8);
    }

    // Apply horizontal acceleration & damping
    drone.velocity.x += _desiredVel.x * accel * boostMult * dt;
    drone.velocity.z += _desiredVel.z * accel * boostMult * dt;

    if (moveZ === 0 && moveX === 0) {
      const dampFactor = Math.exp(-hDamp * dt);
      drone.velocity.x *= dampFactor;
      drone.velocity.z *= dampFactor;
    } else {
      // Mild drag even while thrusting to cap top speed smoothly
      const drag = Math.exp(-1.4 * dt);
      drone.velocity.x *= drag;
      drone.velocity.z *= drag;
    }

    // Vertical thrust
    const vAccel = isAssisted ? 22 : 18;
    if (moveY !== 0) {
      drone.velocity.y += moveY * vAccel * dt;
    } else {
      if (isAssisted) {
        drone.velocity.y *= Math.exp(-vDamp * dt);
      } else {
        // Standard mode: subtle gravity drift when idle
        drone.velocity.y -= 1.35 * dt;
        drone.velocity.y *= Math.exp(-vDamp * dt);
      }
    }

    // Clamp total speed
    const spd = drone.velocity.length();
    if (spd > maxSpeed) {
      drone.velocity.multiplyScalar(maxSpeed / spd);
    }

    drone.position.addScaledVector(drone.velocity, dt);

    // Visual tilt feedback (pitch forward, roll sideways)
    const localFwdVel = drone.velocity.x * _fwd.x + drone.velocity.z * _fwd.z;
    const localRightVel = drone.velocity.x * _right.x + drone.velocity.z * _right.z;
    const targetPitch = THREE.MathUtils.clamp(-localFwdVel * 0.04, -0.38, 0.38);
    const targetRoll = THREE.MathUtils.clamp(-localRightVel * 0.04, -0.38, 0.38);
    drone.tiltPitch = THREE.MathUtils.damp(drone.tiltPitch, targetPitch, 10, dt);
    drone.tiltRoll = THREE.MathUtils.damp(drone.tiltRoll, targetRoll, 10, dt);
  }

  private updateAiDrone(drone: DroneState, dt: number, elapsed: number): void {
    const diff = this.config.botDifficulty; // 1..5
    const diffSpeed = 6.2 + diff * 1.15;
    const enemyGoalX = drone.team === 'red' ? BLUE_GOAL_X : RED_GOAL_X;
    const ownGoalX = drone.team === 'red' ? RED_GOAL_X : BLUE_GOAL_X;
    const ownSideSign = drone.team === 'red' ? -1 : 1;
    const teamOffside = drone.team === 'red' ? this.redOffside : this.blueOffside;

    const enemyStriker = this.drones.find(
      (d) => d.team !== drone.team && d.role === 'striker'
    );

    if (drone.role === 'keeper') {
      // Patrol in front of own goal ring without blocking inside for > 4s
      const frontOffset = drone.team === 'red' ? 1.55 : -1.55;
      const trackTarget = enemyStriker ? enemyStriker.position : _target.set(0, GOAL_CENTER_Y, 0);
      const bobZ = Math.sin(elapsed * (1.4 + diff * 0.35) + drone.aiPhaseOffset) * 1.15;
      const desiredZ = THREE.MathUtils.clamp(trackTarget.z * 0.45 + bobZ * 0.45, -1.35, 1.35);
      const desiredY = THREE.MathUtils.clamp(
        trackTarget.y * 0.55 + GOAL_CENTER_Y * 0.45 + Math.cos(elapsed * 2.1 + drone.aiPhaseOffset) * 0.35,
        1.7,
        4.4
      );

      // If team is offside and keeper wandered past center (unlikely), pull back
      const targetX = ownGoalX + frontOffset;
      _target.set(targetX, desiredY, desiredZ);
      this.steerAiTowards(drone, _target, diffSpeed * 0.85, dt);
    } else if (drone.role === 'sweeper') {
      if (teamOffside) {
        // Must cross back over center line into own half to clear offside!
        _target.set(ownSideSign * 3.5, 2.6, Math.sin(elapsed + drone.aiPhaseOffset) * 3.5);
        this.steerAiTowards(drone, _target, diffSpeed, dt);
      } else if (enemyStriker) {
        // Intercept enemy striker in midfield
        const interceptX = THREE.MathUtils.clamp(
          (enemyStriker.position.x + ownGoalX) * 0.45,
          -10.5,
          10.5
        );
        _target.set(interceptX, enemyStriker.position.y, enemyStriker.position.z);
        this.steerAiTowards(drone, _target, diffSpeed * 0.95, dt);
      }
    } else {
      // STRIKER AI
      if (teamOffside) {
        // Fly back across center line!
        _target.set(ownSideSign * 2.5, 2.8, Math.sin(elapsed * 2 + drone.aiPhaseOffset) * 2.2);
        this.steerAiTowards(drone, _target, diffSpeed * 1.05, dt);
      } else {
        // Approach front of opponent goal, then fly cleanly through front -> back
        const frontApproachX = enemyGoalX + ownSideSign * 3.0;
        const pastGoalX = enemyGoalX - ownSideSign * 1.6;
        const alignedWithRing =
          Math.abs(drone.position.y - GOAL_CENTER_Y) < 0.85 &&
          Math.abs(drone.position.z) < 0.85 &&
          (drone.team === 'red'
            ? drone.position.x > enemyGoalX - 3.6 && drone.position.x < enemyGoalX + 0.5
            : drone.position.x < enemyGoalX + 3.6 && drone.position.x > enemyGoalX - 0.5);

        if (alignedWithRing) {
          _target.set(pastGoalX, GOAL_CENTER_Y, 0);
          this.steerAiTowards(drone, _target, diffSpeed * 1.15, dt);
        } else {
          const weaveZ = Math.sin(elapsed * 1.6 + drone.aiPhaseOffset) * 0.9;
          _target.set(frontApproachX, GOAL_CENTER_Y + Math.cos(elapsed * 1.8) * 0.35, weaveZ);
          this.steerAiTowards(drone, _target, diffSpeed, dt);
        }
      }
    }
  }

  private steerAiTowards(
    drone: DroneState,
    target: THREE.Vector3,
    maxSpeed: number,
    dt: number
  ): void {
    _diff.subVectors(target, drone.position);
    const dist = _diff.length();
    if (dist > 0.01) {
      _diff.divideScalar(dist);
      const desiredSpeed = Math.min(maxSpeed, dist * 3.5);
      _desiredVel.copy(_diff).multiplyScalar(desiredSpeed);
      drone.velocity.lerp(_desiredVel, 1 - Math.exp(-4.5 * dt));

      // Face movement direction smoothly
      const targetYaw = Math.atan2(-_diff.x, -_diff.z);
      let angleDiff = targetYaw - drone.yaw;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      drone.yaw += angleDiff * Math.min(1, dt * 6);
    } else {
      drone.velocity.multiplyScalar(Math.exp(-5 * dt));
    }

    drone.position.addScaledVector(drone.velocity, dt);
    drone.tiltPitch = THREE.MathUtils.damp(
      drone.tiltPitch,
      THREE.MathUtils.clamp(-drone.velocity.length() * 0.025, -0.25, 0.25),
      8,
      dt
    );
    drone.tiltRoll = THREE.MathUtils.damp(drone.tiltRoll, 0, 8, dt);
  }

  private constrainToArenaAndGoals(drone: DroneState): void {
    const r = DRONE_RADIUS;
    // Arena floor/ceiling/wall bounce
    if (drone.position.y < r + 0.05) {
      drone.position.y = r + 0.05;
      if (drone.velocity.y < 0) drone.velocity.y *= -0.35;
    }
    if (drone.position.y > ARENA_HEIGHT - r) {
      drone.position.y = ARENA_HEIGHT - r;
      if (drone.velocity.y > 0) drone.velocity.y *= -0.35;
    }
    if (drone.position.x < -ARENA_HALF_X + r) {
      drone.position.x = -ARENA_HALF_X + r;
      if (drone.velocity.x < 0) drone.velocity.x *= -0.45;
    }
    if (drone.position.x > ARENA_HALF_X - r) {
      drone.position.x = ARENA_HALF_X - r;
      if (drone.velocity.x > 0) drone.velocity.x *= -0.45;
    }
    if (drone.position.z < -ARENA_HALF_Z + r) {
      drone.position.z = -ARENA_HALF_Z + r;
      if (drone.velocity.z < 0) drone.velocity.z *= -0.45;
    }
    if (drone.position.z > ARENA_HALF_Z - r) {
      drone.position.z = ARENA_HALF_Z - r;
      if (drone.velocity.z > 0) drone.velocity.z *= -0.45;
    }

    // Physical Goal Torus Rim Collision (Red Goal & Blue Goal)
    const goalXs = [RED_GOAL_X, BLUE_GOAL_X];
    const tubeRadius = 0.16 + DRONE_RADIUS * 0.65;
    for (const gx of goalXs) {
      const dx = drone.position.x - gx;
      if (Math.abs(dx) < tubeRadius + 0.35) {
        const dy = drone.position.y - GOAL_CENTER_Y;
        const dz = drone.position.z;
        const radialDist = Math.hypot(dy, dz);
        if (radialDist > 0.001) {
          // Closest point on the torus centerline circle
          const circleY = GOAL_CENTER_Y + (dy / radialDist) * GOAL_RADIUS;
          const circleZ = (dz / radialDist) * GOAL_RADIUS;
          const distToTube = Math.hypot(dx, drone.position.y - circleY, drone.position.z - circleZ);
          if (distToTube < tubeRadius && distToTube > 0.0001) {
            const nx = dx / distToTube;
            const ny = (drone.position.y - circleY) / distToTube;
            const nz = (drone.position.z - circleZ) / distToTube;
            const push = tubeRadius - distToTube;
            drone.position.x += nx * push;
            drone.position.y += ny * push;
            drone.position.z += nz * push;

            const vn = drone.velocity.x * nx + drone.velocity.y * ny + drone.velocity.z * nz;
            if (vn < 0) {
              drone.velocity.x -= 1.45 * vn * nx;
              drone.velocity.y -= 1.45 * vn * ny;
              drone.velocity.z -= 1.45 * vn * nz;
              if (drone.isPlayer && Math.abs(vn) > 2.2) {
                soundEngine.playCollision(Math.min(1, Math.abs(vn) / 10));
              }
            }
          }
        }
      }
    }
  }

  private resolveDroneCollisions(): void {
    const minDist = DRONE_RADIUS * 2;
    for (let i = 0; i < this.drones.length; i++) {
      for (let j = i + 1; j < this.drones.length; j++) {
        const a = this.drones[i];
        const b = this.drones[j];
        _diff.subVectors(b.position, a.position);
        const dist = _diff.length();
        if (dist < minDist && dist > 0.0001) {
          _diff.divideScalar(dist);
          const overlap = (minDist - dist) * 0.5;
          a.position.addScaledVector(_diff, -overlap);
          b.position.addScaledVector(_diff, overlap);

          const rvx = b.velocity.x - a.velocity.x;
          const rvy = b.velocity.y - a.velocity.y;
          const rvz = b.velocity.z - a.velocity.z;
          const relNormal = rvx * _diff.x + rvy * _diff.y + rvz * _diff.z;
          if (relNormal < 0) {
            const impulse = -0.88 * relNormal;
            a.velocity.addScaledVector(_diff, -impulse);
            b.velocity.addScaledVector(_diff, impulse);
            const impactMag = Math.abs(relNormal);
            if (impactMag > 2.2) {
              a.hitFlashTimer = 0.14;
              b.hitFlashTimer = 0.14;
              if (a.isPlayer || b.isPlayer) {
                soundEngine.playCollision(Math.min(1, impactMag / 11));
                this.cameraShake = Math.min(0.32, impactMag * 0.024);
                if (impactMag > 7.5) {
                  this.hitstopTimer = 0.032; // crisp 32ms heavy impact hitstop
                }
              }
              _target.addVectors(a.position, b.position).multiplyScalar(0.5);
              this.spawnBurst(_target, 0x38bdf8, 6);
            }
          }
        }
      }
    }
  }

  private checkGoalsAndOffside(dt: number): void {
    // 1. Check Offside Clearing (Điều 22.4: ALL team drones in opponent half must return over center line)
    if (this.redOffside) {
      const anyRedInBlueHalf = this.drones.some(
        (d) => d.team === 'red' && d.position.x > -0.15
      );
      if (!anyRedInBlueHalf) {
        this.redOffside = false;
        soundEngine.playOffsideCleared();
        this.pushLog('offside_clear', 'red', 'Đội Đỏ đã hóa giải Việt vị!');
        if (this.getPlayerDrone()?.team === 'red') {
          this.setBanner('ĐÃ HÓA GIẢI VIỆT VỊ!', 'Sẵn sàng tấn công ghi bàn tiếp!', 'emerald');
        }
      }
    }
    if (this.blueOffside) {
      const anyBlueInRedHalf = this.drones.some(
        (d) => d.team === 'blue' && d.position.x < 0.15
      );
      if (!anyBlueInRedHalf) {
        this.blueOffside = false;
        if (this.getPlayerDrone()?.team === 'blue') {
          soundEngine.playOffsideCleared();
          this.setBanner('ĐÃ HÓA GIẢI VIỆT VỊ!', 'Sẵn sàng tấn công ghi bàn tiếp!', 'emerald');
        }
        this.pushLog('offside_clear', 'blue', 'Đội Xanh đã hóa giải Việt vị!');
      }
    }

    // 2. Check Goal Ring Crossing & 5s Goal-Block Violations (Điều 22 & 23.3)
    let playerBlocking = false;
    for (const drone of this.drones) {
      const radialY = drone.position.y - GOAL_CENTER_Y;
      const radialZ = drone.position.z;
      const distToCenter = Math.hypot(radialY, radialZ);
      const insideOpening = distToCenter < GOAL_RADIUS - 0.12;

      // Check 5s Goal Block Violation (Điều 23.3)
      const nearRedGoal = Math.abs(drone.position.x - RED_GOAL_X) < 0.55 && insideOpening;
      const nearBlueGoal = Math.abs(drone.position.x - BLUE_GOAL_X) < 0.55 && insideOpening;
      if (nearRedGoal || nearBlueGoal) {
        drone.goalBlockTimer += dt;
        if (drone.isPlayer) {
          playerBlocking = true;
          this.tickWarnAccum += dt;
          if (this.tickWarnAccum >= 0.45 && drone.goalBlockTimer > 1.5) {
            this.tickWarnAccum = 0;
            soundEngine.playTickWarning();
          }
        }
        if (drone.goalBlockTimer >= 5.0) {
          drone.goalBlockTimer = 0;
          // Push slightly forward out of the ring
          drone.position.x += nearRedGoal ? 0.9 : -0.9;
          this.issueWarning(
            drone.team,
            `Lỗi nhẹ (Điều 23.3): Drone ${drone.team === 'red' ? 'Đỏ' : 'Xanh'} đứng chặn trong vòng khung thành quá 5 giây!`
          );
        }
      } else {
        drone.goalBlockTimer = Math.max(0, drone.goalBlockTimer - dt * 2.5);
      }

      // Check Blue Goal (+13.2): Red attacks from front (x < +13.2) to back (x > +13.2)
      this.evaluateGoalPlaneCrossing(drone, BLUE_GOAL_X, 1, 'red', insideOpening);
      // Check Red Goal (-13.2): Blue attacks from front (x > -13.2) to back (x < -13.2)
      this.evaluateGoalPlaneCrossing(drone, RED_GOAL_X, -1, 'blue', insideOpening);
    }

    if (!playerBlocking) {
      this.tickWarnAccum = 0;
    }
  }

  private evaluateGoalPlaneCrossing(
    drone: DroneState,
    goalX: number,
    frontToBackDir: 1 | -1,
    attackingTeam: TeamColor,
    insideOpening: boolean
  ): void {
    const prevRel = (drone.prevPosition.x - goalX) * frontToBackDir;
    const currRel = (drone.position.x - goalX) * frontToBackDir;

    if (!insideOpening) {
      if (Math.abs(currRel) > 0.45) {
        drone.goalEntrySide = 'none';
      }
      return;
    }

    // Track entry into front or back plane of the goal ring
    if (prevRel < -0.14 && currRel >= -0.14) {
      drone.goalEntrySide = 'front';
    } else if (prevRel > 0.14 && currRel <= 0.14) {
      drone.goalEntrySide = 'back';
    }

    // Completed crossing from Front -> Back (fully exiting rear edge at +0.16)
    if (prevRel < 0.16 && currRel >= 0.16) {
      if (drone.team !== attackingTeam) {
        // Own goal pass-through does not score
        drone.goalEntrySide = 'none';
        return;
      }

      // Verify Rule 22.2 conditions
      if (drone.role !== 'striker') {
        if (drone.isPlayer) this.invalidAttemptsByPlayer += 1;
        soundEngine.playInvalidOrWarning();
        this.pushLog('invalid_goal', drone.team, 'Không công nhận: Chỉ Striker mới được ghi bàn (Điều 8.1)!');
        this.setBanner('KHÔNG CÔNG NHẬN BÀN THẮNG', 'Chỉ vị trí Striker được phép ghi bàn (Điều 8.1)', 'amber');
        drone.goalEntrySide = 'none';
        return;
      }

      const isOffside = attackingTeam === 'red' ? this.redOffside : this.blueOffside;
      if (isOffside) {
        if (drone.isPlayer) this.invalidAttemptsByPlayer += 1;
        soundEngine.playInvalidOrWarning();
        this.pushLog('invalid_goal', drone.team, 'Không công nhận: Đội đang ở trạng thái Việt vị (Điều 22.3)!');
        this.setBanner('VIỆT VỊ — BÀN KHÔNG HỢP LỆ!', 'Bay qua vạch giữa sân về sân nhà để hóa giải!', 'amber');
        drone.goalEntrySide = 'none';
        return;
      }

      // Valid Goal!
      this.scoreValidGoal(attackingTeam, drone);
      drone.goalEntrySide = 'none';
    }

    // Entering Back -> Front (invalid reverse direction per Hình 3)
    if (prevRel > -0.16 && currRel <= -0.16 && drone.team === attackingTeam && drone.goalEntrySide === 'back') {
      if (drone.isPlayer) this.invalidAttemptsByPlayer += 1;
      soundEngine.playInvalidOrWarning();
      this.pushLog('invalid_goal', drone.team, 'Không công nhận: Striker bay vào từ mặt sau khung thành (Điều 22.2)!');
      this.setBanner('SAI HƯỚNG KHUNG THÀNH!', 'Phải bay từ MẶT TRƯỚC ra MẶT SAU (Hình 3)', 'amber');
      drone.goalEntrySide = 'none';
    }
  }

  private scoreValidGoal(scoringTeam: TeamColor, scorer: DroneState): void {
    if (scoringTeam === 'red') {
      this.redScore += 1;
      this.redOffside = true;
    } else {
      this.blueScore += 1;
      this.blueOffside = true;
    }

    if (scorer.isPlayer) {
      this.validGoalsByPlayer += 1;
    }

    const goalPos = _target.set(scoringTeam === 'red' ? BLUE_GOAL_X : RED_GOAL_X, GOAL_CENTER_Y, 0);
    this.spawnBurst(goalPos, scoringTeam === 'red' ? 0xef4444 : 0x3b82f6, 28);
    this.cameraShake = 0.36;
    this.hitstopTimer = 0.045;
    soundEngine.playGoal(scorer.team === 'red');

    if (this.config.examMode === 'screening_1v1' && scoringTeam === 'blue') {
      this.pushLog('goal', 'blue', 'Bot NPC ghi bàn (Không trừ điểm cá nhân — Điều 20.4)');
      this.setBanner('BOT NPC GHI BÀN', 'Điểm cá nhân của bạn không bị trừ (Điều 20.4)', 'blue');
    } else {
      const teamLabel = scoringTeam === 'red' ? 'ĐỘI ĐỎ' : 'ĐỘI XANH';
      this.pushLog('goal', scoringTeam, `${teamLabel} ghi bàn hợp lệ! (Chuyển trạng thái Việt vị)`);
      this.setBanner(
        `VÀOOO! ${teamLabel} GHI BÀN!`,
        'Việt vị kích hoạt — Bay về qua vạch giữa sân để hóa giải!',
        scoringTeam
      );
    }

    // Golden Goal in Overtime (Điều 18 & 24.3b)
    if (this.phase === 'overtime') {
      this.finishMatch(
        scoringTeam,
        `Thắng Hiệp phụ Bàn thắng vàng (Điều 24.3b) — ${scoringTeam === 'red' ? 'Đội Đỏ' : 'Đội Xanh'} ghi bàn trước!`
      );
    }
  }

  private issueWarning(team: TeamColor, msg: string): void {
    if (team === 'red') this.redWarnings += 1;
    else this.blueWarnings += 1;

    soundEngine.playInvalidOrWarning();
    this.pushLog('warning', team, msg);
    this.setBanner('CẢNH CÁO LỖI NHẸ!', msg, 'amber');

    const warnings = team === 'red' ? this.redWarnings : this.blueWarnings;
    if (this.config.examMode !== 'screening_1v1' && warnings % 2 === 0) {
      // Điều 25.3: 02 cảnh cáo = +1 bàn Penalty cho đối phương
      const opp: TeamColor = team === 'red' ? 'blue' : 'red';
      if (opp === 'red') this.redScore += 1;
      else this.blueScore += 1;
      this.pushLog(
        'penalty',
        opp,
        `Penalty phạt (Điều 25.3): ${team === 'red' ? 'Đội Đỏ' : 'Đội Xanh'} tích lũy 02 cảnh cáo → +1 bàn cho đối phương!`
      );
    }
  }

  private checkDemoFlow(): void {
    if (this.redOffside) {
      const anyRed = this.drones.some((d) => d.team === 'red' && d.position.x > -0.2);
      if (!anyRed) this.redOffside = false;
    }
    if (this.blueOffside) {
      const anyBlue = this.drones.some((d) => d.team === 'blue' && d.position.x < 0.2);
      if (!anyBlue) this.blueOffside = false;
    }
    for (const d of this.drones) {
      const inside = Math.hypot(d.position.y - GOAL_CENTER_Y, d.position.z) < GOAL_RADIUS - 0.15;
      if (d.role === 'striker' && inside) {
        if (d.team === 'red' && !this.redOffside && d.prevPosition.x < BLUE_GOAL_X + 0.15 && d.position.x >= BLUE_GOAL_X + 0.15) {
          this.redOffside = true;
          this.spawnBurst(_target.set(BLUE_GOAL_X, GOAL_CENTER_Y, 0), 0xef4444, 18);
        }
        if (d.team === 'blue' && !this.blueOffside && d.prevPosition.x > RED_GOAL_X - 0.15 && d.position.x <= RED_GOAL_X - 0.15) {
          this.blueOffside = true;
          this.spawnBurst(_target.set(RED_GOAL_X, GOAL_CENTER_Y, 0), 0x3b82f6, 18);
        }
      }
    }
  }

  private handlePeriodEnd(): void {
    soundEngine.playWhistle(true);
    soundEngine.stopRotorHum();

    if (this.config.examMode === 'screening_1v1') {
      this.finishMatch(
        'red',
        `Hoàn thành lượt Sàng lọc 1v1 Bot NPC với ${this.redScore} điểm cá nhân (Điều 20.4)`
      );
      return;
    }

    if (this.config.examMode === 'penalty_1v1' && this.setHistory.length === 0) {
      const winner =
        this.redScore > this.blueScore ? 'red' : this.blueScore > this.redScore ? 'blue' : 'draw';
      this.finishMatch(winner, `Kết thúc lượt tập Penalty 1v1 (15 giây): ${this.redScore} bàn hợp lệ`);
      return;
    }

    if (this.config.examMode === 'match_3v3_single') {
      this.setHistory.push({ set: 1, red: this.redScore, blue: this.blueScore });
      const winner =
        this.redScore > this.blueScore ? 'red' : this.blueScore > this.redScore ? 'blue' : 'draw';
      this.finishMatch(
        winner,
        winner === 'draw'
          ? 'Trận vòng bảng hòa — Không thi đấu hiệp phụ (Điều 24.1)'
          : `Kết thúc trận vòng tròn 1 hiệp: Đỏ ${this.redScore} – ${this.blueScore} Xanh`
      );
      return;
    }

    // BO3 Match Flow (Điều 24.2 & 24.3)
    if (this.phase === 'overtime') {
      // No goal in overtime -> Penalty Shootout (Điều 24.3c & 25)
      this.phase = 'penalty_shootout';
      this.penaltyTurn = 'red';
      this.penaltyShootoutRound = 1;
      this.setBanner('LUÂN LƯU PENALTY 1v1!', 'Không có bàn thắng hiệp phụ — Phân định bằng Penalty 15s', 'amber');
      this.spawnDronesForNextSet();
      return;
    }

    if (this.phase === 'penalty_shootout') {
      if (this.penaltyTurn === 'red') {
        this.penaltyRedGoals += this.redScore;
        this.penaltyTurn = 'blue';
        this.setBanner('LƯỢT PENALTY ĐỘI XANH', `Đội Đỏ ghi ${this.redScore} bàn — Đến lượt Đội Xanh`, 'blue');
        this.spawnDronesForNextSet();
        return;
      } else {
        this.penaltyBlueGoals += this.blueScore;
        if (this.penaltyRedGoals !== this.penaltyBlueGoals) {
          const w = this.penaltyRedGoals > this.penaltyBlueGoals ? 'red' : 'blue';
          this.finishMatch(
            w,
            `Thắng Luân lưu Penalty (Lượt ${this.penaltyShootoutRound}): Đỏ ${this.penaltyRedGoals} – ${this.penaltyBlueGoals} Xanh`
          );
          return;
        }
        this.penaltyShootoutRound += 1;
        this.penaltyTurn = 'red';
        this.setBanner('TIẾP TỤC LUÂN LƯU!', `Hòa ${this.penaltyRedGoals}–${this.penaltyBlueGoals} — Đấu cặp lượt tiếp theo`, 'amber');
        this.spawnDronesForNextSet();
        return;
      }
    }

    // Standard BO3 set ended
    this.setHistory.push({ set: this.currentSet, red: this.redScore, blue: this.blueScore });
    if (this.redScore > this.blueScore) this.redSetWins += 1;
    else if (this.blueScore > this.redScore) this.blueSetWins += 1;

    if (this.redSetWins >= 2) {
      this.finishMatch('red', `Đội Đỏ thắng BO3 (${this.redSetWins} – ${this.blueSetWins} hiệp)`);
      return;
    }
    if (this.blueSetWins >= 2) {
      this.finishMatch('blue', `Đội Xanh thắng BO3 (${this.blueSetWins} – ${this.redSetWins} hiệp)`);
      return;
    }

    if (this.currentSet < 3) {
      this.currentSet += 1;
      this.phase = 'halftime';
      this.setBanner(
        `HẾT HIỆP ${this.currentSet - 1}`,
        'Nghỉ giữa hiệp — Có thể đổi vị trí thi đấu (Điều 8.3)',
        'amber'
      );
    } else {
      // After 3 sets without reaching 2 wins (e.g. ties) — Điều 24.3
      if (this.redSetWins > this.blueSetWins) {
        this.finishMatch('red', `Đội Đỏ thắng nhiều hiệp hơn (${this.redSetWins} – ${this.blueSetWins})`);
      } else if (this.blueSetWins > this.redSetWins) {
        this.finishMatch('blue', `Đội Xanh thắng nhiều hiệp hơn (${this.blueSetWins} – ${this.redSetWins})`);
      } else {
        this.phase = 'overtime';
        this.setBanner('HIỆP PHỤ BÀN THẮNG VÀNG!', '01 phút — Đội ghi bàn đầu tiên thắng trận (Điều 24.3b)', 'amber');
        this.spawnDronesForNextSet();
      }
    }
  }

  private finishMatch(winner: 'red' | 'blue' | 'draw', reason: string): void {
    this.winner = winner;
    this.winReason = reason;
    this.phase = 'finished';
    soundEngine.stopRotorHum();
  }

  private spawnBurst(pos: THREE.Vector3, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 140) break;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 2.5 + Math.random() * 6.5;
      this.particles.push({
        position: pos.clone(),
        velocity: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd,
          Math.sin(phi) * Math.sin(theta) * spd
        ),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
      });
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const player = this.getPlayerDrone();
    return {
      phase: this.phase,
      countdownValue: Math.max(1, Math.ceil(this.countdownTimer)),
      timeRemaining: this.timeRemaining,
      currentSet: this.currentSet,
      redScore: this.redScore,
      blueScore: this.blueScore,
      redSetWins: this.redSetWins,
      blueSetWins: this.blueSetWins,
      redOffside: this.redOffside,
      blueOffside: this.blueOffside,
      redWarnings: this.redWarnings,
      blueWarnings: this.blueWarnings,
      playerGoalBlockTimer: player ? player.goalBlockTimer : 0,
      playerSpeed: player ? player.velocity.length() : 0,
      playerAltitude: player ? player.position.y : 0,
      gamepadConnected: this.gamepadConnected,
      validGoalsByPlayer: this.validGoalsByPlayer,
      invalidAttemptsByPlayer: this.invalidAttemptsByPlayer,
      lastBanner: this.lastBanner,
      recentLogs: this.recentLogs,
      setHistory: this.setHistory,
      winner: this.winner,
      winReason: this.winReason,
    };
  }
}
