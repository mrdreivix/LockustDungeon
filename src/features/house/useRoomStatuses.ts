import { useMemo } from 'react';
import { ROOMS, roomStatus, type RoomId, type RoomStatus } from '../../domain/house';
import { useGameState } from '../../state/react/gameContext';

/** Status of every room for the current player progress. */
export function useRoomStatuses(): Readonly<Record<RoomId, RoomStatus>> {
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  return useMemo(
    () =>
      Object.fromEntries(
        ROOMS.map((room) => [room.id, roomStatus(room, { totalStudyMs })]),
      ) as Record<RoomId, RoomStatus>,
    [totalStudyMs],
  );
}
