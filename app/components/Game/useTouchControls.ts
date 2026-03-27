'use client';

import { useEffect, useState, useCallback, MutableRefObject } from 'react';

/**
 * Hook that detects touch devices and provides handlers
 * that write into the same keysRef the keyboard uses.
 */
export function useTouchControls(
  keysRef: MutableRefObject<{ [key: string]: boolean }>
) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  const press = useCallback(
    (code: string) => {
      keysRef.current[code] = true;
    },
    [keysRef]
  );

  const release = useCallback(
    (code: string) => {
      keysRef.current[code] = false;
    },
    [keysRef]
  );

  return { isTouchDevice, press, release };
}
