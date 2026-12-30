'use client';

import { motion } from 'framer-motion';
import {
  Sparkles,
  Shuffle,
  Swords,
  ListOrdered,
  Play,
  Scale,
  Loader2,
} from 'lucide-react';
import {
  formatCategoryLabel,
  formatSkillLabel,
  type SkillFilterOption,
} from '@/lib/rolling';
import { Player, MatchCategory, SpinResult, COURTS } from '@/types/mabar';
import { Shuttlecock3D } from './Shuttlecock3D';

export type ArenaTabMode = 'SPIN' | 'SKILL' | 'REQUEST';

interface MatchmakingArenaProps {
  isAdmin: boolean;
  isFirstMatch: boolean;
  arenaMode: ArenaTabMode;
  onArenaModeChange: (mode: ArenaTabMode) => void;
  skillTeamA: SkillFilterOption;
  skillTeamB: SkillFilterOption;
  onSkillTeamAChange: (lvl: SkillFilterOption) => void;
  onSkillTeamBChange: (lvl: SkillFilterOption) => void;
  category: MatchCategory;
  onCategoryChange: (cat: MatchCategory) => void;
  standbyPlayers: Player[];
  reqA1: string;
  reqA2: string;
  reqB1: string;
  reqB2: string;
  onReqA1Change: (id: string) => void;
  onReqA2Change: (id: string) => void;
  onReqB1Change: (id: string) => void;
  onReqB2Change: (id: string) => void;
  spinCount: number;
  isSpinning: boolean;
  isSubmitting?: boolean;
  spinResult: SpinResult | null;
  errorMsg: string;
  selectedCourt: number | null;
  onSelectCourt: (court: number) => void;
  occupiedCourts: Set<number>;
  onSpin: () => void;
  onApplyRequest: () => void;
  onQueueMatch: () => void;
  onStartMatch: () => void;
}

export function MatchmakingArena({
  isAdmin,
  isFirstMatch,
  arenaMode,
  onArenaModeChange,
  skillTeamA,
  skillTeamB,
  onSkillTeamAChange,
  onSkillTeamBChange,
  category,
  onCategoryChange,
  standbyPlayers,
  reqA1,
  reqA2,
  reqB1,
  reqB2,
  onReqA1Change,
  onReqA2Change,
  onReqB1Change,
  onReqB2Change,
  spinCount,
  isSpinning,
  isSubmitting = false,
  spinResult,
  errorMsg,
  selectedCourt,
  onSelectCourt,
  occupiedCourts,
  onSpin,
  onApplyRequest,
  onQueueMatch,
  onStartMatch,
}: MatchmakingArenaProps) {
  const applySkillPreset = (a: SkillFilterOption, b: SkillFilterOption) => {
    onSkillTeamAChange(a);
    onSkillTeamBChange(b);
  };

  return (
    <div
      style={{ perspective: 1400 }}
      className="relative overflow-hidden p-5 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#1E2538] via-[#131826] to-[#0B0E17] border border-slate-500/45 border-b-[5px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_24px_55px_rgba(0,0,0,0.92)]"
    >
      {/* Header Judul */}
      <div className="flex items-center gap-3 mb-4">
        <Shuttlecock3D className="w-10 h-10 shrink-0" spinning={isSpinning} />
        <div>
          <h2 className="font-black text-base text-white flex items-center gap-1.5">
            Matchmaking &amp; Court Spin
            <Sparkles className="w-4 h-4 text-[#FDE047]" />
          </h2>
          <p className="text-[11px] font-medium text-slate-200">
            Atur rotasi pemain adil, seimbang per level, atau request partai
          </p>
        </div>
      </div>

      {/* 3 Tab Mode Sejajar: Spin Rata | Skill / Level (Tengah) | Request */}
      {isAdmin && (
        <div className="grid grid-cols-3 gap-1.5 bg-[#0D111C] p-1.5 rounded-full border border-slate-500/50 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] mb-4">
          <button
            type="button"
            onClick={() => onArenaModeChange('SPIN')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-full text-[11px] sm:text-xs font-black transition cursor-pointer ${
              arenaMode === 'SPIN'
                ? 'bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black border border-yellow-200 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_4px_12px_rgba(245,184,46,0.4)]'
                : 'text-slate-200 hover:text-white hover:bg-white/5'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Spin Rata</span>
          </button>

          <button
            type="button"
            onClick={() => onArenaModeChange('SKILL')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-full text-[11px] sm:text-xs font-black transition cursor-pointer ${
              arenaMode === 'SKILL'
                ? 'bg-gradient-to-b from-emerald-200 via-emerald-400 to-emerald-500 text-black border border-white/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_4px_12px_rgba(16,185,129,0.4)]'
                : 'text-slate-200 hover:text-white hover:bg-white/5'
            }`}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Skill / Level</span>
          </button>

          <button
            type="button"
            onClick={() => onArenaModeChange('REQUEST')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-full text-[11px] sm:text-xs font-black transition cursor-pointer ${
              arenaMode === 'REQUEST'
                ? 'bg-gradient-to-b from-white to-slate-200 text-black border border-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_4px_12px_rgba(255,255,255,0.3)]'
                : 'text-slate-200 hover:text-white hover:bg-white/5'
            }`}
          >
            <Swords className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Request</span>
          </button>
        </div>
      )}

      {/* Opsi Kategori untuk Spin Rata & Skill/Level */}
      {isAdmin && (arenaMode === 'SPIN' || arenaMode === 'SKILL') && (
        <div className="space-y-3 mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-200 font-semibold">
              {arenaMode === 'SKILL'
                ? 'Pilih pertemuan level agar pertandingan seimbang'
                : isFirstMatch
                ? 'Match #1 sesuai urutan kedatangan'
                : 'Match berikutnya acak adil berdasarkan jumlah main'}
            </span>

            <div className="flex gap-1.5 bg-[#0D111C] p-1 rounded-full border border-slate-600/60 overflow-x-auto">
              {(
                [
                  { id: 'AUTO', label: 'Otomatis' },
                  { id: 'MD', label: 'Ganda Cowok' },
                  { id: 'XD', label: 'Campuran' },
                  { id: 'WD', label: 'Ganda Cewek' },
                ] as { id: MatchCategory; label: string }[]
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  className={`px-3 py-1 rounded-full text-xs font-black transition cursor-pointer whitespace-nowrap ${
                    category === cat.id
                      ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black shadow'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Panel Pemilihan Level Ketemu Level (Khusus Mode SKILL) */}
          {arenaMode === 'SKILL' && (
            <div className="p-4 rounded-[26px] bg-gradient-to-b from-[#1A2636] to-[#111824] border-2 border-emerald-400/55 space-y-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]">
              {/* Preset 1-Klik */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  {
                    label: 'Seimbang Otomatis',
                    a: 'ANY' as SkillFilterOption,
                    b: 'ANY' as SkillFilterOption,
                  },
                  {
                    label: 'Beginner vs Beginner',
                    a: 'BEGINNER' as SkillFilterOption,
                    b: 'BEGINNER' as SkillFilterOption,
                  },
                  {
                    label: 'Intermediate vs Intermediate',
                    a: 'INTERMEDIATE' as SkillFilterOption,
                    b: 'INTERMEDIATE' as SkillFilterOption,
                  },
                  {
                    label: 'Expert vs Expert',
                    a: 'EXPERT' as SkillFilterOption,
                    b: 'EXPERT' as SkillFilterOption,
                  },
                ].map((preset) => {
                  const active =
                    skillTeamA === preset.a && skillTeamB === preset.b;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applySkillPreset(preset.a, preset.b)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-black border whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-emerald-200 to-emerald-400 text-black border-white/70 shadow'
                          : 'bg-[#263247] text-slate-100 border-slate-400/50 hover:border-emerald-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Pilih Level Tim A vs Level Tim B */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-[#FDE047]">
                    Level Tim A
                  </label>
                  <select
                    value={skillTeamA}
                    onChange={(e) =>
                      onSkillTeamAChange(e.target.value as SkillFilterOption)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#2B3750] border-2 border-slate-400/60 text-xs font-black text-white focus:outline-none focus:border-emerald-300"
                  >
                    <option value="ANY" className="bg-[#1A2030] text-white">
                      Semua Level (Seimbang)
                    </option>
                    <option
                      value="BEGINNER"
                      className="bg-[#1A2030] text-emerald-300"
                    >
                      Beginner
                    </option>
                    <option
                      value="INTERMEDIATE"
                      className="bg-[#1A2030] text-amber-300"
                    >
                      Intermediate
                    </option>
                    <option
                      value="EXPERT"
                      className="bg-[#1A2030] text-rose-300"
                    >
                      Expert
                    </option>
                  </select>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-emerald-400/25 border border-emerald-300/60 text-[11px] font-black text-emerald-100 mt-4">
                  VS
                </span>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-sky-300">
                    Level Tim B
                  </label>
                  <select
                    value={skillTeamB}
                    onChange={(e) =>
                      onSkillTeamBChange(e.target.value as SkillFilterOption)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#2B3750] border-2 border-slate-400/60 text-xs font-black text-white focus:outline-none focus:border-emerald-300"
                  >
                    <option value="ANY" className="bg-[#1A2030] text-white">
                      Semua Level (Seimbang)
                    </option>
                    <option
                      value="BEGINNER"
                      className="bg-[#1A2030] text-emerald-300"
                    >
                      Beginner
                    </option>
                    <option
                      value="INTERMEDIATE"
                      className="bg-[#1A2030] text-amber-300"
                    >
                      Intermediate
                    </option>
                    <option
                      value="EXPERT"
                      className="bg-[#1A2030] text-rose-300"
                    >
                      Expert
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Panel Request Kompetitif */}
      {isAdmin && arenaMode === 'REQUEST' && (
        <div className="mb-4 p-4 rounded-[26px] bg-gradient-to-b from-[#1A2133] to-[#111624] border-2 border-slate-500/50 space-y-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]">
          <p className="text-xs text-white font-black">
            Pilih 4 pemain standby untuk partai kompetitif / request:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2 p-3.5 rounded-[22px] bg-[#252B3F] border-2 border-[#F5B82E]/65">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#FDE047]">
                Tim A
              </span>
              <select
                value={reqA1}
                onChange={(e) => onReqA1Change(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#313B57] border border-slate-400/60 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-[#FDE047]"
              >
                <option value="" className="bg-[#1A2030]">
                  -- Pemain A1 --
                </option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA2, reqB1, reqB2].includes(p.id)}
                    className="bg-[#1A2030] text-white"
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
              <select
                value={reqA2}
                onChange={(e) => onReqA2Change(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#313B57] border border-slate-400/60 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-[#FDE047]"
              >
                <option value="" className="bg-[#1A2030]">
                  -- Pemain A2 --
                </option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqB1, reqB2].includes(p.id)}
                    className="bg-[#1A2030] text-white"
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 p-3.5 rounded-[22px] bg-[#252B3F] border-2 border-sky-400/60">
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                Tim B
              </span>
              <select
                value={reqB1}
                onChange={(e) => onReqB1Change(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#313B57] border border-slate-400/60 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-sky-300"
              >
                <option value="" className="bg-[#1A2030]">
                  -- Pemain B1 --
                </option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqA2, reqB2].includes(p.id)}
                    className="bg-[#1A2030] text-white"
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
              <select
                value={reqB2}
                onChange={(e) => onReqB2Change(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#313B57] border border-slate-400/60 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-sky-300"
              >
                <option value="" className="bg-[#1A2030]">
                  -- Pemain B2 --
                </option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqA2, reqB1].includes(p.id)}
                    className="bg-[#1A2030] text-white"
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Stage 3D Result Card */}
      <motion.div
        key={spinCount}
        initial={{ rotateY: 180, rotateX: 8, scale: 0.9, opacity: 0.5 }}
        animate={{
          rotateY: isSpinning ? 720 : 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
        }}
        transition={{ duration: 0.65, type: 'spring', stiffness: 120 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative min-h-[215px] rounded-[28px] bg-gradient-to-b from-[#171D2E] via-[#101522] to-[#090C14] border-2 border-amber-400/45 p-5 flex flex-col justify-center shadow-[inset_0_2px_25px_rgba(245,184,46,0.16)]"
      >
        {spinResult ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black text-[11px] font-black tracking-wider uppercase shadow">
                {formatCategoryLabel(spinResult.resolvedCategory)}
              </span>
              {spinResult.isRequest ? (
                <span className="px-3.5 py-1 rounded-full bg-white text-black text-[11px] font-black tracking-wider uppercase">
                  Request Kompetitif
                </span>
              ) : arenaMode === 'SKILL' ? (
                <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-emerald-300 to-emerald-500 text-black text-[11px] font-black tracking-wider uppercase">
                  Match Level Seimbang
                </span>
              ) : (
                <span className="px-3.5 py-1 rounded-full bg-[#2B3550] border border-slate-400/50 text-white text-[11px] font-black tracking-wider uppercase">
                  Spin Rata
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 text-center">
              <div className="sm:col-span-5 p-4 rounded-[26px] bg-gradient-to-b from-[#3A3018] via-[#282112] to-[#1A150B] border-2 border-[#FDE047] border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_12px_25px_rgba(245,184,46,0.24)] overflow-x-auto">
                <span className="text-[11px] uppercase tracking-widest text-[#FDE047] font-black">
                  TIM A
                </span>
                {spinResult.teamA.map((p) => (
                  <div
                    key={p.id}
                    className="font-black text-base mt-1 text-white whitespace-nowrap"
                  >
                    {p.name}{' '}
                    <span className="text-xs font-extrabold text-amber-200">
                      (#{p.arrival_order} · {p.gender} · {p.match_count}x ·{' '}
                      {formatSkillLabel(p.skill_level)})
                    </span>
                  </div>
                ))}
              </div>

              <div className="sm:col-span-1 flex flex-col items-center justify-center">
                <Shuttlecock3D className="w-8 h-8" />
                <span className="font-black text-[#FDE047] text-base">VS</span>
              </div>

              <div className="sm:col-span-5 p-4 rounded-[26px] bg-gradient-to-b from-[#23324D] via-[#192438] to-[#111826] border-2 border-sky-300 border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_12px_25px_rgba(56,189,248,0.2)] overflow-x-auto">
                <span className="text-[11px] uppercase tracking-widest text-sky-300 font-black">
                  TIM B
                </span>
                {spinResult.teamB.map((p) => (
                  <div
                    key={p.id}
                    className="font-black text-base mt-1 text-white whitespace-nowrap"
                  >
                    {p.name}{' '}
                    <span className="text-xs font-extrabold text-sky-200">
                      (#{p.arrival_order} · {p.gender} · {p.match_count}x ·{' '}
                      {formatSkillLabel(p.skill_level)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-2 px-2">
            <Shuttlecock3D
              className="w-12 h-12 mx-auto"
              spinning={isSpinning}
            />
            <p className="text-slate-100 text-sm font-bold">
              {isAdmin
                ? arenaMode === 'SKILL'
                  ? 'Pilih pertemuan level di atas lalu tekan SPIN SKILL.'
                  : arenaMode === 'SPIN'
                  ? isFirstMatch
                    ? 'Match #1 akan mengambil 4 pemain teratas sesuai urutan kedatangan.'
                    : 'Tekan SPIN RATA untuk mengacak partai adil sesuai jumlah main.'
                  : 'Pilih 4 pemain di atas lalu tekan Pasang Request.'
                : 'Menunggu Admin menyiapkan pertandingan berikutnya...'}
            </p>
          </div>
        )}
      </motion.div>

      {errorMsg && (
        <p className="mt-3 text-xs font-black text-[#FEF08A] bg-amber-500/20 border-2 border-amber-400/60 px-3.5 py-2.5 rounded-2xl">
          {errorMsg}
        </p>
      )}

      {isAdmin && (
        <div className="mt-4 space-y-3">
          {spinResult && (
            <div className="p-3 rounded-[24px] bg-[#182032] border border-slate-500/50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">
                Pilih Lapangan (Manual):
              </span>
              <div className="flex gap-1.5 overflow-x-auto">
                {COURTS.map((courtNum) => {
                  const busy = occupiedCourts.has(courtNum);
                  const isSelected = selectedCourt === courtNum;
                  return (
                    <button
                      key={courtNum}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => onSelectCourt(courtNum)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-black border transition cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200 shadow-[0_0_12px_rgba(245,184,46,0.45)]'
                          : busy
                          ? 'bg-[#121724] text-slate-400 border-slate-700'
                          : 'bg-[#2A344D] text-white border-slate-400/60 hover:border-[#FDE047]'
                      }`}
                    >
                      Lap. {courtNum} {busy ? '(Penuh)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {arenaMode === 'SPIN' || arenaMode === 'SKILL' ? (
              <button
                type="button"
                onClick={onSpin}
                disabled={isSpinning || isSubmitting}
                className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black font-black text-sm border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_10px_25px_rgba(245,184,46,0.38)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Shuffle className="w-4 h-4" />
                {spinResult
                  ? 'Acak Ulang'
                  : arenaMode === 'SKILL'
                  ? 'SPIN SKILL'
                  : 'SPIN RATA'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onApplyRequest}
                disabled={isSpinning || isSubmitting}
                className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black font-black text-sm border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_10px_25px_rgba(245,184,46,0.38)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Swords className="w-4 h-4" />
                Pasang Request
              </button>
            )}

            {spinResult && (
              <>
                <button
                  type="button"
                  onClick={onQueueMatch}
                  disabled={isSubmitting}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-gradient-to-b from-[#2E3752] to-[#1B2133] hover:from-[#3A4566] border-2 border-[#FDE047] border-b-4 border-b-black active:translate-y-[2px] text-[#FDE047] font-black text-sm transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ListOrdered className="w-4 h-4" />
                  )}
                  {isSubmitting ? 'Menyimpan...' : '+ Masuk Antrean'}
                </button>

                <button
                  type="button"
                  onClick={onStartMatch}
                  disabled={isSubmitting}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-gradient-to-b from-white to-slate-200 hover:brightness-105 text-black font-black text-sm border border-white border-b-4 border-b-slate-500 active:border-b-0 active:translate-y-[2px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_10px_25px_rgba(255,255,255,0.28)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  {isSubmitting
                    ? 'Memulai...'
                    : selectedCourt
                    ? `Mulai Lap. ${selectedCourt}`
                    : 'Mulai Match'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
