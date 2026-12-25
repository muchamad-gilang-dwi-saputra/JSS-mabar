'use client';

import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  Maximize2,
  Minimize2,
  ArrowLeftRight,
  RotateCcw,
  Trophy,
  Minus,
  Plus,
} from 'lucide-react';

interface PlayerLike {
  id: string;
  name: string;
}

interface SetHistoryItem {
  set: number;
  a: number;
  b: number;
}

interface MatchLike {
  id: string;
  match_number: number;
  category?: string | null;
  court_number?: number | null;
  team_a: PlayerLike[];
  team_b: PlayerLike[];
  score_a?: number | null;
  score_b?: number | null;
  set_number?: number | null;
  sets_a?: number | null;
  sets_b?: number | null;
  set_history?: SetHistoryItem[] | null;
}

interface LiveScoreLandscapeProps {
  activeMatches: MatchLike[];
  isAdmin: boolean;
  onUpdateScore: (
    match: never,
    team: 'A' | 'B',
    delta: 1 | -1,
  ) => Promise<void> | void;
  onFinishSet: (match: never) => Promise<void> | void;
  onResetMatchScore: (match: never) => Promise<void> | void;
  onSwapSides: (match: never) => Promise<void> | void;
  children: React.ReactNode;
}

export function LiveScoreLandscape({
  activeMatches,
  isAdmin,
  onUpdateScore,
  onFinishSet,
  onResetMatchScore,
  onSwapSides,
  children,
}: LiveScoreLandscapeProps) {
  const [rotated, setRotated] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const currentMatch =
    activeMatches[Math.min(selectedIdx, Math.max(0, activeMatches.length - 1))] ??
    null;

  const toggleLandscape = async () => {
    const next = !rotated;
    setRotated(next);
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: 'landscape' | 'portrait') => Promise<void>;
        unlock?: () => void;
      };
      if (next && orientation?.lock) {
        await orientation.lock('landscape');
      } else if (!next && orientation?.unlock) {
        orientation.unlock();
      }
    } catch {
      // Fallback CSS tetap aktif
    }
  };

  const handleScore = (team: 'A' | 'B', delta: 1 | -1) => {
    if (!isAdmin || !currentMatch) return;
    void onUpdateScore(currentMatch as never, team, delta);
  };

  const handleMatchAction = async (
    actionKey: 'swap' | 'reset' | 'finish',
    handler: (match: never) => Promise<void> | void,
  ) => {
    if (!isAdmin || !currentMatch || busyAction) return;
    setBusyAction(actionKey);
    try {
      await handler(currentMatch as never);
    } finally {
      setBusyAction(null);
    }
  };

  const stageStyle: React.CSSProperties | undefined =
    rotated && viewport.w > 0 && viewport.h > 0
      ? {
          position: 'fixed',
          top: '50%',
          left: '50%',
          width: `${viewport.h}px`,
          height: `${viewport.w}px`,
          transform: 'translate(-50%, -50%) rotate(90deg)',
          transformOrigin: 'center center',
          zIndex: 70,
        }
      : undefined;

  const teamALabel = currentMatch?.team_a.map((p) => p.name).join(' & ') || 'Tim A';
  const teamBLabel = currentMatch?.team_b.map((p) => p.name).join(' & ') || 'Tim B';
  const setNum = currentMatch?.set_number ?? 1;
  const setsA = currentMatch?.sets_a ?? 0;
  const setsB = currentMatch?.sets_b ?? 0;
  const history = Array.isArray(currentMatch?.set_history)
    ? currentMatch.set_history
    : [];

  return (
    <>
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-700/70 bg-[#0B0F18] px-4 py-2.5 mb-3">
        <span className="text-xs font-black text-[#FACC15] flex items-center gap-2">
          <RotateCw className="w-4 h-4 shrink-0" />
          Mode Papan Skor
        </span>
        <button
          type="button"
          onClick={toggleLandscape}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] hover:bg-[#FDE047] px-4 py-1.5 text-xs font-black text-slate-950 transition cursor-pointer"
        >
          {rotated ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              Portrait
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              Landscape
            </>
          )}
        </button>
      </div>

      {children}

      {rotated && (
        <div
          style={stageStyle}
          className="bg-[#06080D] text-white p-2.5 sm:p-3.5 flex flex-col gap-2.5 select-none overflow-hidden"
        >
          <div className="flex-1 min-h-0 rounded-[26px] border border-white/10 bg-[#0B0E14] p-3 sm:p-4 flex flex-col gap-3">
            {/* Header bar */}
            <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
              <div className="flex items-center gap-2 overflow-x-auto">
                {activeMatches.map((m, idx) => {
                  const active = currentMatch?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                        active
                          ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
                          : 'bg-[#151922] border-white/10 text-slate-300'
                      }`}
                    >
                      {active ? '● ' : ''}LIVE · LAP. {m.court_number ?? idx + 1}
                    </button>
                  );
                })}
                {currentMatch && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#151922] border border-white/10 text-slate-300 whitespace-nowrap">
                    Partai #{currentMatch.match_number}
                    {currentMatch.category ? ` · ${currentMatch.category}` : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && currentMatch && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleMatchAction('swap', onSwapSides)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-950/70 border border-sky-400/40 text-sky-200 hover:bg-sky-900/70 transition cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Tukar Sisi Lapangan
                  </button>
                )}

                {currentMatch && (
                  <div className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#151922] border border-white/15 text-slate-100">
                    <span className="text-[#FACC15]">SET {setNum}</span>{' '}
                    <span className="text-slate-400">
                      ({teamALabel}:{' '}
                      <span className="text-rose-400">{setsA}</span> - {teamBLabel}:{' '}
                      <span className="text-sky-400">{setsB}</span>)
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={toggleLandscape}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-[#FACC15] text-slate-950 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  Portrait
                </button>
              </div>
            </div>

            {/* 2 Kartu Skor Merah & Biru dengan Angka Ekstra Besar */}
            {currentMatch ? (
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-3 sm:gap-4">
                {/* Tim A - Merah */}
                <div className="rounded-[22px] border border-rose-500/55 bg-gradient-to-b from-[#2A1015] via-[#140B10] to-[#0B0C11] px-4 py-3 flex flex-col items-center justify-between min-h-0">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-950/90 border border-rose-500/40 text-rose-300">
                      {teamALabel} · {setsA} SET
                    </span>
                    <span className="text-lg sm:text-2xl font-black text-white text-center leading-tight">
                      {teamALabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => handleScore('A', 1)}
                    className="flex-1 w-full flex items-center justify-center cursor-pointer disabled:cursor-default"
                  >
                    <span className="text-[clamp(6rem,26vw,13.5rem)] font-black text-[#FF2A2A] leading-none tabular-nums tracking-tight">
                      {currentMatch.score_a ?? 0}
                    </span>
                  </button>

                  {isAdmin && (
                    <div className="flex items-center justify-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleScore('A', -1)}
                        aria-label="Kurangi skor Tim A"
                        className="w-12 h-11 rounded-full bg-[#1C212B] hover:bg-[#262D3B] border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleScore('A', 1)}
                        aria-label="Tambah skor Tim A"
                        className="w-16 h-11 rounded-full bg-gradient-to-b from-[#FF4D6D] to-[#E11D48] hover:brightness-110 shadow-[0_6px_20px_rgba(225,29,72,0.45)] flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <Plus className="w-5 h-5 stroke-[2.75]" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Tim B - Biru */}
                <div className="rounded-[22px] border border-sky-500/55 bg-gradient-to-b from-[#0E1E36] via-[#0A1220] to-[#0B0C11] px-4 py-3 flex flex-col items-center justify-between min-h-0">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-sky-950/90 border border-sky-500/40 text-sky-300">
                      {teamBLabel} · {setsB} SET
                    </span>
                    <span className="text-lg sm:text-2xl font-black text-white text-center leading-tight">
                      {teamBLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => handleScore('B', 1)}
                    className="flex-1 w-full flex items-center justify-center cursor-pointer disabled:cursor-default"
                  >
                    <span className="text-[clamp(6rem,26vw,13.5rem)] font-black text-[#2979FF] leading-none tabular-nums tracking-tight">
                      {currentMatch.score_b ?? 0}
                    </span>
                  </button>

                  {isAdmin && (
                    <div className="flex items-center justify-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleScore('B', -1)}
                        aria-label="Kurangi skor Tim B"
                        className="w-12 h-11 rounded-full bg-[#1C212B] hover:bg-[#262D3B] border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleScore('B', 1)}
                        aria-label="Tambah skor Tim B"
                        className="w-16 h-11 rounded-full bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] hover:brightness-110 shadow-[0_6px_20px_rgba(37,99,235,0.45)] flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <Plus className="w-5 h-5 stroke-[2.75]" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 rounded-[22px] border border-white/10 bg-[#12161F] flex items-center justify-center text-sm font-bold text-slate-300">
                Tidak ada pertandingan aktif di lapangan.
              </div>
            )}

            {/* Footer aksi & riwayat set */}
            {isAdmin && currentMatch && (
              <div className="flex flex-col gap-1.5 shrink-0 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleMatchAction('reset', onResetMatchScore)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#151922] hover:bg-[#1E2430] border border-white/15 px-4 py-2 text-xs font-extrabold text-slate-100 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Skor Set Ini
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleMatchAction('finish', onFinishSet)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] shadow-[0_6px_24px_rgba(250,204,21,0.3)] px-4 py-2 text-xs font-black text-slate-950 transition cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Simpan &amp; Lanjut Set {setNum + 1}
                  </button>
                </div>

                {history.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">
                      Riwayat Set
                    </span>
                    {history.map((h) => (
                      <span
                        key={h.set}
                        className="px-2.5 py-0.5 rounded-lg bg-[#151922] border border-white/10 text-[11px] font-bold text-slate-200 whitespace-nowrap"
                      >
                        Set {h.set}:{' '}
                        <span className="text-rose-400">{h.a}</span> -{' '}
                        <span className="text-sky-400">{h.b}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
