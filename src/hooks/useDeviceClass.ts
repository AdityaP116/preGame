import { useEffect, useState } from 'react';

export type DeviceClass = 'mobile' | 'desktop';

export function useDeviceClass(): DeviceClass {
  const getDeviceClass = (): DeviceClass =>
    window.matchMedia('(max-width: 768px)').matches
      ? 'mobile'
      : 'desktop';

  const [deviceClass, setDeviceClass] =
    useState<DeviceClass>(() => {
      if (typeof window === 'undefined') {
        return 'desktop';
      }

      return getDeviceClass();
    });

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(max-width: 768px)',
    );

    const update = () => {
      setDeviceClass(
        mediaQuery.matches ? 'mobile' : 'desktop',
      );
    };

    update();
    mediaQuery.addEventListener('change', update);

    return () => {
      mediaQuery.removeEventListener('change', update);
    };
  }, []);

  return deviceClass;
}