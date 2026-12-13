import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AdditiveBlending, Color, Vector3, type Group } from 'three';
import { ROLE_COLOR, type NodeRole, type NodeSpec } from './layout';
import { getGlowTexture, growthProgress, nowSeconds } from './geometry';

const RADIUS: Record<NodeRole, number> = { eyang: 0.3, anak: 0.21, cucu: 0.15, waiting: 0.24 };
const AXIS = new Vector3();
const LABEL_SIZE: Record<NodeRole, number> = { eyang: 34, anak: 27, cucu: 23, waiting: 22 };

interface MemberNodeProps {
  spec: NodeSpec;
  births: RefObject<Map<string, number>>;
  /** Lapisan DOM tetap untuk label, agar akar React label tidak dibuat ulang. */
  labelLayer: RefObject<HTMLDivElement | null>;
  onFocus: (spec: NodeSpec) => void;
}

/** Simpul anggota yang menyala; makin banyak rekaman, makin terang. */
export function MemberNode({ spec, births, labelLayer, onFocus }: MemberNodeProps) {
  const groupRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const color = ROLE_COLOR[spec.role];
  const radius = RADIUS[spec.role];
  const brightness = spec.role === 'waiting' ? 0.6 : 1.4 + Math.min(spec.stories, 6) * 0.35;
  const isWaiting = spec.role === 'waiting';
  const coreColor = useMemo(() => new Color(color).multiplyScalar(brightness), [color, brightness]);
  const [px, py, pz] = spec.position;
  const worldPos = useMemo(() => new Vector3(px, py, pz), [px, py, pz]);

  useFrame(({ clock, camera }) => {
    const p = growthProgress(births.current?.get(spec.growKey), spec.delay, 0.9, nowSeconds());
    const group = groupRef.current;
    if (group) {
      // Muncul dengan sedikit memantul, lalu "bernapas" pelan.
      const pop = p < 1 ? p * (1 + 0.35 * Math.sin(p * Math.PI)) : 1;
      const breathe = 1 + 0.06 * Math.sin(clock.elapsedTime * 1.6 + spec.position[0]);
      group.scale.setScalar(Math.max(0.0001, pop * breathe));
      group.visible = p > 0;
    }
    const label = labelRef.current;
    if (label) {
      // Ukuran label dibatasi: tidak raksasa saat dekat, tidak hilang saat jauh.
      // Label di sisi belakang pohon meredup, agar keluarga di depan mudah dibaca.
      const dist = camera.position.distanceTo(worldPos);
      AXIS.set(0, worldPos.y, 0);
      const behind = dist - camera.position.distanceTo(AXIS);
      const size = Math.min(1.15, Math.max(0.55, 13 / dist));
      const depth = Math.min(1, Math.max(0.28, 0.8 - behind / 5));
      label.style.transform = `scale(${size.toFixed(3)})`;
      label.style.opacity = String(p * depth);
    }
  });

  return (
    <group ref={groupRef} position={spec.position} visible={false}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onFocus(spec);
        }}
      >
        <sphereGeometry args={[radius, 20, 20]} />
        <meshBasicMaterial
          color={coreColor}
          toneMapped={false}
          transparent={isWaiting}
          opacity={isWaiting ? 0.55 : 1}
          wireframe={isWaiting}
        />
      </mesh>
      <sprite scale={radius * (isWaiting ? 5 : 9)}>
        <spriteMaterial
          map={getGlowTexture()}
          color={color}
          blending={AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={isWaiting ? 0.25 : 0.75}
          toneMapped={false}
        />
      </sprite>
      <Html position={[0, radius + 0.25, 0]} center portal={labelLayer as RefObject<HTMLElement>} zIndexRange={[20, 0]}>
        <div
          ref={labelRef}
          onClick={() => onFocus(spec)}
          className="pointer-events-auto cursor-pointer select-none whitespace-nowrap text-center font-hand leading-none"
          style={{
            opacity: 0,
            transformOrigin: '50% 100%',
            fontSize: LABEL_SIZE[spec.role],
            fontWeight: spec.role === 'eyang' ? 700 : 500,
            color: isWaiting ? '#9fb4b8' : '#f4fff9',
            textShadow: `0 0 10px ${color}, 0 0 22px ${color}99, 0 1px 2px #000`,
          }}
        >
          {spec.name}
          {spec.showFamily && (
            <div style={{ fontSize: 17, fontWeight: 500, color: '#bfe9dc', marginTop: 2 }}>{spec.familyName}</div>
          )}
        </div>
      </Html>
    </group>
  );
}
