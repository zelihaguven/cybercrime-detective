const STORAGE_PLAYER = 'ciu-player-id';
let playerId: string | null = null;

export function getOrCreatePlayerId(): string {
  try { playerId = sessionStorage.getItem(STORAGE_PLAYER) ?? playerId; } catch { /* storage is blocked */ }
  if (!playerId) {
    // Not randomUUID: browsers offer it only on https and localhost
    playerId = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16)).join('-');
    try { sessionStorage.setItem(STORAGE_PLAYER, playerId); } catch { /* storage is blocked */ }
  }
  return playerId;
}
