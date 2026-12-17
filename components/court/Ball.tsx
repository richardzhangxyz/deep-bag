"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { WINDUP_MS, clamp01, type Director } from "./director";
import { ballTexture, glowTexture } from "./textures";

const R = 0.13;
const TRAIL = 14;
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

function handsMid(director: Director, seat: string, out: THREE.Vector3) {
  const rig = director.rigs.get(seat);
  if (!rig) return false;
  rig.rightHand.getWorldPosition(out);
  rig.leftHand.getWorldPosition(tmpA);
  out.add(tmpA).multiplyScalar(0.5);
  return true;
}

function rightHand(director: Director, seat: string, out: THREE.Vector3) {
  const rig = director.rigs.get(seat);
  if (!rig) return false;
  rig.rightHand.getWorldPosition(out);
  return true;
}

/** The one physical ball: held, dribbled, thrown along world-space trajectories, or dead. */
export function Ball({ director }: { director: Director }) {
  const mesh = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const trailRefs = useRef<(THREE.Sprite | null)[]>([]);
  const history = useRef<THREE.Vector3[]>([]);
  const releasePos = useRef(new THREE.Vector3());
  const releaseKey = useRef<number>(-1);
  const pos = useRef(new THREE.Vector3(0, R, -0.5));
  const mats = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.65, emissive: new THREE.Color("#ff5a1f"), emissiveIntensity: 0 });
    const glow = new THREE.SpriteMaterial({ map: glowTexture(), color: "#ffb35c", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const trail = new THREE.SpriteMaterial({ map: glowTexture(), color: "#ffe08a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
    return { m, glow, trail };
  }, []);

  useFrame((_, dt) => {
    const b = mesh.current;
    if (!b) return;
    const now = director.now();
    const p = pos.current;
    let squash = 1;
    let showTrail = false;
    const f = director.flight;
    const heat = director.heat;

    if (f && now < f.catchAt + 50) {
      const flightStart = f.release + WINDUP_MS;
      if (now < flightStart) {
        // Still in the passer's hands during the windup (behind-the-back follows the wrist).
        if (f.type === "behindBack" || f.type === "noLook") rightHand(director, f.from, p);
        else handsMid(director, f.from, p);
        releasePos.current.copy(p);
        releaseKey.current = f.release;
      } else {
        if (releaseKey.current !== f.release) {
          // Event arrived late: start from the passer's hand now.
          rightHand(director, f.from, releasePos.current);
          releaseKey.current = f.release;
        }
        const target = tmpB;
        if (!handsMid(director, f.to, target)) target.set(0, 1.2, 0);
        const k = clamp01((now - flightStart) / Math.max(1, f.catchAt - flightStart));
        const a = releasePos.current;
        p.lerpVectors(a, target, k);
        if (f.type === "bounce") {
          // One floor contact at the midpoint.
          if (k < 0.5) {
            const u = k / 0.5;
            p.y = THREE.MathUtils.lerp(a.y, R, u * u);
          } else {
            const u = (k - 0.5) / 0.5;
            p.y = THREE.MathUtils.lerp(R, target.y, 1 - (1 - u) * (1 - u));
          }
          if (Math.abs(k - 0.5) < 0.04) squash = 0.8;
        } else {
          const arc = f.type === "chest" ? 0.25 : f.type === "behindBack" ? 0.55 : 0.18;
          p.y += Math.sin(k * Math.PI) * arc;
          if (f.type === "behindBack") {
            // Curl around the passer's hip side.
            const side = new THREE.Vector3().subVectors(target, a).cross(new THREE.Vector3(0, 1, 0)).normalize();
            p.addScaledVector(side, Math.sin(k * Math.PI) * 0.35);
          }
        }
        showTrail = f.type === "behindBack" || f.type === "noLook";
      }
    } else if (director.deadBallAt && director.deadBallSeat) {
      // Buzzer: ball drops from the holder and goes flat.
      const el = (now - director.deadBallAt) / 1000;
      const rig = director.rigs.get(director.deadBallSeat);
      if (rig && el < 0.05) handsMid(director, director.deadBallSeat, p);
      const fall = Math.max(R * 0.55, p.y - dt * 4);
      p.y = fall;
      if (rig) {
        tmpA.copy(rig.root.position);
        tmpA.z += 0.6;
        p.x += (tmpA.x - p.x) * dt * 0.5;
        p.z += (tmpA.z - p.z) * dt * 0.5;
      }
      squash = THREE.MathUtils.lerp(1, 0.55, clamp01(el * 2));
    } else if (director.holder && (director.stage === "opening" || director.stage === "hot")) {
      const seat = director.holder;
      const s = director.seats.get(seat);
      if (s?.receive && now < s.receive.catchAt + 380) {
        handsMid(director, seat, p);
      } else if (rightHand(director, seat, tmpA)) {
        const freq = 1.5 + heat * 0.35;
        const ph = ((now / 1000) * freq) % 1;
        const h = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2);
        p.set(tmpA.x, R + (tmpA.y - R - 0.08) * h, tmpA.z);
        if (h < 0.06) squash = 0.85;
      }
    } else {
      // Resting at center court.
      p.lerp(tmpA.set(0, R, 0.2), 1 - Math.exp(-dt * 2));
      b.rotation.y += dt * 0.2;
    }

    b.position.copy(p);
    b.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    if (!director.deadBallAt) b.rotation.x += dt * (f ? 14 : 4);
    mats.m.emissiveIntensity = director.deadBallAt ? 0 : heat * 0.12;
    if (halo.current) {
      halo.current.position.copy(p);
      const s = 0.5 + heat * 0.14 + Math.sin(now / 120) * 0.03 * heat;
      halo.current.scale.set(s, s, s);
      mats.glow.opacity = director.deadBallAt ? 0 : heat > 0 ? 0.15 + heat * 0.1 : 0;
    }
    // Trail for the rarest passes.
    const hist = history.current;
    hist.unshift(p.clone());
    if (hist.length > TRAIL) hist.pop();
    trailRefs.current.forEach((sp, i) => {
      if (!sp) return;
      const hp = hist[i + 1];
      sp.visible = showTrail && !director.reducedMotion && !!hp;
      if (hp) sp.position.copy(hp);
      const sc = 0.28 * (1 - i / TRAIL);
      sp.scale.set(sc, sc, sc);
    });
  });

  return (
    <group>
      <mesh ref={mesh} castShadow material={mats.m}>
        <sphereGeometry args={[R, 24, 16]} />
      </mesh>
      <sprite ref={halo} material={mats.glow} />
      {Array.from({ length: TRAIL }, (_, i) => (
        <sprite key={i} ref={(s) => void (trailRefs.current[i] = s)} material={mats.trail} visible={false} />
      ))}
    </group>
  );
}
