import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { Room } from '../types/room';

interface UseRoomReturn {
  room: Room | null;
  loading: boolean;
  error: string | null;
  myPlayer: Room['players'][string] | null;
}

export function useRoom(roomCode: string | null, playerId: string): UseRoomReturn {
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRoom(null);
    setError(null);
    if (!roomCode) return;

    function fetchRoom() {
      socket.emit('getRoom', { code: roomCode, playerId }, (err: string | null, data: { room?: Room }) => {
        if (err) {
          setError(err);
        } else if (data?.room) {
          setRoom(data.room);
          setError(null);
        }
      });
    }

    const handleUpdate = (updated: Room) => {
      if (updated.code === roomCode) {
        setRoom(updated);
        setError(null);
      }
    };

    const handleReconnect = () => fetchRoom();

    socket.on('roomUpdate', handleUpdate);
    socket.on('connect', handleReconnect);

    fetchRoom();

    return () => {
      socket.off('roomUpdate', handleUpdate);
      socket.off('connect', handleReconnect);
    };
  }, [roomCode, playerId]);

  const loading = roomCode !== null && !room && !error;
  const myPlayer = room?.players?.[playerId] ?? null;
  return { room, loading, error, myPlayer };
}
