import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import {
  useRef,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import type { Group } from 'three';
import {
  SRGBColorSpace,
  LinearMipmapLinearFilter,
  LinearFilter,
  ShaderMaterial,
  DoubleSide,
  MathUtils,
} from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';

export function HeroLogo() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const logoTexturePath = isMobile
    ? '/assets/brand/pregame-logo-mobile.png'
    : '/assets/brand/pregame-logo.png';
  const texture = useTexture(logoTexturePath);

  texture.colorSpace =
    SRGBColorSpace;

  // 8x anisotropic filtering provides crisp letterforms and metallic edges at all angles
  texture.anisotropy = 8;

  // Ensure high quality minification and magnification filtering
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;

  const material = useMemo(
    () =>
      new ShaderMaterial({
        defines: {
          IS_MOBILE: isMobile ? 1 : 0,
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,

        uniforms: {
          uMap: {
            value: texture,
          },

          uOpacity: {
            value: 1,
          },

          uBrightness: {
            value: 1.32,
          },

          uShinePosition: {
            value: -1.25,
          },

          uShineStrength: {
            value: 0.24,
          },

          uShineWidth: {
            value: 0.045,
          },
        },

        vertexShader: `
          varying vec2 vUv;

          void main() {
            vUv = uv;

            gl_Position =
              projectionMatrix *
              modelViewMatrix *
              vec4(position, 1.0);
          }
        `,

        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uOpacity;
          uniform float uBrightness;
          uniform float uShinePosition;
          uniform float uShineStrength;
          uniform float uShineWidth;

          varying vec2 vUv;

          void main() {
            vec4 color = texture2D(uMap, vUv);

            float luminance = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));

            // Use the maximum color channel to derive shape rather than luminance.
            // This prevents dark reds from becoming transparent (removing excessive glass effect)
            // and ensures the letterforms remain solid and opaque.
            float maxChannel = max(color.r, max(color.g, color.b));
            
            // Maintain crisp anti-aliased letterform edges without blurring or eroding fine details
            float shapeMask = smoothstep(0.005, 0.035, maxChannel);
            
            // Combine with texture alpha in case it's a transparent PNG
            float alpha = min(color.a, shapeMask);

            // Enhance the deep crimson / ruby red
            // We isolate the mid/dark tones (avoiding silver highlights) to inject rich color
            float isHighlight = smoothstep(0.55, 0.85, luminance);
            float midtoneMask = 1.0 - isHighlight;

            // Deepen and enrich the red material
            // Boost red slightly, and suppress green/blue for a deep ruby/crimson tint
            color.r = mix(color.r, color.r * 1.15, midtoneMask);
            color.g = mix(color.g, color.g * 0.65, midtoneMask);
            color.b = mix(color.b, color.b * 0.75, midtoneMask);

            color.rgb *= uBrightness;

            // Existing metallic shine and reflection logic
            float diagonal = vUv.x + vUv.y * 0.82;
            float distanceFromShine = diagonal - uShinePosition;
            float shine = exp(-pow(distanceFromShine, 2.0) / uShineWidth);

            color.rgb += vec3(1.0, 0.9, 0.82) * shine * uShineStrength * smoothstep(0.02, 0.12, alpha);

            gl_FragColor = vec4(color.rgb, alpha * uOpacity);
          }
        `,
      }),
    [texture, isMobile],
  );

  const group =
    useRef<Group>(null);

  const isActive = useRef(
    (() => {
      const state = useExperienceStore.getState();
      return (
        state.activeSceneIndex === 0 ||
        (state.activeSceneIndex === 1 && state.scrollProgress < 0.85)
      );
    })()
  );

  // Hidden website credit state
  const [showCredit, setShowCredit] = useState(false);
  const clickCountRef = useRef(0);
  const lastClickTimeRef = useRef(0);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    // Only process primary click/tap (left button on mouse, or tap on touch)
    if (typeof event.button === 'number' && event.button !== 0) {
      return;
    }

    const now = Date.now();
    const elapsed = now - lastClickTimeRef.current;
    lastClickTimeRef.current = now;

    // Reset count if taps are no longer quick (>= 500ms apart)
    if (elapsed < 500) {
      clickCountRef.current += 1;
    } else {
      clickCountRef.current = 1;
    }

    if (clickCountRef.current === 5) {
      clickCountRef.current = 0;
      setShowCredit(true);

      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
      hideTimeoutRef.current = setTimeout(() => {
        setShowCredit(false);
      }, 2500);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = useExperienceStore.subscribe((state) => {
      isActive.current =
        state.activeSceneIndex === 0 ||
        (state.activeSceneIndex === 1 && state.scrollProgress < 0.85);

      if (state.scrollProgress > 0.04 || state.activeSceneIndex !== 0) {
        setShowCredit(false);
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current);
          hideTimeoutRef.current = null;
        }
      }
    });

    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!showCredit || typeof document === 'undefined') return;

    const el = document.createElement('div');
    el.className = 'hero-credit-reveal';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = `
      position: fixed;
      left: 50%;
      top: ${isMobile ? '64vh' : '65vh'};
      transform: translate(-50%, 0);
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: ${isMobile ? '9px 18px' : '10px 22px'};
      border-radius: 9999px;
      background: rgba(8, 8, 8, 0.92);
      border: 1px solid rgba(225, 6, 0, 0.42);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.8), 0 0 18px rgba(225, 6, 0, 0.25);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      pointer-events: none;
      z-index: 9999;
      user-select: none;
      white-space: nowrap;
      transition: opacity 0.3s ease;
    `;

    const dot = document.createElement('span');
    dot.style.cssText = `
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #e10600;
      box-shadow: 0 0 8px #e10600;
      flex-shrink: 0;
    `;

    const text = document.createElement('span');
    text.style.cssText = `
      font-family: Arial Narrow, Arial, sans-serif;
      font-size: ${isMobile ? '12px' : '13.5px'};
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #ffffff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
    `;
    text.textContent = '“Crafted with chaos by Mrityunjay Acharya.”';

    el.appendChild(dot);
    el.appendChild(text);
    document.body.appendChild(el);

    return () => {
      el.remove();
    };
  }, [showCredit, isMobile]);

  useFrame((state) => {
    if (!group.current) {
      return;
    }

    if (!isActive.current) {
      if (group.current.visible) group.current.visible = false;
      return;
    }
    if (!group.current.visible) group.current.visible = true;

    const scrollProgress =
      useExperienceStore.getState()
        .scrollProgress;

    const eased =
      scrollProgress *
      scrollProgress *
      (3 -
        2 *
        scrollProgress);

    const revealProgress = MathUtils.smoothstep(
      scrollProgress,
      0.74,
      0.92,
    );

    const time =
      state.clock.getElapsedTime();

    /*
     * Keep the logo at the approved size,
     * calibrated for mobile to prevent viewport clipping.
     */
    const mobileScale = isMobile ? 0.55 : 1.0;
    const scale =
      (1 +
        eased * 0.08) *
      mobileScale;

    group.current.scale.setScalar(
      scale,
    );

    /*
     * SPATIAL TRAVEL:
     * As the user scrolls down, the PREGAME logo travels upward
     * and exits through the top of the viewport naturally.
     */
    const upwardTravel =
      eased * 6.2;

    group.current.position.y =
      1.02 +
      upwardTravel +
      Math.sin(
        time * 0.32,
      ) *
      0.018;

    /*
     * Very subtle organic rotation (pointer response removed for desktop performance).
     */
    group.current.rotation.y =
      Math.sin(
        time * 0.22,
      ) *
      0.008;

    group.current.rotation.x = 0;

    /*
     * Moving reflection across the logo.
     */
    const automaticSweep =
      -1.3 +
      eased * 2.95;

    const animatedSweep =
      automaticSweep +
      Math.sin(
        time * 0.5,
      ) *
      0.035;

    material.uniforms.uShinePosition.value =
      animatedSweep;

    material.uniforms.uShineStrength.value =
      0.24 +
      eased * 0.5;

    material.uniforms.uShineWidth.value =
      0.035 +
      eased * 0.02;

    /*
     * Physical presence: Full opacity throughout.
     * Departure is 100% spatial.
     */
    material.uniforms.uOpacity.value = 1.0;

    material.uniforms.uBrightness.value =
      1.32 +
      eased * 0.2;
  });

  return (
    <group
      ref={group}
      position={[
        0,
        1.02,
        -0.82,
      ]}
      visible={isActive.current}
    >
      <mesh
        material={material}
        renderOrder={3}
        onClick={handleClick}
      >
        <planeGeometry
          args={[
            7.2,
            4.13,
          ]}
        />
      </mesh>
    </group>
  );
}

if (typeof window !== 'undefined') {
  if (window.innerWidth < 768) {
    useTexture.preload('/assets/brand/pregame-logo-mobile.png');
  } else {
    useTexture.preload('/assets/brand/pregame-logo.png');
  }
}
