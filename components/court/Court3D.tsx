"use client";
import { Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import React, { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { courtSeats, seatLayout } from "@/lib/seats";
import { heatLevel } from "@/lib/useNow";
import { tierFor } from "@/src/shared/passes";
import type { PersonView, RoomEvent, RoomView } from "@/src/shared/protocol";
import { Ball } from "./Ball";
import { Character } from "./Character";
import { Director } from "./director";
import { Environment } from "./Environment";

interface Props {
  view: RoomView;
  now: () => number;
  onEvent: (fn: (e: RoomEvent) => void) => () => void;
  reducedMotion: boolean;
  onWebglFail: () => void;
}

class GlBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Court3D(props: Props) {
  const director = useMemo(() => new Director(), []);
  director.now = props.now;
  director.reducedMotion = props.reducedMotion;
  return (
    <GlBoundary onFail={props.onWebglFail}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 7, 9.5], fov: 42, near: 0.1, far: 200 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            props.onWebglFail();
          });
        }}
        style={{ position: "absolute", inset: 0 }}
      >
        <Scene {...props} director={director} />
      </Canvas>
    </GlBoundary>
  );
}

function Scene({ view, now, onEvent, reducedMotion, director }: Props & { director: Director }) {
  const seats = courtSeats(view);
  const people = useMemo(() => new Map(view.people.map((p) => [p.id, p])), [view.people]);
  const r = view.match?.round;
  const center = useMemo(() => new THREE.Vector3(0, 0, 3.2), []);
  const seatCount = seats.length;
  const seatVecs = useMemo(() => seatLayout(seatCount).map((l) => new THREE.Vector3(l.x, 0, l.z)), [seatCount]);

  // Sync director with the latest snapshot.
  director.holder = r?.holder ?? null;
  director.stage = r?.stage ?? "lobby";
  director.phase = view.phase;
  director.winners = new Set(view.match?.standings?.filter((s) => s.winner).map((s) => s.seat) ?? []);
  if (r?.stage !== "done") {
    director.deadBallAt = null;
    director.deadBallSeat = null;
  }

  useEffect(
    () =>
      onEvent((e) => {
        const t = now();
        switch (e.kind) {
          case "pass":
            director.seat(e.from).pass = { type: e.passType, release: e.releaseAt, catchAt: e.catchAt, to: e.to };
            if (e.to) {
              director.seat(e.to).receive = { from: e.from, release: e.releaseAt, catchAt: e.catchAt };
              director.flight = { from: e.from, to: e.to, type: e.passType, release: e.releaseAt, catchAt: e.catchAt };
            }
            break;
          case "openingTimeout":
            director.seat(e.seat).timeoutAt = t;
            break;
          case "buzzer":
            if (e.holder) {
              director.seat(e.holder).caughtAt = e.at;
              director.deadBallAt = e.at;
              director.deadBallSeat = e.holder;
            }
            break;
          case "roundPreview":
            director.seats.forEach((s) => {
              s.caughtAt = undefined;
              s.timeoutAt = undefined;
            });
            director.flight = null;
            break;
          case "reaction":
            director.seat(e.from).reaction = { emote: e.emote, at: t };
            break;
          case "joined":
            director.seat(e.person).enteredAt = t;
            break;
        }
      }),
    [onEvent, director, now],
  );

  const progress = view.match ? Math.min(1, (r?.index ?? 0) / Math.max(1, (r?.total ?? 5) - 1)) : 0;

  return (
    <>
      <CameraRig seats={seatVecs} director={director} reducedMotion={reducedMotion} />
      <HeatSampler view={view} now={now} director={director} />
      <Environment progress={view.phase === "results" ? 1 : progress} lowDetail={false} />
      {seats.map((id, i) => {
        const p = people.get(id);
        if (!p || !seatVecs[i]) return null;
        return (
          <group key={id}>
            <Character person={p} seatPos={seatVecs[i]} center={center} director={director} />
            <SeatMarkers id={id} pos={seatVecs[i]} view={view} person={p} seats={seats} />
          </group>
        );
      })}
      <Ball director={director} />
    </>
  );
}

function HeatSampler({ view, now, director }: { view: RoomView; now: () => number; director: Director }) {
  useFrame(() => {
    const r = view.match?.round;
    director.heat = r?.stage === "hot" ? heatLevel(r.hotStartedAt, now()) : 0;
  });
  return null;
}

/** Elevated three-quarter camera that keeps every seat in frame on any aspect ratio. */
function CameraRig({ seats, director, reducedMotion }: { seats: THREE.Vector3[]; director: Director; reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(0, 0.9, -1.2), []);
  useFrame(({ clock }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 1;
    const fov = portrait ? 50 : 42;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const spread = Math.max(2.6, ...seats.map((s) => Math.abs(s.x) + 1.35));
    // Distance needed to fit the spread horizontally.
    const hfov = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect);
    const dist = Math.max(5.5, spread / Math.tan(hfov / 2));
    let x = 0;
    if (director.phase === "results" && !reducedMotion) x = Math.sin(clock.elapsedTime * 0.35) * 2.5; // pan across lineups
    const target = new THREE.Vector3(x, dist * 0.62, look.z + dist * 0.8);
    cam.position.lerp(target, 1 - Math.exp(-dt * 2.5));
    cam.lookAt(look);
  });
  return null;
}

function SeatMarkers({ id, pos, view, person, seats }: { id: string; pos: THREE.Vector3; view: RoomView; person: PersonView; seats: string[] }) {
  const ring = useRef<THREE.Mesh>(null);
  const r = view.match?.round;
  const isHolder = r?.holder === id && (r.stage === "opening" || r.stage === "hot");
  const out = !!r && (r.out.includes(id) || r.caught === id);
  const live = r?.live[id];
  // Next receiver hint: next seat in pass order that is still in.
  let next: string | null = null;
  if (r?.holder && (r.stage === "opening" || r.stage === "hot")) {
    const n = seats.length;
    const start = seats.indexOf(r.holder);
    for (let k = 1; k < n; k++) {
      const s = seats[(start + k) % n];
      if (!r.out.includes(s) && people(view, s)?.connected) {
        next = s;
        break;
      }
    }
  }
  const isNext = next === id;
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const s = isHolder ? 1 + Math.sin(clock.elapsedTime * 6) * 0.06 : 1;
    ring.current.scale.set(s, s, s);
  });
  const slots = view.match?.lineups[id] ?? [];
  const showSideline = view.phase === "recap" || view.phase === "results";
  const best = view.match?.awards?.bestBySeat[id];
  return (
    <group position={pos.toArray()}>
      {(isHolder || isNext) && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.55, isHolder ? 0.75 : 0.62, 40]} />
          <meshBasicMaterial color={isHolder ? "#ffd166" : "#7dd3fc"} transparent opacity={isHolder ? 0.95 : 0.5} toneMapped={false} />
        </mesh>
      )}
      {out && <FoldingChair />}
      {showSideline && <Sideline slots={slots} jersey={person.jerseyColor} bestId={best?.playerId} highlightRound={view.phase === "recap" ? r?.index : undefined} />}
      <Tag position={[0, 2.5, 0]} center distanceFactor={5.5} zIndexRange={[3, 0]} style={{ pointerEvents: "none" }}>
        <div
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            fontFamily: "var(--font)",
            transform: isHolder ? "scale(1.15)" : undefined,
            opacity: person.connected ? 1 : 0.5,
          }}
        >
          <div
            style={{
              background: isHolder ? "#ffd166" : "#000b",
              color: isHolder ? "#2a1300" : "#fff",
              padding: "3px 10px",
              borderRadius: 999,
              fontWeight: 900,
              fontSize: 13,
              border: `2px solid ${person.jerseyColor}`,
            }}
          >
            {isHolder ? "🏀 " : ""}
            {person.nickname}
            {id === view.you ? " (you)" : ""}
          </div>
          {r && view.phase !== "results" && (
            <div style={{ marginTop: 3, fontSize: 12, fontWeight: 800, color: out ? "#ff9b8a" : "#7dd3fc", textShadow: "0 1px 2px #000" }}>
              {out ? "🪑 empty chair" : live ? `${live.name} · ${live.points} ${tierFor(live.points).label === "Legendary" ? "⭐" : ""}` : ""}
            </div>
          )}
          {!person.connected && <div style={{ fontSize: 11, color: "#ccc" }}>reconnecting…</div>}
        </div>
      </Tag>
    </group>
  );
}

/**
 * drei <Html> mounted before the canvas event target is connected loses its content when the
 * target changes, so wait for it.
 */
function Tag(props: React.ComponentProps<typeof Html>) {
  const connected = useThree((s) => s.events.connected);
  if (!connected) return null;
  return <Html {...props} />;
}

function people(view: RoomView, id: string) {
  return view.people.find((p) => p.id === id);
}

/** Empty folding chair that slides in when someone loses their pick. */
function FoldingChair() {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.position.x += (0.75 - g.current.position.x) * Math.min(1, dt * 4);
  });
  const metal = <meshStandardMaterial color="#9aa3ad" metalness={0.6} roughness={0.4} />;
  return (
    <group ref={g} position={[2.5, 0, 0.3]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.45, 0.05, 0.42]} />
        {metal}
      </mesh>
      <mesh position={[0, 0.85, -0.2]} castShadow>
        <boxGeometry args={[0.45, 0.32, 0.04]} />
        {metal}
      </mesh>
      {[-0.2, 0.2].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.25, 0.15]} rotation={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.55, 6]} />
            {metal}
          </mesh>
          <mesh position={[x, 0.45, -0.17]} rotation={[-0.2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.95, 6]} />
            {metal}
          </mesh>
        </group>
      ))}
    </group>
  );
}

const figureGeo = { body: new THREE.CapsuleGeometry(0.12, 0.3, 4, 8), head: new THREE.SphereGeometry(0.11, 10, 8) };

/** Generic animated lineup figures for saved picks (names + original jersey markers, no likenesses). */
function Sideline({ slots, jersey, bestId, highlightRound }: { slots: { round: number; pick: { playerId: string; name: string; points: number } | null }[]; jersey: string; bestId?: string; highlightRound?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      c.position.y = Math.abs(Math.sin(clock.elapsedTime * 3 + i)) * 0.05;
    });
  });
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: jersey, roughness: 0.7 }), [jersey]);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9a27e", roughness: 0.7 }), []);
  const filled = slots.filter((s) => s.pick);
  return (
    <group position={[0, 0, -0.9]} ref={g}>
      {filled.map((s, i) => {
        const x = (i - (filled.length - 1) / 2) * 0.42;
        const hl = s.round === highlightRound || s.pick!.playerId === bestId;
        return (
          <group key={s.round} position={[x, 0, 0]}>
            <mesh geometry={figureGeo.body} material={mat} position={[0, 0.27, 0]} castShadow />
            <mesh geometry={figureGeo.head} material={skin} position={[0, 0.6, 0]} />
            {hl && (
              <Tag position={[0, 0.9, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
                <div style={{ background: s.pick!.playerId === bestId ? "#ffd166" : "#000c", color: s.pick!.playerId === bestId ? "#2a1300" : "#fff", borderRadius: 8, padding: "2px 6px", fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>
                  {s.pick!.name} · {s.pick!.points}
                </div>
              </Tag>
            )}
          </group>
        );
      })}
    </group>
  );
}
