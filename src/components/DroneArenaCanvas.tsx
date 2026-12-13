import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createContactShadowTexture } from '../sim/materials';
import {
  createArenaEnvironment,
  createDroneSoccerActor,
  DroneVisualRig,
} from '../sim/models';
import { DroneSoccerSimulation, InputState } from '../sim/physicsAndRules';
import { CameraPreset, HudSnapshot } from '../types/fanroc';

interface DroneArenaCanvasProps {
  simRef: React.MutableRefObject<DroneSoccerSimulation>;
  cameraPresetRef: React.MutableRefObject<CameraPreset>;
  virtualInputRef: React.MutableRefObject<Partial<InputState>>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTogglePause: () => void;
  onCycleCamera: () => void;
  onToggleDock: () => void;
}

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _color = new THREE.Color();

export const DroneArenaCanvas: React.FC<DroneArenaCanvasProps> = ({
  simRef,
  cameraPresetRef,
  virtualInputRef,
  onHudUpdate,
  onTogglePause,
  onCycleCamera,
  onToggleDock,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({
    onHudUpdate,
    onTogglePause,
    onCycleCamera,
    onToggleDock,
  });
  callbacksRef.current = {
    onHudUpdate,
    onTogglePause,
    onCycleCamera,
    onToggleDock,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x09101d;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.011);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      160
    );
    camera.position.set(0, 8, 22);

    // 3-Point Studio Sports Hall Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(8, 20, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-14, 12, -16);
    scene.add(rimLight);

    // Arena Environment
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const arena = createArenaEnvironment(maxAniso);
    scene.add(arena.group);

    // Pooled InstancedMesh for particle sparks
    const MAX_PARTICLES = 150;
    const particleGeo = new THREE.OctahedronGeometry(0.11, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    particleMesh.frustumCulled = false;
    particleMesh.count = 0;
    scene.add(particleMesh);

    const shadowTex = createContactShadowTexture();
    const rigMap = new Map<string, DroneVisualRig>();

    const syncDroneRigs = () => {
      const sim = simRef.current;
      const activeIds = new Set(sim.drones.map((d) => `${d.id}-${d.isPlayer ? 'p' : 'ai'}-${d.role}`));

      // Remove stale rigs
      for (const [key, rig] of rigMap.entries()) {
        if (!activeIds.has(key)) {
          scene.remove(rig.root);
          scene.remove(rig.contactShadow);
          rigMap.delete(key);
        }
      }

      // Add missing rigs
      for (const d of sim.drones) {
        const key = `${d.id}-${d.isPlayer ? 'p' : 'ai'}-${d.role}`;
        if (!rigMap.has(key)) {
          const rig = createDroneSoccerActor(d.team, d.role, d.isPlayer, shadowTex);
          scene.add(rig.root);
          scene.add(rig.contactShadow);
          rigMap.set(key, rig);
        }
      }
    };

    // Keyboard State
    const heldKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
        }
      }
      heldKeys.add(e.code);

      if (e.code === 'Escape' || e.code === 'KeyP') {
        callbacksRef.current.onTogglePause();
      } else if (e.code === 'KeyC') {
        callbacksRef.current.onCycleCamera();
      } else if (e.code === 'KeyH') {
        callbacksRef.current.onToggleDock();
      } else if (e.code === 'KeyR') {
        simRef.current.resetPlayerOrientation();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };

    const onWindowBlur = () => {
      heldKeys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let hudPushAccum = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = clock.elapsedTime;
      const sim = simRef.current;

      const vIn = virtualInputRef.current;
      const input: InputState = {
        up: heldKeys.has('KeyW') || Boolean(vIn.up),
        down: heldKeys.has('KeyS') || Boolean(vIn.down),
        yawLeft: heldKeys.has('KeyA') || Boolean(vIn.yawLeft),
        yawRight: heldKeys.has('KeyD') || Boolean(vIn.yawRight),
        forward: heldKeys.has('ArrowUp') || Boolean(vIn.forward),
        backward: heldKeys.has('ArrowDown') || Boolean(vIn.backward),
        strafeLeft: heldKeys.has('ArrowLeft') || Boolean(vIn.strafeLeft),
        strafeRight: heldKeys.has('ArrowRight') || Boolean(vIn.strafeRight),
        boost: heldKeys.has('Space') || Boolean(vIn.boost),
      };

      sim.step(dt, input, elapsed);
      syncDroneRigs();

      // Update Drone Visual Meshes
      for (const d of sim.drones) {
        const key = `${d.id}-${d.isPlayer ? 'p' : 'ai'}-${d.role}`;
        const rig = rigMap.get(key);
        if (!rig) continue;

        rig.root.position.copy(d.position);
        rig.root.rotation.y = d.yaw;
        rig.bodyTiltGroup.rotation.x = d.tiltPitch;
        rig.bodyTiltGroup.rotation.z = d.tiltRoll;

        rig.propellers.forEach((prop, idx) => {
          prop.rotation.y = d.propPhase * (idx % 2 === 0 ? 1 : -1);
        });

        if (rig.strikerHalo) {
          rig.strikerHalo.rotation.z = elapsed * 2.5;
        }

        // Offside / Hit flash status beacon
        const isOffside = d.team === 'red' ? sim.redOffside : sim.blueOffside;
        if (d.hitFlashTimer > 0) {
          rig.equatorMat.emissive.setHex(0xffffff);
          rig.equatorMat.emissiveIntensity = 1.6;
        } else {
          rig.equatorMat.emissive.setHex(d.team === 'red' ? 0xef4444 : 0x3b82f6);
          rig.equatorMat.emissiveIntensity = d.isPlayer ? 0.95 : 0.65;
        }

        if (isOffside) {
          rig.statusBeaconMat.color.setHex(0xf59e0b);
          rig.statusBeaconMat.emissive.setHex(0xf59e0b);
          rig.statusBeaconMat.emissiveIntensity = 1.5;
        } else {
          rig.statusBeaconMat.color.setHex(0x22c55e);
          rig.statusBeaconMat.emissive.setHex(0x22c55e);
          rig.statusBeaconMat.emissiveIntensity = 0.85;
        }

        // Hide role sprite in FPV on player drone so it never obscures camera
        rig.roleSprite.visible = !(d.isPlayer && cameraPresetRef.current === 'fpv' && sim.phase !== 'title');

        // Ground contact shadow projection
        rig.contactShadow.position.set(d.position.x, 0.02, d.position.z);
        const altScale = THREE.MathUtils.clamp(1.15 - d.position.y * 0.08, 0.45, 1.15);
        rig.contactShadow.scale.setScalar(altScale);
        (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(
          0.55 - d.position.y * 0.05,
          0.12,
          0.55
        );
      }

      // Highlight Center Line when either team is Offside
      if (sim.redOffside || sim.blueOffside) {
        arena.centerLineAlertMat.color.setHex(0xfacc15);
        arena.centerLineAlertMat.opacity = 0.6 + Math.sin(elapsed * 8) * 0.25;
      } else {
        arena.centerLineAlertMat.color.setHex(0xffffff);
        arena.centerLineAlertMat.opacity = 0.28;
      }

      // Update Pooled Particle Sparks
      const pCount = Math.min(sim.particles.length, MAX_PARTICLES);
      particleMesh.count = pCount;
      for (let i = 0; i < pCount; i++) {
        const pt = sim.particles[i];
        const lifeFrac = Math.max(0.01, pt.life / pt.maxLife);
        _pos.copy(pt.position);
        _scale.setScalar(lifeFrac * 1.25);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        particleMesh.setMatrixAt(i, _mat4);
        _color.setHex(pt.color);
        particleMesh.setColorAt(i, _color);
      }
      if (pCount > 0) {
        particleMesh.instanceMatrix.needsUpdate = true;
        if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
      }

      // Camera Tracking & Smooth Damping
      const player = sim.getPlayerDrone();
      if (sim.phase === 'title' || !player) {
        // Atmospheric sweeping arena pan for Title Screen
        const angle = elapsed * 0.14;
        _camTargetPos.set(Math.sin(angle) * 21, 7.6 + Math.cos(angle * 0.7) * 1.4, Math.cos(angle) * 15);
        _camLookAt.set(0, 2.5, 0);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 3.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 3.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 3.5, dt);
        camera.lookAt(_camLookAt);
      } else {
        const preset = cameraPresetRef.current;
        _fwd.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));

        if (preset === 'fpv') {
          _camTargetPos.copy(player.position).addScaledVector(_fwd, 0.35);
          _camTargetPos.y += 0.08;
          _camLookAt.copy(player.position).addScaledVector(_fwd, 12);
          _camLookAt.y += 0.05;
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-22 * dt));
          camera.lookAt(_camLookAt);
        } else if (preset === 'sideline') {
          _camTargetPos.set(player.position.x * 0.45, 7.2, 16.8);
          _camLookAt.set(player.position.x * 0.65, 2.4, player.position.z * 0.4);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 4.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 4.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 4.5, dt);
          camera.lookAt(_camLookAt);
        } else {
          // Chase 3rd-person view
          _camTargetPos
            .copy(player.position)
            .addScaledVector(_fwd, -3.9);
          _camTargetPos.y += 1.65;
          // Keep camera inside visible bounds
          _camTargetPos.x = THREE.MathUtils.clamp(_camTargetPos.x, -19.5, 19.5);
          _camTargetPos.z = THREE.MathUtils.clamp(_camTargetPos.z, -11.5, 11.5);
          _camTargetPos.y = THREE.MathUtils.clamp(_camTargetPos.y, 1.1, 7.2);

          _camLookAt.copy(player.position).addScaledVector(_fwd, 6.5);
          _camLookAt.y += 0.25;

          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 8.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 8.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 8.5, dt);
          camera.lookAt(_camLookAt);
        }

        // Decaying impact/goal camera shake
        if (sim.cameraShake > 0.005) {
          camera.position.x += (Math.random() - 0.5) * sim.cameraShake;
          camera.position.y += (Math.random() - 0.5) * sim.cameraShake;
        }
      }

      renderer.render(scene, camera);

      // Push HUD snapshot at ~18Hz so React stays ultra-light
      hudPushAccum += dt;
      if (hudPushAccum >= 0.055) {
        hudPushAccum = 0;
        callbacksRef.current.onHudUpdate(sim.getHudSnapshot());
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simRef, cameraPresetRef, virtualInputRef]);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full" />;
};
