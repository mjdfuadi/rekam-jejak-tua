import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import type { BranchSpec } from './layout';
import { RADIAL, TUBULAR, growthProgress, nowSeconds, taperedTube } from './geometry';

interface BranchProps {
  spec: BranchSpec;
  births: RefObject<Map<string, number>>;
}

const DURATION: Record<BranchSpec['kind'], number> = {
  trunk: 1.6,
  root: 1.4,
  decor: 1.3,
  family: 1.4,
  anak: 1.1,
  cucu: 0.9,
};

/** Cabang yang "tumbuh" dari pangkal ke ujung (drawRange per segmen tabung). */
export function Branch({ spec, births }: BranchProps) {
  const meshRef = useRef<Mesh>(null);
  const shape = JSON.stringify([spec.points, spec.r0, spec.r1, spec.kind]);
  // Dibangun ulang hanya bila bentuknya berubah, bukan setiap kali data dimuat ulang.
  const geometry = useMemo(() => {
    const [points, r0, r1, kind] = JSON.parse(shape) as [BranchSpec['points'], number, number, BranchSpec['kind']];
    return taperedTube(points, r0, r1, kind);
  }, [shape]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const p = growthProgress(births.current?.get(spec.growKey), spec.delay, DURATION[spec.kind], nowSeconds());
    mesh.visible = p > 0;
    geometry.setDrawRange(0, Math.ceil(p * TUBULAR) * RADIAL * 6);
  });

  return (
    <mesh ref={meshRef} geometry={geometry} visible={false}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </mesh>
  );
}
