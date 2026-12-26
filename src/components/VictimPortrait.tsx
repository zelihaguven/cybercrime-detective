import type { ReactNode } from 'react';

// Case-file pictures of the solo cases, drawn in the teal and amber ink look of the team portraits.
// Light always comes from the left. Cases without a picture fall back to the victim's emoji.

const INK = '#0A141C';
const TEAL = '#12405A';
const TEAL_DARK = '#0C2636';
const AMBER = '#F2A52B';
const AMBER_DARK = '#B8690F';

const FACE = 'M69,84 C67,56 133,56 131,84 C131,112 119,133 100,135 C81,133 69,112 69,84 Z';
const SHOULDERS = 'M26,200 C29,162 60,152 84,145 L116,145 C140,152 171,162 174,200 Z';
const SHADE = 'M108,50 C99,72 110,88 104,101 C99,113 106,124 101,138 L142,138 L142,50 Z';

interface BustProps {
  id: string;
  skin: string;
  skinShade: string;
  clothes: string;
  backdrop: ReactNode;
  hairBack?: ReactNode;
  hair: ReactNode;
  brows?: string;
  extras?: ReactNode;
}

function Bust({ id, skin, skinShade, clothes, backdrop, hairBack, hair, brows = 'M78,82 L91,79 M109,79 L122,82', extras }: BustProps) {
  return (
    <>
      <clipPath id={`${id}-face`}><path d={FACE} /></clipPath>
      <clipPath id={`${id}-body`}><path d={SHOULDERS} /></clipPath>
      {backdrop}
      {hairBack}
      <path d={SHOULDERS} fill={clothes} />
      <path d="M112,140 L180,140 L180,200 L96,200 C108,182 100,160 112,140 Z" fill={INK} opacity="0.55" clipPath={`url(#${id}-body)`} />
      <path d="M86,120 L114,120 L117,150 C108,160 92,160 83,150 Z" fill={skinShade} />
      <path d={FACE} fill={skin} />
      <path d={SHADE} fill={skinShade} clipPath={`url(#${id}-face)`} />
      <path d="M69,96 C71,114 82,130 98,134" fill="none" stroke={AMBER} strokeWidth="3" clipPath={`url(#${id}-face)`} />
      <path d={brows} fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M79,91 Q85,87 92,91 M108,91 Q115,87 121,91" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="86" cy="91.5" r="2.4" fill={INK} />
      <circle cx="114" cy="91.5" r="2.4" fill={INK} />
      <path d="M101,92 L97,107 L103,108" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M90,120 Q100,116 110,120" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      {hair}
      {extras}
    </>
  );
}

function Hilde() {
  return (
    <Bust
      id="victim-1" skin="#F0C79A" skinShade="#A8683F" clothes="#2C6A7E"
      brows="M78,81 L91,77 M109,77 L122,81"
      backdrop={<>
        <rect width="200" height="200" fill={AMBER_DARK} />
        <path d="M0,0 H92 V132 H0 Z" fill="#F8CE7A" />
        <path d="M0,92 C20,76 40,90 58,80 C74,72 84,84 92,80 V132 H0 Z" fill="#7FA08A" />
        <path d="M44,0 V132 M0,62 H92" stroke={AMBER_DARK} strokeWidth="6" />
        <path d="M92,0 L200,0 V200 H120 Z" fill={TEAL} />
      </>}
      hairBack={<><circle cx="103" cy="37" r="18" fill="#C9CDCB" /><path d="M103,19 a18,18 0 0 1 0,36 Z" fill="#6E8088" /></>}
      hair={<>
        <path d="M64,92 C54,44 146,40 136,92 C133,74 122,66 100,66 C80,66 68,76 64,92 Z" fill="#DADCD6" />
        <path d="M104,49 C134,49 140,68 136,92 C133,76 124,68 106,66 Z" fill="#6E8088" />
        <path d="M74,62 C82,54 92,52 100,52" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </>}
      extras={<>
        <g fill="none" stroke={INK} strokeWidth="2.6">
          <rect x="74" y="84" width="22" height="16" rx="7" /><rect x="104" y="84" width="22" height="16" rx="7" /><path d="M96,90 H104" />
        </g>
        <path d="M84,147 L100,176 L116,147" fill="none" stroke="#F3E2BC" strokeWidth="7" strokeLinejoin="round" />
        <circle cx="100" cy="190" r="3" fill={AMBER} />
      </>}
    />
  );
}

function Luca() {
  return (
    <Bust
      id="victim-2" skin="#E3AE80" skinShade="#5A4A6C" clothes="#1E4E8C"
      backdrop={<>
        <rect width="200" height="200" fill="#1B1B3C" />
        <path d="M0,24 H76 V104 H0 Z" fill="#3FA3D8" /><path d="M0,74 H76 V104 H0 Z" fill="#5C8F3A" />
        <path d="M130,14 H200 V110 H130 Z" fill="#34386A" />
        <path d="M142,32 H184 M142,48 H172 M142,64 H190 M142,80 H166" stroke={AMBER} strokeWidth="5" />
      </>}
      hair={<>
        <path d="M62,92 C54,46 84,36 104,40 C136,38 146,64 136,94 C133,82 130,76 124,70 L116,76 L108,66 L98,76 L88,66 L80,78 L72,72 C68,78 65,84 62,92 Z" fill="#2A1D1C" />
        <path d="M70,62 C78,50 90,46 100,47" fill="none" stroke={AMBER} strokeWidth="3" strokeLinecap="round" />
      </>}
      extras={<>
        <path d="M62,150 C78,172 122,172 138,150 L150,160 C130,190 70,190 50,160 Z" fill="#173C6C" />
        <path d="M58,144 C64,176 136,176 142,144" fill="none" stroke={INK} strokeWidth="7" />
        <rect x="48" y="130" width="19" height="29" rx="8" fill={INK} /><rect x="133" y="130" width="19" height="29" rx="8" fill={INK} />
        <path d="M54,136 V152" stroke="#36D6C8" strokeWidth="3.5" strokeLinecap="round" />
      </>}
    />
  );
}

function Priya() {
  return (
    <Bust
      id="victim-3" skin="#C98855" skinShade="#6B3B2A" clothes="#E3D2AE"
      backdrop={<>
        <rect width="200" height="200" fill="#C99A5B" />
        <path d="M0,0 H84 V150 H0 Z" fill="#9A6A34" />
        <path d="M10,16 h30 v24 h-30 Z" fill="#C8443A" /><path d="M46,30 h28 v28 h-28 Z" fill="#F4C93E" /><path d="M14,52 h26 v32 h-26 Z" fill="#3B86B8" /><path d="M46,70 h26 v20 h-26 Z" fill="#F1E6CC" />
        <path d="M132,0 H200 V200 H132 Z" fill={TEAL} />
        <path d="M144,110 V60 H160 V84 H176 V48 H192 V110 Z" fill="#2E6E88" />
      </>}
      hairBack={<path d="M60,84 C50,130 56,158 72,168 L130,168 C148,152 150,120 140,84 Z" fill="#1C1318" />}
      hair={<>
        <path d="M62,98 C52,42 148,38 138,98 C134,80 124,68 104,62 C88,66 70,76 62,98 Z" fill="#241820" />
        <path d="M74,60 C82,52 92,49 102,49" fill="none" stroke={AMBER} strokeWidth="3" strokeLinecap="round" />
        <circle cx="126" cy="40" r="15" fill="#1C1318" />
        <path d="M106,54 L150,24" stroke={AMBER} strokeWidth="5" strokeLinecap="round" /><path d="M150,24 L156,20" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </>}
      extras={<path d="M82,148 L100,172 L118,148" fill="none" stroke="#B99A62" strokeWidth="5" strokeLinejoin="round" />}
    />
  );
}

function Marcus() {
  return (
    <Bust
      id="victim-4" skin="#E0A878" skinShade="#7A4030" clothes="#EADBC0"
      brows="M77,80 L92,81 M108,81 L123,80"
      backdrop={<>
        <rect width="200" height="200" fill="#4A2214" />
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <path key={row} d={`M${row % 2 ? 0 : 18},${row * 24 + 6} h32 v16 h-32 Z M${row % 2 ? 38 : 56},${row * 24 + 6} h32 v16 h-32 Z M${row % 2 ? 122 : 140},${row * 24 + 6} h32 v16 h-32 Z M${row % 2 ? 160 : 178},${row * 24 + 6} h32 v16 h-32 Z`} fill="#6E3320" />
        ))}
        <path d="M34,0 V26" stroke={INK} strokeWidth="3" /><path d="M34,40 L-10,150 H80 Z" fill={AMBER} opacity="0.28" /><circle cx="34" cy="34" r="11" fill="#FFDB7A" />
      </>}
      hair={<>
        <path d="M66,86 C60,46 92,42 106,44 C134,44 140,62 134,88 C130,74 124,68 116,66 C100,70 84,66 76,68 C70,74 68,78 66,86 Z" fill="#3A2418" />
        <path d="M69,98 C70,128 86,142 100,142 C114,142 130,128 131,98 C126,112 118,114 110,112 C104,110 96,110 90,112 C82,114 74,112 69,98 Z" fill="#4A2D1C" />
        <path d="M91,121 Q100,118 109,121" fill="none" stroke="#E9B98E" strokeWidth="3" strokeLinecap="round" />
      </>}
      extras={<>
        <path d="M68,150 L74,200 H126 L132,150 L118,164 H82 Z" fill={TEAL} />
        <path d="M100,164 L128,154 L126,200 H100 Z" fill={TEAL_DARK} />
      </>}
    />
  );
}

function School() {
  return (
    <>
      <rect width="200" height="200" fill={TEAL} />
      <path d="M0,40 C40,22 70,50 110,34 C150,20 170,40 200,28 V0 H0 Z" fill={TEAL_DARK} />
      <path d="M0,84 C50,70 90,92 200,70 V160 H0 Z" fill="#1D5B77" />
      <path d="M14,86 H186 V168 H14 Z" fill="#9C4A26" /><path d="M110,86 H186 V168 H110 Z" fill="#6A2D1C" />
      <path d="M6,88 L20,68 H180 L194,88 Z" fill={INK} />
      <path d="M72,168 V52 L100,24 L128,52 V168 Z" fill="#B4582C" /><path d="M100,24 L128,52 V168 H100 Z" fill="#74331E" />
      <path d="M64,56 L100,16 L136,56 L128,58 L100,28 L72,58 Z" fill={INK} />
      <circle cx="100" cy="70" r="14" fill="#F8E3B0" stroke={INK} strokeWidth="3" /><path d="M100,70 V61 M100,70 L107,74" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      {[24, 46, 138, 160].map((x) => <path key={x} d={`M${x},98 h14 v20 h-14 Z M${x},130 h14 v20 h-14 Z`} fill={x === 46 ? TEAL_DARK : AMBER} />)}
      <path d="M86,168 V122 C86,104 114,104 114,122 V168 Z" fill={INK} /><path d="M92,168 V124 C92,114 99,112 99,112 V168 Z" fill={AMBER} />
      <path d="M0,166 H200 V200 H0 Z" fill={TEAL_DARK} /><path d="M86,168 H114 L142,200 H58 Z" fill={AMBER_DARK} />
      <path d="M8,200 V152 M24,200 V152 M40,200 V152 M160,200 V152 M176,200 V152 M192,200 V152 M0,160 H48 M152,160 H200" stroke={INK} strokeWidth="4" />
    </>
  );
}

function Tower() {
  const floors = Array.from({ length: 11 }, (_, i) => i);
  return (
    <>
      <rect width="200" height="200" fill="#0E2B40" />
      <circle cx="42" cy="38" r="15" fill="#F8D58A" />
      <path d="M0,200 V104 H24 V84 H50 V200 Z M150,200 V76 H176 V98 H200 V200 Z" fill="#184A66" />
      <path d="M60,176 V34 L104,14 V176 Z" fill="#2B7391" /><path d="M104,14 L146,40 V176 H104 Z" fill="#123B54" />
      {floors.map((i) => {
        const y = 40 + i * 12;
        const lit = i === 4;
        return <path key={i} d={`M66,${y} h34 v7 h-34 Z M109,${y + 2} h32 v7 h-32 Z`} fill={lit ? AMBER : '#0E2B40'} opacity={lit ? 1 : 0.55} />;
      })}
      <path d="M66,88 h34 v7 h-34 Z" fill="#FFD98A" /><path d="M82,95 v-6 a3,3 0 0 1 6,0 v6 Z" fill={INK} />
      <path d="M0,174 H200 V200 H0 Z" fill={INK} /><path d="M66,180 H102 M76,188 H96 M110,184 H132" stroke={AMBER} strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      <path d="M20,60 l-6,18 M52,120 l-6,18 M166,40 l-6,18 M186,120 l-6,18 M34,146 l-6,18 M156,140 l-6,18" stroke="#6FB4CC" strokeWidth="1.6" opacity="0.6" />
    </>
  );
}

const PICTURES: Record<number, () => JSX.Element> = { 1: Hilde, 2: Luca, 3: Priya, 4: Marcus, 5: School, 6: Tower };

interface Props {
  levelId: number;
  name: string;
  emoji: string;
  size: number | string;
}

export default function VictimPortrait({ levelId, name, emoji, size }: Props) {
  const Picture = PICTURES[levelId];
  if (!Picture) return <span role="img" aria-label={name} style={{ fontSize: size, lineHeight: 1 }}>{emoji}</span>;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={name} style={{ width: size, height: size, display: 'block', flexShrink: 0 }}>
      <Picture />
    </svg>
  );
}
