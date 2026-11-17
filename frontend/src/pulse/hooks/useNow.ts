import { useEffect, useState } from 'react';

// Current time that refreshes by itself, so "hace 12 min" keeps up to date while the screen is open
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}