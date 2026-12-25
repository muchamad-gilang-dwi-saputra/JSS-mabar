'use client';

import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  Maximize2,
  Minimize2,
  ArrowLeftRight,
  RotateCcw,
  Trophy,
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
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-600/50 bg-[#141927] px-4 py-2.5 mb-3">
        <span className="text-xs font-black text-[#FDE047] flex items-center gap-2">
          <RotateCw className="w-4 h-4 shrink-0" />
          Mode papan skor
        </span>
        <button
          type="button"
          onClick={toggleLandscape}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] px-4 py-1.5 text-xs font-black text-black cursor-pointer"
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
          className="bg-[#26292C] text-white p-3 sm:p-4 flex flex-col gap-3 select-none overflow-hidden"
        >
          {/* Bar atas minimalis */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {activeMatches.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer ${
                    currentMatch?.id === m.id
                      ? 'bg-[#FACC15] text-black'
                      : 'bg-[#3A3F45] text-slate-200'
                  }`}
                >
                  Lap. {m.court_number ?? idx + 1} · #{m.match_number}
                </button>
              ))}
            </div>

            {currentMatch && (
              <div className="px-3 py-1 rounded-xl bg-[#3A3F45] text-xs font-black text-[#FACC15] shrink-0">
                Set {currentMatch.set_number ?? 1} ({currentMatch.sets_a ?? 0} -{' '}
                {currentMatch.sets_b ?? 0})
              </div>
            )}

            <button
              type="button"
              onClick={toggleLandscape}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-1.5 text-xs font-black text-black shrink-0 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Portrait
            </button>
          </div>

          {/* 2 Kartu Skor Besar Berdampingan */}
          {currentMatch ? (
            <div className="flex-1 min-h-0 grid grid-cols-2 gap-3 sm:gap-4">
              {/* Kartu Tim A */}
              <div className="relative rounded-3xl bg-[#4E5358] border border-white/10 shadow-2xl flex flex-col items-center justify-between p-4">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handleScore('A', 1)}
                  className="w-full flex-1 flex flex-col items-center justify-center gap-2 cursor-pointer disabled:cursor-default"
                >
                  <span className="text-xl sm:text-2xl font-bold text-slate-100 text-center leading-tight break-words">
                    {currentMatch.team_a.map((p) => p.name).join(' & ')}
                  </span>
                  <span className="text-[clamp(4.5rem,18vw,9.5rem)] font-black text-[#FACC15] leading-none tabular-nums">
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
                    className="absolute bottom-3 left-3 px-4 py-2 rounded-xl bg-[#3A3E42] hover:bg-[#2F3336] text-slate-200 text-sm font-black border border-white/10 cursor-pointer"
                  >
                    -1
                  </button>
                )}
              </div>

              {/* Kartu Tim B */}
              <div className="relative rounded-3xl bg-[#4E5358] border border-white/10 shadow-2xl flex flex-col items-center justify-between p-4">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handleScore('B', 1)}
                  className="w-full flex-1 flex flex-col items-center justify-center gap-2 cursor-pointer disabled:cursor-default"
                >
                  <span className="text-xl sm:text-2xl font-bold text-slate-100 text-center leading-tight break-words">
                    {currentMatch.team_b.map((p) => p.name).join(' & ')}
                  </span>
                  <span className="text-[clamp(4.5rem,18vw,9.5rem)] font-black text-[#FACC15] leading-none tabular-nums">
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
                    className="absolute bottom-3 left-3 px-4 py-2 rounded-xl bg-[#3A3E42] hover:bg-[#2F3336] text-slate-200 text-sm font-black border border-white/10 cursor-pointer"
                  >
                    -1
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 rounded-3xl bg-[#3A3F45] flex items-center justify-center text-sm font-bold text-slate-300">
              Tidak ada pertandingan aktif di lapangan.
            </div>
          )}

          {/* Bar bawah aksi admin */}
          {isAdmin && currentMatch && (
            <div className="grid grid-cols-3 gap-2 shrink-0">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('swap', onSwapSides)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#3A3F45] hover:bg-[#484F57] disabled:opacity-50 py-2.5 px-3 text-xs font-black text-slate-100 border border-white/10 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                Tukar Sisi
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('reset', onResetMatchScore)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#3A3F45] hover:bg-[#484F57] disabled:opacity-50 py-2.5 px-3 text-xs font-black text-amber-200 border border-amber-400/20 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                Reset Skor
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleMatchAction('finish', onFinishSet)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 px-3 text-xs font-black text-black cursor-pointer"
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
