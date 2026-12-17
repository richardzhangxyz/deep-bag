"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { buildingTexture, courtTexture, fenceTexture, glowTexture, windowGlowTexture } from "./textures";

const GOLDEN = { sky: new THREE.Color("#f6a35b"), horizon: new THREE.Color("#ffd8a0"), sun: new THREE.Color("#ffb36b"), fog: new THREE.Color("#c98a5e") };
const NIGHT = { sky: new THREE.Color("#1d2547"), horizon: new THREE.Color("#7a4a6a"), sun: new THREE.Color("#8f8fd6"), fog: new THREE.Color("#2b2440") };

/**
 * Stylized New York neighborhood court. `progress` runs 0 -> 1 across the five rounds:
 * long golden-hour shadows give way to floodlights.
 */
export function Environment({ progress, lowDetail }: { progress: number; lowDetail: boolean }) {
  const { scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const flood = useRef<THREE.Group>(null);
  const skyMat = useRef<THREE.ShaderMaterial>(null);
  const glowMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const p = useRef(progress);

  const court = useMemo(() => courtTexture(), []);
  const fence = useMemo(() => fenceTexture(), []);
  const buildings = useMemo(() => {
    const colors = ["#8a3b2a", "#6e4a3a", "#9a5a3a", "#5a3a34", "#7a3328", "#86603f", "#5f4637"];
    const out: { x: number; w: number; h: number; d: number; z: number; tex: THREE.Texture; glow: THREE.Texture; tower: boolean }[] = [];
    let x = -16;
    let i = 0;
    while (x < 16) {
      const w = 3 + ((i * 37) % 5) * 0.6;
      const h = 6 + ((i * 53) % 7) * 1.1;
      out.push({ x: x + w / 2, w, h, d: 4, z: -13 - ((i * 13) % 3), tex: buildingTexture(i, colors[i % colors.length]), glow: windowGlowTexture(i), tower: i % 3 === 1 });
      x += w + 0.2;
      i++;
    }
    return out;
  }, []);

  useFrame((_, dt) => {
    p.current += (progress - p.current) * Math.min(1, dt * 0.8);
    const k = p.current;
    const sky = GOLDEN.sky.clone().lerp(NIGHT.sky, k);
    const hor = GOLDEN.horizon.clone().lerp(NIGHT.horizon, k);
    if (skyMat.current) {
      skyMat.current.uniforms.top.value.copy(sky);
      skyMat.current.uniforms.bottom.value.copy(hor);
    }
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(GOLDEN.fog.clone().lerp(NIGHT.fog, k));
    if (sun.current) {
      sun.current.color.copy(GOLDEN.sun.clone().lerp(NIGHT.sun, k));
      sun.current.intensity = THREE.MathUtils.lerp(2.6, 0.35, k);
      // Sun sinks: shadows get longer, then fade.
      sun.current.position.set(THREE.MathUtils.lerp(-9, -12, k), THREE.MathUtils.lerp(4.2, 2.2, k), THREE.MathUtils.lerp(-4, -6, k));
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(0.9, 0.45, k);
    if (flood.current) {
      const on = THREE.MathUtils.smoothstep(k, 0.35, 0.9);
      flood.current.children.forEach((c) => {
        if ((c as THREE.SpotLight).isSpotLight) (c as THREE.SpotLight).intensity = on * 60;
      });
    }
    glowMats.current.forEach((m) => (m.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.4, k)));
  });

  const skyShader = useMemo(
    () => ({
      uniforms: { top: { value: GOLDEN.sky.clone() }, bottom: { value: GOLDEN.horizon.clone() } },
      vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }",
    }),
    [],
  );

  return (
    <group>
      <fog attach="fog" args={["#c98a5e", 22, 60]} />
      <mesh scale={80}>
        <sphereGeometry args={[1, 24, 12]} />
        <shaderMaterial ref={skyMat} args={[skyShader]} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <hemisphereLight ref={hemi} args={["#ffd9b0", "#3a2a22", 0.9]} />
      <directionalLight
        ref={sun}
        castShadow={!lowDetail}
        position={[-9, 4.2, -4]}
        intensity={2.6}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0008}
      />

      {/* Court surface and surrounding sidewalk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial map={court} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -2]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#6d6158" roughness={1} />
      </mesh>

      {/* Hoop */}
      <group position={[0, 0, -9]}>
        <mesh position={[0, 1.6, -0.4]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 3.2, 10]} />
          <meshStandardMaterial color="#2f3b45" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 3.25, 0.1]} castShadow>
          <boxGeometry args={[1.8, 1.05, 0.05]} />
          <meshStandardMaterial color="#e8e4dc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.1, 0.13]}>
          <boxGeometry args={[0.6, 0.45, 0.01]} />
          <meshStandardMaterial color="#d9472b" />
        </mesh>
        <mesh position={[0, 3.0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.02, 8, 24]} />
          <meshStandardMaterial color="#ff6a1a" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.82, 0.42]}>
          <cylinderGeometry args={[0.23, 0.16, 0.36, 12, 1, true]} />
          <meshStandardMaterial color="#f5f5f5" wireframe transparent opacity={0.7} />
        </mesh>
      </group>

      {/* Chain-link fence with posts */}
      {[
        { pos: [0, 1.6, -10.5] as [number, number, number], rot: 0, w: 18 },
        { pos: [-9, 1.6, -3] as [number, number, number], rot: Math.PI / 2, w: 15 },
        { pos: [9, 1.6, -3] as [number, number, number], rot: -Math.PI / 2, w: 15 },
      ].map((f, i) => (
        <group key={i} position={f.pos} rotation={[0, f.rot, 0]}>
          <mesh>
            <planeGeometry args={[f.w, 3.2]} />
            <meshStandardMaterial map={fence} alphaMap={fence} transparent alphaTest={0.3} side={THREE.DoubleSide} color="#c9ced6" metalness={0.6} roughness={0.4} />
          </mesh>
          {Array.from({ length: Math.round(f.w / 3) + 1 }, (_, k) => (
            <mesh key={k} position={[-f.w / 2 + k * 3, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 3.3, 6]} />
              <meshStandardMaterial color="#8b939c" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Gate opening on the right where friends walk in */}
      <mesh position={[8.6, 1.2, 1.8]}>
        <boxGeometry args={[0.1, 2.4, 0.1]} />
        <meshStandardMaterial color="#8b939c" />
      </mesh>

      {/* Buildings with warm windows and rooftop water towers */}
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              ref={(m) => {
                if (m && !glowMats.current.includes(m)) glowMats.current.push(m);
              }}
              map={b.tex}
              emissiveMap={b.glow}
              emissive="#ffb35c"
              emissiveIntensity={0.3}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, b.h + 0.15, 0]}>
            <boxGeometry args={[b.w + 0.2, 0.3, b.d + 0.2]} />
            <meshStandardMaterial color="#3a2a24" />
          </mesh>
          {b.tower && !lowDetail && (
            <group position={[b.w * 0.2, b.h + 0.3, 0]}>
              <mesh position={[0, 1.1, 0]}>
                <cylinderGeometry args={[0.6, 0.6, 1.4, 12]} />
                <meshStandardMaterial color="#6b4a32" roughness={1} />
              </mesh>
              <mesh position={[0, 2.05, 0]}>
                <coneGeometry args={[0.68, 0.6, 12]} />
                <meshStandardMaterial color="#3d2a1f" />
              </mesh>
              {[-0.4, 0.4].map((x) =>
                [-0.4, 0.4].map((z) => (
                  <mesh key={`${x}${z}`} position={[x, 0.2, z]}>
                    <cylinderGeometry args={[0.04, 0.04, 0.8, 5]} />
                    <meshStandardMaterial color="#2a211c" />
                  </mesh>
                )),
              )}
            </group>
          )}
        </group>
      ))}

      {!lowDetail && <Train />}

      {/* Floodlights */}
      <group ref={flood}>
        {[-7.5, 7.5].map((x) => (
          <group key={x}>
            <mesh position={[x, 3.5, -8]}>
              <cylinderGeometry args={[0.08, 0.1, 7, 8]} />
              <meshStandardMaterial color="#39424a" />
            </mesh>
            <mesh position={[x, 7, -7.8]}>
              <boxGeometry args={[1, 0.5, 0.2]} />
              <meshStandardMaterial color="#fffbe6" emissive="#fff3c4" emissiveIntensity={2} />
            </mesh>
            <sprite position={[x, 7, -7.6]} scale={[2.5, 2.5, 2.5]}>
              <spriteMaterial map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.6} />
            </sprite>
          </group>
        ))}
        <spotLight position={[-7.5, 7, -7.6]} target-position={[0, 0, -1]} angle={0.8} penumbra={0.6} intensity={0} distance={30} color="#fff3d6" />
        <spotLight position={[7.5, 7, -7.6]} target-position={[0, 0, -1]} angle={0.8} penumbra={0.6} intensity={0} distance={30} color="#fff3d6" />
      </group>
    </group>
  );
}

/** Elevated train rumbling past behind the buildings every so often. */
function Train() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const period = 28;
    const t = clock.elapsedTime % period;
    g.current.position.x = THREE.MathUtils.lerp(-40, 40, t / 9);
    g.current.visible = t < 9;
  });
  return (
    <group>
      {/* Elevated track */}
      <mesh position={[0, 7.6, -11]}>
        <boxGeometry args={[80, 0.35, 1.4]} />
        <meshStandardMaterial color="#3b3f45" />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-32 + i * 8, 3.8, -11]}>
          <boxGeometry args={[0.35, 7.6, 0.35]} />
          <meshStandardMaterial color="#3b3f45" />
        </mesh>
      ))}
      <group ref={g} position={[-40, 8.4, -11]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[-i * 4.3, 0, 0]}>
            <mesh>
              <boxGeometry args={[4.1, 1.2, 1.2]} />
              <meshStandardMaterial color="#b9bec6" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.15, 0.61]}>
              <boxGeometry args={[3.6, 0.4, 0.02]} />
              <meshStandardMaterial color="#ffe1a0" emissive="#ffcf7a" emissiveIntensity={1.2} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
