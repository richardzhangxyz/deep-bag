"use client";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { AvatarId, PersonView } from "@/src/shared/protocol";
import { AVATAR_LOOK } from "@/components/ProfileEditor";
import { WINDUP_MS, bump, clamp01, easeInOut, easeOut, lerp, type Director } from "./director";
import { faceTexture, jerseyTexture, type Expression } from "./textures";

const GATE = new THREE.Vector3(7.5, 0, 1.8);

const SNEAKERS: Record<AvatarId, [string, string]> = {
  hooper: ["#ffffff", "#e11d48"],
  baller: ["#111111", "#f59e0b"],
  captain: ["#f4f4f4", "#2563eb"],
  rook: ["#22c55e", "#ffffff"],
  vet: ["#7c2d12", "#fde68a"],
  sniper: ["#a855f7", "#111111"],
  big: ["#ef4444", "#111111"],
  spark: ["#facc15", "#1d4ed8"],
};

// Shared geometries (reused by every character).
const G = {
  upperArm: new THREE.CapsuleGeometry(0.095, 0.26, 4, 10),
  forearm: new THREE.CapsuleGeometry(0.085, 0.24, 4, 10),
  hand: new THREE.SphereGeometry(0.105, 12, 10),
  thigh: new THREE.CapsuleGeometry(0.12, 0.28, 4, 10),
  shin: new THREE.CapsuleGeometry(0.1, 0.28, 4, 10),
  head: new THREE.SphereGeometry(0.31, 24, 18),
  ear: new THREE.SphereGeometry(0.07, 8, 8),
  neck: new THREE.CylinderGeometry(0.1, 0.11, 0.14, 10),
  face: new THREE.PlaneGeometry(0.5, 0.5),
  number: new THREE.PlaneGeometry(0.42, 0.21),
  hairCap: new THREE.SphereGeometry(0.325, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
  afro: new THREE.SphereGeometry(0.42, 16, 12),
  band: new THREE.TorusGeometry(0.31, 0.035, 8, 24),
  beard: new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
};

interface Joints {
  root: THREE.Group;
  body: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  rSh: THREE.Group;
  lSh: THREE.Group;
  rEl: THREE.Group;
  lEl: THREE.Group;
  rHip: THREE.Group;
  lHip: THREE.Group;
  rKnee: THREE.Group;
  lKnee: THREE.Group;
  rHand: THREE.Mesh;
  lHand: THREE.Mesh;
}

interface Pose {
  crouch: number;
  lean: number;
  twist: number;
  headX: number;
  headY: number;
  rShX: number;
  rShZ: number;
  rElX: number;
  lShX: number;
  lShZ: number;
  lElX: number;
  rHipX: number;
  lHipX: number;
  rKneeX: number;
  lKneeX: number;
  jump: number;
}

const basePose = (): Pose => ({ crouch: 0, lean: 0, twist: 0, headX: 0, headY: 0, rShX: -0.08, rShZ: -0.14, rElX: -0.25, lShX: -0.08, lShZ: 0.14, lElX: -0.25, rHipX: 0, lHipX: 0, rKneeX: 0, lKneeX: 0, jump: 0 });

function mix(a: Pose, b: Partial<Pose>, w: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(b) as (keyof Pose)[]) out[k] = lerp(a[k], b[k]!, w);
  return out;
}

function crouchPose(p: Pose, c: number) {
  p.crouch += c;
  p.rHipX -= c * 2.2;
  p.lHipX -= c * 2.2;
  p.rKneeX += c * 4.2;
  p.lKneeX += c * 4.2;
  p.lean += c * 1.4;
}

export function Character({
  person,
  seatPos,
  center,
  director,
}: {
  person: PersonView;
  seatPos: THREE.Vector3;
  center: THREE.Vector3;
  director: Director;
}) {
  const id = person.id;
  const look = AVATAR_LOOK[person.avatar] ?? AVATAR_LOOK.hooper;
  const j = useRef<Partial<Joints>>({});
  const setJ = (k: keyof Joints) => (o: THREE.Object3D | null) => {
    if (o) (j.current as Record<string, THREE.Object3D>)[k] = o;
  };
  const faceMat = useRef<THREE.MeshBasicMaterial>(null);
  const exprRef = useRef<Expression>("neutral");
  const pose = useRef<Pose>(basePose());
  const facing = useRef(Math.atan2(center.x - seatPos.x, center.z - seatPos.z));
  const posRef = useRef(new THREE.Vector3().copy(seatPos));

  const mats = useMemo(() => {
    const jersey = new THREE.MeshStandardMaterial({ color: person.jerseyColor, roughness: 0.75 });
    const shorts = new THREE.MeshStandardMaterial({ color: new THREE.Color(person.jerseyColor).multiplyScalar(0.7), roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.6 });
    const hair = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.9 });
    const [s1, s2] = SNEAKERS[person.avatar] ?? SNEAKERS.hooper;
    const shoe = new THREE.MeshStandardMaterial({ color: s1, roughness: 0.5 });
    const sole = new THREE.MeshStandardMaterial({ color: s2, roughness: 0.6 });
    const number = new THREE.MeshBasicMaterial({ map: jerseyTexture(person.jerseyColor, person.jerseyNumber), transparent: false, toneMapped: false });
    const accent = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
    return { jersey, shorts, skin, hair, shoe, sole, number, accent };
  }, [person.jerseyColor, person.jerseyNumber, person.avatar, look.skin, look.hair]);

  useEffect(() => {
    const rig = j.current;
    if (rig.root && rig.rHand && rig.lHand && rig.spine) {
      director.rigs.set(id, { root: rig.root, rightHand: rig.rHand, leftHand: rig.lHand, chest: rig.spine });
    }
    director.seat(id);
    return () => void director.rigs.delete(id);
  }, [director, id]);

  useFrame((_, dt) => {
    const J = j.current as Joints;
    if (!J.root) return;
    const now = director.now();
    const s = director.seat(id);
    const reduced = director.reducedMotion;
    const t = now / 1000;
    const phaseOff = (id.charCodeAt(0) % 7) * 0.7;
    let p = basePose();
    let expr: Expression = "neutral";
    // Idle breathing and weight shift.
    p.crouch += Math.sin(t * 2 + phaseOff) * 0.01;
    p.twist += Math.sin(t * 0.7 + phaseOff) * 0.05;
    p.headY += Math.sin(t * 0.5 + phaseOff) * 0.12;

    // Where to face: center by default, toward passer when receiving, receiver when passing.
    let faceTarget: THREE.Vector3 | null = center;
    const otherPos = (other: string | null | undefined) => {
      const r = other ? director.rigs.get(other) : null;
      return r ? r.root.position : null;
    };

    // Walk-in from the gate.
    const walkT = (now - s.enteredAt) / 2400;
    const walking = walkT < 1 && director.phase === "lobby";
    if (walking) {
      const f = easeInOut(walkT);
      posRef.current.lerpVectors(GATE, seatPos, f);
      faceTarget = seatPos.clone().add(seatPos.clone().sub(GATE));
      const stride = Math.sin(walkT * Math.PI * 7);
      p.rHipX = stride * 0.6;
      p.lHipX = -stride * 0.6;
      p.rKneeX = Math.max(0, -stride) * 0.8;
      p.lKneeX = Math.max(0, stride) * 0.8;
      p.rShX = -stride * 0.5;
      p.lShX = stride * 0.5;
      p.jump = Math.abs(stride) * 0.04;
      expr = "happy";
    } else {
      posRef.current.lerp(seatPos, 1 - Math.exp(-dt * 6));
    }

    const isHolder = director.holder === id && (director.stage === "opening" || director.stage === "hot");

    // Holding the ball: dribble stance; faster as the ball heats up.
    if (isHolder && !s.receive) {
      crouchPose(p, 0.1);
      const freq = 1.5 + director.heat * 0.35;
      const ph = (t * freq) % 1;
      const d = Math.sin(ph * Math.PI * 2);
      p.rShX = -0.55 + d * 0.15;
      p.rShZ = -0.25;
      p.rElX = -0.55 + d * 0.25;
      p.lShX = -0.7;
      p.lShZ = 0.45;
      p.lElX = -1.0;
      expr = director.heat >= 4 ? "shock" : "focus";
    }

    // Receiving: anticipate the catch, then absorb it.
    if (s.receive) {
      const { release, catchAt, from } = s.receive;
      faceTarget = otherPos(from) ?? faceTarget;
      if (now < catchAt) {
        const f = clamp01((now - release) / (catchAt - release));
        p = mix(p, { rShX: -1.25, lShX: -1.25, rShZ: -0.15, lShZ: 0.15, rElX: -0.45, lElX: -0.45 }, easeOut(f * 2));
        crouchPose(p, 0.12 * f);
        expr = "focus";
      } else if (now < catchAt + 380) {
        const f = (now - catchAt) / 380;
        const absorb = bump(f, 0, 1);
        p = mix(p, { rShX: -0.8, lShX: -0.8, rElX: -1.6, lElX: -1.6, rShZ: -0.1, lShZ: 0.1 }, 1 - f * 0.6);
        crouchPose(p, 0.08 + absorb * 0.12);
        expr = "happy";
      } else {
        s.receive = undefined;
      }
    }

    // Passing: wind up with the ball, release, follow through. Same 600 ms window for every tier.
    if (s.pass) {
      const { type, release, to } = s.pass;
      const el = now - release;
      const total = 950;
      if (el > total) {
        s.pass = undefined;
      } else {
        faceTarget = otherPos(to) ?? faceTarget;
        const wind = clamp01(el / WINDUP_MS);
        const fire = clamp01((el - WINDUP_MS) / 140);
        const relax = clamp01((el - 600) / 350);
        const w = 1 - relax;
        expr = type === "noLook" || type === "behindBack" ? "happy" : "focus";
        if (type === "chest" || type === "bounce") {
          const down = type === "bounce" ? 1 : 0;
          const windP: Partial<Pose> = { rShX: -0.55, lShX: -0.55, rElX: -1.9, lElX: -1.9, rShZ: -0.35, lShZ: 0.35, lean: -0.1 };
          const fireP: Partial<Pose> = { rShX: -1.45 + down * 0.6, lShX: -1.45 + down * 0.6, rElX: -0.08, lElX: -0.08, rShZ: -0.08, lShZ: 0.08, lean: 0.3 + down * 0.25 };
          p = mix(p, windP, easeOut(wind) * w);
          p = mix(p, fireP, easeOut(fire) * w);
          crouchPose(p, (0.16 * wind - 0.06 * fire + down * 0.08 * fire) * w);
          p.rHipX -= 0.35 * fire * w; // step into it
          p.rKneeX += 0.3 * fire * w;
        } else if (type === "behindBack") {
          // Wrist travels around the hip before release.
          const windP: Partial<Pose> = { rShX: 0.5, rShZ: -0.35, rElX: -0.6, twist: -0.45, lShX: -0.4, lShZ: 0.5, lElX: -0.9 };
          const fireP: Partial<Pose> = { rShX: 0.75, rShZ: 0.75, rElX: -0.9, twist: 0.35 };
          p = mix(p, windP, easeOut(wind) * w);
          p = mix(p, fireP, easeOut(fire) * w);
          crouchPose(p, 0.12 * w);
        } else {
          // No-look: arm fires while the head turns away from the receiver.
          const windP: Partial<Pose> = { rShX: -0.9, rShZ: -0.55, rElX: -1.9, twist: -0.3 };
          const fireP: Partial<Pose> = { rShX: -1.5, rShZ: -0.15, rElX: -0.05, twist: 0.25, lean: 0.2 };
          p = mix(p, windP, easeOut(wind) * w);
          p = mix(p, fireP, easeOut(fire) * w);
          p.headY += 1.15 * Math.min(1, wind * 2) * w;
          p.headX -= 0.1 * w;
          crouchPose(p, 0.08 * w);
        }
      }
    }

    // Opening timeout: hands on head.
    if (s.timeoutAt && now - s.timeoutAt < 1500) {
      const f = bump((now - s.timeoutAt) / 1500, 0, 1);
      p = mix(p, { rShZ: -2.5, lShZ: 2.5, rElX: -2.1, lElX: -2.1, rShX: -0.3, lShX: -0.3, headX: 0.2 }, Math.min(1, f * 1.6));
      expr = "sad";
    }

    // Caught at the buzzer: look at your hands.
    if (s.caughtAt && now - s.caughtAt < 9000) {
      const f = clamp01((now - s.caughtAt) / 500);
      p = mix(p, { rShX: -0.95, lShX: -0.95, rElX: -1.25, lElX: -1.25, rShZ: -0.05, lShZ: 0.05, headX: 0.55, headY: 0, twist: 0, lean: 0.15 }, easeOut(f));
      crouchPose(p, 0.05 * f);
      expr = now - s.caughtAt < 1400 ? "shock" : "sad";
    }

    // Emote reactions (triggered on every screen).
    if (s.reaction && now - s.reaction.at < 1400) {
      const f = (now - s.reaction.at) / 1400;
      const k = Math.min(1, bump(f, 0, 1) * 1.8);
      switch (s.reaction.emote) {
        case "Knows ball":
        case "🔥":
          p = mix(p, { rShZ: -2.7, lShZ: 2.7, rElX: -0.2, lElX: -0.2, rShX: 0, lShX: 0 }, k);
          p.jump += reduced ? 0 : Math.max(0, Math.sin(f * Math.PI * 2)) * 0.25;
          expr = "happy";
          break;
        case "WHO?":
          p = mix(p, { rShZ: -2.4, lShZ: 2.4, rElX: -2.2, lElX: -2.2, rShX: -0.4, lShX: -0.4, headX: -0.15 }, k);
          p.headY += Math.sin(f * Math.PI * 4) * 0.3 * k;
          expr = "shock";
          break;
        case "😂":
          p = mix(p, { lean: -0.35, headX: -0.4, rShX: -0.6, lShX: -0.6, rElX: -1.6, lElX: -1.6 }, k);
          p.crouch += Math.abs(Math.sin(f * Math.PI * 8)) * 0.03;
          expr = "laugh";
          break;
        case "🧱":
          p = mix(p, { rShX: -2.3, rElX: -2.3, rShZ: 0.1, headX: 0.45 }, k);
          expr = "sad";
          break;
        default:
          p = mix(p, { rShX: -1.6, lShX: -1.6, rElX: -2.4, lElX: -2.4, rShZ: 0.25, lShZ: -0.25 }, k);
          expr = "shock";
      }
    }

    // Results: winners celebrate, everyone else claps.
    if (director.phase === "results") {
      if (director.winners.has(id)) {
        p = mix(p, { rShZ: -2.6, lShZ: 2.6, rElX: -0.3, lElX: -0.3 }, 1);
        p.jump += reduced ? 0 : Math.max(0, Math.sin(t * 6 + phaseOff)) * 0.3;
        expr = "happy";
      } else {
        const clap = Math.sin(t * 12 + phaseOff);
        p = mix(p, { rShX: -1.0, lShX: -1.0, rElX: -1.3, lElX: -1.3, rShZ: 0.35 + clap * 0.12, lShZ: -0.35 - clap * 0.12 }, 1);
        expr = "happy";
      }
    }

    // Blink.
    if (expr === "neutral" && (t + phaseOff) % 4 < 0.12) expr = "blink";

    // Apply pose with smoothing outside of the crisp pass window.
    const crisp = !!s.pass || (s.receive && now >= s.receive.catchAt);
    const k = crisp ? 1 : 1 - Math.exp(-dt * 14);
    const cur = pose.current;
    for (const key of Object.keys(cur) as (keyof Pose)[]) cur[key] = lerp(cur[key], p[key], k);
    J.root.position.copy(posRef.current);
    if (faceTarget) {
      const want = Math.atan2(faceTarget.x - posRef.current.x, faceTarget.z - posRef.current.z);
      let d = want - facing.current;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      facing.current += d * (1 - Math.exp(-dt * (s.pass || s.receive ? 18 : 5)));
    }
    J.root.rotation.y = facing.current;
    J.body.position.y = cur.jump;
    J.hips.position.y = 0.92 - cur.crouch;
    J.spine.rotation.x = cur.lean;
    J.spine.rotation.y = cur.twist;
    J.head.rotation.x = cur.headX;
    J.head.rotation.y = cur.headY;
    J.rSh.rotation.set(cur.rShX, 0, cur.rShZ);
    J.lSh.rotation.set(cur.lShX, 0, cur.lShZ);
    J.rEl.rotation.x = cur.rElX;
    J.lEl.rotation.x = cur.lElX;
    J.rHip.rotation.x = cur.rHipX;
    J.lHip.rotation.x = cur.lHipX;
    J.rKnee.rotation.x = cur.rKneeX;
    J.lKnee.rotation.x = cur.lKneeX;
    // Keep feet planted when crouching.
    if (exprRef.current !== expr && faceMat.current) {
      exprRef.current = expr;
      faceMat.current.map = faceTexture(expr);
      faceMat.current.needsUpdate = true;
    }
  });

  const hair = useMemo(() => {
    switch (person.avatar) {
      case "spark":
        return <mesh geometry={G.afro} material={mats.hair} position={[0, 0.16, -0.16]} scale={[0.95, 0.9, 0.85]} castShadow />;
      case "rook":
        return (
          <mesh material={mats.hair} position={[0, 0.3, -0.02]} castShadow>
            <boxGeometry args={[0.5, 0.26, 0.5]} />
          </mesh>
        );
      case "captain":
        return (
          <group>
            <mesh geometry={G.hairCap} material={mats.jersey} position={[0, 0.04, 0]} castShadow />
            <mesh material={mats.jersey} position={[0, 0.06, -0.33]} rotation={[0.2, 0, 0]}>
              <boxGeometry args={[0.34, 0.03, 0.2]} />
            </mesh>
          </group>
        );
      case "baller":
        return (
          <group>
            <mesh geometry={G.hairCap} material={mats.hair} position={[0, 0.05, 0]} castShadow />
            <mesh geometry={G.band} material={mats.accent} position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} />
          </group>
        );
      case "big":
        return <mesh geometry={G.band} material={mats.jersey} position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} />;
      case "vet":
        return (
          <group>
            <mesh geometry={G.hairCap} material={mats.hair} position={[0, 0.03, -0.02]} scale={[1, 0.7, 1]} />
            <mesh geometry={G.beard} material={mats.hair} position={[0, -0.08, 0.06]} scale={[1.05, 0.9, 1]} />
          </group>
        );
      case "sniper":
        return <mesh geometry={G.hairCap} material={mats.hair} position={[0.04, 0.08, 0]} scale={[1.08, 1.1, 1.15]} rotation={[0, 0, -0.2]} castShadow />;
      default:
        return <mesh geometry={G.hairCap} material={mats.hair} position={[0, 0.04, 0]} scale={[1, 0.8, 1]} castShadow />;
    }
  }, [person.avatar, mats]);

  const arm = (side: 1 | -1) => (
    <group ref={setJ(side === -1 ? "rSh" : "lSh")} position={[0.4 * side, 0.55, 0]}>
      <mesh geometry={G.upperArm} material={mats.skin} position={[0, -0.22, 0]} castShadow />
      <mesh material={mats.jersey} position={[0, -0.02, 0]} castShadow>
        <sphereGeometry args={[0.13, 10, 8]} />
      </mesh>
      <group ref={setJ(side === -1 ? "rEl" : "lEl")} position={[0, -0.42, 0]}>
        <mesh geometry={G.forearm} material={mats.skin} position={[0, -0.18, 0]} castShadow />
        <mesh ref={setJ(side === -1 ? "rHand" : "lHand") as never} geometry={G.hand} material={mats.skin} position={[0, -0.38, 0.02]} castShadow />
      </group>
    </group>
  );

  const leg = (side: 1 | -1) => (
    <group ref={setJ(side === -1 ? "rHip" : "lHip")} position={[0.15 * side, -0.12, 0]}>
      <mesh geometry={G.thigh} material={mats.skin} position={[0, -0.25, 0]} castShadow />
      <group ref={setJ(side === -1 ? "rKnee" : "lKnee")} position={[0, -0.44, 0]}>
        <mesh geometry={G.shin} material={mats.skin} position={[0, -0.22, 0]} castShadow />
        <group position={[0, -0.42, 0.05]}>
          <RoundedBox args={[0.2, 0.13, 0.36]} radius={0.05} smoothness={2} material={mats.shoe} castShadow />
          <mesh material={mats.sole} position={[0, -0.06, 0]}>
            <boxGeometry args={[0.21, 0.035, 0.37]} />
          </mesh>
        </group>
      </group>
    </group>
  );

  return (
    <group ref={setJ("root")} position={seatPos.toArray()}>
      <group ref={setJ("body")}>
        <group ref={setJ("hips")} position={[0, 0.92, 0]}>
          {/* Shorts */}
          <RoundedBox args={[0.56, 0.34, 0.36]} radius={0.06} smoothness={2} material={mats.shorts} position={[0, -0.08, 0]} castShadow />
          {leg(-1)}
          {leg(1)}
          <group ref={setJ("spine")} position={[0, 0.06, 0]}>
            {/* Oversized jersey */}
            <RoundedBox args={[0.68, 0.7, 0.4]} radius={0.1} smoothness={3} material={mats.jersey} position={[0, 0.32, 0]} castShadow />
            <mesh geometry={G.number} material={mats.number} position={[0, 0.36, 0.205]} />
            <mesh geometry={G.number} material={mats.number} position={[0, 0.38, -0.205]} rotation={[0, Math.PI, 0]} />
            {arm(-1)}
            {arm(1)}
            <mesh geometry={G.neck} material={mats.skin} position={[0, 0.72, 0]} />
            <group ref={setJ("head")} position={[0, 0.98, 0]}>
              <mesh geometry={G.head} material={mats.skin} castShadow />
              <mesh geometry={G.ear} material={mats.skin} position={[0.3, 0, 0]} />
              <mesh geometry={G.ear} material={mats.skin} position={[-0.3, 0, 0]} />
              <mesh geometry={G.face} position={[0, -0.02, 0.29]}>
                <meshBasicMaterial ref={faceMat} map={faceTexture("neutral")} transparent toneMapped={false} />
              </mesh>
              {hair}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
