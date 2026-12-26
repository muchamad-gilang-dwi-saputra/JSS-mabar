'use client';

import React, { useState, useEffect } from 'react';
import {
  Trophy,
  ListOrdered,
  Pencil,
  RotateCcw,
  CheckCircle2,
  X,
  Clock,
  ArrowRight,
  Sparkles,
  Check,
  Play,
  Pause,
  MonitorPlay,
} from 'lucide-react';
import { Player, Match } from '@/types/mabar';

export interface SetRecord {
  set: number;
  a: number;
  b: number;
}

export type MatchWithSets = Match & {
  set_number?: number | null;
  sets_a?: number | null;
  sets_b?: number | null;
  set_history?: SetRecord[] | null;
  elapsed_seconds?: number | null;
  timer_running?: boolean | null;
  last_started_at?: string | null;
};

export interface EditableMatchPayload {
  id: string;
  match_number: number;
  court_number: number | null;
  team_a: Player[];
  team_b: Player[];
}

interface CourtBoardProps {
  players: Player[];
  queuedMatches: MatchWithSets[];
  activeMatches: MatchWithSets[];
  occupiedCourts: Set<number>;
  isAdmin: boolean;
  onPromoteQueued: (match: Match, targetCourt: number) => Promise<void> | void;
  onCancelQueued: (matchId: string) => Promise<void> | void;
  onCancelActive: (match: Match) => Promise<void> | void;
  onFinishActive: (match: Match) => Promise<void> | void;
  onUpdateMatch: (payload: EditableMatchPayload) => Promise<void> | void;
  onUpdateScore?: (
    match: Match,
    team: 'A' | 'B',
    delta: 1 | -1,
  ) => Promise<void> | void;
  onToggleTimer?: (match: MatchWithSets) => Promise<void> | void;
  onOpenLiveScore?: (match: MatchWithSets) => void;
}

export function getMatchElapsedSeconds(
  match: Pick<
    MatchWithSets,
    'elapsed_seconds' | 'timer_running' | 'last_started_at'
  >,
  nowMs: number,
): number {
  const base = Math.max(0, match.elapsed_seconds ?? 0);
  if (!match.timer_running || !match.last_started_at) return base;
  const startMs = Date.parse(match.last_started_at);
  if (Number.isNaN(startMs)) return base;
  return base + Math.max(0, Math.floor((nowMs - startMs) / 1000));
}

export function formatDurationMMSS(totalSec: number): string {
  const safeSec = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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
  onToggleTimer,
  onOpenLiveScore,
}: CourtBoardProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [togglingTimerId, setTogglingTimerId] = useState<string | null>(null);
  const [editingMatch, setEditingMatch] = useState<MatchWithSets | null>(null);
  const [editMatchNum, setEditMatchNum] = useState<number>(1);
  const [editCourtNum, setEditCourtNum] = useState<number | null>(1);
  const [editA1, setEditA1] = useState<string>('');
  const [editA2, setEditA2] = useState<string>('');
  const [editB1, setEditB1] = useState<string>('');
  const [editB2, setEditB2] = useState<string>('');
  const [editError, setEditError] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  useEffect(() => {
    const hasRunningTimer = activeMatches.some((m) => Boolean(m.timer_running));
    if (!hasRunningTimer) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [activeMatches]);

  const handleTimerClick = async (match: MatchWithSets) => {
    if (!onToggleTimer || togglingTimerId) return;
    setTogglingTimerId(match.id);
    try {
      await onToggleTimer(match);
      setNowMs(Date.now());
    } finally {
      setTogglingTimerId(null);
    }
  };

  const openEditModal = (m: MatchWithSets) => {
    setEditingMatch(m);
    setEditMatchNum(m.match_number);
    setEditCourtNum(m.status === 'QUEUED' ? null : (m.court_number ?? 1));
    setEditA1(m.team_a[0]?.id ?? '');
    setEditA2(m.team_a[1]?.id ?? '');
    setEditB1(m.team_b[0]?.id ?? '');
    setEditB2(m.team_b[1]?.id ?? '');
    setEditError('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;

    const chosenIds = [editA1, editA2, editB1, editB2];
    if (chosenIds.some((id) => !id)) {
      setEditError('Lengkapi keempat pemain terlebih dahulu.');
      return;
    }
    if (new Set(chosenIds).size < 4) {
      setEditError('Pemain tidak boleh ganda dalam satu pertandingan.');
      return;
    }

    const pA1 = players.find((p) => p.id === editA1);
    const pA2 = players.find((p) => p.id === editA2);
    const pB1 = players.find((p) => p.id === editB1);
    const pB2 = players.find((p) => p.id === editB2);

    if (!pA1 || !pA2 || !pB1 || !pB2) {
      setEditError('Data pemain tidak ditemukan.');
      return;
    }

    setSavingEdit(true);
    await onUpdateMatch({
      id: editingMatch.id,
      match_number: Math.max(1, Number(editMatchNum) || 1),
      court_number: editingMatch.status === 'QUEUED' ? null : editCourtNum,
      team_a: [pA1, pA2],
      team_b: [pB1, pB2],
    });
    setSavingEdit(false);
    setEditingMatch(null);
  };

  const selectablePlayers = players.filter((p) => p.status !== 'OUT');

  return (
    <div className="space-y-6">
      {/* ====================================================================
       * 1. LAPANGAN AKTIF (3D EMERALD GLOSSY BUBBLE)
       * ================================================================== */}
      <section className="p-4 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#0E3F31] via-[#092920] to-[#051813] border-2 border-emerald-400/55 border-b-[6px] border-b-[#020B08] shadow-[inset_0_2px_2px_rgba(255,255,255,0.28),0_24px_55px_rgba(0,0,0,0.92)] space-y-5">
        {/* Header Section Clean */}
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-gradient-to-b from-emerald-200 via-emerald-400 to-emerald-600 text-black flex items-center justify-center border border-emerald-100 shadow-[inset_0_2px_3px_rgba(255,255,255,0.85),0_6px_16px_rgba(16,185,129,0.45)] shrink-0">
            <Trophy className="w-5 h-5" />
          </span>
          <h2 className="font-black text-base sm:text-lg text-white tracking-wide">
            Lapangan Aktif ({activeMatches.length})
          </h2>
        </div>

        {/* Konten Lapangan Aktif */}
        {activeMatches.length === 0 ? (
          <div className="py-10 px-4 rounded-[28px] bg-gradient-to-b from-[#0B2E24] to-[#061A14] border border-emerald-400/30 border-b-[4px] border-b-black/80 shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)] text-center space-y-1.5">
            <p className="text-sm font-black text-emerald-100">
              Belum ada pertandingan berjalan di lapangan
            </p>
            {isAdmin && (
              <p className="text-xs font-medium text-emerald-300/80">
                Spin pemain atau promosikan antrean dari daftar antrean di bawah
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {activeMatches.map((match) => {
              const scoreA = match.score_a ?? 0;
              const scoreB = match.score_b ?? 0;
              const setsA = match.sets_a ?? 0;
              const setsB = match.sets_b ?? 0;
              const setNum = match.set_number ?? 1;
              const history = Array.isArray(match.set_history)
                ? match.set_history
                : [];

              const isRunning = Boolean(match.timer_running);
              const elapsedSec = getMatchElapsedSeconds(match, nowMs);
              const isWarmup = !isRunning && elapsedSec === 0;

              return (
                <div
                  key={match.id}
                  className="p-4 sm:p-5 rounded-[30px] bg-gradient-to-b from-[#134D3C] via-[#0C3328] to-[#071F18] border-2 border-emerald-300/55 border-b-[5px] border-b-[#020B08] shadow-[inset_0_2px_2px_rgba(255,255,255,0.3),0_16px_34px_rgba(0,0,0,0.85)] space-y-4"
                >
                  {/* Top Pill Badges + Live Timer + Play/Pause */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-emerald-200 via-emerald-400 to-emerald-500 text-black text-xs font-black uppercase tracking-wider border border-emerald-100 border-b-[3px] border-b-emerald-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]">
                        LAPANGAN {match.court_number ?? '-'}
                      </span>

                      <span className="px-3.5 py-1 rounded-full bg-[#092920]/90 border border-emerald-400/50 text-xs font-black text-emerald-100 shadow-inner">
                        Match #{match.match_number}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isRunning ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/60 text-[11px] font-black text-emerald-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
                          MAIN
                        </span>
                      ) : isWarmup ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-300/55 text-[11px] font-black text-amber-200">
                          <span className="w-2 h-2 rounded-full bg-amber-300" />
                          PEMANASAN
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-500/25 border border-slate-300/45 text-[11px] font-black text-slate-200">
                          <span className="w-2 h-2 rounded-full bg-slate-300" />
                          DIJEDA
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#051812] border border-emerald-400/45 text-xs font-black text-emerald-100 shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-emerald-300" />
                        {formatDurationMMSS(elapsedSec)}
                      </span>

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={togglingTimerId === match.id}
                          onClick={() => void handleTimerClick(match)}
                          title={
                            isRunning
                              ? 'Jeda durasi pertandingan'
                              : 'Mulai / lanjutkan durasi pertandingan'
                          }
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black border border-b-[3px] active:border-b-0 active:translate-y-[1px] transition cursor-pointer disabled:opacity-50 ${
                            isRunning
                              ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 text-black border-amber-100 border-b-amber-800'
                              : 'bg-gradient-to-b from-sky-200 via-sky-400 to-sky-500 text-black border-sky-100 border-b-sky-800'
                          }`}
                        >
                          {isRunning ? (
                            <>
                              <Pause className="w-3 h-3 fill-current" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" />
                              <span>Play</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3D Bubble Scoreboard Pods */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
                    {/* TIM A BUBBLE POD */}
                    <div className="p-3.5 sm:p-4 rounded-[26px] bg-gradient-to-b from-[#2E1A26] via-[#1E121A] to-[#120A10] border-2 border-rose-400/55 border-b-[4px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_10px_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center gap-1.5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/25 border border-rose-300/45 text-[10px] font-black uppercase tracking-wider text-rose-200">
                        Tim A
                      </span>

                      <p className="text-sm sm:text-base font-black text-white leading-snug break-words w-full">
                        {match.team_a.map((p) => p.name).join(' & ')}
                      </p>

                      <span className="text-4xl sm:text-5xl font-black text-rose-400 drop-shadow-[0_4px_12px_rgba(244,63,94,0.45)] tabular-nums pt-0.5">
                        {scoreA}
                      </span>
                    </div>

                    {/* CENTER: SET AKTIF (KIRI) · VS (TENGAH) · RIWAYAT SET S1 (KANAN) */}
                    <div className="grid grid-cols-[1fr_auto_1fr] sm:flex sm:flex-col items-center justify-center gap-3 sm:gap-2 py-1 px-2">
                      {/* Kiri: Set Aktif (Atas: Tim A, Bawah: Tim B) */}
                      <div className="flex justify-end">
                        <div className="min-w-[64px] px-3 py-1.5 rounded-2xl bg-gradient-to-b from-[#164E3E] to-[#0B2A21] border border-emerald-300/60 border-b-[3px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(0,0,0,0.6)] flex flex-col items-center leading-tight">
                          <span className="text-[10px] font-black tracking-wider text-emerald-200 uppercase whitespace-nowrap">
                            SET {setNum}
                          </span>
                          <span className="text-xs font-black text-rose-300 tabular-nums mt-0.5">
                            {setsA}
                          </span>
                          <span className="text-[10px] font-black text-emerald-300/70 leading-none">
                            -
                          </span>
                          <span className="text-xs font-black text-sky-300 tabular-nums">
                            {setsB}
                          </span>
                        </div>
                      </div>

                      {/* Tengah: Bubble VS */}
                      <span className="w-10 h-10 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#CA8A04] text-black text-xs font-black flex items-center justify-center border border-yellow-100 border-b-[3px] border-b-[#854D0E] shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_4px_12px_rgba(245,184,46,0.45)] shrink-0">
                        VS
                      </span>

                      {/* Kanan: Riwayat Set S1, S2, dst. */}
                      <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto">
                        {history.map((h) => (
                          <div
                            key={h.set}
                            className="min-w-[54px] px-2.5 py-1.5 rounded-2xl bg-gradient-to-b from-[#164E3E] to-[#0B2A21] border border-emerald-400/45 border-b-[3px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.6)] flex flex-col items-center leading-tight shrink-0"
                          >
                            <span className="text-[10px] font-black tracking-wider text-amber-300 uppercase whitespace-nowrap">
                              S{h.set}
                            </span>
                            <span className="text-xs font-black text-rose-300 tabular-nums mt-0.5">
                              {h.a}
                            </span>
                            <span className="text-[10px] font-black text-emerald-300/70 leading-none">
                              -
                            </span>
                            <span className="text-xs font-black text-sky-300 tabular-nums">
                              {h.b}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* TIM B BUBBLE POD */}
                    <div className="p-3.5 sm:p-4 rounded-[26px] bg-gradient-to-b from-[#172B42] via-[#101E2E] to-[#0A131F] border-2 border-sky-400/55 border-b-[4px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_10px_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center gap-1.5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/25 border border-sky-300/45 text-[10px] font-black uppercase tracking-wider text-sky-200">
                        Tim B
                      </span>

                      <p className="text-sm sm:text-base font-black text-white leading-snug break-words w-full">
                        {match.team_b.map((p) => p.name).join(' & ')}
                      </p>

                      <span className="text-4xl sm:text-5xl font-black text-sky-400 drop-shadow-[0_4px_12px_rgba(56,189,248,0.45)] tabular-nums pt-0.5">
                        {scoreB}
                      </span>
                    </div>
                  </div>

                  {/* Admin 3D Tactile Control Bar */}
                  {isAdmin && (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLiveScore?.(match)}
                          className="h-11 px-3 rounded-2xl bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black font-black text-xs sm:text-sm border border-yellow-100 border-b-[4px] border-b-[#92400E] active:border-b-0 active:translate-y-[2px] transition cursor-pointer flex items-center justify-center gap-1.5 shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_8px_20px_rgba(234,179,8,0.35)]"
                        >
                          <MonitorPlay className="w-4 h-4 shrink-0" />
                          <span>Live Score</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onFinishActive(match)}
                          className="h-11 px-3 rounded-2xl bg-gradient-to-b from-emerald-200 via-emerald-400 to-emerald-500 hover:brightness-105 text-black font-black text-xs sm:text-sm border border-emerald-100 border-b-[4px] border-b-emerald-900 active:border-b-0 active:translate-y-[2px] transition cursor-pointer flex items-center justify-center gap-1.5 shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_8px_20px_rgba(16,185,129,0.35)]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Selesai ({setsA} - {setsB})
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(match)}
                          title="Edit pemain atau nomor lapangan"
                          className="flex-1 h-10 px-3 rounded-2xl bg-gradient-to-b from-[#2A3B4C] to-[#17222D] hover:brightness-110 border border-slate-300/50 border-b-[3px] border-b-black active:border-b-0 active:translate-y-[2px] text-white text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Pemain / Lap</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCancelActive(match)}
                          title="Batalkan pertandingan ini"
                          className="h-10 px-3.5 rounded-2xl bg-gradient-to-b from-[#3E2731] to-[#23151B] hover:from-rose-500/40 border border-rose-300/45 border-b-[3px] border-b-black active:border-b-0 active:translate-y-[2px] text-rose-200 text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ====================================================================
       * 2. DAFTAR ANTREAN (3D INDIGO GLOSSY BUBBLE)
       * ================================================================== */}
      <section className="p-4 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#232752] via-[#171A38] to-[#0E1024] border-2 border-indigo-400/55 border-b-[6px] border-b-[#050610] shadow-[inset_0_2px_2px_rgba(255,255,255,0.28),0_24px_55px_rgba(0,0,0,0.92)] space-y-4">
        {/* Header Antrean Clean */}
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-gradient-to-b from-indigo-200 via-indigo-400 to-indigo-600 text-black flex items-center justify-center border border-indigo-100 shadow-[inset_0_2px_3px_rgba(255,255,255,0.85),0_6px_16px_rgba(99,102,241,0.45)] shrink-0">
            <ListOrdered className="w-5 h-5" />
          </span>
          <h2 className="font-black text-base sm:text-lg text-white tracking-wide">
            Daftar Antrean ({queuedMatches.length})
          </h2>
        </div>

        {/* List Antrean */}
        {queuedMatches.length === 0 ? (
          <div className="py-8 px-4 rounded-[26px] bg-gradient-to-b from-[#1B1F42] to-[#11132B] border border-indigo-400/30 border-b-[4px] border-b-black/80 shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)] text-center">
            <p className="text-xs sm:text-sm font-bold text-indigo-200/85">
              Belum ada antrean pertandingan berikutnya
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {queuedMatches.map((qm, idx) => (
              <div
                key={qm.id}
                className="p-4 rounded-[28px] bg-gradient-to-b from-[#2B3166] via-[#1E224A] to-[#141733] border-2 border-indigo-300/50 border-b-[5px] border-b-[#060714] shadow-[inset_0_2px_2px_rgba(255,255,255,0.26),0_14px_28px_rgba(0,0,0,0.8)] space-y-3.5"
              >
                {/* Baris Atas: Urutan Antrean + Nomor antrean */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black text-xs font-black border border-yellow-100 border-b-[3px] border-b-[#92400E] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]">
                      #{idx + 1}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-indigo-950/90 border border-indigo-400/45 text-xs font-black text-indigo-100">
                      antrean #{qm.match_number}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(qm)}
                        title="Edit antrean"
                        className="w-9 h-9 rounded-full bg-gradient-to-b from-[#3A417D] to-[#232752] hover:brightness-110 border border-indigo-300/50 border-b-[3px] border-b-black active:border-b-0 active:translate-y-[2px] text-white flex items-center justify-center transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onCancelQueued(qm.id)}
                        title="Hapus dari antrean"
                        className="w-9 h-9 rounded-full bg-gradient-to-b from-rose-500/40 to-rose-800/40 hover:bg-rose-500 border border-rose-300/50 border-b-[3px] border-b-black active:border-b-0 active:translate-y-[2px] text-rose-100 hover:text-white flex items-center justify-center transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Baris Tengah: Bubble Nama Tim A vs Tim B */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                  <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#252A59] to-[#171B3B] border border-indigo-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)] text-center sm:text-left">
                    <span className="block text-[10px] font-black uppercase tracking-wider text-rose-300">
                      Tim A
                    </span>
                    <span className="text-sm font-black text-white break-words">
                      {qm.team_a.map((p) => p.name).join(' & ')}
                    </span>
                  </div>

                  <span className="mx-auto px-2.5 py-1 rounded-full bg-indigo-500/30 border border-indigo-300/50 text-[11px] font-black text-indigo-100">
                    VS
                  </span>

                  <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#252A59] to-[#171B3B] border border-indigo-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)] text-center sm:text-right">
                    <span className="block text-[10px] font-black uppercase tracking-wider text-sky-300">
                      Tim B
                    </span>
                    <span className="text-sm font-black text-white break-words">
                      {qm.team_b.map((p) => p.name).join(' & ')}
                    </span>
                  </div>
                </div>

                {/* Baris Bawah: Tombol Masuk Lapangan 1 - 3 */}
                {isAdmin && (
                  <div className="grid grid-cols-3 gap-2 pt-0.5">
                    {[1, 2, 3].map((courtNum) => {
                      const isBusy = occupiedCourts.has(courtNum);
                      return (
                        <button
                          key={courtNum}
                          type="button"
                          disabled={isBusy}
                          onClick={() => onPromoteQueued(qm, courtNum)}
                          className={`py-2.5 px-3 rounded-2xl text-xs font-black border border-b-[4px] transition flex items-center justify-center gap-1.5 ${
                            isBusy
                              ? 'bg-[#141730]/80 text-slate-500 border-slate-700/60 border-b-black cursor-not-allowed opacity-65'
                              : 'bg-gradient-to-b from-indigo-200 via-indigo-400 to-indigo-500 hover:brightness-105 text-black border-indigo-100 border-b-indigo-950 active:border-b-0 active:translate-y-[2px] cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_6px_14px_rgba(99,102,241,0.35)]'
                          }`}
                        >
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Lap. {courtNum}
                            {isBusy ? ' (Isi)' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ====================================================================
       * 3. MODAL EDIT PERTANDINGAN (3D GLOSSY BUBBLE)
       * ================================================================== */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg my-auto p-5 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#252D42] via-[#191F30] to-[#111522] border-2 border-[#FDE047]/80 border-b-[6px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_25px_60px_rgba(0,0,0,0.95)] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-600/50 pb-3.5">
              <h3 className="font-black text-base sm:text-lg text-white flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black flex items-center justify-center shadow">
                  <Sparkles className="w-4 h-4" />
                </span>
                Edit antrean #{editingMatch.match_number}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                className="w-9 h-9 rounded-full bg-[#2E3752] hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="px-3.5 py-2.5 rounded-2xl bg-rose-500/20 border border-rose-400/60 text-xs font-black text-rose-200">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-200 mb-1.5">
                    Nomor antrean
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editMatchNum}
                    onChange={(e) =>
                      setEditMatchNum(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#2E3752] border-2 border-slate-400/60 text-sm font-black text-white focus:outline-none focus:border-[#FDE047]"
                  />
                </div>

                {editingMatch.status !== 'QUEUED' && (
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-200 mb-1.5">
                      Lapangan
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditCourtNum(c)}
                          className={`py-2.5 rounded-xl text-xs font-black border border-b-[3px] transition cursor-pointer ${
                            editCourtNum === c
                              ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200 border-b-[#92400E]'
                              : 'bg-[#2E3752] text-white border-slate-500/50 border-b-black'
                          }`}
                        >
                          Lap {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Edit Tim A */}
              <div className="p-3.5 rounded-2xl bg-[#251620] border border-rose-400/45 space-y-2.5">
                <p className="text-xs font-black uppercase text-rose-300">
                  Pemain Tim A
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={editA1}
                    onChange={(e) => setEditA1(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#331F2C] border border-rose-300/45 text-xs font-black text-white focus:outline-none focus:border-[#FDE047]"
                  >
                    <option value="">-- Pemain A1 --</option>
                    {selectablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.gender})
                      </option>
                    ))}
                  </select>

                  <select
                    value={editA2}
                    onChange={(e) => setEditA2(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#331F2C] border border-rose-300/45 text-xs font-black text-white focus:outline-none focus:border-[#FDE047]"
                  >
                    <option value="">-- Pemain A2 --</option>
                    {selectablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.gender})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Edit Tim B */}
              <div className="p-3.5 rounded-2xl bg-[#142336] border border-sky-400/45 space-y-2.5">
                <p className="text-xs font-black uppercase text-sky-300">
                  Pemain Tim B
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={editB1}
                    onChange={(e) => setEditB1(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1D314A] border border-sky-300/45 text-xs font-black text-white focus:outline-none focus:border-[#FDE047]"
                  >
                    <option value="">-- Pemain B1 --</option>
                    {selectablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.gender})
                      </option>
                    ))}
                  </select>

                  <select
                    value={editB2}
                    onChange={(e) => setEditB2(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1D314A] border border-sky-300/45 text-xs font-black text-white focus:outline-none focus:border-[#FDE047]"
                  >
                    <option value="">-- Pemain B2 --</option>
                    {selectablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.gender})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingMatch(null)}
                  className="px-5 py-2.5 rounded-full bg-[#2E3752] text-xs font-black text-slate-200 border border-slate-500/50 border-b-[3px] border-b-black cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black text-xs font-black border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] cursor-pointer inline-flex items-center gap-1.5 shadow"
                >
                  <Check className="w-4 h-4" />
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
