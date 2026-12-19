'use client';

import { Wallet, BadgeCheck, Clock } from 'lucide-react';
import { Player, getMatchBadge } from '@/types/mabar';

interface PaymentPanelProps {
  selectedDate: string;
  players: Player[];
  feePerPlayer: number;
  onFeeChange: (fee: number) => void;
  isAdmin: boolean;
  errorMsg: string;
  onTogglePaid: (player: Player) => void;
}

export function PaymentPanel({
  selectedDate,
  players,
  feePerPlayer,
  onFeeChange,
  isAdmin,
  errorMsg,
  onTogglePaid,
}: PaymentPanelProps) {
  const paidPlayers = players.filter((p) => Boolean(p.is_paid));
  const unpaidPlayers = players.filter((p) => !p.is_paid);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-[#08080A] border border-zinc-800 shadow-[0_10px_25px_rgba(0,0,0,0.8)]">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Total Member Hadir
          </p>
          <p className="text-3xl font-black text-white mt-1">{players.length} Orang</p>
          <p className="text-xs text-zinc-400 mt-1">Tanggal: {selectedDate}</p>
        </div>

        <div className="p-5 rounded-3xl bg-[#08080A] border border-emerald-500/50 shadow-[0_10px_25px_rgba(16,185,129,0.1)]">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Sudah Lunas
          </p>
          <p className="text-3xl font-black text-emerald-400 mt-1">{paidPlayers.length} Orang</p>
          <p className="text-xs text-emerald-200/80 mt-1 font-semibold">
            Terkumpul: Rp {(paidPlayers.length * feePerPlayer).toLocaleString('id-ID')}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#08080A] border border-rose-500/50 shadow-[0_10px_25px_rgba(244,63,94,0.1)]">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-300">Belum Bayar</p>
          <p className="text-3xl font-black text-rose-400 mt-1">{unpaidPlayers.length} Orang</p>
          <p className="text-xs text-rose-200/80 mt-1 font-semibold">
            Kurang: Rp {(unpaidPlayers.length * feePerPlayer).toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-5 shadow-[0_15px_35px_rgba(0,0,0,0.9)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h2 className="font-black text-lg text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#F5B82E]" />
              Checklist Pembayaran Mabar ({selectedDate})
            </h2>
            <p className="text-xs text-zinc-300 mt-0.5">
              {isAdmin
                ? 'Ketuk tombol status di kanan nama member untuk menandai Lunas / Belum Bayar.'
                : 'Status pembayaran member diperbarui secara real-time oleh panitia.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#000000] px-3.5 py-2 rounded-xl border border-zinc-700">
            <span className="text-xs font-bold text-zinc-300">Iuran/Orang: Rp</span>
            <input
              type="number"
              step={1000}
              value={feePerPlayer}
              onChange={(e) => onFeeChange(Number(e.target.value) || 0)}
              className="w-24 bg-transparent text-base sm:text-sm font-black text-[#F5B82E] focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-[#FDE047] bg-[#F5B82E]/10 border border-[#F5B82E]/40 px-3.5 py-2.5 rounded-xl">
            {errorMsg}
          </p>
        )}

        {players.length === 0 ? (
          <p className="text-sm text-zinc-300 text-center py-8">
            Belum ada member yang diinput pada tanggal ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {players.map((player) => {
              const isPaid = Boolean(player.is_paid);
              const matchBadge = getMatchBadge(player.match_count);
              return (
                <div
                  key={player.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                    isPaid
                      ? 'bg-emerald-950/20 border-emerald-500/50'
                      : 'bg-[#000000] border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-black flex items-center justify-center shrink-0 text-white">
                      #{player.arrival_order}
                    </span>
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-white truncate">
                        {player.name}{' '}
                        <span className="text-xs font-bold text-[#F5B82E]">
                          ({player.gender})
                        </span>
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] ${matchBadge.style}`}
                        >
                          {matchBadge.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                            isPaid ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isPaid ? (
                            <>
                              <BadgeCheck className="w-3.5 h-3.5" /> LUNAS
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" /> BELUM BAYAR
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isAdmin ? (
                    <button
                      onClick={() => onTogglePaid(player)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition shrink-0 cursor-pointer border ${
                        isPaid
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                          : 'bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border-rose-500'
                      }`}
                    >
                      {isPaid ? '✓ Lunas' : 'Tandai Lunas'}
                    </button>
                  ) : (
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
                        isPaid
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                      }`}
                    >
                      {isPaid ? 'LUNAS' : 'BELUM'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
