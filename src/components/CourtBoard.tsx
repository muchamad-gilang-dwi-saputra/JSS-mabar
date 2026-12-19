'use client';

import React, { useState } from 'react';
import {
  ListOrdered,
  X,
  Trophy,
  RotateCcw,
  CheckCircle2,
  Pencil,
} from 'lucide-react';
import { formatCategoryLabel } from '@/lib/rolling';
import { Match, Player, COURTS } from '@/types/mabar';

export interface EditableMatchPayload {
  id: string;
  match_number: number;
  court_number: number | null;
  team_a: Player[];
  team_b: Player[];
}

interface CourtBoardProps {
  players: Player[];
  queuedMatches: Match[];
  activeMatches: Match[];
  occupiedCourts: Set<number>;
  isAdmin: boolean;
  onPromoteQueued: (match: Match, targetCourt: number) => void;
  onCancelQueued: (matchId: string) => void;
  onCancelActive: (match: Match) => void;
  onFinishActive: (match: Match) => void;
  onUpdateMatch: (payload: EditableMatchPayload) => Promise<void>;
}

export function CourtBoard({
  players,
  queuedMatches,
  activeMatches,
  occupiedCourts,
  isAdmin,
  onPromoteQueued,
  onCancelQueued,
  onCancelActive,
  onFinishActive,
  onUpdateMatch,
}: CourtBoardProps) {
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [matchNum, setMatchNum] = useState<number>(1);
  const [courtNum, setCourtNum] = useState<number | null>(null);
  const [pA1, setPA1] = useState<string>('');
  const [pA2, setPA2] = useState<string>('');
  const [pB1, setPB1] = useState<string>('');
  const [pB2, setPB2] = useState<string>('');
  const [localError, setLocalError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const openMatchEdit = (m: Match) => {
    setLocalError('');
    setEditingMatch(m);
    setMatchNum(m.match_number);
    setCourtNum(m.court_number ?? null);
    setPA1(m.team_a[0]?.id ?? '');
    setPA2(m.team_a[1]?.id ?? '');
    setPB1(m.team_b[0]?.id ?? '');
    setPB2(m.team_b[1]?.id ?? '');
  };

  const handleSaveMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    const ids = [pA1, pA2, pB1, pB2];
    if (ids.some((id) => !id)) {
      setLocalError('Pilih lengkap 4 pemain.');
      return;
    }
    if (new Set(ids).size < 4) {
      setLocalError('Nama pemain tidak boleh ganda dalam satu partai.');
      return;
    }

    const foundA1 = players.find((p) => p.id === pA1);
    const foundA2 = players.find((p) => p.id === pA2);
    const foundB1 = players.find((p) => p.id === pB1);
    const foundB2 = players.find((p) => p.id === pB2);

    if (!foundA1 || !foundA2 || !foundB1 || !foundB2) {
      setLocalError('Salah satu pemain tidak ditemukan.');
      return;
    }

    setSaving(true);
    await onUpdateMatch({
      id: editingMatch.id,
      match_number: Math.max(1, Number(matchNum) || 1),
      court_number: editingMatch.status === 'QUEUED' ? null : courtNum ?? 1,
      team_a: [foundA1, foundA2],
      team_b: [foundB1, foundB2],
    });
    setSaving(false);
    setEditingMatch(null);
  };

  // Tampilkan semua member yang belum pulang + pemain yang memang sedang ada di partai ini
  const availableOptions = players.filter(
    (p) =>
      p.status !== 'OUT' ||
      [pA1, pA2, pB1, pB2].includes(p.id)
  );

  return (
    <>
      {/* ANTREAN PARTAI BERIKUTNYA */}
      <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-base flex items-center gap-2 text-white">
            <ListOrdered className="w-5 h-5 text-[#F5B82E]" />
            Antrean Partai Berikutnya ({queuedMatches.length})
          </h2>
          <span className="text-[11px] font-bold text-zinc-400">Pilih lapangan saat siap</span>
        </div>

        {queuedMatches.length === 0 ? (
          <p className="text-xs text-zinc-300">
            Belum ada antrean partai. Panitia bisa spin lebih dulu lalu klik &ldquo;+ Masuk Antrean&rdquo;.
          </p>
        ) : (
          <div className="space-y-3">
            {queuedMatches.map((qm, idx) => (
              <div
                key={qm.id}
                className="p-4 rounded-2xl bg-[#000000] border border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-white text-black text-[11px] font-black">
                      Antrean #{idx + 1} (Partai #{qm.match_number})
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#F5B82E]/20 text-[#F5B82E] border border-[#F5B82E]/40 text-[11px] font-extrabold">
                      {formatCategoryLabel(qm.category)}
                    </span>
                  </div>
                  <p className="text-sm font-black text-white">
                    {qm.team_a.map((p) => p.name).join(' & ')}{' '}
                    <span className="text-[#F5B82E] mx-1.5">VS</span>{' '}
                    {qm.team_b.map((p) => p.name).join(' & ')}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {COURTS.map((cNum) => {
                      const busy = occupiedCourts.has(cNum);
                      return (
                        <button
                          key={cNum}
                          onClick={() => onPromoteQueued(qm, cNum)}
                          className={`px-2.5 py-2 rounded-xl text-xs font-black transition cursor-pointer border ${
                            busy
                              ? 'bg-zinc-950 text-zinc-500 border-zinc-800'
                              : 'bg-[#F5B82E] hover:bg-[#FACC15] text-black border-[#FDE047]'
                          }`}
                        >
                          → Lap. {cNum}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => openMatchEdit(qm)}
                      title="Edit pemain atau nomor partai antrean"
                      className="p-2 rounded-xl bg-zinc-900 hover:bg-[#F5B82E] border border-zinc-700 text-zinc-200 hover:text-black transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onCancelQueued(qm.id)}
                      title="Batalkan antrean ini"
                      className="p-2 rounded-xl bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-300 hover:text-rose-300 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LAPANGAN AKTIF */}
      <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
        <h2 className="font-black text-base flex items-center gap-2 text-white">
          <Trophy className="w-5 h-5 text-[#F5B82E]" />
          Lapangan Aktif ({activeMatches.length})
        </h2>

        {activeMatches.length === 0 ? (
          <p className="text-xs text-zinc-300">Belum ada pertandingan yang sedang berjalan.</p>
        ) : (
          <div className="space-y-3">
            {activeMatches.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-[#000000] border-2 border-[#F5B82E]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_20px_rgba(245,184,46,0.12)]"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-white text-black text-[11px] font-black">
                      LAPANGAN {m.court_number ?? 1}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F5B82E] text-black text-[11px] font-black">
                      Match #{m.match_number} · {formatCategoryLabel(m.category)}
                    </span>
                    <span className="text-[11px] text-[#F5B82E] font-extrabold animate-pulse">
                      ● LIVE
                    </span>
                  </div>
                  <p className="text-sm font-black text-white">
                    {m.team_a.map((p) => p.name).join(' & ')}{' '}
                    <span className="text-[#F5B82E] mx-1.5">VS</span>{' '}
                    {m.team_b.map((p) => p.name).join(' & ')}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => openMatchEdit(m)}
                      title="Edit pemain atau pindah lapangan"
                      className="p-2.5 rounded-xl bg-zinc-900 hover:bg-[#F5B82E] border border-zinc-700 text-zinc-200 hover:text-black transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onCancelActive(m)}
                      title="Batalkan match (salah input)"
                      className="p-2.5 rounded-xl bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-300 hover:text-rose-300 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onFinishActive(m)}
                      className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-black text-xs transition cursor-pointer shadow"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Selesai Match
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL EDIT PERTANDINGAN (GANTI PEMAIN / PINDAH LAPANGAN / UBAH NOMOR PARTAI) */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#08080A] border-2 border-[#F5B82E]/70 shadow-[0_0_40px_rgba(245,184,46,0.25)] space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-black text-base text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#F5B82E]" />
                Edit Partai #{editingMatch.match_number}
              </h3>
              <button
                onClick={() => setEditingMatch(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMatch} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Nomor Partai (#)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={matchNum}
                    onChange={(e) => setMatchNum(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-white focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>

                {editingMatch.status !== 'QUEUED' && (
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                      Pindah Lapangan
                    </label>
                    <select
                      value={courtNum ?? 1}
                      onChange={(e) => setCourtNum(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-[#F5B82E] focus:outline-none focus:border-[#F5B82E]"
                    >
                      {COURTS.map((c) => (
                        <option key={c} value={c}>
                          Lapangan {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-[#F5B82E]/10 border border-[#F5B82E]/40 space-y-2">
                  <span className="text-[11px] font-black uppercase text-[#F5B82E]">Tim A</span>
                  <select
                    value={pA1}
                    onChange={(e) => setPA1(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-bold text-white"
                  >
                    <option value="">-- Pemain A1 --</option>
                    {availableOptions.map((p) => (
                      <option key={p.id} value={p.id} disabled={[pA2, pB1, pB2].includes(p.id)}>
                        #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                      </option>
                    ))}
                  </select>
                  <select
                    value={pA2}
                    onChange={(e) => setPA2(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-bold text-white"
                  >
                    <option value="">-- Pemain A2 --</option>
                    {availableOptions.map((p) => (
                      <option key={p.id} value={p.id} disabled={[pA1, pB1, pB2].includes(p.id)}>
                        #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-2xl bg-white/5 border border-zinc-700 space-y-2">
                  <span className="text-[11px] font-black uppercase text-white">Tim B</span>
                  <select
                    value={pB1}
                    onChange={(e) => setPB1(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-bold text-white"
                  >
                    <option value="">-- Pemain B1 --</option>
                    {availableOptions.map((p) => (
                      <option key={p.id} value={p.id} disabled={[pA1, pA2, pB2].includes(p.id)}>
                        #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                      </option>
                    ))}
                  </select>
                  <select
                    value={pB2}
                    onChange={(e) => setPB2(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-bold text-white"
                  >
                    <option value="">-- Pemain B2 --</option>
                    {availableOptions.map((p) => (
                      <option key={p.id} value={p.id} disabled={[pA1, pA2, pB1].includes(p.id)}>
                        #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {localError && (
                <p className="text-xs font-bold text-[#FDE047] bg-[#F5B82E]/15 border border-[#F5B82E]/50 px-3 py-2 rounded-xl">
                  {localError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingMatch(null)}
                  className="flex-1 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-xs cursor-pointer shadow-lg"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Partai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
