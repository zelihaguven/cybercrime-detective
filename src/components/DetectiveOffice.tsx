import { useEffect, useRef, useState } from 'react';
import type { Detective, Level } from '../types/game';
import { RANK_KEYS, getRankProgress, getRankColor } from '../utils/detective';
import { OUTFIT_ACCENT_COLORS } from './CharacterSVG';
import CharacterSVG from './CharacterSVG';
import VictimPortrait from './VictimPortrait';
import { useIsMobile } from '../utils/responsive';
import { useLanguage } from '../contexts/LanguageContext';
import type { UIKey } from '../i18n/ui';
import { BADGES } from '../data/badges';
import { SPECIALTIES } from '../data/characters';

const DIFFICULTY_COLORS = { easy: '#7ABF6A', medium: '#F5A623', hard: '#E05A47' };
const DIFFICULTY_LABEL_KEYS = { easy: 'difficultyEasy' as const, medium: 'difficultyMedium' as const, hard: 'difficultyHard' as const };

interface Props {
  detective: Detective;
  levels: Level[];
  onSelectCase: (levelId: number) => void;
  onNewDetective: () => void;
}

export default function DetectiveOffice({ detective, levels, onSelectCase, onNewDetective }: Props) {
  const isMobile = useIsMobile();
  const { t, lang } = useLanguage();
  // The next case is chosen already, so the button that opens it is there from the start
  const [selected, setSelected] = useState((levels[detective.completedCases.length] ?? levels[0]).id);

  const { progress } = getRankProgress(detective.xp);
  const rankColor = getRankColor(detective.rank);
  const avatarColor = OUTFIT_ACCENT_COLORS[detective.appearance?.outfitColor ?? detective.avatar] ?? '#F5A623';

  const isLocked = (idx: number) => idx > detective.completedCases.length;
  const isSolved = (id: number) => detective.completedCases.includes(id);
  const isNext = (idx: number) => idx === detective.completedCases.length;

  if (isMobile) {
    return (
      <div className="absolute inset-0 overflow-y-auto" style={{ background: 'linear-gradient(rgba(8,10,18,0.78), rgba(8,8,14,0.9)), url(./characters/unit-main-room.webp) center / cover' }}>
        <div className="scanlines fixed inset-0 pointer-events-none opacity-30" />
        {/* Compact header */}
        <div className="relative z-10 px-4 pt-4 pb-3" style={{ borderBottom: '1px solid rgba(245,166,35,0.09)', background: 'rgba(6,4,8,0.88)' }}>
          <div className="flex items-center gap-3">
            {detective.photo
              ? <img src={`./characters/${detective.photo}.webp`} alt={detective.name} style={{ width: 48, height: 60, objectFit: 'contain', objectPosition: 'bottom' }} />
              : detective.appearance ? <CharacterSVG appearance={detective.appearance} size={48}/> : <span className="text-3xl">🕵️</span>}
            <div className="flex-1 min-w-0">
              <div className="font-detective text-base" style={{ color: 'var(--text-primary)' }}>Det. {detective.name}</div>
              <div className="font-detective" style={{ color: rankColor, fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>{t(RANK_KEYS[detective.rank]).toLocaleUpperCase(lang)}</div>
              <div className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)' }}>{detective.completedCases.length}/{levels.length} {t('casesShort')} · {detective.xp} XP</div>
            </div>
            <button
              onClick={onNewDetective}
              aria-label={t('newDetective')}
              className="font-detective px-2 py-1"
              style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)' }}
            >↺</button>
          </div>
          {/* XP bar */}
          <div className="mt-2" style={{ height: 2, background: 'rgba(255,255,255,0.07)', borderRadius: 2 }}>
            <div style={{ height: '100%', width: `${Math.min(progress * 100, 100)}%`, background: `linear-gradient(90deg, ${rankColor}80 0%, ${rankColor} 100%)`, borderRadius: 2 }} />
          </div>
        </div>
        {/* Case grid */}
        <div className="relative z-10 p-3 grid grid-cols-1 gap-3">
          {levels.map((level, idx) => {
            const solved = isSolved(level.id);
            const locked = isLocked(idx);
            const next = isNext(idx);
            const isSelected = selected === level.id;
            const diffColor = DIFFICULTY_COLORS[level.difficulty];
            return (
              <CaseCard
                key={level.id}
                level={level}
                solved={solved}
                locked={locked}
                isNext={next}
                isSelected={isSelected}
                onClick={() => { if (!locked) setSelected(level.id); }}
                onOpen={() => { if (!locked) onSelectCase(level.id); }}
                diffColor={diffColor}
              />
            );
          })}
        </div>
        {/* Selected case open button */}
        <div className="sticky bottom-0 p-3 z-20" style={{ background: 'linear-gradient(to top, rgba(8,6,8,0.98) 0%, transparent 100%)' }}>
          <button
            onClick={() => onSelectCase(selected)}
            className="w-full font-detective text-sm py-3 tracking-widest uppercase"
            style={{ background: '#4A3210', border: '1px solid rgba(245,166,35,0.7)', color: 'var(--accent)', letterSpacing: '0.12em' }}
          >
            {t('openCaseFile')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0"
      style={{ background: 'linear-gradient(rgba(8,10,18,0.78), rgba(8,8,14,0.9)), url(./characters/unit-main-room.webp) center / cover', overflow: 'hidden' }}
    >
      {/* Office atmosphere glow */}
      <div className="absolute pointer-events-none" style={{ top: '30%', left: '50%', transform: 'translate(-50%, -50%)', width: 700, height: 300, background: 'radial-gradient(ellipse, rgba(255,180,60,0.025) 0%, transparent 70%)' }} />
      <div className="scanlines absolute inset-0 pointer-events-none opacity-30" />
      <div className="noise-overlay absolute inset-0 pointer-events-none" />

      <div className="relative z-10 h-full flex">
        {/* ── Sidebar ── */}
        <aside
          style={{
            width: 250,
            borderRight: '1px solid rgba(245,166,35,0.09)',
            background: 'rgba(6,4,8,0.88)',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            overflowY: 'auto',
          }}
        >
          {/* Unit badge */}
          <div className="mb-4">
            <div className="font-detective text-xs" style={{ color: 'rgba(245,166,35,0.9)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>CIU BERLIN</div>
            <div className="font-detective text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.72)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>{t('cyberDivision')}</div>
          </div>

          {/* Detective card */}
          <div style={{ background: 'rgba(255,255,255,0.025)', border: `1px solid ${avatarColor}20`, padding: '12px', marginBottom: 16 }}>
            <div className="flex justify-center mb-2">
              {detective.photo
                ? <img src={`./characters/${detective.photo}.webp`} alt={detective.name} style={{ width: 80, height: 100, objectFit: 'contain', objectPosition: 'bottom' }} />
                : detective.appearance
                  ? <CharacterSVG appearance={detective.appearance} size={80}/>
                  : <span className="text-4xl">🕵️</span>}
            </div>
            <div className="text-center">
              <div className="font-detective text-sm" style={{ color: 'var(--text-primary)', letterSpacing: '0.06em' }}>
                Det. {detective.name}
              </div>
              <div className="font-detective mt-1" style={{ color: rankColor, fontSize: 'var(--fs-label)', letterSpacing: '0.08em', opacity: 0.85 }}>
                {t(RANK_KEYS[detective.rank]).toLocaleUpperCase(lang)}
              </div>
            </div>
            {/* XP bar */}
            <div className="mt-3">
              <div className="flex justify-between mb-1.5">
                <span className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>XP</span>
                <span className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)' }}>{detective.xp}</span>
              </div>
              <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', borderRadius: 2 }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(progress * 100, 100)}%`,
                    background: `linear-gradient(90deg, ${rankColor}80 0%, ${rankColor} 100%)`,
                    boxShadow: `0 0 8px ${rankColor}50`,
                    borderRadius: 2,
                    transition: 'width 0.8s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="space-y-2 mb-5">
            {[
              { label: t('casesSolved'), value: detective.completedCases.length, color: '#7ABF6A' },
              { label: t('openCasesLabel'), value: levels.length - detective.completedCases.length, color: '#E05A47' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex justify-between items-center">
                <span className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>{label}</span>
                <span className="font-detective text-sm" style={{ color }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Specialty perk */}
          {(() => {
            const spec = SPECIALTIES[detective.specialty ?? 0];
            const SPECIALTY_CLUE_TYPES = ['screenshot', 'witness', 'note', 'photo'];
            const clueType = SPECIALTY_CLUE_TYPES[detective.specialty ?? 0];
            const CLUE_ICONS: Record<string, string> = { screenshot: '🖥️', witness: '🗣️', note: '📄', photo: '📷' };
            return (
              <div className="mb-4 px-3 py-2" style={{ background: 'rgba(185,143,212,0.05)', border: '1px solid rgba(185,143,212,0.15)' }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <span style={{ fontSize: '0.85rem' }}>{spec.icon}</span>
                  <span className="font-detective" style={{ color: 'rgba(185,143,212,0.8)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
                    {t('specialty').toLocaleUpperCase(lang)}
                  </span>
                </div>
                <div className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.06em' }}>
                  {t(`specialty${detective.specialty ?? 0}` as UIKey)}
                </div>
                <div className="font-detective mt-1" style={{ color: 'rgba(185,143,212,0.55)', fontSize: 'var(--fs-label)', letterSpacing: '0.06em' }}>
                  {CLUE_ICONS[clueType]} {t(`specialtyPerk${detective.specialty ?? 0}` as UIKey)}
                </div>
              </div>
            );
          })()}

          {/* Badges */}
          <div className="mb-4">
            <div className="font-detective mb-2" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
              {t('badgesTitle')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BADGES.map((badge) => {
                const earned = (detective.earnedBadges ?? []).includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    title={`${badge.name[lang]}: ${badge.desc[lang]}`}
                    style={{
                      width: 32,
                      height: 32,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1rem',
                      background: earned ? 'rgba(245,166,35,0.1)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${earned ? 'rgba(245,166,35,0.35)' : 'rgba(255,255,255,0.07)'}`,
                      opacity: earned ? 1 : 0.5,
                      cursor: 'default',
                    }}
                  >
                    {badge.icon}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unit members */}
          <div className="mt-auto">
            <div className="font-detective mb-3" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>{t('unitOnDuty')}</div>
            <div className="flex justify-between">
              {[
                { id: 'weber', name: 'Weber', color: '#7FA8EA' },
                { id: 'mia', name: 'Mia', color: '#7ABF6A' },
                { id: 'jonas', name: 'Jonas', color: '#D4A070' },
              ].map(({ id, name, color }) => (
                <div key={id} className="text-center">
                  <img src={`./characters/${id}.webp`} alt="" width={52} height={52} style={{ borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', border: `2px solid ${color}`, background: '#141A24' }} />
                  <div className="font-detective mt-1" style={{ color, fontSize: 'var(--fs-label)' }}>{name}</div>
                </div>
              ))}
            </div>

            <button
              onClick={onNewDetective}
              className="w-full font-detective text-xs tracking-widest uppercase py-2 mt-5 transition-all duration-200"
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.07)',
                color: 'rgba(255,255,255,0.72)',
                letterSpacing: '0.18em',
                fontSize: 'var(--fs-label)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'rgba(224,90,71,0.7)'; e.currentTarget.style.borderColor = 'rgba(224,90,71,0.3)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.72)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
            >
              {t('newDetective')}
            </button>
          </div>
        </aside>

        {/* ── Main: Investigation Board ── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div
            className="flex items-center justify-between px-8 py-5"
            style={{ borderBottom: '1px solid rgba(245,166,35,0.07)' }}
          >
            <div>
              <h2 className="font-detective text-2xl" style={{ color: 'var(--text-primary)', letterSpacing: '0.06em' }}>
                {t('investigationBoard')}
              </h2>
              <p className="font-serif italic text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('casesSummary')
                  .replace('{done}', String(detective.completedCases.length))
                  .replace('{total}', String(levels.length))
                  .replace('{open}', String(levels.length - detective.completedCases.length))}
              </p>
            </div>
            <button
              onClick={() => onSelectCase(selected)}
              className="font-detective text-sm tracking-widest uppercase px-6 py-3 transition-all duration-300"
              style={{
                background: 'rgba(245,166,35,0.1)',
                border: '1px solid rgba(245,166,35,0.5)',
                color: 'var(--accent)',
                letterSpacing: '0.22em',
                boxShadow: '0 0 28px rgba(245,166,35,0.12)',
              }}
            >
              {t('openCaseFile')}
            </button>
          </div>

          {/* Cork board */}
          <div
            className="flex-1 p-8 overflow-auto"
            style={{
              background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 29px, rgba(255,255,255,0.012) 30px), repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 29px, rgba(255,255,255,0.012) 30px)',
            }}
          >
            <div className="grid gap-6" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {levels.map((level, idx) => {
                const solved = isSolved(level.id);
                const locked = isLocked(idx);
                const next = isNext(idx);
                const isSelected = selected === level.id;
                const diffColor = DIFFICULTY_COLORS[level.difficulty];

                return (
                  <CaseCard
                    key={level.id}
                    level={level}
                    solved={solved}
                    locked={locked}
                    isNext={next}
                    isSelected={isSelected}
                    onClick={() => { if (!locked) setSelected(level.id); }}
                    onOpen={() => { if (!locked) onSelectCase(level.id); }}
                    diffColor={diffColor}
                  />
                );
              })}

              {/* Placeholder slots */}
              {Array.from({ length: Math.max(0, 6 - levels.length) }).map((_, i) => (
                <div
                  key={`ph-${i}`}
                  style={{
                    background: 'rgba(255,255,255,0.01)',
                    border: '1px dashed rgba(255,255,255,0.04)',
                    minHeight: 180,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2 opacity-10">🔒</div>
                    <div className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>{t('classified')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CaseCardProps {
  level: Level;
  solved: boolean;
  locked: boolean;
  isNext: boolean;
  isSelected: boolean;
  onClick: () => void;
  onOpen: () => void;
  diffColor: string;
}

function CaseCard({ level, solved, locked, isNext, isSelected, onClick, onOpen, diffColor }: CaseCardProps) {
  const [hovered, setHovered] = useState(false);
  const { t } = useLanguage();
  const cardRef = useRef<HTMLButtonElement>(null);

  // The office opens on the next case; on a phone that one can be far down the list
  useEffect(() => { if (isSelected) cardRef.current?.scrollIntoView({ block: 'nearest' }); }, [isSelected]);

  const accentColor = solved ? '#7ABF6A' : locked ? '#9AA3AF' : isNext ? '#F5A623' : '#999';

  return (
    <button
      ref={cardRef}
      aria-pressed={isSelected}
      className="relative text-left transition-all duration-300 scroll-mb-20"
      style={{
        background: locked
          ? 'rgba(16,20,30,0.75)'
          : solved
          ? 'rgba(20,34,28,0.9)'
          : isSelected
          ? 'rgba(66,46,18,0.94)'
          : hovered
          ? 'rgba(38,42,56,0.95)'
          : 'rgba(24,28,40,0.92)',
        border: `1px solid ${
          locked ? 'rgba(255,255,255,0.14)' :
          isSelected ? 'rgba(245,166,35,0.5)' :
          solved ? 'rgba(122,191,106,0.5)' :
          isNext ? 'rgba(245,166,35,0.6)' :
          'rgba(255,255,255,0.08)'
        }`,
        boxShadow: isSelected
          ? '0 0 28px rgba(245,166,35,0.12)'
          : solved
          ? '0 0 16px rgba(122,191,106,0.06)'
          : isNext && !locked
          ? '0 0 20px rgba(245,166,35,0.08)'
          : 'none',
        cursor: locked ? 'not-allowed' : 'pointer',
        opacity: locked ? 0.75 : 1,
        padding: 0,
      }}
      onClick={onClick}
      onDoubleClick={onOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={locked ? t('caseLockedHint') : `${t('caseOpenHint')}: ${level.title}`}
    >
      {/* Thumbtack */}
      <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10" style={{ width: 10, height: 10 }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: solved ? '#7ABF6A' : isNext ? '#F5A623' : '#444', boxShadow: solved ? '0 0 8px rgba(122,191,106,0.6)' : isNext ? '0 0 8px rgba(245,166,35,0.5)' : 'none' }} />
      </div>

      <div style={{ padding: '20px 18px 16px' }}>
        {/* Case number + type */}
        <div className="flex items-center justify-between mb-3">
          <div className="font-detective" style={{ color: accentColor, fontSize: 'var(--fs-label)', letterSpacing: '0.08em', opacity: locked ? 0.5 : 0.8 }}>
            {t('caseLabel')} {String(level.id).padStart(2, '0')}
          </div>
          <div
            className="font-detective px-2 py-0.5"
            style={{
              background: `${diffColor}14`,
              border: `1px solid ${diffColor}30`,
              color: diffColor,
              fontSize: 'var(--fs-label)',
              letterSpacing: '0.15em',
              opacity: locked ? 0.75 : 1,
            }}
          >
            {t(DIFFICULTY_LABEL_KEYS[level.difficulty])}
          </div>
        </div>

        {/* Picture + title */}
        <div className="flex gap-4 mb-4">
          <div style={{ width: 96, height: 96, flexShrink: 0, border: '4px solid #E9E1CC', background: '#1A2230', boxShadow: '0 4px 12px rgba(0,0,0,0.5)', transform: 'rotate(-2deg)' }}>
            {locked
              ? <LockedPicture />
              : <VictimPortrait levelId={level.id} name={level.victim.name} emoji={level.victim.emoji} size="100%" />}
          </div>
          <div className="min-w-0 break-words">
            <h3 className="font-detective mb-1" style={{ color: 'var(--text-primary)', fontSize: 'var(--fs-body)', letterSpacing: '0.02em', lineHeight: 1.25 }}>
              {level.title}
            </h3>
            <div className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', lineHeight: 1.4 }}>
              {locked ? t('victimUnknown') : `${level.victim.name}${level.victim.age > 0 ? `, ${level.victim.age}` : ''}`}
            </div>
          </div>
        </div>
        <p className="font-serif italic mb-4" style={{ color: 'var(--text-secondary)', fontSize: 'var(--fs-label)', lineHeight: 1.5 }}>
          {level.subtitle}
        </p>

        {/* Status strip */}
        <div
          style={{
            borderTop: `1px solid rgba(255,255,255,0.05)`,
            paddingTop: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div className="font-detective" style={{ color: accentColor, fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
            {locked ? t('caseLockedStatus') : solved ? t('caseSolvedStatus') : isNext ? t('caseActive') : t('casePending')}
          </div>
          {!locked && (
            <div className="font-detective" style={{ color: 'rgba(255,255,255,0.72)', fontSize: 'var(--fs-label)', letterSpacing: '0.08em' }}>
              {t('caseClueCount').replace('{n}', String(level.clues.length))}
            </div>
          )}
        </div>
      </div>

      {/* CLOSED stamp */}
      {solved && (
        <div className="absolute pointer-events-none font-detective px-2" aria-hidden="true" style={{ top: 112, left: 26, transform: 'rotate(-12deg)', border: '2px solid #8FE07C', background: 'rgba(10,24,16,0.85)', color: '#8FE07C', letterSpacing: '0.12em', fontSize: 'var(--fs-label)' }}>
          {t('stampClosed')}
        </div>
      )}
    </button>
  );
}

function LockedPicture() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }}>
      <rect width="100" height="100" fill="#1D2A38" />
      <path d="M14,100 C16,76 34,70 50,70 C66,70 84,76 86,100 Z M50,22 a21,23 0 1 1 0,46 a21,23 0 1 1 0,-46 Z" fill="#0C1520" />
      <rect x="37" y="48" width="26" height="21" rx="3" fill="#8C97A5" />
      <path d="M42,48 V41 a8,8 0 0 1 16,0 V48" fill="none" stroke="#8C97A5" strokeWidth="4.5" />
    </svg>
  );
}
