import { useState, useEffect } from 'react';
import type { Clue } from '../types/game';
import { useIsPhone } from '../utils/responsive';
import { useEscape } from '../utils/keyboard';
import { useLanguage } from '../contexts/LanguageContext';
import type { UIKey } from '../i18n/ui';

interface Props {
  clues: Clue[];
  discoveredIds: string[];
  onClose: () => void;
}

const CLUE_TYPE_KEYS: Record<Clue['type'], UIKey> = {
  photo: 'boardPhotograph',
  note: 'boardFieldNote',
  screenshot: 'boardScreenshot',
  witness: 'boardStatement',
};

// Pin positions in % of the board, enough for the seven clues of the largest case
const PINS = [
  { x: 14, y: 6, rotation: -3 },
  { x: 38, y: 9, rotation: 2 },
  { x: 62, y: 5, rotation: -2 },
  { x: 86, y: 9, rotation: 3 },
  { x: 26, y: 54, rotation: 3 },
  { x: 50, y: 57, rotation: -3 },
  { x: 74, y: 53, rotation: 2 },
];

// String connections between related clues of case 1
const CONNECTIONS = [
  ['phone-notification', 'sender-number'],
  ['phone-notification', 'suspicious-website'],
  ['suspicious-website', 'browser-indicator'],
  ['suspicious-website', 'fridge-note'],
  ['sender-number', 'fridge-note'],
];


export default function EvidenceBoard({ clues, discoveredIds, onClose }: Props) {
  const isMobile = useIsPhone();
  const { t, lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => { setTimeout(() => setOpen(true), 60); }, []);

  const discovered = clues.filter((c) => discoveredIds.includes(c.id));

  const handleClose = () => {
    setOpen(false);
    setTimeout(onClose, 500);
  };
  useEscape(handleClose);

  // A clue keeps its place on the board, whatever order the clues are found in
  const pinOf = (id: string) => PINS[clues.findIndex((c) => c.id === id) % PINS.length];

  // Cases without their own connections get one thread through the clues found so far
  const hasOwnConnections = CONNECTIONS.some(([a]) => clues.some((c) => c.id === a));
  const strings = hasOwnConnections
    ? CONNECTIONS.filter((pair) => pair.every((id) => discoveredIds.includes(id)))
    : discovered.slice(1).map((clue, i) => [discovered[i].id, clue.id]);

  if (isMobile) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col" style={{ background: 'rgba(4,3,2,0.97)' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid rgba(245,166,35,0.15)' }}>
          <span className="font-detective text-xs tracking-widest uppercase" style={{ color: 'var(--accent)' }}>
            {t('evidenceBoardTitle')}
          </span>
          <div className="flex items-center gap-4">
            <span className="font-detective text-xs" style={{ color: 'var(--text-muted)', opacity: 0.5 }}>
              {discovered.length}/{clues.length}
            </span>
            <button onClick={handleClose} className="font-detective text-xs tracking-widest uppercase px-3 py-1" style={{ border: '1px solid rgba(245,166,35,0.3)', color: 'var(--accent)' }}>
              {t('boardClose')}
            </button>
          </div>
        </div>
        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {discovered.length === 0 && (
            <div className="text-center py-12">
              <div className="text-2xl mb-2">📌</div>
              <div className="font-detective text-sm" style={{ color: 'rgba(245,166,35,0.9)' }}>{t('boardNoEvidence')}</div>
            </div>
          )}
          {discovered.map((clue) => {
            const typeColor = ({ photo: '#7ABF6A', note: '#F5A623', screenshot: '#4A90D9', witness: '#B98FD4' } as Record<string, string>)[clue.type] ?? '#F5A623';
            return (
              <div key={clue.id} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${typeColor}25`, padding: '12px 14px' }}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-base">{clue.icon}</span>
                  <div className="font-detective" style={{ color: typeColor, opacity: 0.85, fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
                    {t(CLUE_TYPE_KEYS[clue.type]).toLocaleUpperCase(lang)}
                  </div>
                </div>
                <div className="font-detective mb-1" style={{ color: 'var(--text-primary)', fontSize: 'var(--fs-label)' }}>{clue.label}</div>
                <div className="font-serif italic" style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-label)', lineHeight: 1.55 }}>{clue.shortDesc}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(4,3,2,0.88)' }}
    >
      {/* Board container */}
      <div
        className="relative transition-all duration-700"
        style={{
          opacity: open ? 1 : 0,
          transform: open ? 'scale(1) translateY(0)' : 'scale(0.94) translateY(30px)',
          width: 'min(94vw, 1240px)',
          height: 'min(90vh, 760px)',
        }}
      >
        {/* Corkboard surface */}
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            background: '#8A6238',
            border: '14px solid #3B2612',
            borderRadius: '4px',
            boxShadow: '0 30px 80px rgba(0,0,0,0.8), inset 0 0 40px rgba(0,0,0,0.4)',
          }}
        >
          {/* Cork texture overlay */}
          <CorkTexture />

          {/* Board header */}
          <div
            className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-3 z-20"
            style={{ background: 'rgba(30,14,4,0.88)', borderBottom: '1px solid rgba(255,200,100,0.15)' }}
          >
            <div>
              <span className="font-detective text-xs tracking-[0.3em] uppercase" style={{ color: 'var(--accent)', opacity: 0.8 }}>
                {t('evidenceBoardTitle')}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-detective text-xs tracking-widest" style={{ color: 'var(--text-muted)', opacity: 0.5 }}>
                {discovered.length} / {clues.length} {t('boardEvidenceItems')}
              </span>
              <button
                onClick={handleClose}
                className="font-detective text-xs tracking-widest uppercase px-3 py-1 transition-all duration-200"
                style={{
                  border: '1px solid rgba(245,166,35,0.3)',
                  color: 'var(--accent)',
                  background: 'transparent',
                }}
              >
                {t('boardClose')}
              </button>
            </div>
          </div>

          {/* Empty state */}
          {discovered.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="text-center">
                <div className="font-detective text-2xl mb-3" style={{ color: 'rgba(245,166,35,0.9)' }}>📌</div>
                <div className="font-detective text-sm tracking-widest uppercase" style={{ color: 'rgba(245,166,35,0.9)' }}>
                  {t('boardNoEvidenceCollected')}
                </div>
                <div className="font-serif italic text-xs mt-2" style={{ color: 'rgba(245,166,35,0.9)' }}>
                  {t('boardInvestigateHint')}
                </div>
              </div>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 overflow-y-auto" style={{ top: 48 }}>
            <div className="relative w-full h-full" style={{ minHeight: 520 }}>
              {/* Evidence cards */}
              {discovered.map((clue, i) => (
                <EvidenceCard
                  key={clue.id}
                  clue={clue}
                  {...pinOf(clue.id)}
                  isHighlighted={hoveredId === clue.id}
                  animDelay={i * 0.08}
                  onHover={setHoveredId}
                />
              ))}

              {/* Red string from pin to pin, behind the papers so it never crosses their text */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-[5]" aria-hidden="true">
                {strings.map(([a, b]) => {
                  const from = pinOf(a);
                  const to = pinOf(b);
                  const isHighlighted = hoveredId === a || hoveredId === b;
                  return (
                    <line
                      key={`${a}-${b}`}
                      x1={`${from.x}%`}
                      y1={`${from.y}%`}
                      x2={`${to.x}%`}
                      y2={`${to.y}%`}
                      stroke={isHighlighted ? '#FF5A45' : '#C8281E'}
                      strokeWidth={isHighlighted ? 3 : 2}
                      style={{ filter: 'drop-shadow(0 2px 1px rgba(0,0,0,0.45))' }}
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Pin legend */}
          <div
            className="absolute bottom-2 right-3 flex [@media(max-height:560px)]:hidden items-center gap-4 z-20 px-3 py-1.5"
            style={{ background: 'rgba(30,14,4,0.75)' }}
          >
            <LegendItem color="#F5A623" label={t('boardFieldNote')} />
            <LegendItem color="#4A90D9" label={t('boardScreenshot')} />
            <LegendItem color="#7ABF6A" label={t('boardPhotograph')} />
            <LegendItem color="#B98FD4" label={t('boardStatement')} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EvidenceCard({
  clue, x, y, rotation, isHighlighted, animDelay, onHover,
}: {
  clue: Clue;
  x: number;
  y: number;
  rotation: number;
  isHighlighted: boolean;
  animDelay: number;
  onHover: (id: string | null) => void;
}) {
  const { t, lang } = useLanguage();
  const typeColor = {
    photo: '#7ABF6A',
    note: '#F5A623',
    screenshot: '#4A90D9',
    witness: '#B98FD4',
  }[clue.type];

  return (
    <div
      className="evidence-card absolute"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: 'min(23%, 232px)',
        transform: `translateX(-50%) rotate(${rotation}deg) scale(${isHighlighted ? 1.05 : 1})`,
        transformOrigin: 'top center',
        transition: 'transform 0.2s ease',
        zIndex: isHighlighted ? 20 : 10,
      }}
      onMouseEnter={() => onHover(clue.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="pin-drop" style={{ animationDelay: `${animDelay}s` }}>
        {/* Thumbtack */}
        <div
          className="absolute left-1/2 z-20"
          style={{
            top: -9,
            width: 18,
            height: 18,
            marginLeft: -9,
            borderRadius: '50%',
            background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${typeColor} 45%)`,
            boxShadow: '0 3px 5px rgba(0,0,0,0.55)',
          }}
        />

        {/* Paper */}
        <div
          style={{
            background: 'linear-gradient(#F6EFDD, #EADFC4)',
            borderTop: `6px solid ${typeColor}`,
            boxShadow: isHighlighted ? '0 14px 28px rgba(0,0,0,0.55)' : '0 6px 14px rgba(0,0,0,0.45)',
            padding: '14px 14px 16px',
          }}
        >
          <div className="font-detective mb-1.5" style={{ color: '#5C4A33', letterSpacing: '0.06em', fontSize: '0.8125rem' }}>
            {clue.icon} {t(CLUE_TYPE_KEYS[clue.type]).toLocaleUpperCase(lang)}
          </div>
          <div className="font-detective leading-tight mb-2" style={{ color: '#1D1710', fontSize: '1rem' }}>
            {clue.label}
          </div>
          <div className="font-serif italic" style={{ color: '#4A3D2C', fontSize: '0.9375rem', lineHeight: 1.35 }}>
            {clue.shortDesc}
          </div>
        </div>
      </div>
    </div>
  );
}

function CorkTexture() {
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
      {/* Base cork color already on parent */}
      {/* Subtle grain marks */}
      {Array.from({ length: 60 }).map((_, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: `${(i * 17.3 + 3) % 100}%`,
            top: `${(i * 13.7 + 8) % 100}%`,
            width: `${1 + (i % 3)}px`,
            height: `${6 + (i % 8) * 3}px`,
            background: i % 3 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,200,100,0.04)',
            borderRadius: '2px',
            transform: `rotate(${(i * 37) % 180}deg)`,
          }}
        />
      ))}
      {/* Darker edge shadow */}
      <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 80px rgba(0,0,0,0.5)' }} />
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, opacity: 0.7 }} />
      <span className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
        {label}
      </span>
    </div>
  );
}
