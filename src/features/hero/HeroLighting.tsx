import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';

function HeroGlobalLights({ dirLightRef, spotLightRef, isMobile }: any) {
  return (
    <>

      {/* Large soft frontal source */}
      <directionalLight
        ref={dirLightRef}
        position={[2.5, 8.5, 5.5]}
        intensity={4.8}
        color="#fffdf8"
        castShadow={!isMobile}
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
        shadow-camera-near={1}
        shadow-camera-far={26}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />

      {/* Upper-left silver fill */}
      <pointLight
        position={[-4.5, 4.5, 1.8]}
        intensity={18}
        color="#ffffff"
        distance={14}
        decay={2}
      />

      {/* Red environmental reflection */}
      <pointLight
        position={[-5.5, 1.8, -0.5]}
        intensity={11}
        color="#bd0000"
        distance={13}
        decay={2}
      />

      {/* Right-side red separation */}
      <pointLight
        position={[5.2, 1.8, -1]}
        intensity={9}
        color="#8e0000"
        distance={12}
        decay={2}
      />

      {/* Low silver bounce for dice / floor */}
      <pointLight
        position={[0, -0.25, 4.5]}
        intensity={6}
        color="#e9e9e9"
        distance={9}
        decay={2}
      />

      {/* Main cinematic top spotlight.
          This is deliberately narrow and soft,
          matching the reference image. */}
      <spotLight
        ref={spotLightRef}
        position={[0, 7.8, 0.8]}
        target-position={[0, -0.7, -1.4]}
        intensity={105}
        angle={0.31}
        penumbra={0.82}
        distance={17}
        decay={2}
        color="#fff9ed"
        castShadow={!isMobile}
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-bias={-0.00025}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={17}
      />

      {/* Secondary spotlights provide volumetric edge highlights on desktop */}
      {!isMobile && (
        <>
          <spotLight
            position={[-6.5, 5.5, 2]}
            target-position={[-1.8, -0.8, -1.8]}
            intensity={24}
            angle={0.5}
            penumbra={1}
            distance={15}
            decay={2}
            color="#ffffff"
          />

          <spotLight
            position={[6.5, 5, 1.5]}
            target-position={[1.8, -0.8, -1.8]}
            intensity={19}
            angle={0.52}
            penumbra={1}
            distance={15}
            decay={2}
            color="#ffffff"
          />
        </>
      )}
    </>
  );
}

function PrizeLights() {
  return (
    <>
      {/* ======================================================
          SUBTERRANEAN PRIZE CHAMBER LIGHTING (Y ≈ -6.8)
          ====================================================== */}
      <spotLight
        position={[0, -2.4, 2.8]}
        target-position={[0, -6.8, -0.7]}
        intensity={78}
        angle={0.42}
        penumbra={0.8}
        distance={16}
        decay={2}
        color="#fff9f0"
      />
      {/* Symmetrical silver separation rims restoring crisp highlights and contrast */}
      <pointLight
        position={[-5.2, -5.8, 1.0]}
        intensity={6.0}
        color="#f0f4f8"
        distance={13}
        decay={2}
      />
      <pointLight
        position={[5.2, -5.8, 1.0]}
        intensity={6.0}
        color="#f0f4f8"
        distance={13}
        decay={2}
      />
      <pointLight
        position={[0, -7.8, 3.5]}
        intensity={6}
        color="#e9e9e9"
        distance={10}
        decay={2}
      />
    </>
  );
}

function DiscoLights() {
  return (
    <>
      {/* ======================================================
          SCENE 03 — VILLA PARTY DISCO BALL LIGHTING (Y ≈ -6.8)
          ====================================================== */}
      <spotLight
        position={[0, -2.8, 3.8]}
        target-position={[0, -6.8, 0]}
        intensity={85}
        angle={0.44}
        penumbra={0.75}
        distance={16}
        decay={2}
        color="#f4f8ff"
      />
      <pointLight
        position={[-5.8, -5.8, 1.8]}
        intensity={22}
        color="#e10600"
        distance={15}
        decay={2}
      />
      <pointLight
        position={[5.8, -5.8, 1.8]}
        intensity={18}
        color="#fff0d0"
        distance={15}
        decay={2}
      />
      <pointLight
        position={[0, -8.2, 3.2]}
        intensity={8}
        color="#d0dbe5"
        distance={10}
        decay={2}
      />
    </>
  );
}

function DaresLights() {
  return (
    <>
      {/* ======================================================
          SCENE 04 / 05 / 06 — CONTINUOUS SUBTERRANEAN LIGHTING
          ====================================================== */}
      {/* Scene 04 Mechanics & Champagne Bottle cash illumination */}
      <pointLight
        position={[0, -12.2, 3.8]}
        intensity={10.5}
        color="#f4f8fc"
        distance={16}
        decay={2}
      />
      {/* Scene 05 Dares left crimson rim light */}
      <pointLight
        position={[-5.8, -17.5, 1.5]}
        intensity={14}
        color="#c80815"
        distance={15}
        decay={2}
      />
      {/* Scene 05 Dares right silver rim light */}
      <pointLight
        position={[5.8, -17.5, 1.5]}
        intensity={12}
        color="#f0f4f8"
        distance={15}
        decay={2}
      />
      {/* Scene 05/06 subterranean soft fill */}
      <pointLight
        position={[0, -18.2, 3.8]}
        intensity={7}
        color="#e0e8f0"
        distance={12}
        decay={2}
      />
    </>
  );
}

export function HeroLighting() {
  const isMobile = useDeviceClass() === 'mobile';
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const { gl } = useThree();
  const frameCount = useRef(0);
  const isShadowActive = useRef(true);

  /* Refs for imperative light-group visibility gating.
   * All light groups stay permanently mounted so the Three.js light count
   * never changes (avoiding shader recompilation black frames).
   * Instead, .visible is toggled per-frame via refs. */
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const heroLightsRef = useRef<THREE.Group>(null);
  const prizeLightsRef = useRef<THREE.Group>(null);
  const discoLightsRef = useRef<THREE.Group>(null);
  const daresLightsRef = useRef<THREE.Group>(null);

  // Ensure shadow camera projection matrices are up-to-date on mount
  useEffect(() => {
    if (dirLightRef.current?.shadow?.camera) {
      dirLightRef.current.shadow.camera.updateProjectionMatrix();
    }
    if (spotLightRef.current?.shadow?.camera) {
      spotLightRef.current.shadow.camera.updateProjectionMatrix();
    }
  }, []);

  // Listen to activeSceneIndex to gate shadow rendering when outside shadow scenes
  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      // Visible shadows only exist in Hero (0) and Grand Prize (1) scenes.
      // From Scene 03 onwards, all shadow-casting objects are hidden/exited.
      const shouldBeActive = state.activeSceneIndex <= 2;
      if (isShadowActive.current !== shouldBeActive) {
        isShadowActive.current = shouldBeActive;
        if (!shouldBeActive) {
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = false;
          if (dirLightRef.current?.shadow) {
            dirLightRef.current.shadow.autoUpdate = false;
            dirLightRef.current.shadow.needsUpdate = false;
          }
          if (spotLightRef.current?.shadow) {
            spotLightRef.current.shadow.autoUpdate = false;
            spotLightRef.current.shadow.needsUpdate = false;
          }
        } else {
          gl.shadowMap.autoUpdate = true;
          gl.shadowMap.needsUpdate = true;
          if (dirLightRef.current?.shadow) {
            dirLightRef.current.shadow.needsUpdate = true;
          }
          if (spotLightRef.current?.shadow) {
            spotLightRef.current.shadow.needsUpdate = true;
          }
        }
      }
    });
  }, [gl]);

  useFrame(() => {
    /* ── Imperative light-group visibility gating ──
     * Keeps the Three.js scene light count constant (no shader recompilation)
     * while preventing dormant lights from contributing to rendering. */
    const state = useExperienceStore.getState();
    const idx = state.activeSceneIndex;
    const p1 = state.sceneProgresses[1] ?? 0;
    const p2 = state.sceneProgresses[2] ?? 0;
    const p3 = state.sceneProgresses[3] ?? 0;

    // Ambient light remains continuous across Scene 01 and Scene 02 without dropping
    const ambientVisible = idx <= 1;
    // Hero upper lights remain active during descent and retire at scrollProgress 0.85
    const heroVisible = idx === 0 || (idx === 1 && state.scrollProgress < 0.85);
    // Prize chamber lights illuminate as camera descends toward vault (scrollProgress > 0.20)
    const prizeVisible = (idx === 0 && state.scrollProgress > 0.20) || idx === 1 || (idx === 2 && p2 < 0.20);
    const discoVisible = (idx === 2) || (idx === 1 && p1 > 0.70) || (idx === 3 && p3 < 0.20);
    const daresVisible = idx >= 3;

    if (ambientLightRef.current && ambientLightRef.current.visible !== ambientVisible) {
      ambientLightRef.current.visible = ambientVisible;
    }
    if (heroLightsRef.current && heroLightsRef.current.visible !== heroVisible) {
      heroLightsRef.current.visible = heroVisible;
    }
    if (prizeLightsRef.current && prizeLightsRef.current.visible !== prizeVisible) {
      prizeLightsRef.current.visible = prizeVisible;
    }
    if (discoLightsRef.current && discoLightsRef.current.visible !== discoVisible) {
      discoLightsRef.current.visible = discoVisible;
    }
    if (daresLightsRef.current && daresLightsRef.current.visible !== daresVisible) {
      daresLightsRef.current.visible = daresVisible;
    }

    /* ── Shadow tick-tock management ── */
    if (!isShadowActive.current) {
      if (gl.shadowMap.autoUpdate) {
        gl.shadowMap.autoUpdate = false;
      }
      return;
    }

    const dirShadow = dirLightRef.current?.shadow;
    const spotShadow = spotLightRef.current?.shadow;
    if (!dirShadow || !spotShadow) return;

    const velocity = Math.abs(useExperienceStore.getState().scrollVelocity);
    const isMovingFast = velocity > 0.05;

    if (isMovingFast) {
      // During active scroll transitions, update both for silky smooth fidelity
      dirShadow.autoUpdate = true;
      spotShadow.autoUpdate = true;
      gl.shadowMap.autoUpdate = true;
    } else {
      // During steady floating, alternate shadow updates between directional and spot lights.
      // Cuts the per-frame shadow depth workload from 2x 2048x2048 to 1x 2048x2048!
      gl.shadowMap.autoUpdate = true;
      frameCount.current += 1;
      const isEven = (frameCount.current % 2) === 0;

      dirShadow.autoUpdate = false;
      spotShadow.autoUpdate = false;

      if (isEven) {
        dirShadow.needsUpdate = true;
      } else {
        spotShadow.needsUpdate = true;
      }
    }
  });

  return (
    <>
      {/* Base ambient exposure continuous across Scene 01 and Scene 02 */}
      <ambientLight
        ref={ambientLightRef}
        intensity={0.19}
        color="#d7d7d7"
        visible={useExperienceStore.getState().activeSceneIndex <= 1}
      />
      <group
        ref={heroLightsRef}
        visible={
          useExperienceStore.getState().activeSceneIndex === 0 ||
          (useExperienceStore.getState().activeSceneIndex === 1 &&
            useExperienceStore.getState().scrollProgress < 0.85)
        }
      >
        <HeroGlobalLights dirLightRef={dirLightRef} spotLightRef={spotLightRef} isMobile={isMobile} />
      </group>
      <group
        ref={prizeLightsRef}
        visible={
          (useExperienceStore.getState().activeSceneIndex === 0 &&
            useExperienceStore.getState().scrollProgress > 0.20) ||
          useExperienceStore.getState().activeSceneIndex === 1 ||
          (useExperienceStore.getState().activeSceneIndex === 2 &&
            (useExperienceStore.getState().sceneProgresses[2] ?? 0) < 0.20)
        }
      >
        <PrizeLights />
      </group>
      <group
        ref={discoLightsRef}
        visible={
          useExperienceStore.getState().activeSceneIndex === 2 ||
          (useExperienceStore.getState().activeSceneIndex === 1 &&
            (useExperienceStore.getState().sceneProgresses[1] ?? 0) > 0.70) ||
          (useExperienceStore.getState().activeSceneIndex === 3 &&
            (useExperienceStore.getState().sceneProgresses[3] ?? 0) < 0.20)
        }
      >
        <DiscoLights />
      </group>
      <group
        ref={daresLightsRef}
        visible={useExperienceStore.getState().activeSceneIndex >= 3}
      >
        <DaresLights />
      </group>
    </>
  );
}