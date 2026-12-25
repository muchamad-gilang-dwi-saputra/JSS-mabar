'use client';

import React, { useState } from 'react';
import { Trophy, Plus, Minus, RotateCcw, Radio, ArrowLeftRight } from 'lucide-react';
import { Match } from '@/types/mabar';
import { formatCategoryLabel } from '@/lib/rolling';

interface LiveScoreBoardProps {
  activeMatches: Match[];
  isAdmin: boolean;
  onUpdateScore: (match: Match, team: 'A' | 'B', delta: 1 | -1) => Promise<void> | void;
  onFinishSet: (match: Match) => Promise<void> | void;
  onResetMatchScore: (match: Match) => Promise<void> | void;
  onSwapSides: (match: Match) => Promise<void> | void;
}

export function LiveScoreBoard({
  activeMatches,
  isAdmin,
  onUpdateScore,
  onFinishSet,
  onResetMatchScore,
  onSwapSides,
}: LiveScoreBoardProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [swappingId, setSwappingId] = useState<string | null>(null);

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
  const history = Array.isArray(currentMatch.set_history) ? currentMatch.set_history : [];

  const handleSwapClick = async () => {
    setSwappingId(currentMatch.id);
    try {
      await onSwapSides(currentMatch);
    } finally {
      setSwappingId(null);
    }
  };

  return (
    <div className="space-y-5">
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

      <div className="p-5 sm:p-7 rounded-[34px] bg-gradient-to-b from-[#1D2027] via-[#13151A] to-[#0A0B0E] border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_25px_60px_rgba(0,0,0,0.95)] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-black shadow-inner">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              LIVE · LAP. {currentMatch.court_number ?? '-'}
            </span>
            <span className="px-3.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-bold">
              Partai #{currentMatch.match_number} · {formatCategoryLabel(currentMatch.category)}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            {isAdmin && (
              <button
                type="button"
                disabled={swappingId === currentMatch.id}
                onClick={handleSwapClick}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-b from-cyan-400/25 to-cyan-600/20 hover:from-cyan-400/35 border border-cyan-300/60 border-b-2 border-b-cyan-950 text-cyan-100 text-xs font-black transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {swappingId === currentMatch.id ? 'Menukar...' : 'Tukar Sisi Lapangan'}
              </button>
            )}

            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/90 border border-zinc-700 shadow-inner whitespace-nowrap">
              <Trophy className="w-4 h-4 text-[#F5B82E]" />
              <span className="text-xs font-black text-white">SET {setNumber}</span>
              <span className="text-xs font-bold text-zinc-300">
                ({teamANames}: <span className="text-rose-400">{setsA}</span> -{' '}
                {teamBNames}: <span className="text-sky-400">{setsB}</span>)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Sisi Kiri (Merah 3D Bubble) */}
          <div className="rounded-[30px] bg-gradient-to-b from-[#1D1216] via-[#120D10] to-[#0B090B] border-2 border-rose-500/45 p-6 flex flex-col items-center justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_rgba(255,42,42,0.14)] overflow-x-auto">
            <div className="text-center space-y-1">
              <span className="px-3 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/40 text-[11px] font-black uppercase tracking-wider text-rose-300 whitespace-nowrap">
                {teamANames} · {setsA} Set
              </span>
              <h3 className="text-lg sm:text-xl font-black text-white leading-snug pt-1 whitespace-nowrap">
                {teamANames}
              </h3>
            </div>

            <div className="text-[6.5rem] sm:text-[9rem] md:text-[10.5rem] font-black tabular-nums text-[#FF2A2A] leading-none tracking-tight py-1 select-none drop-shadow-[0_10px_25px_rgba(255,42,42,0.35)]">
              {scoreA}
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'A', -1)}
                  className="p-3.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 border border-zinc-600 border-b-4 border-b-black active:border-b-0 active:translate-y-[2px] text-white cursor-pointer shadow"
                  aria-label="Kurangi skor sisi kiri"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'A', 1)}
                  className="px-7 py-3.5 rounded-full bg-gradient-to-b from-[#FF4D4D] to-[#E11D48] hover:brightness-110 text-white font-black flex items-center justify-center border-b-4 border-[#881337] active:border-b-0 active:translate-y-[2px] shadow-[0_10px_24px_rgba(255,42,42,0.4)] cursor-pointer"
                  aria-label="Tambah skor sisi kiri"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>

          {/* Sisi Kanan (Biru 3D Bubble) */}
          <div className="rounded-[30px] bg-gradient-to-b from-[#111824] via-[#0D1119] to-[#090B10] border-2 border-sky-500/45 p-6 flex flex-col items-center justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_rgba(43,130,255,0.14)] overflow-x-auto">
            <div className="text-center space-y-1">
              <span className="px-3 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-[11px] font-black uppercase tracking-wider text-sky-300 whitespace-nowrap">
                {teamBNames} · {setsB} Set
              </span>
              <h3 className="text-lg sm:text-xl font-black text-white leading-snug pt-1 whitespace-nowrap">
                {teamBNames}
              </h3>
            </div>

            <div className="text-[6.5rem] sm:text-[9rem] md:text-[10.5rem] font-black tabular-nums text-[#2B82FF] leading-none tracking-tight py-1 select-none drop-shadow-[0_10px_25px_rgba(43,130,255,0.35)]">
              {scoreB}
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'B', -1)}
                  className="p-3.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 border border-zinc-600 border-b-4 border-b-black active:border-b-0 active:translate-y-[2px] text-white cursor-pointer shadow"
                  aria-label="Kurangi skor sisi kanan"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateScore(currentMatch, 'B', 1)}
                  className="px-7 py-3.5 rounded-full bg-gradient-to-b from-[#4DA3FF] to-[#1D4ED8] hover:brightness-110 text-white font-black flex items-center justify-center border-b-4 border-[#1E3A8A] active:border-b-0 active:translate-y-[2px] shadow-[0_10px_24px_rgba(43,130,255,0.4)] cursor-pointer"
                  aria-label="Tambah skor sisi kanan"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => onResetMatchScore(currentMatch)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 border border-zinc-600 border-b-2 border-b-black text-xs font-bold text-zinc-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Skor Set Ini
            </button>

            <button
              type="button"
              onClick={() => onFinishSet(currentMatch)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-b from-[#FDE047] to-[#EAB308] hover:brightness-105 text-black text-xs font-black border-b-4 border-[#A16207] active:border-b-0 active:translate-y-[2px] cursor-pointer shadow-[0_8px_20px_rgba(245,184,46,0.35)]"
            >
              <Trophy className="w-4 h-4" />
              Simpan &amp; Lanjut Set {setNumber + 1}
            </button>
          </div>
        )}

        {history.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
              Riwayat Set
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {history.map((item) => (
                <div
                  key={item.set}
                  className="px-3.5 py-1.5 rounded-full bg-black/90 border border-zinc-700 text-xs font-bold text-zinc-200 whitespace-nowrap shadow-inner"
                >
                  Set {item.set}: <span className="text-rose-400">{item.a}</span> -{' '}
                  <span className="text-sky-400">{item.b}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
