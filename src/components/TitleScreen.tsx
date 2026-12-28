import { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useIsPhone } from '../utils/responsive';

interface Props {
  menuOpen: boolean;
  onOpenMenu: () => void;
  onNewGame: () => void;
  onQuickStart: () => void;
  onContinue?: () => void;
  onHandbook: () => void;
  onMultiplayer?: () => void;
  hasDetective?: boolean;
}

export default function TitleScreen({ menuOpen, onOpenMenu, onNewGame, onQuickStart, onContinue, onHandbook, onMultiplayer, hasDetective = false }: Props) {
  const isPhone = useIsPhone();
  const { t } = useLanguage();
  // phase: 0=hidden, 1=tagline, 2=title+slogan+actions
  const [phase, setPhase] = useState(menuOpen ? 2 : 0);
  const [menuVisible, setMenuVisible] = useState(menuOpen);

  useEffect(() => {
    if (menuOpen) return;
    const t1 = setTimeout(() => setPhase(1), 400);
    const t2 = setTimeout(() => setPhase(2), 1000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
    // Runs once: the splash only plays on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSplashClick = () => {
    if (menuOpen || phase < 2) return;
    onOpenMenu();
    setTimeout(() => setMenuVisible(true), 80);
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ background: '#0A0C12', cursor: !menuOpen && phase >= 2 ? 'pointer' : 'default' }}
      onClick={handleSplashClick}
    >
      <OfficeBackground />
      <RainEffect />
      <LampLight />
      <FogLayer />
      <div className="vignette" />
      <div className="scanlines" />
      <div className="noise-overlay" />

      {/* Splash content — the menu has its own title */}
      <div
        className="relative z-20 flex flex-col items-center justify-center h-full pointer-events-none"
        style={{ visibility: menuOpen ? 'hidden' : 'visible' }}
      >

        {/* Unit badge — fades in first */}
        <div
          className="mb-4 transition-all duration-700"
          style={{ opacity: phase >= 1 ? 1 : 0, transform: phase >= 1 ? 'translateY(0)' : 'translateY(-16px)' }}
        >
          <div className="flex items-center gap-3">
            <div style={{ width: 32, height: 1, background: 'rgba(245,166,35,0.4)' }} />
            <span className="font-detective text-xs tracking-[0.12em] whitespace-nowrap uppercase" style={{ color: 'var(--accent)', opacity: 0.85, fontSize: 'var(--fs-label)' }}>
              {t('tagline')}
            </span>
            <div style={{ width: 32, height: 1, background: 'rgba(245,166,35,0.4)' }} />
          </div>
        </div>

        {/* Two-line title: CYBERCRIME / DETECTIVE */}
        <div
          className="text-center transition-all duration-1000"
          style={{ opacity: phase >= 2 ? 1 : 0, transform: phase >= 2 ? 'translateY(0)' : 'translateY(24px)' }}
        >
          <div
            className="font-detective leading-none"
            style={{
              fontSize: isPhone ? '3rem' : 'clamp(3rem, 10vw, 7.5rem)',
              color: 'var(--accent)',
              textShadow: '0 0 80px rgba(245,166,35,0.35), 0 4px 24px rgba(0,0,0,0.9)',
              letterSpacing: '0.06em',
            }}
          >
            CYBERCRIME
          </div>
          <div
            className="font-detective leading-none"
            style={{
              fontSize: 'clamp(2rem, 6.5vw, 5rem)',
              color: 'var(--text-primary)',
              textShadow: '0 0 40px rgba(245,166,35,0.1), 0 4px 20px rgba(0,0,0,0.8)',
              letterSpacing: '0.38em',
              opacity: 0.9,
            }}
          >
            DETECTIVE
          </div>
        </div>

        {/* Slogan */}
        <div
          className="mt-4 transition-all duration-700"
          style={{
            opacity: phase >= 2 ? 1 : 0,
            transform: phase >= 2 ? 'translateY(0)' : 'translateY(10px)',
            transitionDelay: '0.3s',
          }}
        >
          <div className="flex items-center gap-4">
            <div style={{ height: 1, width: 50, background: 'rgba(245,166,35,0.35)' }} />
            <span className="font-serif italic" style={{ color: 'var(--text-muted)', fontSize: 'clamp(0.85rem, 2vw, 1.1rem)' }}>
              {t('titleSlogan')}
            </span>
            <div style={{ height: 1, width: 50, background: 'rgba(245,166,35,0.35)' }} />
          </div>
        </div>

        {/* Splash actions — replaced by the menu once it opens */}
        {phase >= 2 && !menuOpen && (
          <div className="mt-10 flex flex-col items-center gap-5 px-6 w-full max-w-xs pointer-events-auto fade-in">
            <div className="w-full text-center" onClick={(e) => e.stopPropagation()}>
              <TitleButton onClick={onQuickStart} primary label={t('quickStart')} icon="▶" />
              <p className="font-serif italic mt-2" style={{ color: 'var(--text-secondary)', fontSize: 'var(--fs-label)' }}>
                {t('quickStartHint')}
              </p>
            </div>
            <button
              onClick={handleSplashClick}
              className="font-detective tracking-[0.15em] whitespace-nowrap uppercase click-hint-pulse"
              style={{ color: 'var(--accent)', fontSize: 'var(--fs-label)', minHeight: 44 }}
            >
              {t('clickToBegin')}
            </button>
          </div>
        )}
      </div>

      {/* Menu overlay — slides up on click */}
      {menuOpen && <div
        className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none transition-all duration-500"
        style={{
          opacity: menuVisible ? 1 : 0,
          transform: menuVisible ? 'translateY(0)' : 'translateY(30px)',
          background: 'radial-gradient(ellipse at 50% 60%, rgba(7,5,12,0.72) 0%, rgba(7,5,12,0.35) 100%)',
        }}
      >
        {/* Menu title — compact two-line */}
        <div className="text-center mb-8" style={{ pointerEvents: 'none' }}>
          <div
            className="font-detective leading-tight"
            style={{ color: 'var(--accent)', fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', letterSpacing: '0.06em', opacity: 0.9 }}
          >
            CYBERCRIME
          </div>
          <div
            className="font-detective leading-tight"
            style={{ color: 'var(--text-primary)', fontSize: 'clamp(1.4rem, 3vw, 2.2rem)', letterSpacing: '0.35em', opacity: 0.75 }}
          >
            DETECTIVE
          </div>
        </div>

        {/* Nav buttons */}
        <div
          className="flex flex-col gap-3 items-center w-full max-w-xs"
          style={{ pointerEvents: menuVisible ? 'auto' : 'none' }}
          onClick={(e) => e.stopPropagation()}
        >
          {hasDetective ? (
            <>
              <TitleButton onClick={onContinue ?? onNewGame} primary label={t('continueInvestigation')} icon="◈" />
              <TitleButton onClick={onNewGame} label={t('newInvestigation')} icon="⊡" />
            </>
          ) : (
            <>
              <TitleButton onClick={onNewGame} primary label={t('beginInvestigation')} icon="◈" />
              <TitleButton onClick={onQuickStart} label={t('quickStart')} icon="▶" />
            </>
          )}
          <TitleButton onClick={onHandbook} label={t('detectiveHandbook')} icon="⊞" />
          {onMultiplayer && (
            <TitleButton onClick={onMultiplayer} label={t('multiplayerMode')} icon="⊗" />
          )}
        </div>

        {/* Bottom credit */}
        <div
          className="absolute bottom-6 font-sans text-xs"
          style={{ color: 'var(--text-muted)', opacity: 0.8, letterSpacing: '0.08em', pointerEvents: 'none' }}
        >
          {t('creditLine')}
        </div>
      </div>}
    </div>
  );
}

function TitleButton({
  onClick,
  label,
  icon,
  primary = false,
}: {
  onClick: () => void;
  label: string;
  icon: string;
  primary?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="font-detective w-full px-4 py-3 text-sm tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-3"
      style={{
        border: `1px solid ${primary
          ? hovered ? 'rgba(245,166,35,1)' : 'rgba(245,166,35,0.6)'
          : hovered ? 'rgba(245,166,35,0.8)' : 'rgba(245,166,35,0.4)'}`,
        background: primary
          ? hovered ? 'rgba(245,166,35,0.28)' : 'rgba(64,42,12,0.85)'
          : hovered ? 'rgba(245,166,35,0.12)' : 'rgba(10,12,20,0.7)',
        color: primary || hovered ? 'var(--accent)' : 'var(--text-secondary)',
        boxShadow: hovered ? '0 0 30px rgba(245,166,35,0.15), inset 0 0 20px rgba(245,166,35,0.05)' : 'none',
        transform: hovered ? 'translateY(-1px)' : 'translateY(0)',
        letterSpacing: '0.12em',
        fontSize: 'var(--fs-label)',
      }}
    >
      <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>{icon}</span>
      {label}
    </button>
  );
}

function OfficeBackground() {
  return (
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Dark office walls */}
      <rect width="1440" height="900" fill="#1F232D" />

      {/* Floor */}
      <rect y="680" width="1440" height="220" fill="#262933" />
      <rect y="680" width="1440" height="2" fill="#343946" />

      {/* Back wall texture */}
      <rect width="1440" height="680" fill="url(#title-wallGrad)" />
      <defs>
        <linearGradient id="title-wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#222636" />
          <stop offset="100%" stopColor="#272A39" />
        </linearGradient>
      </defs>

      {/* Window frame - left */}
      <rect x="80" y="120" width="220" height="320" rx="4" fill="none" stroke="#333A4D" strokeWidth="12" />
      <rect x="86" y="126" width="208" height="308" fill="#192130" />
      {/* Window cross */}
      <rect x="186" y="126" width="4" height="308" fill="#333A4D" />
      <rect x="86" y="282" width="208" height="4" fill="#333A4D" />
      {/* Night city glow through window */}
      <rect x="86" y="126" width="208" height="308" fill="url(#title-windowGlow)" opacity="0.6" />
      <defs>
        <linearGradient id="title-windowGlow" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#1D314D" />
          <stop offset="60%" stopColor="#20365B" />
          <stop offset="100%" stopColor="#2A3A65" />
        </linearGradient>
      </defs>

      {/* City lights through window */}
      {[100, 120, 145, 170, 200, 225, 250, 270].map((x, i) => (
        <rect
          key={i}
          x={x}
          y={180 + (i % 3) * 30}
          width={3 + (i % 2) * 2}
          height={6 + (i % 3) * 4}
          fill={i % 3 === 0 ? '#FFD07040' : '#4080FF30'}
          rx="1"
        />
      ))}

      {/* Desk */}
      <rect x="200" y="680" width="1040" height="80" rx="4" fill="#3A2C1A" />
      <rect x="200" y="680" width="1040" height="6" fill="#463317" />
      {/* Desk edge highlight */}
      <rect x="200" y="680" width="1040" height="2" fill="#4B3B1E" />

      {/* Desk lamp */}
      <rect x="980" y="560" width="8" height="120" fill="#383127" />
      <rect x="968" y="678" width="32" height="6" rx="2" fill="#383127" />
      {/* Lamp arm */}
      <line x1="984" y1="560" x2="920" y2="510" stroke="#383127" strokeWidth="8" strokeLinecap="round" />
      {/* Lamp head */}
      <ellipse cx="920" cy="510" rx="40" ry="18" fill="#383127" />
      <ellipse cx="920" cy="510" rx="35" ry="14" fill="#493F2D" />

      {/* Lamp glow on desk */}
      <ellipse cx="880" cy="682" rx="160" ry="30" fill="url(#title-lampGlow)" />
      <defs>
        <radialGradient id="title-lampGlow" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#F5A62318" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>

      {/* Case files on desk */}
      {/* Manila folder 1 */}
      <rect x="320" y="655" width="180" height="28" rx="2" fill="#9A7517" transform="rotate(-3, 320, 655)" />
      <rect x="320" y="655" width="180" height="5" rx="2" fill="#A3811C" transform="rotate(-3, 320, 655)" />
      <rect x="330" y="668" width="80" height="3" rx="1" fill="#836315" transform="rotate(-3, 330, 668)" />

      {/* Manila folder 2 */}
      <rect x="500" y="648" width="200" height="32" rx="2" fill="#8E6C14" transform="rotate(2, 500, 648)" />
      <rect x="500" y="648" width="200" height="5" rx="2" fill="#9A7517" transform="rotate(2, 500, 648)" />

      {/* Scattered papers */}
      <rect x="650" y="660" width="120" height="22" rx="1" fill="#3B382E" transform="rotate(-1, 650, 660)" />
      <rect x="654" y="665" width="60" height="2" rx="1" fill="#4B4834" transform="rotate(-1, 654, 665)" />
      <rect x="654" y="670" width="80" height="2" rx="1" fill="#4B4834" transform="rotate(-1, 654, 670)" />

      {/* Coffee mug */}
      <rect x="1100" y="645" width="40" height="38" rx="4" fill="#2F281D" />
      <rect x="1100" y="645" width="40" height="5" rx="4" fill="#392E27" />
      <rect x="1138" y="658" width="12" height="18" rx="6" fill="none" stroke="#2F281D" strokeWidth="3" />
      {/* Steam */}
      <path d="M 1112 640 Q 1115 630 1112 620" stroke="#FFFFFF10" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 1122 638 Q 1125 625 1122 615" stroke="#FFFFFF10" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Magnifying glass */}
      <circle cx="760" cy="668" r="22" fill="none" stroke="#4B3B22" strokeWidth="5" />
      <circle cx="760" cy="668" r="16" fill="#202B34" opacity="0.6" />
      <line x1="776" y1="682" x2="790" y2="698" stroke="#4B3B22" strokeWidth="5" strokeLinecap="round" />

      {/* Bookshelf on right wall */}
      <rect x="1280" y="200" width="160" height="480" fill="#27231F" />
      <rect x="1280" y="200" width="160" height="6" fill="#362F28" />
      {[280, 360, 440, 520, 600].map((y, i) => (
        <rect key={i} x="1280" y={y} width="160" height="4" fill="#362F28" />
      ))}
      {/* Books */}
      {[
        { x: 1285, y: 215, w: 18, h: 62, c: '#652F2F' },
        { x: 1305, y: 220, w: 14, h: 57, c: '#2D4961' },
        { x: 1321, y: 218, w: 20, h: 59, c: '#435929' },
        { x: 1343, y: 215, w: 16, h: 62, c: '#5D462B' },
        { x: 1361, y: 222, w: 12, h: 55, c: '#33336B' },
        { x: 1375, y: 219, w: 22, h: 58, c: '#642F4B' },
        { x: 1399, y: 217, w: 18, h: 60, c: '#2A5B2A' },
        { x: 1285, y: 295, w: 16, h: 62, c: '#4E3319' },
        { x: 1303, y: 298, w: 20, h: 59, c: '#174949' },
        { x: 1325, y: 296, w: 14, h: 61, c: '#551C1C' },
      ].map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="1" fill={b.c} />
      ))}
    </svg>
  );
}

function LampLight() {
  return (
    <div
      className="absolute pointer-events-none light-beam"
      style={{
        right: '28%',
        top: '0',
        width: '400px',
        height: '100%',
        background:
          'conic-gradient(from 100deg at 65% 57%, rgba(245,166,35,0.12) 0deg, rgba(245,166,35,0.06) 20deg, transparent 35deg)',
        transformOrigin: '65% 57%',
      }}
    />
  );
}

function RainEffect() {
  const drops = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: 5.5 + (i % 20) * 1.2,
    duration: 0.8 + (i % 5) * 0.15,
    delay: (i * 0.13) % 2,
    opacity: 0.1 + (i % 4) * 0.05,
    height: 12 + (i % 6) * 4,
  }));

  return (
    <div
      className="absolute pointer-events-none overflow-hidden"
      style={{ left: 80, top: 126, width: 208, height: 308, zIndex: 5 }}
    >
      {drops.map((d) => (
        <div
          key={d.id}
          className="absolute rain-drop"
          style={{
            left: `${d.left}%`,
            top: '-20px',
            width: '1px',
            height: d.height,
            background: `linear-gradient(to bottom, transparent, rgba(150,180,255,${d.opacity}))`,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function FogLayer() {
  return (
    <>
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: 0,
          left: 0,
          right: 0,
          height: '200px',
          background: 'linear-gradient(to top, rgba(8,10,15,0.6) 0%, transparent 100%)',
          zIndex: 6,
        }}
      />
      {/* Floating dust motes */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="absolute particle pointer-events-none"
          style={{
            left: `${15 + (i * 7) % 70}%`,
            bottom: `${10 + (i * 13) % 30}%`,
            width: 2,
            height: 2,
            borderRadius: '50%',
            background: 'rgba(245,166,35,0.3)',
            animationDuration: `${6 + (i % 4) * 2}s`,
            animationDelay: `${(i * 0.8) % 5}s`,
          }}
        />
      ))}
    </>
  );
}
