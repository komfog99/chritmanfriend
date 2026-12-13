import { CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { FAMILY_MAP } from '../data/family';
import type { Participant } from '../types/santa';

interface ParticipantSelectionProps {
  participants: Participant[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStart: () => void;
  errorMessage: string | null;
}

export function ParticipantSelection({
  participants,
  selectedId,
  onSelect,
  onStart,
  errorMessage,
}: ParticipantSelectionProps) {
  const completedCount = participants.filter((p) => p.hasDrawn).length;
  const allCompleted = completedCount === participants.length && participants.length > 0;
  const selectedParticipant = participants.find((p) => p.id === selectedId) ?? null;

  return (
    <section className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-2 pb-28 sm:px-6">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#F4C553] uppercase">
          Step 1 of 3 • Family Roll Call
        </p>
        <h1 className="font-display text-gold-gradient mt-2 text-3xl font-extrabold tracking-wide sm:text-5xl">
          WHO ARE YOU?
        </h1>
        <p className="mt-2 text-sm text-slate-300 sm:text-base">
          Select your name below to enter the North Pole spinning room. Completed draws are sealed for secrecy.
        </p>

        {/* Progress Bar */}
        <div className="mt-5 flex flex-col items-center gap-2">
          <div className="h-2.5 w-full max-w-md overflow-hidden rounded-full border border-[#F4C553]/25 bg-[#091628]/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C82333] via-[#F4C553] to-[#5ED3A4] transition-all duration-500"
              style={{ width: `${participants.length ? (completedCount / participants.length) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs font-medium text-slate-300">
            <span className="font-semibold text-[#FFE49E]">{completedCount}</span> of{' '}
            <span className="font-semibold text-[#FFE49E]">{participants.length}</span> family members have discovered their Secret Christmas Friend
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="mx-auto mt-5 max-w-xl rounded-xl border border-rose-400/40 bg-rose-950/70 px-4 py-3 text-center text-sm text-rose-100 backdrop-blur-md">
          {errorMessage}
        </div>
      )}

      {allCompleted && (
        <div className="glass-winter mx-auto mt-6 max-w-xl rounded-2xl border border-[#5ED3A4]/40 p-6 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#F4C553]" />
          <h2 className="font-display mt-2 text-xl font-bold text-[#FFE49E]">
            ALL 15 SURPRISES HAVE BEEN REVEALED!
          </h2>
          <p className="mt-2 text-sm text-slate-200">
            Every single member of our family has discovered their Secret Christmas Friend. Keep the secret safe until Christmas Day!
          </p>
        </div>
      )}

      {/* 15 Participant Radio Cards */}
      <fieldset className="mt-7" aria-label="Select your family member name">
        <legend className="sr-only">Family Members</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {participants.map((person) => {
            const isSelected = selectedId === person.id && !person.hasDrawn;
            const isDone = person.hasDrawn;

            return (
              <label
                key={person.id}
                className={`group relative flex flex-col items-center rounded-2xl border p-4 text-center transition-all duration-200 ${
                  isDone
                    ? 'cursor-not-allowed border-white/10 bg-[#0A1628]/55 opacity-60'
                    : isSelected
                      ? 'cursor-pointer border-[#F4C553] bg-gradient-to-b from-[#1D3554]/95 to-[#10213A]/95 shadow-[0_0_28px_rgba(244,197,83,0.35)] ring-2 ring-[#F4C553]/60 -translate-y-1'
                      : 'cursor-pointer border-[#F4C553]/20 bg-[#0B1A30]/80 hover:-translate-y-0.5 hover:border-[#F4C553]/60 hover:bg-[#122644]/85'
                } backdrop-blur-md`}
              >
                <input
                  type="radio"
                  name="secret-santa-participant"
                  value={person.id}
                  checked={isSelected}
                  disabled={isDone}
                  onChange={() => onSelect(person.id)}
                  className="sr-only"
                />

                {/* Top-right Radio / Done indicator */}
                <span className="absolute top-3 right-3">
                  {isDone ? (
                    <CheckCircle2 className="h-5 w-5 text-[#5ED3A4]" />
                  ) : (
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                        isSelected
                          ? 'border-[#F4C553] bg-[#F4C553]'
                          : 'border-slate-400/60 group-hover:border-[#F4C553]/80'
                      }`}
                    >
                      {isSelected && <span className="h-2 w-2 rounded-full bg-[#09172A]" />}
                    </span>
                  )}
                </span>

                {/* Circular Portrait */}
                <div
                  className={`relative mt-1 h-20 w-20 overflow-hidden rounded-full border-2 transition-transform duration-300 sm:h-24 sm:w-24 ${
                    isSelected
                      ? 'scale-105 border-[#F4C553] shadow-[0_0_20px_rgba(244,197,83,0.55)]'
                      : isDone
                        ? 'border-slate-500/40 grayscale-[35%]'
                        : 'border-[#F4C553]/40 group-hover:scale-105 group-hover:border-[#F4C553]'
                  }`}
                >
                  <img
                    src={person.photo}
                    alt={person.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Participant Name */}
                <span className="font-display mt-3 text-base font-bold tracking-wide text-[#FDF8EF] sm:text-lg">
                  {person.name}
                </span>

                {/* Status Line */}
                {isDone ? (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#5ED3A4]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#7CE6BC]">
                    <Gift className="h-3 w-3" />
                    Draw Completed
                  </span>
                ) : (
                  <span
                    className={`mt-2 text-[11px] font-medium ${
                      isSelected ? 'text-[#FFE49E]' : 'text-slate-400'
                    }`}
                  >
                    {isSelected ? 'Selected — Ready!' : 'Ready to draw'}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Bottom Action Bar */}
      {!allCompleted && (
        <div className="mt-9 flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={!selectedParticipant}
            onClick={onStart}
            className={`font-display inline-flex items-center gap-3 rounded-full px-10 py-4 text-sm font-bold tracking-[0.16em] uppercase transition sm:text-base ${
              selectedParticipant
                ? 'btn-christmas-gold cursor-pointer text-[#FFF7E2]'
                : 'cursor-not-allowed border border-slate-600/50 bg-slate-800/60 text-slate-400'
            }`}
          >
            <Sparkles className="h-5 w-5" />
            <span>LET&apos;S START!</span>
          </button>
          <p className="text-xs text-slate-300">
            {selectedParticipant
              ? `Continuing as ${selectedParticipant.name} (${FAMILY_MAP[selectedParticipant.familyId].name})`
              : 'Tap your portrait above to enable the start button'}
          </p>
        </div>
      )}
    </section>
  );
}
