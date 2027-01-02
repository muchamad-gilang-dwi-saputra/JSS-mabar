'use client';

import React, { useMemo, useState } from 'react';
import {
  History,
  CheckCircle2,
  Swords,
  Search,
  X,
} from 'lucide-react';
import { Player } from '@/types/mabar';
import { formatCategoryLabel } from '@/lib/rolling';
import type { MatchWithSets, SetRecord } from '@/components/CourtBoard';

interface HistoryStandingsPanelProps {
  finishedMatches: MatchWithSets[];
  players?: Player[];
}

type TeamOutcome = 'WIN' | 'DRAW' | 'LOSE';

interface EvaluatedMatch {
  match: MatchWithSets;
  setsA: number;
  setsB: number;
  outcomeA: TeamOutcome;
  outcomeB: TeamOutcome;
  allSets: SetRecord[];
}

function evaluateMatchOutcome(match: MatchWithSets): EvaluatedMatch {
  const history: SetRecord[] = Array.isArray(match.set_history)
    ? match.set_history
    : [];

  let setsA = match.sets_a ?? 0;
  let setsB = match.sets_b ?? 0;

  const curA = match.score_a ?? 0;
  const curB = match.score_b ?? 0;
  const allSets: SetRecord[] = [...history];

  if (curA > 0 || curB > 0) {
    if (curA > curB) setsA += 1;
    else if (curB > curA) setsB += 1;

    allSets.push({
      set: match.set_number ?? history.length + 1,
      a: curA,
      b: curB,
    });
  }

  let outcomeA: TeamOutcome = 'DRAW';
  let outcomeB: TeamOutcome = 'DRAW';

  if (setsA > setsB) {
    outcomeA = 'WIN';
    outcomeB = 'LOSE';
  } else if (setsB > setsA) {
    outcomeA = 'LOSE';
    outcomeB = 'WIN';
  } else {
    outcomeA = 'DRAW';
    outcomeB = 'DRAW';
  }

  return {
    match,
    setsA,
    setsB,
    outcomeA,
    outcomeB,
    allSets,
  };
}

function getOutcomeCardStyle(outcome: TeamOutcome) {
  if (outcome === 'WIN') {
    return {
      card: 'bg-gradient-to-b from-emerald-500/25 via-emerald-950/35 to-[#0D1915] border-2 border-emerald-400/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
      badge: 'bg-emerald-400 text-black',
      badgeText: 'MENANG',
      scoreColor: 'text-emerald-300',
    };
  }
  if (outcome === 'DRAW') {
    return {
      card: 'bg-gradient-to-b from-amber-400/25 via-amber-950/35 to-[#1B160B] border-2 border-[#FDE047]/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
      badge: 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black',
      badgeText: 'DRAW',
      scoreColor: 'text-[#FDE047]',
    };
  }
  return {
    card: 'bg-gradient-to-b from-rose-500/25 via-rose-950/35 to-[#1B0D12] border-2 border-rose-400/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
    badge: 'bg-rose-500 text-white',
    badgeText: 'KALAH',
    scoreColor: 'text-rose-300',
  };
}

export function HistoryStandingsPanel({
  finishedMatches,
}: HistoryStandingsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const evaluatedMatches = useMemo(() => {
    const sortedFinished = [...finishedMatches].sort(
      (a, b) => b.match_number - a.match_number,
    );
    return sortedFinished.map(evaluateMatchOutcome);
  }, [finishedMatches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return evaluatedMatches;

    return evaluatedMatches.filter(({ match }) => {
      const allPlayers = [...match.team_a, ...match.team_b];
      return allPlayers.some((p) => p.name.toLowerCase().includes(q));
    });
  }, [evaluatedMatches, searchQuery]);

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#1E2538] via-[#131826] to-[#0B0E17] border border-slate-500/45 border-b-[5px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_24px_55px_rgba(0,0,0,0.92)] space-y-5">
      {/* Header Judul & Legenda Warna */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-sky-300 to-sky-500 text-black flex items-center justify-center shrink-0 border border-sky-100 shadow-[inset_0_2px_2px_rgba(255,255,255,0.7),0_6px_16px_rgba(56,189,248,0.35)]">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-black text-base text-white flex items-center gap-2">
              <span>History Pertandingan</span>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-black">
                {searchQuery.trim()
                  ? `${filteredMatches.length} / ${evaluatedMatches.length} Partai`
                  : `${evaluatedMatches.length} Partai`}
              </span>
            </h2>
            <p className="text-[11px] font-medium text-slate-300">
              Rekap hasil pertandingan selesai
            </p>
          </div>
        </div>

        {/* Indikator Warna Win / Draw / Kalah */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-[11px] font-black text-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Win
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-[#FDE047]/60 text-[11px] font-black text-[#FEF08A]">
            <span className="w-2 h-2 rounded-full bg-[#FDE047]" />
            Draw
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/60 text-[11px] font-black text-rose-200">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Kalah
          </span>
        </div>
      </div>

      {/* Kolom Search Nama Pemain (Aktif untuk Admin & Member) */}
      {evaluatedMatches.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pemain untuk melihat history pertandingan..."
            className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#0D111C] border border-slate-500/55 focus:border-sky-400 text-base sm:text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none shadow-inner"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-700/80 hover:bg-slate-600 text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {evaluatedMatches.length === 0 ? (
        <div className="py-12 px-4 rounded-[28px] bg-[#0F1422] border border-slate-600/40 text-center space-y-2">
          <Swords className="w-9 h-9 text-slate-500 mx-auto" />
          <p className="text-sm font-black text-slate-200">
            Belum ada pertandingan yang selesai pada sesi ini.
          </p>
          <p className="text-xs text-slate-400">
            Begitu wasit atau admin menekan tombol Selesai, hasil pertandingan otomatis tercatat di sini.
          </p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="py-10 px-4 rounded-[28px] bg-[#0F1422] border border-slate-600/40 text-center space-y-2">
          <Search className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-black text-slate-200">
            Tidak ada history pertandingan untuk &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-xs text-slate-400">
            Coba periksa ejaan nama pemain atau hapus kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMatches.map((item) => {
            const { match, setsA, setsB, outcomeA, outcomeB, allSets } = item;

            const teamANames = match.team_a.map((p) => p.name).join(' & ');
            const teamBNames = match.team_b.map((p) => p.name).join(' & ');
            const styleA = getOutcomeCardStyle(outcomeA);
            const styleB = getOutcomeCardStyle(outcomeB);

            return (
              <div
                key={match.id}
                className="p-4 rounded-[28px] bg-gradient-to-b from-[#1A2033] to-[#111522] border border-slate-600/50 border-b-[4px] border-b-black space-y-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)]"
              >
                {/* Header Partai & Rincian Skor Per Set */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[11px] font-black inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Partai #{match.match_number}
                    </span>
                    <span className="px-3 py-0.5 rounded-full bg-[#252D44] border border-slate-500/50 text-slate-200 text-[11px] font-bold">
                      Lap. {match.court_number ?? '-'} ·{' '}
                      {formatCategoryLabel(match.category)}
                    </span>
                  </div>

                  {allSets.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {allSets.map((s) => (
                        <span
                          key={s.set}
                          className="px-2.5 py-0.5 rounded-full bg-black/80 border border-slate-600/70 text-[11px] font-black text-white tabular-nums"
                        >
                          Set {s.set}: <span className="text-rose-300">{s.a}</span> -{' '}
                          <span className="text-sky-300">{s.b}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Kartu Pasangan Pemain dengan Warna Hijau (Win) / Kuning (Draw) / Merah (Kalah) */}
                <div className="grid grid-cols-1 sm:grid-cols-11 items-stretch gap-2.5">
                  {/* Sisi Kiri */}
                  <div
                    className={`sm:col-span-5 p-3.5 rounded-[22px] flex items-center justify-between gap-3 ${styleA.card}`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide ${styleA.badge}`}
                      >
                        {styleA.badgeText}
                      </span>
                      <p className="font-black text-sm text-white truncate mt-1.5">
                        {teamANames}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xl font-black tabular-nums ${styleA.scoreColor}`}
                      >
                        {setsA} Set
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-1 flex items-center justify-center font-black text-xs text-slate-400">
                    VS
                  </div>

                  {/* Sisi Kanan */}
                  <div
                    className={`sm:col-span-5 p-3.5 rounded-[22px] flex items-center justify-between gap-3 ${styleB.card}`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide ${styleB.badge}`}
                      >
                        {styleB.badgeText}
                      </span>
                      <p className="font-black text-sm text-white truncate mt-1.5">
                        {teamBNames}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xl font-black tabular-nums ${styleB.scoreColor}`}
                      >
                        {setsB} Set
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
