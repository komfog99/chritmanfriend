import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { FAMILY_GROUPS, FAMILY_MAP } from '../data/family';
import {
  adminChangePasscode,
  adminExportBackup,
  adminImportBackup,
  adminResetEvent,
  adminRunAudit,
  adminUpdateParticipant,
  authenticateAdmin,
  logoutAdmin,
} from '../lib/db';
import type { DrawAuditResult, EventStats, FamilyId, Participant } from '../types/santa';

interface AdminDashboardProps {
  participants: Participant[];
  stats: EventStats | null;
  adminToken: string | null;
  onAdminLogin: (token: string) => void;
  onAdminLogout: () => void;
  onDataChanged: () => Promise<void>;
  onClose: () => void;
}

/**
 * Center-crops and resizes an uploaded image to a crisp 360x360 JPEG Data URL
 * so circular avatars look framed cleanly and store reliably in IndexedDB.
 */
async function processUploadedPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const size = 360;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  participants,
  stats,
  adminToken,
  onAdminLogin,
  onAdminLogout,
  onDataChanged,
  onClose,
}: AdminDashboardProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [familyFilter, setFamilyFilter] = useState<FamilyId | 'all'>('all');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [editingNames, setEditingNames] = useState<Record<string, string>>({});
  const [auditResult, setAuditResult] = useState<DrawAuditResult | null>(null);
  const [confirmForceReset, setConfirmForceReset] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const token = await authenticateAdmin(passcodeInput);
      if (!token) {
        setAuthError('Invalid administrator passcode. Please try again.');
      } else {
        setPasscodeInput('');
        onAdminLogin(token);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin(adminToken);
    onAdminLogout();
  };

  const handlePhotoUpload = async (participantId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminToken) return;
    if (!file.type.startsWith('image/')) {
      setStatusMessage({ kind: 'err', text: 'Please select a valid image file (JPG, PNG, WebP).' });
      return;
    }

    try {
      const croppedDataUrl = await processUploadedPhoto(file);
      await adminUpdateParticipant(adminToken, participantId, { photo: croppedDataUrl });
      await onDataChanged();
      setStatusMessage({
        kind: 'ok',
        text: 'Photograph uploaded and saved! It is now live on the selection screen, wheel, and reveal.',
      });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to upload photograph.',
      });
    }
  };

  const handleNameSave = async (participant: Participant) => {
    if (!adminToken) return;
    const draft = (editingNames[participant.id] ?? participant.name).trim();
    if (!draft || draft === participant.name) return;
    try {
      await adminUpdateParticipant(adminToken, participant.id, { name: draft });
      await onDataChanged();
      setStatusMessage({ kind: 'ok', text: `Updated participant name to "${draft}".` });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to update name.',
      });
    }
  };

  const handleFamilyChange = async (participantId: string, familyId: FamilyId) => {
    if (!adminToken) return;
    try {
      await adminUpdateParticipant(adminToken, participantId, { familyId });
      await onDataChanged();
      setStatusMessage({
        kind: 'ok',
        text: 'Family group updated and all 15 Secret Santa constraints re-verified.',
      });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to update family group.',
      });
    }
  };

  const handleReset = async (force = false) => {
    if (!adminToken) return;
    try {
      await adminResetEvent(adminToken, force);
      await onDataChanged();
      setConfirmForceReset(false);
      setAuditResult(null);
      setStatusMessage({
        kind: 'ok',
        text: 'Event reset complete! Fresh constrained Secret Santa assignments generated and validated for all 15 members.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to reset event.';
      if (message.includes('Confirm force reset')) {
        setConfirmForceReset(true);
      }
      setStatusMessage({ kind: 'err', text: message });
    }
  };

  const handleRunAudit = async () => {
    if (!adminToken) return;
    try {
      const result = await adminRunAudit(adminToken);
      setAuditResult(result);
      setStatusMessage({
        kind: result.valid ? 'ok' : 'err',
        text: result.valid
          ? 'Integrity Audit Passed: All 15 assignments satisfy every Secret Santa rule (assignments remain private).'
          : `Integrity Audit Failed: ${result.errors.join(', ')}`,
      });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Audit failed.',
      });
    }
  };

  const handlePasscodeUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      await adminChangePasscode(adminToken, newPasscode);
      setNewPasscode('');
      setStatusMessage({ kind: 'ok', text: 'Administrator passcode updated securely.' });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not update passcode.',
      });
    }
  };

  const handleExport = async () => {
    if (!adminToken) return;
    try {
      const json = await adminExportBackup(adminToken);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `family-secret-santa-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage({ kind: 'ok', text: 'Encrypted event backup downloaded.' });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminToken) return;
    try {
      const text = await file.text();
      await adminImportBackup(adminToken, text);
      await onDataChanged();
      setStatusMessage({
        kind: 'ok',
        text: 'Event backup restored and validated successfully.',
      });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Import failed.',
      });
    }
  };

  // Password Gate
  if (!adminToken) {
    return (
      <section className="relative z-20 mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-md flex-col items-center justify-center px-4 pb-20">
        <div className="glass-winter w-full rounded-3xl p-7 text-center sm:p-9">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#F4C553]/50 bg-[#F4C553]/15 text-[#FFE49E]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-[#FFE49E]">
            ADMINISTRATOR PORTAL
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Enter the family administrator passcode to upload participant photographs, manage family groups, monitor draw progress, or reset the event.
          </p>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4 text-left">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold tracking-wider text-slate-300 uppercase"
              >
                Admin Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode..."
                autoFocus
                className="mt-1.5 w-full rounded-xl border border-[#F4C553]/30 bg-[#071120]/90 px-4 py-3 text-sm text-[#FDF8EF] placeholder-slate-500 outline-none focus:border-[#F4C553]"
              />
            </div>

            {authError && (
              <p className="rounded-lg border border-rose-400/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading || !passcodeInput.trim()}
              className="btn-christmas-gold font-display w-full cursor-pointer rounded-full py-3 text-xs font-bold tracking-[0.16em] text-[#FFF7E2] uppercase disabled:cursor-not-allowed disabled:opacity-50"
            >
              {authLoading ? 'VERIFYING...' : 'UNLOCK DASHBOARD'}
            </button>
          </form>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#FFE49E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Christmas World</span>
          </button>
        </div>
      </section>
    );
  }

  const filteredParticipants =
    familyFilter === 'all'
      ? participants
      : participants.filter((p) => p.familyId === familyFilter);

  const displayedAudit = auditResult ?? stats?.audit ?? null;

  return (
    <section className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-2 pb-28 sm:px-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#FFE49E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Family Experience</span>
          </button>
          <h1 className="font-display text-gold-gradient text-2xl font-extrabold tracking-wide sm:text-4xl">
            NORTH POLE ADMIN DASHBOARD
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Manage all 15 family members, upload photos, monitor draw progress, and verify Secret Santa integrity. Private assignments remain hidden.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-[#0A182D]/85 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-400/50 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {statusMessage && (
        <div
          className={`mt-5 rounded-xl border px-4 py-3 text-sm backdrop-blur-md ${
            statusMessage.kind === 'ok'
              ? 'border-[#5ED3A4]/40 bg-[#10382C]/80 text-[#CCF7E6]'
              : 'border-rose-400/40 bg-rose-950/80 text-rose-100'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Event Summary Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="glass-winter rounded-2xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Total Family
          </p>
          <p className="font-display mt-1 text-3xl font-bold text-[#FFE49E]">
            {stats?.total ?? participants.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">5 predefined groups</p>
        </div>
        <div className="glass-winter rounded-2xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Completed Draws
          </p>
          <p className="font-display mt-1 text-3xl font-bold text-[#5ED3A4]">
            {stats?.completed ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-400">Sealed & locked</p>
        </div>
        <div className="glass-winter rounded-2xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Pending Draws
          </p>
          <p className="font-display mt-1 text-3xl font-bold text-[#78B7F5]">
            {stats?.pending ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-400">Awaiting their turn</p>
        </div>
        <div className="glass-winter rounded-2xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Matching Integrity
          </p>
          <p
            className={`font-display mt-1 text-xl font-bold ${
              displayedAudit?.valid ? 'text-[#5ED3A4]' : 'text-rose-400'
            }`}
          >
            {displayedAudit?.valid ? 'VERIFIED' : 'CHECK NEEDED'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            0 self • 0 same-family • 0 dupes
          </p>
        </div>
      </div>

      {/* Controls Bar: Audit, Reset, Backup */}
      <div className="glass-winter mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRunAudit()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#5ED3A4]/40 bg-[#14533C]/60 px-4 py-2 text-xs font-semibold text-[#D6FAEC] transition hover:bg-[#14533C]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Verify 7-Rule Matching</span>
          </button>

          <button
            type="button"
            onClick={() => void handleReset(false)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F4C553]/40 bg-[#C82333]/75 px-4 py-2 text-xs font-semibold text-[#FFF7E2] transition hover:bg-[#C82333]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset Event &amp; Redraw</span>
          </button>

          {confirmForceReset && (
            <button
              type="button"
              onClick={() => void handleReset(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rose-300 bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-lg"
            >
              <span>Confirm Force Reset ({stats?.completed} Draws Started)</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#F4C553]/50 hover:text-[#FFE49E]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Backup</span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#F4C553]/50 hover:text-[#FFE49E]">
            <Upload className="h-3.5 w-3.5" />
            <span>Import Backup</span>
            <input type="file" accept="application/json" onChange={(e) => void handleImport(e)} className="sr-only" />
          </label>
        </div>
      </div>

      {/* Family Group Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
          <Users className="h-3.5 w-3.5" />
          Filter:
        </span>
        <button
          type="button"
          onClick={() => setFamilyFilter('all')}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            familyFilter === 'all'
              ? 'bg-[#F4C553] text-[#09172A]'
              : 'border border-white/15 bg-[#0A182D]/70 text-slate-300 hover:border-[#F4C553]/50'
          }`}
        >
          All ({participants.length})
        </button>
        {FAMILY_GROUPS.map((group) => {
          const count = participants.filter((p) => p.familyId === group.id).length;
          const active = familyFilter === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => setFamilyFilter(group.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border border-[#F4C553] bg-[#F4C553]/25 text-[#FFE49E]'
                  : 'border border-white/15 bg-[#0A182D]/70 text-slate-300 hover:border-[#F4C553]/50'
              }`}
            >
              {group.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Participants Photo & Family Management Grid */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredParticipants.map((person) => {
          const family = FAMILY_MAP[person.familyId];
          const draftName = editingNames[person.id] ?? person.name;
          return (
            <div
              key={person.id}
              className="glass-winter flex flex-col gap-4 rounded-2xl p-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#F4C553]/70 bg-[#071120]">
                  <img
                    src={person.photo}
                    alt={person.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-400">{person.id}</span>
                    {person.hasDrawn ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#5ED3A4]/15 px-2 py-0.5 text-[11px] font-semibold text-[#7CE6BC]">
                        <CheckCircle2 className="h-3 w-3" />
                        Drawn
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                        Pending
                      </span>
                    )}
                  </div>

                  {/* Editable Name */}
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) =>
                        setEditingNames((prev) => ({ ...prev, [person.id]: e.target.value }))
                      }
                      onBlur={() => void handleNameSave(person)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      aria-label={`Edit name for ${person.name}`}
                      className="w-full rounded-lg border border-white/15 bg-[#071120]/80 px-2.5 py-1 text-sm font-semibold text-[#FDF8EF] outline-none focus:border-[#F4C553]"
                    />
                  </div>
                </div>
              </div>

              {/* Family Group & Photo Upload */}
              <div className="flex items-center justify-between gap-2.5 border-t border-white/10 pt-3">
                <select
                  value={person.familyId}
                  onChange={(e) =>
                    void handleFamilyChange(person.id, Number(e.target.value) as FamilyId)
                  }
                  aria-label={`Family group for ${person.name}`}
                  className="rounded-lg border border-white/15 bg-[#071120]/90 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#F4C553]"
                  style={{ color: family.accentColor }}
                >
                  {FAMILY_GROUPS.map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#091628] text-slate-100">
                      {g.name}
                    </option>
                  ))}
                </select>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C553]/45 bg-[#F4C553]/12 px-3 py-1.5 text-xs font-semibold text-[#FFE49E] transition hover:bg-[#F4C553]/25">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoUpload(person.id, e)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Security Settings: Change Admin Passcode */}
      <form
        onSubmit={(e) => void handlePasscodeUpdate(e)}
        className="glass-winter mt-8 flex flex-wrap items-end justify-between gap-4 rounded-2xl p-5"
      >
        <div className="min-w-[220px] flex-1">
          <label
            htmlFor="new-admin-passcode"
            className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#FFE49E] uppercase"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Update Administrator Passcode</span>
          </label>
          <input
            id="new-admin-passcode"
            type="password"
            value={newPasscode}
            onChange={(e) => setNewPasscode(e.target.value)}
            placeholder="Enter new passcode (min 6 characters)"
            className="mt-2 w-full max-w-sm rounded-xl border border-white/15 bg-[#071120]/90 px-3.5 py-2.5 text-sm text-[#FDF8EF] placeholder-slate-500 outline-none focus:border-[#F4C553]"
          />
        </div>
        <button
          type="submit"
          disabled={newPasscode.trim().length < 6}
          className="cursor-pointer rounded-full border border-[#F4C553]/50 bg-[#F4C553]/20 px-5 py-2.5 text-xs font-bold tracking-wider text-[#FFE49E] uppercase transition hover:bg-[#F4C553]/30 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Save Passcode
        </button>
      </form>
    </section>
  );
}
