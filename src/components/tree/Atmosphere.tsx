import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { AdditiveBlending, type Group } from 'three';
import { getCloudTexture, getGlowTexture, makeClouds } from './geometry';

/** Kabut biru-hijau yang mengelilingi pohon, cahaya di balik batang, dan percikan ungu. */
export function Atmosphere() {
  const cloudsRef = useRef<Group>(null);

  const clouds = useMemo(() => makeClouds(80), []);

  useFrame((_, delta) => {
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.012;
  });

  return (
    <>
      <group ref={cloudsRef}>
        {clouds.map((c) => (
          <sprite key={c.key} position={c.position} scale={c.scale}>
            <spriteMaterial
              map={getCloudTexture()}
              color={c.color}
              transparent
              opacity={c.opacity}
              depthWrite={false}
              rotation={c.rotation}
              fog={false}
            />
          </sprite>
        ))}
      </group>

      {/* Cahaya hidup di balik batang */}
      <sprite position={[0, 1.6, -0.6]} scale={10}>
        <spriteMaterial map={getGlowTexture()} color="#9cff5e" blending={AdditiveBlending} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite position={[0, 6.5, -1.2]} scale={20}>
        <spriteMaterial map={getGlowTexture()} color="#46c9d8" blending={AdditiveBlending} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
      </sprite>

      <Sparkles count={140} scale={[18, 16, 18]} position={[0, 6, 0]} size={5} speed={0.25} opacity={0.85} color="#c3a4ff" />
      <Sparkles count={90} scale={[14, 12, 14]} position={[0, 5, 0]} size={3.5} speed={0.35} opacity={0.7} color="#8ff7e4" />
    </>
  );
}
