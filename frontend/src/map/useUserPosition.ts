import { useCallback, useState } from 'react';
import type { LatLng } from './types';

// Asks the browser for the person's position, only when they press "Cerca de mí".
// The position stays in memory: it is not sent to the server nor saved anywhere.
export function useUserPosition() {
  const [position, setPosition] = useState<LatLng | null>(null);

  // Resolves with the position, or with null when the person denies it or the browser cannot give it
  const request = useCallback(
    (): Promise<LatLng | null> =>
      new Promise((resolve) => {
        if (!('geolocation' in navigator)) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            const point = { lat: coords.latitude, lng: coords.longitude };
            setPosition(point);
            resolve(point);
          },
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
        );
      }),
    []
  );

  return { position, request };
}
