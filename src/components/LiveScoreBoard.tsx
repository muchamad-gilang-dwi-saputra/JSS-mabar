'use client';

import React, { useState } from 'react';
import {
  Trophy,
  Plus,
  Minus,
  RotateCcw,
  Radio,
  ArrowLeftRight,
  CheckCircle2,
} from 'lucide-react';
import { Match } from '@/types/mabar';
import { formatCategoryLabel } from '@/lib/rolling';

interface LiveScoreBoardProps {
  activeMatches: Match[];
  isAdmin: boolean;
  onUpdateScore: (match: Match, team: 'A' | 'B', delta: 1 | -1) => Promise<void> | void;
  onFinishSet: (match: Match) => Promise<void> | void;
  onResetMatchScore: (match: Match) => Promise<void> | void;
  onSwapSides: (match: Match) => Promise<void> | void;
  onFinishMatch?: (match: Match) => Promise<void> | void;
}

export function LiveScoreBoard({
  activeMatches,
  isAdmin,
  onUpdateScore,
  onFinishSet,
  onResetMatchScore,
  onSwapSides,
  onFinishMatch,
}: LiveScoreBoardProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [finishingId, setFinishingId] = useState<string | null>(null);

  if (activeMatches.length === 0) {
    return (
      <div className="p-10 rounded-[32px] bg-gradient-to-b from-[#13151E] to-[#08080B] border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.9)] text-center space-y-2">
        <Radio className="w-8 h-8 text-zinc-500 mx-auto" />
        <p className="text-sm font-bold text-zinc-200">Belum ada pertandingan yang sedang live.</p>
        <p className="text-xs text-zinc-400">
          Begitu admin memulai match di lapangan, papan skor otomatis muncul di sini.
        </p>
      </div>
    );
  }

  const currentMatch =
    activeMatches.find((m) => m.id === selectedMatchId) ?? activeMatches[0];

  const teamANames = currentMatch.team_a.map((p) => p.name).join(' & ');
  const teamBNames = currentMatch.team_b.map((p) => p.name).join(' & ');
  const scoreA = currentMatch.score_a ?? 0;
  const scoreB = currentMatch.score_b ?? 0;
  const setNumber = currentMatch.set_number ?? 1;
  const setsA = currentMatch.sets_a ?? 0;
  const setsB = currentMatch.sets_b ?? 0;

  const handleSwapClick = async () => {
    setSwappingId(currentMatch.id);
    try {
      await onSwapSides(currentMatch);
    } finally {
      setSwappingId(null);
    }
  };

  const handleFinishClick = async () => {
    if (!onFinishMatch) return;
    setFinishingId(currentMatch.id);
    try {
      await onFinishMatch(currentMatch);
    } finally {
      setFinishingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {activeMatches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {activeMatches.map((m) => {
            const active = m.id === currentMatch.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMatchId(m.id)}
                className={`px-4 py-2 rounded-full text-xs font-black border transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black border-[#FDE047] shadow-[0_6px_16px_rgba(245,184,46,0.35)]'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500'
                }`}
              >
                Lap. {m.court_number ?? '-'} · Partai #{m.match_number}
              </button>
            );
          })}
        </div>
      )}

      <div className="p-4 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#1D2027] via-[#13151A] to-[#0A0B0E] border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_25px_60px_rgba(0,0,0,0.95)] space-y-4">
        {/* Bar Atas: Info Lapangan + Badge SET Aktif + Semua Tombol Kontrol */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-black shadow-inner">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              LIVE · LAP. {currentMatch.court_number ?? '-'}
            </span>
            <span className="px-3.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-bold">
              Partai #{currentMatch.match_number} · {formatCategoryLabel(currentMatch.category)}
            </span>
            <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black/90 border border-amber-400/45 shadow-inner whitespace-nowrap">
              <Trophy className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span className="text-xs font-black text-[#FDE047]">SET {setNumber}</span>
              <span className="text-xs font-bold text-zinc-300">
                ({teamANames}: <span className="text-rose-400">{setsA}</span> -{' '}
                {teamBNames}: <span className="text-sky-400">{setsB}</span>)
              </span>
            </div>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2 flex-wrap">
              {onFinishMatch && (
                <button
                  type="button"
                  disabled={finishingId === currentMatch.id}
                  onClick={handleFinishClick}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 text-black text-xs font-black border border-emerald-200/80 border-b-2 border-b-emerald-950 active:border-b-0 active:translate-y-[1px] transition cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {finishingId === currentMatch.id ? 'Menyelesaikan...' : 'Selesai'}
                </button>
              )}

              <button
                type="button"
                onClick={() => onResetMatchScore(currentMatch)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 border border-zinc-600 border-b-2 border-b-black text-xs font-black text-zinc-200 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>

              <button
                type="button"
                disabled={swappingId === currentMatch.id}
                onClick={handleSwapClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-cyan-400/25 to-cyan-600/20 hover:from-cyan-400/35 border border-cyan-300/60 border-b-2 border-b-cyan-950 text-cyan-100 text-xs font-black transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {swappingId === currentMatch.id ? 'Menukar...' : 'Tukar Sisi'}
              </button>

              <button
                type="button"
                onClick={() => onFinishSet(currentMatch)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-b from-[#FDE047] to-[#EAB308] hover:brightness-105 text-black text-xs font-black border-b-3 border-[#A16207] active:border-b-0 active:translate-y-[1px] cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5" />
                Simpan &amp; Lanjut Set {setNumber + 1}
              </button>
            </div>
          )}
        </div>

        {/* 2 Kartu Skor Besar dengan Angka 3D Bubble */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Sisi Kiri (Merah 3D Bubble) */}
          <div className="rounded-[30px] bg-gradient-to-b from-[#3B1726] via-[#210E17] to-[#12070C] border-2 border-rose-400/60 border-b-[5px] border-b-black p-5 flex flex-col items-center justify-between gap-3 shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_14px_30px_rgba(0,0,0,0.85)]">
            <span className="px-4 py-1 rounded-full bg-gradient-to-b from-rose-400/35 to-rose-700/35 border border-rose-300/55 border-b-[2px] border-b-black text-xs sm:text-sm font-black tracking-wide text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)] max-w-full truncate">
              {teamANames} · {setsA} SET
            </span>

            <div
              style={{
                textShadow:
                  '0 -1px 0 rgba(255,255,255,0.45), 0 2px 0 #881337, 0 4px 0 #6B0F2B, 0 6px 0 #4C0519, 0 8px 0 #2E020E, 0 14px 16px rgba(0,0,0,0.75)',
              }}
              className="text-[8.5rem] sm:text-[11.5rem] md:text-[13rem] font-black tabular-nums text-[#FF5468] leading-[0.86] tracking-tighter py-2 select-none"
            >
              {scoreA}
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'A', -1)}
                  className="w-16 h-11 rounded-full bg-gradient-to-b from-[#2E364F] to-[#191E2E] hover:brightness-110 border border-slate-300/45 border-b-4 border-b-black active:border-b-0 active:translate-y-[2px] text-white flex items-center justify-center cursor-pointer shadow"
                  aria-label="Kurangi skor sisi kiri"
                >
                  <Minus className="w-5 h-5 stroke-[2.75]" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'A', 1)}
                  className="w-24 h-11 rounded-full bg-gradient-to-b from-[#FF758F] via-[#F43F5E] to-[#BE123C] hover:brightness-105 border border-rose-100 text-white font-black flex items-center justify-center border-b-4 border-b-[#4C0519] active:border-b-0 active:translate-y-[2px] shadow-[inset_0_2px_2px_rgba(255,255,255,0.75),0_6px_14px_rgba(0,0,0,0.5)] cursor-pointer"
                  aria-label="Tambah skor sisi kiri"
                >
                  <Plus className="w-6 h-6 stroke-[3]" />
                </button>
              </div>
            )}
          </div>

          {/* Sisi Kanan (Biru 3D Bubble) */}
          <div className="rounded-[30px] bg-gradient-to-b from-[#173152] via-[#0E1E36] to-[#081120] border-2 border-sky-400/60 border-b-[5px] border-b-black p-5 flex flex-col items-center justify-between gap-3 shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_14px_30px_rgba(0,0,0,0.85)]">
            <span className="px-4 py-1 rounded-full bg-gradient-to-b from-sky-400/35 to-sky-700/35 border border-sky-300/55 border-b-[2px] border-b-black text-xs sm:text-sm font-black tracking-wide text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)] max-w-full truncate">
              {teamBNames} · {setsB} SET
            </span>

            <div
              style={{
                textShadow:
                  '0 -1px 0 rgba(255,255,255,0.5), 0 2px 0 #0369A1, 0 4px 0 #075985, 0 6px 0 #0C4A6E, 0 8px 0 #082F49, 0 14px 16px rgba(0,0,0,0.75)',
              }}
              className="text-[8.5rem] sm:text-[11.5rem] md:text-[13rem] font-black tabular-nums text-[#5CE1FF] leading-[0.86] tracking-tighter py-2 select-none"
            >
              {scoreB}
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'B', -1)}
                  className="w-16 h-11 rounded-full bg-gradient-to-b from-[#2E364F] to-[#191E2E] hover:brightness-110 border border-slate-300/45 border-b-4 border-b-black active:border-b-0 active:translate-y-[2px] text-white flex items-center justify-center cursor-pointer shadow"
                  aria-label="Kurangi skor sisi kanan"
                >
                  <Minus className="w-5 h-5 stroke-[2.75]" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'B', 1)}
                  className="w-24 h-11 rounded-full bg-gradient-to-b from-[#7DD3FC] via-[#0EA5E9] to-[#0369A1] hover:brightness-105 border border-sky-100 text-black font-black flex items-center justify-center border-b-4 border-b-[#082F49] active:border-b-0 active:translate-y-[2px] shadow-[inset_0_2px_2px_rgba(255,255,255,0.8),0_6px_14px_rgba(0,0,0,0.5)] cursor-pointer"
                  aria-label="Tambah skor sisi kanan"
                >
                  <Plus className="w-6 h-6 stroke-[3]" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
