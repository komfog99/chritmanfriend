import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ChristmasBackdrop } from './components/ChristmasBackdrop';
import { NorthPoleTransition } from './components/NorthPoleTransition';
import { ParticipantSelection } from './components/ParticipantSelection';
import { RecipientRevealScreen } from './components/RecipientRevealScreen';
import { SpinningWheelScreen } from './components/SpinningWheelScreen';
import { TopBar } from './components/TopBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { audioEngine } from './lib/audio';
import {
  commitParticipantDraw,
  getEventStats,
  getPublicParticipants,
  getWheelPreviewPool,
  initDatabase,
  subscribeToDbUpdates,
  verifyAdminSession,
} from './lib/db';
import type { AppScreen, AudioPreferences, EventStats, Participant } from './types/santa';

const ADMIN_TOKEN_KEY = 'family-secret-santa-admin-token';

function getInitialScreen(): AppScreen {
  if (typeof window === 'undefined') return 'welcome';
  const hash = window.location.hash.replace('#', '');
  if (hash === 'select' || hash === 'admin') {
    return hash;
  }
  return 'welcome';
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>(getInitialScreen);
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [stats, setStats] = useState<EventStats | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeParticipant, setActiveParticipant] = useState<Participant | null>(null);
  const [wheelPreviewPool, setWheelPreviewPool] = useState<Participant[]>([]);
  const [revealedRecipient, setRevealedRecipient] = useState<Participant | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [audioPrefs, setAudioPrefs] = useState<AudioPreferences>(() =>
    audioEngine.getPreferences(),
  );

  const refreshData = useCallback(async () => {
    await initDatabase();
    const [list, eventStats] = await Promise.all([getPublicParticipants(), getEventStats()]);
    setParticipants(list);
    setStats(eventStats);
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      await refreshData();
      if (adminToken) {
        const valid = await verifyAdminSession(adminToken);
        if (!valid && active) {
          setAdminToken(null);
          try {
            sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          } catch {
            // ignore
          }
        }
      }
      if (active) setLoading(false);
    };
    void bootstrap();

    const unsubscribe = subscribeToDbUpdates(() => {
      void refreshData();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshData, adminToken]);

  const handleToggleMusic = () => {
    audioEngine.unlockAndStartMusic();
    setAudioPrefs(audioEngine.setMusicEnabled(!audioPrefs.musicEnabled));
  };

  const handleToggleSfx = () => {
    audioEngine.unlockAndStartMusic();
    setAudioPrefs(audioEngine.setSfxEnabled(!audioPrefs.sfxEnabled));
  };

  const handleVolumeChange = (val: number) => {
    audioEngine.unlockAndStartMusic();
    setAudioPrefs(audioEngine.setVolume(val));
  };

  const handleEnterWorld = () => {
    audioEngine.playEntrance();
    setSelectionError(null);
    setScreen('select');
  };

  const handleSelectParticipant = (id: string) => {
    audioEngine.playSelect();
    setSelectionError(null);
    setSelectedId(id);
  };

  const handleStartDraw = async () => {
    if (!selectedId) return;
    setSelectionError(null);
    try {
      const { participant, eligiblePool } = await getWheelPreviewPool(selectedId);
      setActiveParticipant(participant);
      setWheelPreviewPool(eligiblePool);
      setRevealedRecipient(null);
      audioEngine.playTransition();
      setScreen('transition');
    } catch (err) {
      setSelectionError(err instanceof Error ? err.message : 'Unable to start draw.');
      await refreshData();
    }
  };

  const handleTransitionComplete = useCallback(() => {
    setScreen('wheel');
  }, []);

  const handleCommitSpin = async () => {
    if (!activeParticipant) {
      throw new Error('No active participant selected.');
    }
    const { recipient, eligiblePool } = await commitParticipantDraw(activeParticipant.id);
    await refreshData();
    return { recipient, eligiblePool };
  };

  const handleSpinFinished = (recipient: Participant) => {
    setRevealedRecipient(recipient);
    setScreen('reveal');
  };

  const handleKeepSecret = () => {
    audioEngine.playComplete();
    // Immediately clear all secret reveal state so the next participant never sees it
    setRevealedRecipient(null);
    setActiveParticipant(null);
    setWheelPreviewPool([]);
    setSelectedId(null);
    setScreen('select');
  };

  const handleAdminLogin = (token: string) => {
    setAdminToken(token);
    try {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } catch {
      // ignore
    }
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // ignore
    }
  };

  const handleGoHome = () => {
    if (screen === 'reveal') return;
    setRevealedRecipient(null);
    setActiveParticipant(null);
    setWheelPreviewPool([]);
    setSelectedId(null);
    setScreen('welcome');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden text-[#FDF8EF]">
      <ChristmasBackdrop showTrees={screen !== 'admin'} />

      <TopBar
        screen={screen}
        audioPrefs={audioPrefs}
        isAdminAuthed={Boolean(adminToken)}
        onToggleMusic={handleToggleMusic}
        onToggleSfx={handleToggleSfx}
        onVolumeChange={handleVolumeChange}
        onOpenAdmin={() => {
          audioEngine.unlockAndStartMusic();
          setScreen('admin');
        }}
        onGoHome={handleGoHome}
      />

      <main className="relative z-20">
        {loading ? (
          <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#F4C553]/30 border-t-[#F4C553]" />
            <p className="font-display text-xs tracking-[0.2em] text-[#FFE49E] uppercase">
              Awakening North Pole Magic...
            </p>
          </div>
        ) : screen === 'welcome' ? (
          <WelcomeScreen stats={stats} onEnter={handleEnterWorld} />
        ) : screen === 'select' ? (
          <ParticipantSelection
            participants={participants}
            selectedId={selectedId}
            onSelect={handleSelectParticipant}
            onStart={() => void handleStartDraw()}
            errorMessage={selectionError}
          />
        ) : screen === 'transition' && activeParticipant ? (
          <NorthPoleTransition
            participant={activeParticipant}
            onComplete={handleTransitionComplete}
          />
        ) : screen === 'wheel' && activeParticipant ? (
          <SpinningWheelScreen
            participant={activeParticipant}
            previewPool={wheelPreviewPool}
            onCommitSpin={handleCommitSpin}
            onSpinFinished={handleSpinFinished}
            onBack={() => setScreen('select')}
          />
        ) : screen === 'reveal' && activeParticipant && revealedRecipient ? (
          <RecipientRevealScreen
            giver={activeParticipant}
            recipient={revealedRecipient}
            onKeepSecret={handleKeepSecret}
          />
        ) : screen === 'admin' ? (
          <AdminDashboard
            participants={participants}
            stats={stats}
            adminToken={adminToken}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={handleAdminLogout}
            onDataChanged={refreshData}
            onClose={() => setScreen('welcome')}
          />
        ) : (
          <WelcomeScreen stats={stats} onEnter={handleEnterWorld} />
        )}
      </main>
    </div>
  );
}

export default App;
