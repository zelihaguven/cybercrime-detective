import { useEffect, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Room } from '../../types/room';
import { resetRoom } from '../../utils/roomActions';
import { getLevelById } from '../../data/levels';

interface Props {
  room: Room;
  roomCode: string;
  playerId: string;
  onGameStarted: () => void;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export default function MultiplayerResult({ room, roomCode, playerId, onGameStarted, onPlayAgain, onReturnTitle }: Props) {
  const { t, lang } = useLanguage();
  // The host's reset clears the shared result, so keep the finished round
  const [finished] = useState(room);

  // Follow the host into the next round, even from this screen
  useEffect(() => {
    if (room.phase === 'clue-review' && room.status === 'active') onGameStarted();
  }, [room.phase, room.status, onGameStarted]);

  const level = getLevelById(finished.selectedCase, lang);
  const result = finished.accusationResult;
  const correct = result?.correct ?? false;
  const chosenOption = level?.accusationOptions.find((o) => o.id === result?.choice);
  const correctOption = level?.accusationOptions.find((o) => o.id === level.correctAnswer);

  const players = Object.entries(finished.players ?? {});
  const isHost = finished.players?.[playerId]?.isHost ?? false;

  const handlePlayAgain = () => {
    if (isHost) resetRoom(roomCode);
    onPlayAgain();
  };

  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        background: correct
          ? 'radial-gradient(ellipse at 50% 25%, rgba(18,30,18,0.97) 0%, #07050C 65%)'
          : 'radial-gradient(ellipse at 50% 25%, rgba(30,12,10,0.97) 0%, #07050C 65%)',
      }}
    >
      <div className="scanlines absolute inset-0 pointer-events-none opacity-30" />
      <div className="noise-overlay absolute inset-0 pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg mx-auto px-6 py-8">
        {/* Verdict stamp */}
        <div className="text-center mb-7">
          <div
            className="inline-block font-detective px-10 py-4 verdict-stamp"
            style={{
              border: `2px solid ${correct ? 'rgba(122,191,106,0.6)' : 'rgba(224,90,71,0.6)'}`,
              color: correct ? 'rgba(122,191,106,0.9)' : 'rgba(224,90,71,0.9)',
              letterSpacing: '0.35em',
              fontSize: '1.7rem',
              transform: 'rotate(-2deg)',
            }}
          >
            {correct ? t('mpResultCorrect') : t('mpResultWrong')}
          </div>
        </div>

        {/* Accusation summary */}
        <div className="mb-5" style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', padding: '20px' }}>
          <div className="mb-4">
            <div className="font-detective text-xs mb-1" style={{ color: 'rgba(255,255,255,0.72)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
              {t('mpChoiceWas')}
            </div>
            <div className="font-detective text-sm" style={{ color: correct ? '#7ABF6A' : 'var(--danger)', letterSpacing: '0.06em', fontSize: 'var(--fs-label)' }}>
              {chosenOption?.label ?? result?.choice}
            </div>
          </div>
          {!correct && (
            <div>
              <div className="font-detective text-xs mb-1" style={{ color: 'rgba(255,255,255,0.72)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
                {t('mpCorrectWas')}
              </div>
              <div className="font-detective text-sm" style={{ color: '#7ABF6A', letterSpacing: '0.06em', fontSize: 'var(--fs-label)' }}>
                {correctOption?.label}
              </div>
            </div>
          )}
        </div>

        {/* Outcome text */}
        <div className="mb-5 px-4 py-4" style={{ background: correct ? 'rgba(122,191,106,0.04)' : 'rgba(224,90,71,0.04)', border: `1px solid ${correct ? 'rgba(122,191,106,0.15)' : 'rgba(224,90,71,0.15)'}` }}>
          <p className="font-serif italic text-sm" style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.8 }}>
            {correct ? level?.successOutcome : level?.failureOutcome}
          </p>
        </div>

        {/* Team list */}
        <div className="mb-6">
          <div className="font-detective text-xs mb-3" style={{ color: 'rgba(255,255,255,0.72)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
            {t('mpPlayers')}
          </div>
          <div className="flex flex-wrap gap-2">
            {players.map(([id, player]) => (
              <div key={id} className="px-3 py-1.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <span className="font-detective text-xs" style={{ color: id === playerId ? 'var(--accent)' : 'rgba(255,255,255,0.65)', fontSize: 'var(--fs-label)' }}>
                  {player.name}{player.isHost ? ` (${t('mpHost')})` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handlePlayAgain}
            className="flex-1 font-detective text-sm tracking-widest uppercase py-3.5 transition-all duration-200"
            style={{
              background: 'rgba(245,166,35,0.08)',
              border: '1px solid rgba(245,166,35,0.4)',
              color: 'var(--accent)',
              letterSpacing: '0.2em',
            }}
          >
            {t('mpPlayAgain')}
          </button>
          <button
            onClick={onReturnTitle}
            className="font-detective text-xs tracking-widest uppercase px-5 py-3 transition-all duration-200"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.72)',
              letterSpacing: '0.15em',
              fontSize: 'var(--fs-label)',
            }}
          >
            {t('mpReturnTitle')}
          </button>
        </div>
      </div>
    </div>
  );
}
