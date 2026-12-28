import { useState, useCallback, useEffect } from 'react';
import type { GameScreen, GameState, Clue, Detective } from './types/game';
import { LEVELS, getLevelById } from './data/levels';
import { createQuickStartDetective, getRank } from './utils/detective';
import { checkNewBadges } from './data/badges';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import LangToggle from './components/LangToggle';

import TitleScreen from './components/TitleScreen';
import DetectiveCreation from './components/DetectiveCreation';
import IntroSequence from './components/IntroSequence';
import DetectiveOffice from './components/DetectiveOffice';
import CaseBriefing from './components/CaseBriefing';
import Scene from './components/Scene';
import EvidenceBoard from './components/EvidenceBoard';
import Handbook from './components/Handbook';
import AccusationScreen from './components/AccusationScreen';
import CaseConclusion from './components/CaseConclusion';
import AllCasesComplete from './components/AllCasesComplete';
import MultiplayerModal from './components/multiplayer/MultiplayerModal';
import CreateRoom from './components/multiplayer/CreateRoom';
import JoinRoom from './components/multiplayer/JoinRoom';
import RoomLobby from './components/multiplayer/RoomLobby';
import MultiplayerGame from './components/multiplayer/MultiplayerGame';
import MultiplayerResult from './components/multiplayer/MultiplayerResult';
import IncidentScreen from './components/IncidentScreen';
import Inert from './components/Inert';
import { useRoom } from './hooks/useRoom';
import { leaveRoom } from './utils/roomActions';
import { getOrCreatePlayerId } from './utils/roomCode';

const STORAGE_DETECTIVE = 'ciu-detective-v1';
const STORAGE_INTRO = 'ciu-intro-v1';
const STORAGE_SAMCON = 'ciu-samcon-v1';
const STORAGE_CLUES = 'ciu-clues-v1';

function isSamcon(): boolean {
  try { return localStorage.getItem(STORAGE_SAMCON) === 'true'; }
  catch { return false; }
}

function loadDetective(): Detective | null {
  try {
    const s = localStorage.getItem(STORAGE_DETECTIVE);
    if (!s) return null;
    const d = JSON.parse(s);
    // A damaged save must not leave a blank page: without a name start over, repair the rest
    if (typeof d?.name !== 'string') return null;
    if (!Number.isFinite(d.xp)) d.xp = 0;
    if (!Array.isArray(d.completedCases)) d.completedCases = [];
    d.rank = getRank(d.xp);
    if (!d.appearance) d.appearance = { skinTone: 2, hairStyle: 1, hairColor: 1, outfitColor: d.avatar ?? 0 };
    if (![0, 1, 2, 3].includes(d.specialty)) d.specialty = 0;
    if (!Array.isArray(d.earnedBadges)) d.earnedBadges = [];
    return d;
  } catch { return null; }
}
// The game must stay playable when the browser blocks storage; only the progress is lost then
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage is blocked or full */ }
}
function saveDetective(d: Detective) {
  save(STORAGE_DETECTIVE, JSON.stringify(d));
}
// Clues found in cases that are not solved yet: { caseId: clueIds }
function loadAllClues(): Record<string, unknown> {
  try { return JSON.parse(localStorage.getItem(STORAGE_CLUES) ?? '{}') ?? {}; }
  catch { return {}; }
}
function loadClues(levelId: number): string[] {
  const saved = loadAllClues()[levelId];
  const level = getLevelById(levelId, 'en');
  if (!Array.isArray(saved) || !level) return [];
  return [...level.clues, ...level.bonusClues].map((c) => c.id).filter((id) => saved.includes(id));
}
function saveClues(levelId: number, ids: string[]) {
  save(STORAGE_CLUES, JSON.stringify({ ...loadAllClues(), [levelId]: ids }));
}
function loadHasSeenIntro(): boolean {
  try { return localStorage.getItem(STORAGE_INTRO) === 'true'; }
  catch { return false; }
}

const init = (): GameState => {
  const detective = loadDetective();
  const hasSeenIntro = loadHasSeenIntro();
  return {
    screen: detective && hasSeenIntro ? 'detective-office' : 'title',
    detective,
    hasSeenIntro,
    currentLevel: 1,
    discoveredClues: [],
    accusationCorrect: null,
    pendingXP: 0,
    pendingSpecialtyBonus: 0,
    pendingBadges: [],
    seenIncidentScreens: [],
  };
};

export default function App() {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  );
}

function AppInner() {
  const { lang, t } = useLanguage();
  const [state, setState] = useState<GameState>(init);
  const [overlay, setOverlay] = useState<'board' | 'handbook' | null>(null);
  const [titleMenuOpen, setTitleMenuOpen] = useState(false);
  // Case 1 opens with the tutorial, except after a quick start or a retry
  const [showTutorial, setShowTutorial] = useState(false);

  // Activate SamCon mode via ?fast=1 URL param — persists in localStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('fast') === '1') {
      save(STORAGE_SAMCON, 'true');
    }
  }, []);

  // Multiplayer state
  const [mpRoomCode, setMpRoomCode] = useState<string | null>(null);
  const [mpPlayerId] = useState<string>(getOrCreatePlayerId);
  const { room: mpRoom, loading: mpLoading } = useRoom(mpRoomCode, mpPlayerId);

  const go = useCallback((screen: GameScreen) => setState((s) => ({ ...s, screen })), []);
  const goToMpGame = useCallback(() => go('mp-game'), [go]);
  const leaveMpRoom = (screen: GameScreen) => { leaveRoom(); setMpRoomCode(null); go(screen); };

  // Title or office → creation; the saved detective stays until the new one is made
  const handleNewGame = useCallback(() => {
    go('detective-creation');
  }, [go]);

  // Title → straight into case 1: no name entry, intro, briefing or tutorial
  const handleQuickStart = useCallback(() => {
    const detective = state.detective ?? createQuickStartDetective(t('quickStartName'));
    if (!state.detective) save(STORAGE_CLUES, '{}');
    saveDetective(detective);
    save(STORAGE_INTRO, 'true');
    setShowTutorial(false);
    setOverlay(null);
    setState((s) => ({ ...s, detective, hasSeenIntro: true, screen: 'scene', currentLevel: 1, discoveredClues: loadClues(1), accusationCorrect: null, pendingXP: 0 }));
  }, [state.detective, t]);

  const handleContinue = useCallback(() => {
    go(state.detective ? 'detective-office' : 'detective-creation');
  }, [state.detective, go]);

  // Detective created → samcon skips intro straight to scene; normal goes to intro
  const handleDetectiveCreated = useCallback((detective: Detective) => {
    saveDetective(detective);
    save(STORAGE_CLUES, '{}');
    if (isSamcon()) {
      save(STORAGE_INTRO, 'true');
      setShowTutorial(true);
      setState((s) => ({ ...s, detective, hasSeenIntro: true, screen: 'scene', currentLevel: 1, discoveredClues: [], accusationCorrect: null, pendingXP: 0 }));
    } else {
      setState((s) => ({ ...s, detective, screen: 'intro-sequence' }));
    }
  }, []);

  const handleIntroComplete = useCallback(() => {
    save(STORAGE_INTRO, 'true');
    setState((s) => ({ ...s, hasSeenIntro: true, screen: 'detective-office' }));
  }, []);

  // Office → case briefing
  const handleSelectCase = useCallback((levelId: number) => {
    setState((s) => ({ ...s, currentLevel: levelId, screen: 'case-briefing' }));
  }, []);

  // Briefing → scene
  const handleBeginInvestigation = useCallback(() => {
    const discoveredClues = loadClues(state.currentLevel);
    setShowTutorial(state.currentLevel === 1 && discoveredClues.length === 0);
    setState((s) => ({ ...s, screen: 'scene', discoveredClues, accusationCorrect: null, pendingXP: 0 }));
    setOverlay(null);
  }, [state.currentLevel]);

  const handleClueDiscovered = useCallback((clue: Clue) => {
    if (state.discoveredClues.includes(clue.id)) return;
    const discoveredClues = [...state.discoveredClues, clue.id];
    saveClues(state.currentLevel, discoveredClues);
    setState((s) => ({ ...s, discoveredClues }));
  }, [state.currentLevel, state.discoveredClues]);

  // Accusation → calculate XP → conclusion
  const handleAccusation = useCallback((answerId: string) => {
    const level = getLevelById(state.currentLevel, lang);
    if (!level) return;
    const correct = answerId === level.correctAnswer;

    const requiredIds = level.clues.map((c) => c.id);
    const bonusIds = level.bonusClues.map((c) => c.id);
    const foundAll = requiredIds.every((id) => state.discoveredClues.includes(id));
    const foundBonus = bonusIds.filter((id) => state.discoveredClues.includes(id)).length;
    const foundAllBonus = bonusIds.length > 0 && foundBonus === bonusIds.length;

    // Specialty bonus: +5 XP per discovered clue matching the detective's specialty type
    const SPECIALTY_CLUE_TYPES = ['screenshot', 'witness', 'note', 'photo'] as const;
    const specialtyClueType = state.detective ? SPECIALTY_CLUE_TYPES[state.detective.specialty ?? 0] : null;
    const allLevelClues = [...level.clues, ...level.bonusClues];
    // A solved case can be played again, but its XP counts once
    const again = !!state.detective?.completedCases.includes(state.currentLevel);
    const specialtyBonus = specialtyClueType && !again
      ? allLevelClues.filter((c) => c.type === specialtyClueType && state.discoveredClues.includes(c.id)).length * 5
      : 0;

    let xp = 20;
    if (correct) xp += level.xpReward ?? 50;
    if (foundAll) xp += 30;
    xp += foundBonus * 10;
    xp += specialtyBonus;
    if (again) xp = 0;

    const soloCases = LEVELS.filter((l) => !l.multiplayerOnly);

    // Save progress immediately on correct accusation — don't wait for conclusion dismiss
    if (correct && state.detective) {
      const newXP = state.detective.xp + xp;
      const completedCases = state.detective.completedCases.includes(state.currentLevel)
        ? state.detective.completedCases
        : [...state.detective.completedCases, state.currentLevel];
      const newBadges = checkNewBadges({
        correct,
        foundAll,
        foundAllBonus,
        newXP,
        newCompletedSoloCases: completedCases.filter((id) => soloCases.some((l) => l.id === id)),
        totalSoloCases: soloCases.length,
        alreadyEarned: state.detective.earnedBadges ?? [],
      });
      const earnedBadges = [...(state.detective.earnedBadges ?? []), ...newBadges];
      const updated = { ...state.detective, xp: newXP, rank: getRank(newXP), completedCases, earnedBadges };
      saveDetective(updated);
      saveClues(state.currentLevel, []);
      setState((s) => ({ ...s, detective: updated, screen: 'case-conclusion', accusationCorrect: correct, pendingXP: xp, pendingSpecialtyBonus: specialtyBonus, pendingBadges: newBadges }));
    } else {
      // Wrong accusation — still check clue-finding badges
      const newBadges = state.detective ? checkNewBadges({
        correct: false,
        foundAll,
        foundAllBonus,
        newXP: state.detective.xp,
        newCompletedSoloCases: state.detective.completedCases.filter((id) => soloCases.some((l) => l.id === id)),
        totalSoloCases: soloCases.length,
        alreadyEarned: state.detective.earnedBadges ?? [],
      }) : [];
      if (newBadges.length > 0 && state.detective) {
        const earnedBadges = [...(state.detective.earnedBadges ?? []), ...newBadges];
        const updated = { ...state.detective, earnedBadges };
        saveDetective(updated);
        setState((s) => ({ ...s, detective: updated, screen: 'case-conclusion', accusationCorrect: correct, pendingXP: xp, pendingSpecialtyBonus: specialtyBonus, pendingBadges: newBadges }));
      } else {
        setState((s) => ({ ...s, screen: 'case-conclusion', accusationCorrect: correct, pendingXP: xp, pendingSpecialtyBonus: specialtyBonus, pendingBadges: [] }));
      }
    }
    setOverlay(null);
  }, [state.currentLevel, state.discoveredClues, state.detective]);

  // Conclusion → office (XP already saved in handleAccusation)
  const handleConclusionComplete = useCallback(() => {
    if (!state.detective) { go('detective-office'); return; }
    const allComplete = state.accusationCorrect && LEVELS.filter(l => !l.multiplayerOnly).every(l => state.detective!.completedCases.includes(l.id));
    go(allComplete ? 'all-cases-complete' : 'detective-office');
  }, [state.detective, state.accusationCorrect, go]);

  const handleRetry = useCallback(() => {
    setState((s) => ({ ...s, screen: 'scene', accusationCorrect: null, pendingXP: 0, pendingSpecialtyBonus: 0, pendingBadges: [] }));
    setOverlay(null);
  }, []);

  const level = getLevelById(state.currentLevel, lang) ?? LEVELS[0];
  const translatedLevels = LEVELS.filter((l) => !l.multiplayerOnly).map((l) => getLevelById(l.id, lang) ?? l);

  return (
    <div className="app-root relative overflow-hidden font-sans" style={{ width: '100vw' }}>
      {state.screen === 'title' && <LangToggle />}

      <ScreenLayer active={state.screen === 'title'}>
        <TitleScreen
          menuOpen={titleMenuOpen}
          onOpenMenu={() => setTitleMenuOpen(true)}
          onNewGame={handleNewGame}
          onQuickStart={handleQuickStart}
          onContinue={handleContinue}
          onHandbook={() => setOverlay('handbook')}
          onMultiplayer={() => go('mp-modal')}
          hasDetective={!!(state.detective && state.hasSeenIntro)}
        />
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'detective-creation'}>
        <DetectiveCreation onComplete={handleDetectiveCreated} onBack={() => go('title')} fastMode={isSamcon()} />
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'intro-sequence'}>
        {state.screen === 'intro-sequence' && state.detective && (
          <IntroSequence detective={state.detective} onComplete={handleIntroComplete} />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'detective-office'}>
        {state.detective && (
          <DetectiveOffice
            detective={state.detective}
            levels={translatedLevels}
            onSelectCase={handleSelectCase}
            onNewDetective={handleNewGame}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'incident-screen'}>
        {state.screen === 'incident-screen' && level.incidentScreen && (
          <IncidentScreen
            incident={level.incidentScreen}
            levelId={state.currentLevel}
            victimName={level.victim.name}
            onComplete={() => go('case-briefing')}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'case-briefing'}>
        {state.detective && (
          <CaseBriefing
            level={level}
            detective={state.detective}
            onBegin={handleBeginInvestigation}
            onBack={() => go('detective-office')}
          />
        )}
      </ScreenLayer>

      {/* The scene stays mounted behind the accusation, so returning to it keeps its state */}
      <ScreenLayer active={state.screen === 'scene' || state.screen === 'accusation'}>
        <Inert when={state.screen === 'accusation' || overlay !== null}>
          <Scene
            level={level}
            discoveredClues={state.discoveredClues}
            detective={state.detective}
            showTutorial={showTutorial}
            onTutorialDone={() => setShowTutorial(false)}
            onClueDiscovered={handleClueDiscovered}
            onOpenBoard={() => setOverlay('board')}
            onOpenHandbook={() => setOverlay('handbook')}
            onAccuse={() => go('accusation')}
            onExit={() => go('detective-office')}
          />
        </Inert>
        {overlay === 'board' && (
          <EvidenceBoard
            clues={[...level.clues, ...level.bonusClues]}
            discoveredIds={state.discoveredClues}
            onClose={() => setOverlay(null)}
          />
        )}
        {state.screen === 'accusation' && (
          <AccusationScreen
            level={level}
            onSubmit={handleAccusation}
            onCancel={() => go('scene')}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'case-conclusion'} instant>
        {state.detective && (
          <CaseConclusion
            level={level}
            detective={state.detective}
            correct={state.accusationCorrect ?? false}
            xpEarned={state.pendingXP}
            specialtyBonus={state.pendingSpecialtyBonus}
            newBadges={state.pendingBadges}
            discoveredCount={state.discoveredClues.length}
            onComplete={handleConclusionComplete}
            onRetry={handleRetry}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'all-cases-complete'}>
        {state.detective && (
          <AllCasesComplete
            detective={state.detective}
            onComplete={() => go('detective-office')}
          />
        )}
      </ScreenLayer>

      {/* ── Multiplayer screens ── */}
      <ScreenLayer active={state.screen === 'mp-modal'}>
        <MultiplayerModal
          onCreate={() => go('mp-create')}
          onJoin={() => go('mp-join')}
          onBack={() => go('title')}
        />
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'mp-create'}>
        <CreateRoom
          onRoomCreated={(code) => {
            setMpRoomCode(code);
            go('mp-lobby');
          }}
          onBack={() => go('mp-modal')}
          defaultName={state.detective?.name ?? ''}
        />
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'mp-join'}>
        <JoinRoom
          onRoomJoined={(code) => {
            setMpRoomCode(code);
            go('mp-lobby');
          }}
          onBack={() => go('mp-modal')}
          defaultName={state.detective?.name ?? ''}
        />
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'mp-lobby'}>
        {mpRoomCode && (
          <RoomLobby
            room={mpRoom}
            loading={mpLoading}
            roomCode={mpRoomCode}
            playerId={mpPlayerId}
            onGameStarted={goToMpGame}
            onLeave={() => leaveMpRoom('mp-modal')}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'mp-game'}>
        {mpRoomCode && (
          <MultiplayerGame
            room={mpRoom}
            roomCode={mpRoomCode}
            playerId={mpPlayerId}
            onResult={() => go('mp-result')}
            onLeave={() => leaveMpRoom('mp-modal')}
          />
        )}
      </ScreenLayer>

      <ScreenLayer active={state.screen === 'mp-result'} instant>
        {mpRoomCode && mpRoom && (
          <MultiplayerResult
            room={mpRoom}
            onGameStarted={goToMpGame}
            roomCode={mpRoomCode}
            playerId={mpPlayerId}
            onPlayAgain={() => go('mp-lobby')}
            onReturnTitle={() => leaveMpRoom('title')}
          />
        )}
      </ScreenLayer>

      {/* Global handbook overlay — works from any screen */}
      {overlay === 'handbook' && (
        <div className="absolute inset-0" style={{ zIndex: 100 }}>
          <Handbook terms={level.handbookTerms} onClose={() => setOverlay(null)} />
        </div>
      )}

    </div>
  );
}

// Only the active screen is mounted. Keeping them all in the DOM duplicated
// inputs, buttons and SVG gradient ids, and let hidden screens run their timers.
function ScreenLayer({ active, instant = false, children }: { active: boolean; instant?: boolean; children: React.ReactNode }) {
  if (!active) return null;
  return <div className={`absolute inset-0 ${instant ? '' : 'screen-enter'}`}>{children}</div>;
}
