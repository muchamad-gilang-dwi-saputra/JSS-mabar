'use client';

import React, { useState, useEffect, useRef } from 'react';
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
import type { MatchWithSets } from './CourtBoard';

interface LiveScoreLandscapeProps {
  activeMatches: MatchWithSets[];
  initialMatchId?: string | null;
  isAdmin: boolean;
  onUpdateScore: (
    match: MatchWithSets,
    team: 'A' | 'B',
    delta: 1 | -1,
  ) => Promise<void> | void;
  onFinishSet: (match: MatchWithSets) => Promise<void> | void;
  onResetMatchScore: (match: MatchWithSets) => Promise<void> | void;
  onSwapSides: (match: MatchWithSets) => Promise<void> | void;
  children: React.ReactNode;
}

export function LiveScoreLandscape({
  activeMatches,
  initialMatchId,
  isAdmin,
  onUpdateScore,
  onFinishSet,
  onResetMatchScore,
  onSwapSides,
  children,
}: LiveScoreLandscapeProps) {
  const [rotated, setRotated] = useState(true);
  const [manualMatchId, setManualMatchId] = useState<string | null>(null);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 0, h: 0 },
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [localScores, setLocalScores] = useState<
    Record<string, { a: number; b: number }>
  >({});

  const latestScoreRef = useRef<Record<string, { a: number; b: number }>>({});
  const clearTimersRef = useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});
  const lastTapRef = useRef<{ A: number; B: number }>({ A: 0, B: 0 });

  useEffect(() => {
    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    update();
    window.addEventListener('resize', update);

    const timers = clearTimersRef.current;
    return () => {
      window.removeEventListener('resize', update);
      Object.values(timers).forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const targetMatchId = manualMatchId ?? initialMatchId ?? null;
  const currentMatch =
    (targetMatchId
      ? activeMatches.find((m) => m.id === targetMatchId)
      : undefined) ??
    activeMatches[0] ??
    null;

  const toggleLandscape = async () => {
    const next = !rotated;
    setRotated(next);
    if (!next) {
      setManualMatchId(null);
    }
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

  const clearLocalScoreCache = (matchId: string) => {
    if (clearTimersRef.current[matchId]) {
      clearTimeout(clearTimersRef.current[matchId]);
      delete clearTimersRef.current[matchId];
    }
    delete latestScoreRef.current[matchId];
    setLocalScores((prev) => {
      if (!(matchId in prev)) return prev;
      const next = { ...prev };
      delete next[matchId];
      return next;
    });
  };

  const handleScore = (
    e: React.MouseEvent<HTMLButtonElement>,
    team: 'A' | 'B',
    delta: 1 | -1,
  ) => {
    e.stopPropagation();
    if (!isAdmin || !currentMatch) return;

    const now = Date.now();
    // Filter ghost touch / double-tap berlebih di bawah 140ms
    if (now - lastTapRef.current[team] < 140) return;
    lastTapRef.current[team] = now;

    const matchId = currentMatch.id;
    const prevEntry = latestScoreRef.current[matchId];
    const baseA =
      prevEntry !== undefined ? prevEntry.a : (currentMatch.score_a ?? 0);
    const baseB =
      prevEntry !== undefined ? prevEntry.b : (currentMatch.score_b ?? 0);

    const nextA = team === 'A' ? Math.max(0, baseA + delta) : baseA;
    const nextB = team === 'B' ? Math.max(0, baseB + delta) : baseB;

    if (nextA === baseA && nextB === baseB) return;

    const updated = { a: nextA, b: nextB };
    latestScoreRef.current[matchId] = updated;
    setLocalScores((prev) => ({
      ...prev,
      [matchId]: updated,
    }));

    if (clearTimersRef.current[matchId]) {
      clearTimeout(clearTimersRef.current[matchId]);
    }
    clearTimersRef.current[matchId] = setTimeout(() => {
      clearLocalScoreCache(matchId);
    }, 1800);

    void onUpdateScore(
      { ...currentMatch, score_a: baseA, score_b: baseB },
      team,
      delta,
    );
  };

  const handleMatchAction = async (
    actionKey: 'swap' | 'reset' | 'finish',
    handler: (match: MatchWithSets) => Promise<void> | void,
  ) => {
    if (!isAdmin || !currentMatch || busyAction) return;
    setBusyAction(actionKey);
    clearLocalScoreCache(currentMatch.id);
    try {
      await handler(currentMatch);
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

  const teamALabel =
    currentMatch?.team_a.map((p) => p.name).join(' & ') || 'Tim A';
  const teamBLabel =
    currentMatch?.team_b.map((p) => p.name).join(' & ') || 'Tim B';
  const setNum = currentMatch?.set_number ?? 1;
  const setsA = currentMatch?.sets_a ?? 0;
  const setsB = currentMatch?.sets_b ?? 0;
  const history = Array.isArray(currentMatch?.set_history)
    ? currentMatch.set_history
    : [];

  const serverA = currentMatch?.score_a ?? 0;
  const serverB = currentMatch?.score_b ?? 0;
  const localEntry = currentMatch ? localScores[currentMatch.id] : undefined;

  const scoreA = localEntry !== undefined ? localEntry.a : serverA;
  const scoreB = localEntry !== undefined ? localEntry.b : serverB;

  return (
    <>
      {/* 3D Glossy Bubble Toggle Bar (tampil saat mode Portrait) */}
      <div className="flex items-center justify-between gap-2 rounded-[28px] bg-gradient-to-b from-[#232A3E] via-[#161B29] to-[#0E111B] border-2 border-[#FDE047]/55 border-b-[5px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.25),0_16px_34px_rgba(0,0,0,0.88)] px-4 py-2.5 mb-4">
        <span className="text-xs font-black text-[#FEF08A] flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#CA8A04] text-black flex items-center justify-center border border-yellow-100 shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_4px_12px_rgba(245,184,46,0.45)] shrink-0">
            <RotateCw className="w-4 h-4" />
          </span>
          Mode Papan Skor
        </span>

        <button
          type="button"
          onClick={toggleLandscape}
          className="touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 px-4 py-2 text-xs font-black text-black border border-yellow-100 border-b-[4px] border-b-[#92400E] active:border-b-0 active:translate-y-[2px] shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_6px_16px_rgba(234,179,8,0.35)] transition cursor-pointer"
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
          className="bg-[radial-gradient(ellipse_at_top,#171F36_0%,#080B12_55%,#04060A_100%)] text-white p-2 sm:p-3 flex flex-col gap-2 select-none overflow-hidden"
        >
          {/* Main 3D Glossy Bubble Frame */}
          <div className="flex-1 min-h-0 rounded-[30px] bg-gradient-to-b from-[#1A2133] via-[#101522] to-[#090C14] border-2 border-slate-400/40 border-b-[6px] border-b-black shadow-[inset_0_2px_3px_rgba(255,255,255,0.24),0_22px_50px_rgba(0,0,0,0.95)] p-2.5 sm:p-3.5 flex flex-col gap-2.5">
            {/* Header Bar 3D Pills */}
            <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {activeMatches.map((m, idx) => {
                  const active = currentMatch?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setManualMatchId(m.id)}
                      className={`touch-manipulation px-3 py-1 rounded-full text-[11px] font-black whitespace-nowrap border border-b-[3px] border-b-black active:border-b-0 active:translate-y-[1px] transition cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-rose-400/45 via-rose-600/40 to-rose-900/55 border-rose-300/70 text-rose-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                          : 'bg-gradient-to-b from-[#262E45] to-[#161B29] border-slate-400/40 text-slate-200 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                      }`}
                    >
                      {active ? '● ' : ''}LIVE · LAP. {m.court_number ?? idx + 1}
                    </button>
                  );
                })}
                {currentMatch && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-gradient-to-b from-[#232B40] to-[#141826] border border-slate-400/35 border-b-[3px] border-b-black text-slate-200 whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]">
                    Partai #{currentMatch.match_number}
                    {currentMatch.category ? ` · ${currentMatch.category}` : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && currentMatch && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleMatchAction('swap', onSwapSides)}
                    className="touch-manipulation inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black bg-gradient-to-b from-sky-200 via-sky-400 to-sky-500 text-black border border-sky-100 border-b-[3px] border-b-sky-950 active:border-b-0 active:translate-y-[1px] hover:brightness-105 transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Tukar Sisi
                  </button>
                )}

                {currentMatch && (
                  <div className="px-3 py-1 rounded-full text-[11px] font-black bg-gradient-to-b from-[#252D44] to-[#141926] border border-amber-300/45 border-b-[3px] border-b-black text-slate-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]">
                    <span className="text-[#FDE047]">SET {setNum}</span>{' '}
                    <span className="text-slate-300">
                      ({teamALabel}:{' '}
                      <span className="text-rose-300">{setsA}</span> -{' '}
                      {teamBLabel}:{' '}
                      <span className="text-sky-300">{setsB}</span>)
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={toggleLandscape}
                  className="touch-manipulation inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black border border-yellow-100 border-b-[3px] border-b-[#92400E] active:border-b-0 active:translate-y-[1px] cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  Portrait
                </button>
              </div>
            </div>

            {/* 2 Kartu Skor 3D Glossy Bubble Merah & Biru */}
            {currentMatch ? (
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {/* Tim A - 3D Red Glossy Bubble Pod */}
                <div className="@container relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#3B1726] via-[#210E17] to-[#12070C] border-2 border-rose-400/65 border-b-[5px] border-b-black shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),0_14px_30px_rgba(0,0,0,0.75)] px-2.5 py-2.5 flex flex-col items-center justify-between min-h-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-1 h-6 rounded-full bg-gradient-to-b from-white/15 to-transparent blur-[1px]"
                  />

                  <div className="relative z-10 flex items-center justify-center w-full shrink-0">
                    <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-rose-400/35 to-rose-700/35 border border-rose-300/55 border-b-[2px] border-b-black text-xs sm:text-sm font-black tracking-wide text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] max-w-full truncate">
                      {teamALabel} · {setsA} SET
                    </span>
                  </div>

                  <div className="pointer-events-none relative z-10 flex-1 w-full min-h-0 flex items-center justify-center">
                    <span
                      className={`font-black text-[#FF3B4E] drop-shadow-[0_6px_18px_rgba(244,63,94,0.55)] leading-[0.86] tabular-nums tracking-tighter ${
                        scoreA >= 10
                          ? 'text-[clamp(6.8rem,46cqw,16.5rem)] sm:text-[clamp(8.5rem,25vw,15.5rem)]'
                          : 'text-[clamp(8.5rem,58cqw,19.5rem)] sm:text-[clamp(10.5rem,31vw,18.5rem)]'
                      }`}
                    >
                      {scoreA}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="relative z-10 flex items-center justify-center gap-4 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleScore(e, 'A', -1)}
                        aria-label="Kurangi skor Tim A"
                        className="touch-manipulation w-14 h-10 rounded-full bg-gradient-to-b from-[#2E364F] to-[#191E2E] hover:brightness-110 border border-slate-300/45 border-b-[4px] border-b-black active:border-b-0 active:translate-y-[2px] flex items-center justify-center text-white transition-transform duration-75 cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                      >
                        <Minus className="w-4 h-4 stroke-[2.75]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleScore(e, 'A', 1)}
                        aria-label="Tambah skor Tim A"
                        className="touch-manipulation w-20 h-10 rounded-full bg-gradient-to-b from-[#FF758F] via-[#F43F5E] to-[#BE123C] hover:brightness-105 border border-rose-100 border-b-[4px] border-b-[#4C0519] active:border-b-0 active:translate-y-[2px] flex items-center justify-center text-white transition-transform duration-75 cursor-pointer shadow-[inset_0_2px_2px_rgba(255,255,255,0.75),0_6px_18px_rgba(244,63,94,0.5)]"
                      >
                        <Plus className="w-5 h-5 stroke-[3]" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Tim B - 3D Blue Glossy Bubble Pod */}
                <div className="@container relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#173152] via-[#0E1E36] to-[#081120] border-2 border-sky-400/65 border-b-[5px] border-b-black shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),0_14px_30px_rgba(0,0,0,0.75)] px-2.5 py-2.5 flex flex-col items-center justify-between min-h-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-1 h-6 rounded-full bg-gradient-to-b from-white/15 to-transparent blur-[1px]"
                  />

                  <div className="relative z-10 flex items-center justify-center w-full shrink-0">
                    <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-sky-400/35 to-sky-700/35 border border-sky-300/55 border-b-[2px] border-b-black text-xs sm:text-sm font-black tracking-wide text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] max-w-full truncate">
                      {teamBLabel} · {setsB} SET
                    </span>
                  </div>

                  <div className="pointer-events-none relative z-10 flex-1 w-full min-h-0 flex items-center justify-center">
                    <span
                      className={`font-black text-[#38BDF8] drop-shadow-[0_6px_18px_rgba(56,189,248,0.55)] leading-[0.86] tabular-nums tracking-tighter ${
                        scoreB >= 10
                          ? 'text-[clamp(6.8rem,46cqw,16.5rem)] sm:text-[clamp(8.5rem,25vw,15.5rem)]'
                          : 'text-[clamp(8.5rem,58cqw,19.5rem)] sm:text-[clamp(10.5rem,31vw,18.5rem)]'
                      }`}
                    >
                      {scoreB}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="relative z-10 flex items-center justify-center gap-4 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleScore(e, 'B', -1)}
                        aria-label="Kurangi skor Tim B"
                        className="touch-manipulation w-14 h-10 rounded-full bg-gradient-to-b from-[#2E364F] to-[#191E2E] hover:brightness-110 border border-slate-300/45 border-b-[4px] border-b-black active:border-b-0 active:translate-y-[2px] flex items-center justify-center text-white transition-transform duration-75 cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                      >
                        <Minus className="w-4 h-4 stroke-[2.75]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleScore(e, 'B', 1)}
                        aria-label="Tambah skor Tim B"
                        className="touch-manipulation w-20 h-10 rounded-full bg-gradient-to-b from-[#7DD3FC] via-[#0EA5E9] to-[#0369A1] hover:brightness-105 border border-sky-100 border-b-[4px] border-b-[#082F49] active:border-b-0 active:translate-y-[2px] flex items-center justify-center text-black transition-transform duration-75 cursor-pointer shadow-[inset_0_2px_2px_rgba(255,255,255,0.8),0_6px_18px_rgba(14,165,233,0.5)]"
                      >
                        <Plus className="w-5 h-5 stroke-[3]" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 rounded-[26px] bg-gradient-to-b from-[#1A2133] to-[#0F1420] border border-slate-500/35 border-b-[4px] border-b-black shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)] flex items-center justify-center text-sm font-black text-slate-200">
                Tidak ada pertandingan aktif di lapangan.
              </div>
            )}

            {/* Footer Aksi 3D Bubble & Riwayat Set */}
            {isAdmin && currentMatch && (
              <div className="flex flex-col gap-1.5 shrink-0 pt-1.5 border-t border-slate-500/30">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleMatchAction('reset', onResetMatchScore)
                    }
                    className="touch-manipulation inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#2A334A] to-[#171C2B] hover:brightness-110 border border-slate-300/45 border-b-[4px] border-b-black active:border-b-0 active:translate-y-[2px] px-3.5 py-1.5 text-xs font-black text-slate-100 transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Skor Set Ini
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleMatchAction('finish', onFinishSet)}
                    className="touch-manipulation inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 border border-yellow-100 border-b-[4px] border-b-[#92400E] active:border-b-0 active:translate-y-[2px] px-4 py-1.5 text-xs font-black text-black transition cursor-pointer shadow-[inset_0_2px_2px_rgba(255,255,255,0.85),0_6px_20px_rgba(234,179,8,0.4)]"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Simpan &amp; Lanjut Set {setNum + 1}
                  </button>
                </div>

                {history.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 shrink-0">
                      Riwayat Set
                    </span>
                    {history.map((h) => (
                      <span
                        key={h.set}
                        className="px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#232B40] to-[#141826] border border-slate-400/35 border-b-[2px] border-b-black text-[11px] font-black text-slate-100 whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]"
                      >
                        Set {h.set}:{' '}
                        <span className="text-rose-300">{h.a}</span> -{' '}
                        <span className="text-sky-300">{h.b}</span>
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
