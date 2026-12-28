export function getOrCreatePlayerId(): string {
  const stored = sessionStorage.getItem('ciu-player-id');
  if (stored) return stored;
  // Not randomUUID: browsers offer it only on https and localhost
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16)).join('-');
  sessionStorage.setItem('ciu-player-id', id);
  return id;
}
