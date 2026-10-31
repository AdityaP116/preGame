import { Float } from '@react-three/drei';

export function HeroCameraObject() {
  return (
    <Float
      speed={0.5}
      rotationIntensity={0.14}
      floatIntensity={0.16}
    >
      <group
        position={[-3.7, 1.7, -2.2]}
        rotation={[0.05, 0.35, -0.1]}
      >
        <mesh castShadow>
          <boxGeometry args={[1.45, 0.95, 0.7]} />

          <meshStandardMaterial
            color="#111111"
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>

        <mesh
          position={[0.45, 0, 0.38]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.22, 0.22, 0.12, 32]} />

          <meshStandardMaterial
            color="#050505"
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>

        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[0.42, 0.16, 0.42]} />

          <meshStandardMaterial
            color="#151515"
            metalness={0.7}
            roughness={0.26}
          />
        </mesh>
      </group>
    </Float>
  );
}