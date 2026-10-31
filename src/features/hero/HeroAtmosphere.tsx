import { useDeviceClass } from '../../hooks/useDeviceClass';

export function HeroAtmosphere() {
  const deviceClass =
    useDeviceClass();

  const opacity =
    deviceClass === 'mobile'
      ? 0.055
      : 0.09;

  return (
    <>
      <mesh
        position={[0, 1.1, -4]}
      >
        <planeGeometry
          args={[18, 8]}
        />

        <meshBasicMaterial
          color="#470000"
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </mesh>

      <mesh
        position={[0, -0.8, -1]}
        rotation={[0, 0, 0]}
      >
        <planeGeometry
          args={[13, 5]}
        />

        <meshBasicMaterial
          color="#180000"
          transparent
          opacity={0.05}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}