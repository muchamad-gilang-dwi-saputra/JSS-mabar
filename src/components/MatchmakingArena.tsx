'use client';

import { motion } from 'framer-motion';
import { Sparkles, Shuffle, Swords, ListOrdered, Play } from 'lucide-react';
import { formatCategoryLabel } from '@/lib/rolling';
import { Player, MatchCategory, SpinResult, COURTS } from '@/types/mabar';
import { Shuttlecock3D } from './Shuttlecock3D';

interface MatchmakingArenaProps {
  isAdmin: boolean;
  isFirstMatch: boolean;
  arenaMode: 'SPIN' | 'REQUEST';
  onArenaModeChange: (mode: 'SPIN' | 'REQUEST') => void;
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
  return (
    <div
      style={{ perspective: 1400 }}
      className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-b from-[#0B0B0E] to-[#000000] border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <Shuttlecock3D className="w-9 h-9" spinning={isSpinning} />
          <div>
            <h2 className="font-black text-base text-white flex items-center gap-1.5">
              Matchmaking &amp; Court Spin
              <Sparkles className="w-4 h-4 text-[#F5B82E]" />
            </h2>
            <p className="text-[11px] text-zinc-300">
              Atur rotasi pemain adil atau masuk antrean partai berikutnya
            </p>
          </div>
        </div>

        {isAdmin && (
          <div className="flex gap-1 bg-[#000000] p-1 rounded-xl border border-zinc-700">
            <button
              onClick={() => onArenaModeChange('SPIN')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                arenaMode === 'SPIN'
                  ? 'bg-[#F5B82E] text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              Spin Rata
            </button>
            <button
              onClick={() => onArenaModeChange('REQUEST')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                arenaMode === 'REQUEST'
                  ? 'bg-white text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Request Kompetitif
            </button>
          </div>
        )}
      </div>

      {isAdmin && arenaMode === 'SPIN' && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className="text-[11px] text-zinc-300 font-medium">
            {isFirstMatch
              ? 'Match #1: Sesuai urutan kedatangan'
              : 'Match #2+: Acak + jeda otomatis pemain baru selesai'}
          </span>
          <div className="flex flex-wrap gap-1 bg-[#000000] p-1 rounded-xl border border-zinc-800">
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
                onClick={() => onCategoryChange(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#F5B82E] text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {isAdmin && arenaMode === 'REQUEST' && (
        <div className="mb-4 p-4 rounded-2xl bg-[#050507] border border-zinc-700 space-y-3">
          <p className="text-xs text-white font-bold">
            Pilih 4 pemain standby untuk partai kompetitif / request:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2 p-3 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/50">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#F5B82E]">
                Tim A
              </span>
              <select
                value={reqA1}
                onChange={(e) => onReqA1Change(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
              >
                <option value="">-- Pemain A1 --</option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA2, reqB1, reqB2].includes(p.id)}
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
              <select
                value={reqA2}
                onChange={(e) => onReqA2Change(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
              >
                <option value="">-- Pemain A2 --</option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqB1, reqB2].includes(p.id)}
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-white/5 border border-zinc-600">
              <span className="text-[11px] font-black uppercase tracking-wider text-white">
                Tim B
              </span>
              <select
                value={reqB1}
                onChange={(e) => onReqB1Change(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-white"
              >
                <option value="">-- Pemain B1 --</option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqA2, reqB2].includes(p.id)}
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
              <select
                value={reqB2}
                onChange={(e) => onReqB2Change(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-white"
              >
                <option value="">-- Pemain B2 --</option>
                {standbyPlayers.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={[reqA1, reqA2, reqB1].includes(p.id)}
                  >
                    #{p.arrival_order} {p.name} ({p.gender} · {p.match_count}x)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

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
        className="relative min-h-[205px] rounded-2xl bg-[#000000] border-2 border-zinc-800 p-5 flex flex-col justify-center shadow-[inset_0_0_40px_rgba(245,184,46,0.08)]"
      >
        {spinResult ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="px-3.5 py-1 rounded-full bg-[#F5B82E] text-black text-[11px] font-black tracking-wider uppercase shadow">
                {formatCategoryLabel(spinResult.resolvedCategory)}
              </span>
              {spinResult.isRequest && (
                <span className="px-3.5 py-1 rounded-full bg-white text-black text-[11px] font-black tracking-wider uppercase">
                  Request Kompetitif
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 text-center">
              <div className="sm:col-span-5 p-4 rounded-2xl bg-[#F5B82E]/15 border-2 border-[#F5B82E] shadow-[0_8px_25px_rgba(245,184,46,0.18)]">
                <span className="text-[11px] uppercase tracking-widest text-[#F5B82E] font-black">
                  TIM A
                </span>
                {spinResult.teamA.map((p) => (
                  <div key={p.id} className="font-black text-base mt-1 text-white">
                    {p.name}{' '}
                    <span className="text-xs font-bold text-zinc-200">
                      (#{p.arrival_order} · {p.gender} · {p.match_count}x)
                    </span>
                  </div>
                ))}
              </div>

              <div className="sm:col-span-1 flex flex-col items-center justify-center">
                <Shuttlecock3D className="w-8 h-8" />
                <span className="font-black text-[#F5B82E] text-base">VS</span>
              </div>

              <div className="sm:col-span-5 p-4 rounded-2xl bg-white/10 border-2 border-white/80 shadow-[0_8px_25px_rgba(255,255,255,0.12)]">
                <span className="text-[11px] uppercase tracking-widest text-white font-black">
                  TIM B
                </span>
                {spinResult.teamB.map((p) => (
                  <div key={p.id} className="font-black text-base mt-1 text-white">
                    {p.name}{' '}
                    <span className="text-xs font-bold text-zinc-200">
                      (#{p.arrival_order} · {p.gender} · {p.match_count}x)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-2 px-2">
            <Shuttlecock3D className="w-12 h-12 mx-auto" spinning={isSpinning} />
            <p className="text-zinc-200 text-sm font-semibold">
              {isAdmin
                ? arenaMode === 'SPIN'
                  ? isFirstMatch
                    ? 'Match #1 akan mengambil 4 pemain teratas sesuai urutan kedatangan.'
                    : 'Tekan SPIN RATA untuk mengacak partai—bisa langsung dimasukkan ke Antrean!'
                  : 'Pilih 4 pemain di atas lalu tekan Pasang Request.'
                : 'Menunggu panitia menyiapkan pertandingan berikutnya...'}
            </p>
          </div>
        )}
      </motion.div>

      {errorMsg && (
        <p className="mt-3 text-xs font-bold text-[#FDE047] bg-[#F5B82E]/15 border border-[#F5B82E]/50 px-3.5 py-2.5 rounded-xl">
          {errorMsg}
        </p>
      )}

      {isAdmin && (
        <div className="mt-4 space-y-3">
          {spinResult && (
            <div className="p-3 rounded-2xl bg-[#050507] border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-zinc-200">
                Pilih Lapangan (Manual):
              </span>
              <div className="flex gap-1.5">
                {COURTS.map((courtNum) => {
                  const busy = occupiedCourts.has(courtNum);
                  const isSelected = selectedCourt === courtNum;
                  return (
                    <button
                      key={courtNum}
                      type="button"
                      onClick={() => onSelectCourt(courtNum)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#F5B82E] text-black border-[#FDE047] shadow-[0_0_12px_rgba(245,184,46,0.35)]'
                          : busy
                          ? 'bg-zinc-950 text-zinc-500 border-zinc-800'
                          : 'bg-black text-white border-zinc-700 hover:border-[#F5B82E]'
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
            {arenaMode === 'SPIN' ? (
              <button
                onClick={onSpin}
                disabled={isSpinning}
                className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm shadow-[0_8px_25px_rgba(245,184,46,0.35)] transition cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                {spinResult ? 'Acak Ulang' : isFirstMatch ? 'AMBIL URUTAN #1' : 'SPIN RATA'}
              </button>
            ) : (
              <button
                onClick={onApplyRequest}
                disabled={isSpinning}
                className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm shadow-[0_8px_25px_rgba(245,184,46,0.35)] transition cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                Pasang Request
              </button>
            )}

            {spinResult && (
              <>
                <button
                  onClick={onQueueMatch}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-[#F5B82E] text-[#F5B82E] font-black text-sm transition cursor-pointer"
                >
                  <ListOrdered className="w-4 h-4" />
                  + Masuk Antrean
                </button>

                <button
                  onClick={onStartMatch}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-black font-black text-sm shadow-[0_8px_25px_rgba(255,255,255,0.25)] transition cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {selectedCourt ? `Mulai Lap. ${selectedCourt}` : 'Mulai Match'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
