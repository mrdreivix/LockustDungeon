import { useEffect, useRef, useState } from 'react';
import { sceneTime } from '../../render/core/sceneClock';

/**
 * Scene time of the last change of `key` — for a puff of smoke when Pufek changes clothes or
 * gear. None on arrival, so nothing puffs when the room opens.
 */
export function useChangeTime(key: string): number | undefined {
  const previous = useRef(key);
  const [changedAt, setChangedAt] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (key === previous.current) return;
    previous.current = key;
    setChangedAt(sceneTime());
  }, [key]);
  return changedAt;
}
