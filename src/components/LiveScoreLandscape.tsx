'use client';

import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  Maximize2,
  Minimize2,
  ArrowLeftRight,
  RotateCcw,
  Trophy,
  Sparkles,
} from 'lucide-react';

interface PlayerLike {
  id: string;
  name: string;
}

interface MatchLike {
  id: string;
  match_number: number;
  court_number?: number | null;
  team_a: PlayerLike[];
  team_b: PlayerLike[];
  score_a?: number | null;
  score_b?: number | null;
  set_number?: number | null;
  sets_a?: number | null;
  sets_b?: number | null;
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

  return (
    <>
      {/* Bubble control bar di mode normal */}
      <div className="flex items-center justify-between gap-2 rounded-full border border-yellow-400/25 bg-gradient-to-r from-[#141927]/95 via-[#182033]/95 to-[#141927]/95 px-4 py-2.5 mb-3 shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
        <span className="text-xs font-black text-[#FDE047] flex items-center gap-2 tracking-wide">
          <RotateCw className="w-4 h-4 shrink-0" />
          Mode Papan Skor
        </span>
        <button
          type="button"
          onClick={toggleLandscape}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#CA8A04] px-4 py-1.5 text-xs font-black text-slate-950 shadow-[0_6px_18px_rgba(250,204,21,0.35),inset_0_1px_0_rgba(255,255,255,0.65)] active:scale-95 transition cursor-pointer"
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

      {/* Overlay 3D & Bubble Landscape */}
      {rotated && (
        <div
          style={stageStyle}
          className="relative bg-[#07090F] text-white p-3 sm:p-4 flex flex-col gap-3 select-none overflow-hidden"
        >
          {/* Ambient glow 3D */}
          <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-yellow-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

          {/* Top bubble bar */}
          <div className="relative z-10 flex items-center justify-between gap-2 shrink-0 rounded-full border border-white/10 bg-[#121826]/85 px-3 py-1.5 backdrop-blur-xl shadow-[0_10px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {activeMatches.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap transition cursor-pointer ${
                    currentMatch?.id === m.id
                      ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-slate-950 shadow-[0_4px_14px_rgba(250,204,21,0.35)]'
                      : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  Lap. {m.court_number ?? idx + 1} · #{m.match_number}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {currentMatch && (
                <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-black text-emerald-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                  Set {currentMatch.set_number ?? 1} ({currentMatch.sets_a ?? 0} -{' '}
                  {currentMatch.sets_b ?? 0})
                </div>
              )}

              <button
                type="button"
                onClick={toggleLandscape}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] px-3.5 py-1.5 text-xs font-black text-slate-950 shadow-[0_6px_16px_rgba(250,204,21,0.3)] active:scale-95 transition cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                Portrait
              </button>
            </div>
          </div>

          {/* 2 Kartu Skor 3D Bubble Berdampingan */}
          {currentMatch ? (
            <div className="relative z-10 flex-1 min-h-0 grid grid-cols-2 gap-3 sm:gap-4">
              {/* Tim A */}
              <div className="relative rounded-[2rem] border border-yellow-400/25 bg-gradient-to-b from-[#1B2336]/95 via-[#121826]/95 to-[#0B0F19]/95 shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] flex flex-col items-center justify-between p-4 overflow-hidden">
                <div className="pointer-events-none absolute inset-x-8 top-0 h-24 bg-gradient-to-b from-yellow-300/15 to-transparent blur-2xl" />

                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handleScore('A', 1)}
                  className="relative z-10 w-full flex-1 flex flex-col items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer disabled:cursor-default"
                >
                  <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1 text-base sm:text-xl font-extrabold text-slate-100 text-center leading-tight break-words shadow-inner">
                    {currentMatch.team_a.map((p) => p.name).join(' & ')}
                  </span>
                  <span className="text-[clamp(4.5rem,18vw,9.5rem)] font-black bg-gradient-to-b from-[#FEF9C3] via-[#FACC15] to-[#CA8A04] bg-clip-text text-transparent leading-none tabular-nums drop-shadow-[0_10px_24px_rgba(250,204,21,0.28)]">
                    {currentMatch.score_a ?? 0}
                  </span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleScore('A', -1);
                    }}
                    className="relative z-10 self-start rounded-full border border-white/15 bg-[#1E2638]/90 hover:bg-[#29344D] px-4 py-2 text-xs font-black text-slate-200 shadow-[0_6px_16px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition cursor-pointer"
                  >
                    -1
                  </button>
                )}
              </div>

              {/* Tim B */}
              <div className="relative rounded-[2rem] border border-emerald-400/25 bg-gradient-to-b from-[#17272B]/95 via-[#101B22]/95 to-[#0A1016]/95 shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] flex flex-col items-center justify-between p-4 overflow-hidden">
                <div className="pointer-events-none absolute inset-x-8 top-0 h-24 bg-gradient-to-b from-emerald-300/15 to-transparent blur-2xl" />

                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handleScore('B', 1)}
                  className="relative z-10 w-full flex-1 flex flex-col items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer disabled:cursor-default"
                >
                  <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1 text-base sm:text-xl font-extrabold text-slate-100 text-center leading-tight break-words shadow-inner">
                    {currentMatch.team_b.map((p) => p.name).join(' & ')}
                  </span>
                  <span className="text-[clamp(4.5rem,18vw,9.5rem)] font-black bg-gradient-to-b from-[#FEF9C3] via-[#FACC15] to-[#CA8A04] bg-clip-text text-transparent leading-none tabular-nums drop-shadow-[0_10px_24px_rgba(250,204,21,0.28)]">
                    {currentMatch.score_b ?? 0}
                  </span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleScore('B', -1);
                    }}
                    className="relative z-10 self-start rounded-full border border-white/15 bg-[#1B2B31]/90 hover:bg-[#253B43] px-4 py-2 text-xs font-black text-slate-200 shadow-[0_6px_16px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition cursor-pointer"
                  >
                    -1
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex-1 rounded-[2rem] border border-white/10 bg-[#121826]/85 flex items-center justify-center text-sm font-bold text-slate-300 backdrop-blur-xl">
              Tidak ada pertandingan aktif di lapangan.
            </div>
          )}

          {/* Bar bawah aksi admin (3D Bubble) */}
          {isAdmin && currentMatch && (
            <div className="relative z-10 grid grid-cols-3 gap-2.5 shrink-0">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('swap', onSwapSides)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-gradient-to-b from-[#1E273B] to-[#121826] py-2.5 px-4 text-xs font-black text-slate-100 shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] active:scale-95 disabled:opacity-50 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#FACC15]" />
                Tukar Sisi
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('reset', onResetMatchScore)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-400/30 bg-gradient-to-b from-[#2C2414] to-[#18130B] py-2.5 px-4 text-xs font-black text-amber-200 shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(254,240,138,0.16)] active:scale-95 disabled:opacity-50 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                Reset Skor
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('finish', onFinishSet)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#34D399] via-[#10B981] to-[#059669] py-2.5 px-4 text-xs font-black text-slate-950 shadow-[0_8px_22px_rgba(16,185,129,0.35),inset_0_1px_0_rgba(255,255,255,0.5)] active:scale-95 disabled:opacity-50 transition cursor-pointer"
              >
                <Trophy className="w-4 h-4 shrink-0" />
                Selesai Set
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
