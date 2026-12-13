import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { TreeLayout, Vec3 } from "./layout";
import { Branch } from "./Branch";
import { MemberNode } from "./MemberNode";
import { Atmosphere } from "./Atmosphere";

const HOME_TARGET = new Vector3(0, 4.6, 0);
const IDLE_RESUME_MS = 5000;

interface TreeSceneProps {
  layout: TreeLayout;
  births: RefObject<Map<string, number>>;
  focus: Vec3 | null;
  onFocus: (point: Vec3 | null) => void;
}

/** Terbang halus ke titik fokus (keluarga/anggota yang diklik). */
function CameraRig({ focus }: { focus: Vec3 | null }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const goal = useRef<{ target: Vector3; position: Vector3 } | null>(null);

  useEffect(() => {
    if (!focus) {
      goal.current = null;
      return;
    }
    const target = new Vector3(...focus);
    const outward = new Vector3(focus[0], 0, focus[2]).normalize();
    if (outward.lengthSq() === 0) outward.set(0, 0, 1);
    goal.current = {
      target,
      position: target
        .clone()
        .add(outward.multiplyScalar(7.5))
        .add(new Vector3(0, 1.8, 0)),
    };
  }, [focus]);

  useFrame((_, delta) => {
    if (!controls || !goal.current) return;
    const k = 1 - Math.pow(0.02, delta);
    controls.target.lerp(goal.current.target, k);
    camera.position.lerp(goal.current.position, k);
    controls.update();
  });

  return null;
}

export function TreeScene({ layout, births, focus, onFocus }: TreeSceneProps) {
  // Berputar pelan sendiri; berhenti saat disentuh dan lanjut setelah 5 detik diam.
  const [interacting, setInteracting] = useState(false);
  const idleTimer = useRef<number | undefined>(undefined);
  const labelLayer = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 5.5, 17.5], fov: 50, near: 0.1, far: 200 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onPointerMissed={() => onFocus(null)}
      >
        <color attach="background" args={["#04121b"]} />
        <fogExp2 attach="fog" args={["#0b2f3d", 0.028]} />

        <Atmosphere />

        {layout.branches.map((b) => (
          <Branch key={b.key} spec={b} births={births} />
        ))}
        {layout.nodes.map((n) => (
          <MemberNode
            key={n.key}
            spec={n}
            births={births}
            labelLayer={labelLayer}
            onFocus={(s) => onFocus(s.position)}
          />
        ))}

        <OrbitControls
          makeDefault
          target={HOME_TARGET}
          enableDamping
          dampingFactor={0.08}
          autoRotateSpeed={0.55}
          minDistance={4}
          maxDistance={32}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI * 0.58}
          autoRotate={!interacting && focus === null}
          onStart={() => {
            window.clearTimeout(idleTimer.current);
            setInteracting(true);
            onFocus(null);
          }}
          onEnd={() => {
            window.clearTimeout(idleTimer.current);
            idleTimer.current = window.setTimeout(
              () => setInteracting(false),
              IDLE_RESUME_MS,
            );
          }}
        />
        <CameraRig focus={focus} />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            intensity={1.15}
            luminanceThreshold={0.22}
            luminanceSmoothing={0.35}
          />
          <Vignette offset={0.28} darkness={0.75} />
        </EffectComposer>
      </Canvas>
      {/* Label nama: di atas kanvas, di bawah panel (z-index terkurung di lapisan ini). */}
      <div
        ref={labelLayer}
        className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
      />
    </div>
  );
}
