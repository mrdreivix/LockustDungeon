import { getRoom, unlockProgress, type PlayerProgress, type RoomId } from '../../domain/house';
import { pl } from '../../i18n/pl';

/** Why a room cannot be entered yet — shown when a greyed-out room is tapped. */
export function closedRoomMessage(room: RoomId, progress: PlayerProgress): string {
  const { name } = pl.rooms[room];
  const definition = getRoom(room);
  if (!definition.implemented || !definition.unlock) return pl.common.soonToast(name);
  const { remainingMs } = unlockProgress(definition.unlock, progress);
  return pl.unlock.message(name, definition.unlock, remainingMs);
}
