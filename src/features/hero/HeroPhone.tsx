import { Float } from '@react-three/drei';

export function HeroPhone() {
  return (
    <Float
      speed={0.6}
      rotationIntensity={0.1}
      floatIntensity={0.18}
    >
      <group
        position={[3.5, -0.65, -1.6]}
        rotation={[0.1, -0.25, 0.16]}
      >
        <mesh castShadow>
          <boxGeometry args={[1.1, 2.15, 0.12]} />

          <meshStandardMaterial
            color="#101010"
            metalness={0.85}
            roughness={0.18}
          />
        </mesh>

        <mesh position={[0, 0, 0.075]}>
          <boxGeometry args={[0.9, 1.85, 0.025]} />

          <meshStandardMaterial
            color="#060606"
            emissive="#180000"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>
    </Float>
  );
}