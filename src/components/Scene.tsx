import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import type { Clue, Level, Detective } from '../types/game';
import type { UIKey } from '../i18n/ui';
import { getDetectiveAvatarEmoji } from '../utils/detective';
import { AVATAR_COLORS } from '../data/characters';
import { useIsPhone, useIsLandscape } from '../utils/responsive';
import { useLanguage } from '../contexts/LanguageContext';
import Inert from './Inert';
import TutorialOverlay from './TutorialOverlay';
import TermText from './TermText';
import KitchenScene from './KitchenScene';
import GamingRoomScene from './GamingRoomScene';
import PriyaHomeOfficeScene from './PriyaHomeOfficeScene';
import CafeOfficeScene from './CafeOfficeScene';
import SchoolITRoomScene from './SchoolITRoomScene';
import TechCorpOfficeScene from './TechCorpOfficeScene';

interface Props {
  level: Level;
  discoveredClues: string[];
  detective?: Detective | null;
  showTutorial: boolean;
  onTutorialDone: () => void;
  onClueDiscovered: (clue: Clue) => void;
  onOpenBoard: () => void;
  onOpenHandbook: () => void;
  onAccuse: () => void;
  onExit?: () => void;
}

const MEMO_VISIBLE_MS = 12000;
const SVG_W = 1440;
const SVG_H = 900;
const LOOK_BUTTON = 44;

export default function Scene({ level, discoveredClues, detective, showTutorial, onTutorialDone, onClueDiscovered, onOpenBoard, onOpenHandbook, onAccuse, onExit }: Props) {
  const isMobile = useIsPhone();
  const isLandscape = useIsLandscape();
  const { t, lang } = useLanguage();
  const [activeClue, setActiveClue] = useState<Clue | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [showHint, setShowHint] = useState(() => {
    try { return localStorage.getItem('ciu-scene-hint-v1') !== 'true'; }
    catch { return true; }
  });
  const [newPin, setNewPin] = useState<string | null>(null);
  const [detectiveComment, setDetectiveComment] = useState<string | null>(null);
  const [showMemo, setShowMemo] = useState(true);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const panRef = useRef<HTMLDivElement>(null);

  const allClues = [...level.clues, ...level.bonusClues];
  // Bonus clues are optional: they must not count towards unlocking the accusation
  const found = level.clues.filter((c) => discoveredClues.includes(c.id)).length;
  const required = level.clues.length;

  const dismissHint = () => {
    setShowHint(false);
    try { localStorage.setItem('ciu-scene-hint-v1', 'true'); } catch { /* storage may be off */ }
  };

  useEffect(() => {
    if (!showHint || showTutorial) return;
    const timer = setTimeout(dismissHint, 3500);
    return () => clearTimeout(timer);
  }, [showHint, showTutorial]);

  // A narrow screen shows only part of the scene: open on the clue nearest the middle
  const startX = level.clues.reduce((best, { x }) => (Math.abs(x - 50) < Math.abs(best - 50) ? x : best), Infinity);
  useLayoutEffect(() => {
    const pan = panRef.current;
    if (pan) pan.scrollLeft = (pan.scrollWidth * startX) / 100 - pan.clientWidth / 2;
  }, [startX]);

  // Which side still hides a clue: without a sign, players on a phone think the visible part is all there is
  const [hidden, setHidden] = useState({ left: false, right: false });
  const cluesOutside = () => {
    const pan = panRef.current;
    // offsetWidth, unlike scrollWidth, does not change while the scene zooms in on a clue
    const width = (pan?.firstElementChild as HTMLElement | null)?.offsetWidth;
    if (!pan || !width) return { left: [], right: [] };
    const xs = allClues.filter((c) => !discoveredClues.includes(c.id))
      .map((c) => (width * c.x) / 100 - pan.scrollLeft)
      .sort((a, b) => a - b);
    const atEnd = pan.scrollLeft + pan.clientWidth >= width - 1;
    return {
      left: pan.scrollLeft > 0 ? xs.filter((x) => x < LOOK_BUTTON) : [],
      right: atEnd ? [] : xs.filter((x) => x > pan.clientWidth - LOOK_BUTTON),
    };
  };
  const updateHidden = () => {
    const outside = cluesOutside();
    const left = outside.left.length > 0;
    const right = outside.right.length > 0;
    if (left !== hidden.left || right !== hidden.right) setHidden({ left, right });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(updateHidden, [discoveredClues, level.id]);
  useEffect(() => {
    window.addEventListener('resize', updateHidden);
    return () => window.removeEventListener('resize', updateHidden);
  });
  const look = (side: 'left' | 'right') => {
    const pan = panRef.current;
    const x = side === 'left' ? cluesOutside().left.pop() : cluesOutside().right[0];
    if (pan && x !== undefined) pan.scrollBy({ left: x - pan.clientWidth / 2, behavior: 'smooth' });
  };

  // Tutorial, hint and memo overlap on small screens, so they take turns in that order
  const memoVisible = showMemo && !showTutorial && !showHint;
  useEffect(() => {
    if (!memoVisible) return;
    const timer = setTimeout(() => setShowMemo(false), MEMO_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [memoVisible]);

  const handleClueClick = (clue: Clue) => {
    if (showHint) dismissHint();
    setShowMemo(false);
    setActiveClue(clue);
    setZoomed(true);
    if (!discoveredClues.includes(clue.id)) {
      onClueDiscovered(clue);
      setNewPin(clue.id);
      setTimeout(() => setNewPin(null), 2500);
      if (clue.detectiveComment) {
        setDetectiveComment(clue.detectiveComment);
        setTimeout(() => setDetectiveComment(null), 5000);
      }
    }
  };

  const handleClose = () => {
    setActiveClue(null);
    setZoomed(false);
  };

  const avatarEmoji = detective ? getDetectiveAvatarEmoji(detective.avatar) : '🕵️';
  const avatarColor = detective ? (AVATAR_COLORS[detective.avatar] ?? '#F5A623') : '#F5A623';

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: '#0A0806' }}>
      <Inert when={activeClue !== null || showExitConfirm}>
        {/* Scene background — keeps its 1440×900 ratio, so narrow screens can pan to every clue */}
        <div ref={panRef} onScroll={updateHidden} className="absolute inset-0 overflow-x-auto overflow-y-hidden">
          <div
            className="relative transition-all duration-700"
            style={{
              height: '100%',
              minWidth: '100%',
              aspectRatio: `${SVG_W} / ${SVG_H}`,
              transform: zoomed ? 'scale(1.06)' : 'scale(1)',
              filter: zoomed ? 'blur(2px) brightness(0.6)' : 'brightness(1)',
              transformOrigin: activeClue ? `${activeClue.x}% ${activeClue.y}%` : 'center center',
            }}
          >
            {level.id === 1 && <KitchenScene />}
            {level.id === 2 && <GamingRoomScene />}
            {level.id === 3 && <PriyaHomeOfficeScene />}
            {level.id === 4 && <CafeOfficeScene />}
            {level.id === 5 && <SchoolITRoomScene />}
            {level.id === 6 && <TechCorpOfficeScene />}

            <AtmosphericParticles />
            <div className="vignette" />
            <div className="scanlines" />
            <div className="noise-overlay" />

            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse at 22% 45%, rgba(255,230,160,0.06) 0%, transparent 55%)' }}
            />

            <svg
              className="absolute inset-0 w-full h-full"
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="xMidYMid slice"
              style={{ pointerEvents: 'none' }}
            >
              {allClues.map((clue) => (
                <SVGHotspot
                  key={clue.id}
                  clue={clue}
                  discovered={discoveredClues.includes(clue.id)}
                  onClick={handleClueClick}
                  isMobile={isMobile}
                />
              ))}
            </svg>
          </div>
        </div>

        {(['left', 'right'] as const).map((side) => hidden[side] && (
          <button
            key={side}
            onClick={() => look(side)}
            aria-label={t(side === 'left' ? 'sceneLookLeft' : 'sceneLookRight')}
            className="absolute z-30 font-detective"
            style={{ [side]: 0, top: '38%', width: LOOK_BUTTON, height: 64, fontSize: '1.6rem', color: 'var(--accent)', background: 'var(--panel)', border: '1px solid rgba(245,166,35,0.6)' }}
          >
            {side === 'left' ? '‹' : '›'}
          </button>
        ))}

        {/* HUD */}
        <HUD
          level={level}
          found={found}
          required={required}
          detective={detective}
          onOpenBoard={onOpenBoard}
          onOpenHandbook={onOpenHandbook}
          onAccuse={onAccuse}
          onExitRequest={onExit ? () => setShowExitConfirm(true) : undefined}
          showHint={showHint && !showTutorial}
          newPin={newPin}
          isMobile={isMobile}
          isLandscape={isLandscape}
          t={t}
        />
      </Inert>

      {/* Exit confirmation */}
      {showExitConfirm && (
        <div className="absolute inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(4,3,2,0.88)' }}>
          <div style={{ background: '#14100A', border: '1px solid rgba(245,166,35,0.3)', padding: '28px 28px 24px', maxWidth: 360, width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
            <div className="font-detective text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--accent)', fontSize: 'var(--fs-label)' }}>
              {t('leaveInvestigation')}
            </div>
            <p className="font-serif italic mb-6" style={{ color: 'var(--text-secondary)', fontSize: 'var(--fs-body)', lineHeight: 1.6 }}>
              {t('leaveWarning')}
            </p>
            <div className="flex gap-3">
              <button
                autoFocus
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 font-detective text-xs tracking-widest uppercase py-2.5 transition-all duration-200"
                style={{ border: '1px solid rgba(255,255,255,0.3)', color: 'var(--text-secondary)', background: 'transparent', letterSpacing: '0.1em', fontSize: 'var(--fs-label)' }}
              >
                {t('keepGoing')}
              </button>
              <button
                onClick={onExit}
                className="flex-1 font-detective text-xs tracking-widest uppercase py-2.5 transition-all duration-200"
                style={{ border: '1px solid rgba(224,90,71,0.5)', color: 'var(--danger)', background: 'rgba(224,90,71,0.06)', letterSpacing: '0.1em', fontSize: 'var(--fs-label)' }}
              >
                {t('returnToOfficeBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detective memo (first impression on entering scene) */}
      {!isMobile && memoVisible && level.detectiveMemo && (
        <div
          className="absolute pointer-events-none z-30 fade-in"
          style={{
            bottom: 80,
            left: 24,
            right: 24,
            maxWidth: 560,
            background: 'var(--panel)',
            border: `1px solid ${avatarColor}80`,
            padding: '14px 18px',
          }}
        >
          <div className="flex items-start gap-2.5">
            <span className="text-lg flex-shrink-0">{avatarEmoji}</span>
            <div>
              <div className="font-detective" style={{ color: avatarColor, fontSize: 'var(--fs-label)', letterSpacing: '0.1em', marginBottom: 4 }}>
                {detective ? `DET. ${detective.name.toLocaleUpperCase(lang)} · ${t('sceneInitialObs')}` : `${t('detectiveTitle').toLocaleUpperCase(lang)} · ${t('sceneInitialObs')}`}
              </div>
              <p className="font-serif italic" style={{ color: 'var(--text-primary)', lineHeight: 1.55, fontSize: 'var(--fs-body)' }}>
                "{level.detectiveMemo}"
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Detective commentary (appears when clue discovered) */}
      {!isMobile && detectiveComment && !activeClue && (
        <div
          className="absolute z-40 fade-in pointer-events-none"
          style={{
            bottom: 80,
            left: 24,
            maxWidth: 520,
            background: 'var(--panel)',
            border: `1px solid ${avatarColor}80`,
            padding: '12px 16px',
          }}
        >
          <div className="flex items-start gap-2">
            <span className="text-base flex-shrink-0">{avatarEmoji}</span>
            <p className="font-serif italic" style={{ color: 'var(--text-primary)', lineHeight: 1.55, fontSize: 'var(--fs-body)' }}>
              "{detectiveComment}"
            </p>
          </div>
        </div>
      )}

      {/* Clue card */}
      {activeClue && (
        <ClueCard
          clue={activeClue}
          onClose={handleClose}
          isNew={newPin === activeClue.id}
          detective={detective}
        />
      )}

      {/* First-time tutorial (level 1 only) */}
      {showTutorial && !activeClue && !showExitConfirm && (
        <TutorialOverlay onDone={onTutorialDone} />
      )}
    </div>
  );
}

function SVGHotspot({ clue, discovered, onClick, isMobile }: { clue: Clue; discovered: boolean; onClick: (c: Clue) => void; isMobile: boolean }) {
  const { t } = useLanguage();
  const [hovered, setHovered] = useState(false);

  // Convert percentage clue coordinates to SVG viewBox units so the browser
  // handles xMidYMid slice transforms automatically (fixes mobile position drift)
  const cx = (clue.x / 100) * SVG_W;
  const cy = (clue.y / 100) * SVG_H;
  const hwBase = ((clue.hitW ?? 6) / 100) * SVG_W;
  const hhBase = ((clue.hitH ?? 8) / 100) * SVG_H;
  const hw = isMobile ? hwBase * 1.35 : hwBase;
  const hh = isMobile ? hhBase * 1.35 : hhBase;

  const r = hovered ? (isMobile ? 24 : 14) : (isMobile ? 18 : 8);
  const opacity = hovered ? 1 : 0.9;
  const fill = discovered ? 'rgba(122,191,106,0.9)' : 'rgba(245,166,35,1)';
  const glowFull = discovered ? 'rgba(122,191,106,0.8)' : 'rgba(245,166,35,0.8)';
  const glowIdle = discovered ? 'rgba(122,191,106,0.3)' : 'rgba(245,166,35,0.3)';

  return (
    <g
      className="clue-hotspot"
      role="button"
      tabIndex={0}
      aria-label={discovered ? `${clue.label}, ${t('hotspotExamined')}` : clue.label}
      onClick={() => onClick(clue)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        onClick(clue);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {/* Invisible hit area */}
      <rect
        x={cx - hw / 2}
        y={cy - hh / 2}
        width={hw}
        height={hh}
        fill="transparent"
      />
      <rect
        className="focus-ring"
        x={cx - hw / 2}
        y={cy - hh / 2}
        width={hw}
        height={hh}
        rx={6}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={4}
        style={{ filter: 'drop-shadow(0 0 3px #000)' }}
      />
      {/* Visual indicator dot */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={fill}
        stroke="#0A0806"
        strokeWidth={2.5}
        opacity={opacity}
        style={{
          transition: 'opacity 0.3s',
          filter: hovered
            ? `drop-shadow(0 0 ${isMobile ? 12 : 8}px ${glowFull})`
            : isMobile
              ? `drop-shadow(0 0 5px ${glowIdle})`
              : 'none',
        }}
      />
      {/* Desktop hover label */}
      {hovered && !isMobile && (
        <foreignObject
          x={cx - 250}
          y={cy - hhBase / 2 - 52}
          width={500}
          height={40}
          overflow="visible"
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(10,8,6,0.92)',
              border: '1px solid rgba(245,166,35,0.4)',
              color: '#F5A623',
              fontSize: '1.1rem',
              letterSpacing: '0.05em',
              padding: '4px 14px',
              whiteSpace: 'nowrap',
              display: 'inline-block',
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
              fontFamily: '"Special Elite", serif',
            }}
          >
            {discovered && <span style={{ color: '#7ABF6A' }}>✓ </span>}
            {clue.label}
          </div>
        </foreignObject>
      )}
    </g>
  );
}

function HUD({
  level, found, required, detective, onOpenBoard, onOpenHandbook, onAccuse, onExitRequest, showHint, newPin, isMobile, isLandscape, t,
}: {
  level: Level; found: number; required: number; detective?: Detective | null;
  onOpenBoard: () => void; onOpenHandbook: () => void; onAccuse: () => void;
  onExitRequest?: () => void;
  showHint: boolean; newPin: string | null; isMobile: boolean; isLandscape: boolean;
  t: (key: UIKey) => string;
}) {
  const canAccuse = found >= required;

  return (
    <>
      {/* Top gradient — visual only, passes through taps */}
      <div
        className="absolute top-0 left-0 right-0 z-29 pointer-events-none"
        style={{ height: isMobile ? 70 : 100, background: 'linear-gradient(to bottom, rgba(10,8,6,0.9) 0%, transparent 100%)' }}
      />
      {/* Top bar content */}
      <div
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between"
        style={{
          padding: isLandscape ? '4px 10px' : isMobile ? '8px 12px' : '16px 24px',
          pointerEvents: 'none',
        }}
      >
        <div className="flex items-start gap-3">
          {onExitRequest && (
            <button
              onClick={onExitRequest}
              className="font-detective text-xs tracking-widest uppercase flex-shrink-0 transition-all duration-200"
              style={{
                color: 'var(--text-primary)',
                background: 'var(--panel)',
                letterSpacing: '0.1em',
                fontSize: 'var(--fs-label)',
                padding: '10px 14px',
                minHeight: 44,
                minWidth: 44,
                pointerEvents: 'auto',
              }}
              aria-label={t('returnToOfficeBtn')}
            >
              {isMobile ? '←' : t('returnToOffice')}
            </button>
          )}
          <div style={{ pointerEvents: 'none', background: 'var(--panel)', padding: isMobile ? '6px 10px' : '8px 14px' }}>
            {!isMobile && detective && (
              <div className="font-detective text-xs mb-0.5" style={{ color: 'var(--text-secondary)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
                Det. {detective.name} · {level.investigationLabel}
              </div>
            )}
            <div className="font-detective uppercase" style={{ color: 'var(--accent)', letterSpacing: '0.08em', fontSize: isMobile ? 'var(--fs-label)' : 'var(--fs-body)' }}>
              {t('caseLabel')} {String(level.id).padStart(2, '0')} — {level.title}
            </div>
            {!isMobile && (
              <div className="font-serif italic mt-0.5" style={{ color: 'var(--text-secondary)', fontSize: 'var(--fs-body)' }}>
                {t('victimName')}: {level.victim.name}{level.victim.age > 0 && `, ${level.victim.age}`}
              </div>
            )}
          </div>
        </div>

        {/* Clue indicator */}
        {isMobile ? (
          <span className="font-detective" style={{ color: 'var(--accent)', background: 'var(--panel)', padding: '6px 10px', fontSize: 'var(--fs-body)', pointerEvents: 'none' }}>
            {found}/{required}
          </span>
        ) : (
          <div className="flex items-center gap-2" style={{ pointerEvents: 'none', background: 'var(--panel)', padding: '10px 14px' }}>
            {Array.from({ length: required }).map((_, i) => (
              <div key={i} className="transition-all duration-500" style={{ width: 10, height: 10, borderRadius: '50%', background: i < found ? 'var(--accent)' : 'rgba(245,166,35,0.35)', boxShadow: i < found ? '0 0 8px rgba(245,166,35,0.6)' : 'none' }} />
            ))}
            <span className="font-detective ml-2" style={{ color: 'var(--text-primary)', letterSpacing: '0.08em', fontSize: 'var(--fs-body)' }}>
              {found}/{required} {t('sceneCluesHUD')}
            </span>
          </div>
        )}
      </div>

      {/* Bottom gradient — visual only, passes through taps */}
      <div
        className="absolute bottom-0 left-0 right-0 z-29 pointer-events-none"
        style={{ height: isMobile ? 70 : 100, background: 'linear-gradient(to top, rgba(10,8,6,0.95) 0%, transparent 100%)' }}
      />
      {/* Bottom bar content */}
      <div
        className="absolute bottom-0 left-0 right-0 z-30 flex items-center justify-between"
        style={{
          padding: isLandscape ? '4px 10px' : isMobile ? '8px 12px' : '16px 24px',
          pointerEvents: 'none',
        }}
      >
        {!isMobile && (
          <div className="font-detective uppercase" style={{ color: 'var(--text-secondary)', background: 'var(--panel)', padding: '8px 14px', letterSpacing: '0.08em', fontSize: 'var(--fs-label)', pointerEvents: 'none' }}>
            {level.location}
          </div>
        )}
        <div className={`flex items-center gap-2 ${isMobile ? 'w-full justify-end' : ''}`} style={{ pointerEvents: 'none' }}>
          <HudButton onClick={onOpenHandbook} label={t('handbook')} icon="📓" isMobile={isMobile || isLandscape} />
          <HudButton onClick={onOpenBoard} label={t('evidenceBoard')} icon="📌" highlight={!!newPin} isMobile={isMobile || isLandscape} />
          {canAccuse && <HudButton onClick={onAccuse} label={t('makeAccusation')} icon="⚖" danger />}
        </div>
      </div>

      {/* Hint — sits above clues, so it must let clicks through */}
      {showHint && (
        <div
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 text-center fade-in pointer-events-none"
        >
          <div
            className="font-detective tracking-widest uppercase"
            style={{
              color: 'var(--accent)',
              background: 'var(--panel)',
              border: '1px solid rgba(245,166,35,0.45)',
              padding: isMobile ? '10px 20px' : '12px 28px',
              letterSpacing: '0.1em',
              fontSize: 'var(--fs-label)',
              boxShadow: '0 0 24px rgba(245,166,35,0.12), 0 4px 20px rgba(0,0,0,0.6)',
              whiteSpace: isMobile ? 'normal' : 'nowrap',
              width: isMobile ? '80vw' : undefined,
            }}
          >
            ✦ {isMobile && !isLandscape ? t('sceneTapHint') : t('sceneClickHint')}
          </div>
        </div>
      )}

      {/* New clue notification */}
      {newPin && (
        <div className="absolute top-20 right-6 z-40 pin-drop pointer-events-none" style={{ background: 'rgba(10,8,6,0.95)', border: '1px solid rgba(245,166,35,0.6)', padding: isMobile ? '6px 10px' : '10px 18px', boxShadow: '0 0 30px rgba(245,166,35,0.2)' }}>
          <span className="font-detective uppercase" style={{ color: 'var(--accent)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
            {t('sceneEvidencePinned')}
          </span>
        </div>
      )}
    </>
  );
}

function HudButton({ onClick, label, icon, highlight = false, danger = false, isMobile = false }: { onClick: () => void; label: string; icon: string; highlight?: boolean; danger?: boolean; isMobile?: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={label}
      className={`font-detective uppercase transition-all duration-300 flex items-center justify-center gap-2 ${highlight ? 'glow-pulse' : ''}`}
      style={{
        border: `1px solid ${danger ? hovered ? 'rgba(224,90,71,1)' : 'rgba(224,90,71,0.8)' : hovered ? 'rgba(245,166,35,1)' : 'rgba(245,166,35,0.6)'}`,
        background: hovered ? (danger ? '#3A1712' : '#33250F') : 'var(--panel)',
        color: danger ? '#FF9484' : 'var(--accent)',
        letterSpacing: '0.08em',
        fontSize: 'var(--fs-label)',
        minHeight: 44,
        minWidth: 44,
        padding: isMobile ? '8px 10px' : '8px 18px',
        pointerEvents: 'auto',
      }}
    >
      <span style={{ fontSize: isMobile ? '1rem' : undefined }}>{icon}</span>
      {!isMobile && label}
    </button>
  );
}

// One responsive card: a bottom sheet on phones, a centred dialog from `sm` up
function ClueCard({ clue, onClose, isNew, detective }: { clue: Clue; onClose: () => void; isNew: boolean; detective?: Detective | null }) {
  const { t, lang } = useLanguage();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus({ preventScroll: true }); }, []);

  const typeColor = { photo: '#7ABF6A', note: '#F5A623', screenshot: '#6FAEEA', witness: '#C9A5E0' }[clue.type];
  const typeLabel = { photo: t('boardPhotograph'), note: t('boardFieldNote'), screenshot: t('boardScreenshot'), witness: t('boardStatement') }[clue.type];
  const avatarColor = detective ? (AVATAR_COLORS[detective.avatar] ?? '#F5A623') : '#F5A623';

  return (
    <div
      className="absolute inset-0 z-50 flex items-end sm:items-center justify-center fade-in-fast"
      style={{ background: 'rgba(5,4,3,0.72)' }}
      onClick={onClose}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clue-card-title"
        className="w-full sm:max-w-2xl sm:mx-6 flex flex-col rounded-t-xl sm:rounded-none"
        style={{
          maxHeight: '88%',
          background: 'linear-gradient(135deg, #14100A 0%, #0E0C08 100%)',
          border: `1px solid ${typeColor}80`,
          boxShadow: `0 20px 60px rgba(0,0,0,0.8), 0 0 40px ${typeColor}15`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between flex-shrink-0" style={{ borderBottom: `1px solid ${typeColor}40`, background: `${typeColor}10` }}>
          <div>
            <div className="font-detective uppercase mb-1" style={{ color: typeColor, letterSpacing: '0.1em', fontSize: 'var(--fs-label)' }}>{typeLabel}</div>
            <h3 id="clue-card-title" className="font-detective" style={{ color: 'var(--text-primary)', fontSize: 'var(--fs-title)' }}>{clue.label}</h3>
          </div>
          <div className="text-3xl" aria-hidden="true">{clue.icon}</div>
        </div>

        <div className="overflow-y-auto min-h-0">
          {/* Short desc */}
          <div className="px-4 sm:px-6 py-3 font-serif italic" style={{ color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.12)', fontSize: 'var(--fs-body)' }}>
            "{clue.shortDesc}"
          </div>

          {/* Detail */}
          <p className="px-4 sm:px-6 py-4 sm:py-5 font-sans" style={{ color: 'var(--text-primary)', lineHeight: 1.65, fontSize: 'var(--fs-body)' }}>
            <TermText text={clue.detail} />
          </p>

          {/* Detective observation */}
          {clue.detectiveComment && (
            <div className="px-4 py-3 mx-4 sm:mx-6 mb-4 flex items-start gap-2" style={{ background: `${avatarColor}14`, border: `1px solid ${avatarColor}60` }}>
              {detective && <span className="text-base flex-shrink-0" aria-hidden="true">{getDetectiveAvatarEmoji(detective.avatar)}</span>}
              <div>
                <div className="font-detective mb-1" style={{ color: avatarColor, fontSize: 'var(--fs-label)', letterSpacing: '0.1em' }}>
                  {detective ? `DET. ${detective.name.toLocaleUpperCase(lang)}` : t('detectiveTitle').toLocaleUpperCase(lang)} · {t('sceneObservation')}
                </div>
                <p className="font-serif italic" style={{ color: 'var(--text-primary)', lineHeight: 1.55, fontSize: 'var(--fs-body)' }}>
                  "<TermText text={clue.detectiveComment} />"
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <span className="font-detective uppercase" style={{ color: isNew ? 'var(--success)' : 'var(--text-secondary)', letterSpacing: '0.08em', fontSize: 'var(--fs-label)' }}>
            {isNew ? t('scenePinnedBoard') : t('scenePreviousExamined')}
          </span>
          <button
            ref={closeRef}
            onClick={onClose}
            className="font-detective uppercase px-5 transition-all duration-200"
            style={{ border: '1px solid rgba(245,166,35,0.7)', color: 'var(--accent)', background: 'transparent', letterSpacing: '0.1em', fontSize: 'var(--fs-label)', minHeight: 44 }}
          >
            {t('sceneClose')}
          </button>
        </div>
      </div>
    </div>
  );
}

function AtmosphericParticles() {
  return (
    <div className="absolute inset-0 pointer-events-none z-5">
      {Array.from({ length: 15 }).map((_, i) => (
        <div
          key={i}
          className="absolute particle"
          style={{
            left: `${(i * 17 + 10) % 90}%`,
            bottom: `${(i * 23 + 5) % 40}%`,
            width: i % 3 === 0 ? 3 : 2,
            height: i % 3 === 0 ? 3 : 2,
            borderRadius: '50%',
            background: i % 4 === 0 ? 'rgba(255,230,180,0.25)' : 'rgba(255,255,255,0.1)',
            animationDuration: `${8 + (i % 5) * 2}s`,
            animationDelay: `${(i * 0.7) % 6}s`,
          }}
        />
      ))}
    </div>
  );
}
