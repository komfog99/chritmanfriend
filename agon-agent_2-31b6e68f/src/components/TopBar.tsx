import { Lock, Music, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { AppScreen, AudioPreferences } from '../types/santa';

interface TopBarProps {
  screen: AppScreen;
  audioPrefs: AudioPreferences;
  isAdminAuthed: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onVolumeChange: (val: number) => void;
  onOpenAdmin: () => void;
  onGoHome: () => void;
}

export function TopBar({
  screen,
  audioPrefs,
  isAdminAuthed,
  onToggleMusic,
  onToggleSfx,
  onVolumeChange,
  onOpenAdmin,
  onGoHome,
}: TopBarProps) {
  const hideNav = screen === 'reveal';

  return (
    <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-12 pb-2 sm:px-6 sm:pt-14">
      <button
        type="button"
        onClick={onGoHome}
        className="group flex items-center gap-2.5 rounded-full border border-[#F4C553]/25 bg-[#09172A]/75 px-3.5 py-2 text-left backdrop-blur-md transition hover:border-[#F4C553]/55"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#F4C553] to-[#C48C24] text-[#09172A] shadow-[0_0_12px_rgba(244,197,83,0.45)]">
          <Sparkles className="h-4 w-4" />
        </span>
        <span className="hidden sm:inline">
          <span className="font-display block text-xs font-bold tracking-[0.16em] text-[#FFE49E]">
            FAMILY SECRET SANTA
          </span>
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {/* Music Control */}
        <div className="flex items-center gap-2 rounded-full border border-[#F4C553]/25 bg-[#09172A]/80 px-3 py-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={audioPrefs.musicEnabled ? 'Mute Christmas music' : 'Play Christmas music'}
            className={`flex items-center gap-1.5 text-xs font-semibold transition ${
              audioPrefs.musicEnabled ? 'text-[#FFE49E]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{audioPrefs.musicEnabled ? 'Music ON' : 'Music OFF'}</span>
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audioPrefs.volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Music volume"
            className="h-1.5 w-14 cursor-pointer accent-[#F4C553] sm:w-20"
          />
        </div>

        {/* Sound Effects Control */}
        <button
          type="button"
          onClick={onToggleSfx}
          aria-label={audioPrefs.sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
            audioPrefs.sfxEnabled
              ? 'border-[#F4C553]/30 bg-[#09172A]/80 text-[#FFE49E] hover:border-[#F4C553]/60'
              : 'border-slate-600/40 bg-[#09172A]/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          {audioPrefs.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{audioPrefs.sfxEnabled ? 'SFX ON' : 'SFX OFF'}</span>
        </button>

        {/* Admin Dashboard Button */}
        {!hideNav && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
              screen === 'admin'
                ? 'border-[#F4C553] bg-[#F4C553]/20 text-[#FFE49E]'
                : 'border-[#F4C553]/25 bg-[#09172A]/80 text-slate-200 hover:border-[#F4C553]/60 hover:text-[#FFE49E]'
            }`}
          >
            {isAdminAuthed ? <ShieldCheck className="h-3.5 w-3.5 text-[#5ED3A4]" /> : <Lock className="h-3.5 w-3.5" />}
            <span>Admin</span>
          </button>
        )}
      </div>
    </header>
  );
}
