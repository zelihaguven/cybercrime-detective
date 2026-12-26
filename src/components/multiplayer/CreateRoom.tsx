import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { getOrCreatePlayerId } from '../../utils/roomCode';
import { createRoom } from '../../utils/roomActions';

interface Props {
  onRoomCreated: (code: string) => void;
  onBack: () => void;
  defaultName?: string;
}

export default function CreateRoom({ onRoomCreated, onBack, defaultName = '' }: Props) {
  const { t, lang } = useLanguage();
  const [name, setName] = useState(defaultName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const playerId = getOrCreatePlayerId();
      const { code } = await createRoom(playerId, trimmed);
      onRoomCreated(code);
    } catch (err) {
      const isOffline = err instanceof Error && err.message === 'not_connected';
      setError(t(isOffline ? 'mpErrorConnection' : 'mpErrorGeneric'));
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'radial-gradient(ellipse at center, rgba(8,9,18,0.93) 0%, rgba(8,9,18,0.76) 100%), url(./characters/unit-main-room.webp) center / cover' }}>
      <div className="scanlines absolute inset-0 pointer-events-none opacity-30" />
      <div className="noise-overlay absolute inset-0 pointer-events-none" />

      <div className="relative z-10 w-full max-w-sm mx-auto px-6">
        <div className="text-center mb-8">
          <div className="font-detective text-xs tracking-widest mb-3" style={{ color: 'rgba(245,166,35,0.9)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
            CIU BERLIN · {t('mpCreateRoom').toLocaleUpperCase(lang)}
          </div>
          <h1 className="font-detective text-3xl" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
            {t('mpCreateRoom')}
          </h1>
        </div>

        <div className="mb-6">
          <label className="font-detective text-xs block mb-2" style={{ color: 'rgba(255,255,255,0.72)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
            {t('mpYourName')}
          </label>
          <input
            type="text"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder={t('mpNamePlaceholder')}
            autoFocus
            className="w-full font-detective text-base px-4 py-3 outline-none"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(245,166,35,0.25)',
              color: 'var(--text-primary)',
              letterSpacing: '0.06em',
            }}
          />
          {name.trim().length > 0 && name.trim().length < 2 && (
            <div className="font-detective text-xs mt-1" style={{ color: 'var(--danger)', fontSize: 'var(--fs-label)' }}>
              {t('nameMinError')}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 font-detective text-xs" style={{ background: 'rgba(224,90,71,0.08)', border: '1px solid rgba(224,90,71,0.3)', color: 'var(--danger)', fontSize: 'var(--fs-label)' }}>
            {error}
          </div>
        )}

        <button
          onClick={handleCreate}
          disabled={loading || name.trim().length < 2}
          className="w-full font-detective text-sm tracking-widest uppercase py-3.5 mb-4 transition-all duration-200"
          style={{
            background: loading || name.trim().length < 2 ? 'rgba(245,166,35,0.04)' : 'rgba(245,166,35,0.1)',
            border: `1px solid rgba(245,166,35,${loading || name.trim().length < 2 ? '0.15' : '0.5'})`,
            color: loading || name.trim().length < 2 ? 'rgba(245,166,35,0.3)' : 'var(--accent)',
            letterSpacing: '0.22em',
            cursor: loading || name.trim().length < 2 ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? t('mpCreating') : t('mpCreateRoom')}
        </button>

        <div className="flex justify-center">
          <button
            onClick={onBack}
            disabled={loading}
            className="font-detective text-xs tracking-widest"
            style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            {t('mpBack')}
          </button>
        </div>
      </div>
    </div>
  );
}
