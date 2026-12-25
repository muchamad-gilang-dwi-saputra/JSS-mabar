'use client';

import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  Search,
  ArrowLeftRight,
} from 'lucide-react';
import { Player } from '@/types/mabar';
import { formatSkillLabel } from '@/lib/rolling';

interface PaymentPanelProps {
  selectedDate: string;
  players: Player[];
  feePerPlayer: number;
  onFeeChange: (val: number) => void;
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
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNPAID' | 'PAID'>(
    'ALL',
  );

  const paidPlayers = players.filter((p) => Boolean(p.is_paid));
  const unpaidPlayers = players.filter((p) => !Boolean(p.is_paid));
  const totalCollected = paidPlayers.length * feePerPlayer;

  const filteredPlayers = players.filter((p) => {
    const matchName = p.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    if (!matchName) return false;
    if (statusFilter === 'PAID') return Boolean(p.is_paid);
    if (statusFilter === 'UNPAID') return !Boolean(p.is_paid);
    return true;
  });

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <section className="p-5 sm:p-6 rounded-[34px] bg-gradient-to-b from-[#1E2538] via-[#131826] to-[#0B0E17] border border-slate-500/45 border-b-[5px] border-b-black shadow-[inset_0_2px_2px_rgba(255,255,255,0.22),0_24px_55px_rgba(0,0,0,0.92)] space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#CA8A04] text-black flex items-center justify-center border border-yellow-200 shadow-[inset_0_2px_3px_rgba(255,255,255,0.8),0_5px_14px_rgba(245,184,46,0.4)] shrink-0">
          <Wallet className="w-5 h-5" />
        </span>
        <div>
          <h2 className="font-black text-base text-white">
            Pembayaran &amp; Kas Mabar ({selectedDate})
          </h2>
          <p className="text-xs font-medium text-slate-200">
            Cek status iuran lapangan &amp; shuttlecock per member
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-2xl bg-amber-500/20 border-2 border-amber-400/60 text-xs font-black text-[#FEF08A]">
          {errorMsg}
        </div>
      )}

      {/* 3 Kartu Statistik 3D Bubble */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Tarif per Orang */}
        <div className="p-4 rounded-[26px] bg-gradient-to-b from-[#262E45] to-[#171D2E] border border-slate-400/50 border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)] space-y-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FDE047]">
            Iuran Per Member (Rp)
          </span>
          {isAdmin ? (
            <input
              type="number"
              min={0}
              step={1000}
              value={feePerPlayer}
              onChange={(e) =>
                onFeeChange(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3.5 py-2 rounded-2xl bg-[#313B57] border-2 border-slate-400/60 shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)] text-base font-black text-white focus:outline-none focus:border-[#FDE047]"
            />
          ) : (
            <p className="text-2xl font-black text-white">
              {formatRupiah(feePerPlayer)}
            </p>
          )}
        </div>

        {/* Sudah Lunas */}
        <div className="p-4 rounded-[26px] bg-gradient-to-b from-[#133D31] to-[#0B241D] border-2 border-emerald-400/60 border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)] space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-200">
            Sudah Lunas ({paidPlayers.length}/{players.length})
          </span>
          <p className="text-2xl font-black text-white">
            {formatRupiah(totalCollected)}
          </p>
        </div>

        {/* Belum Lunas */}
        <div className="p-4 rounded-[26px] bg-gradient-to-b from-[#3B1D27] to-[#211016] border-2 border-rose-400/60 border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)] space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-rose-200">
            Belum Lunas ({unpaidPlayers.length} Orang)
          </span>
          <p className="text-2xl font-black text-white">
            {formatRupiah(unpaidPlayers.length * feePerPlayer)}
          </p>
          <p className="text-[11px] font-semibold text-rose-200">
            Menunggu pelunasan
          </p>
        </div>
      </div>

      {/* Filter & Cari Nama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { id: 'ALL', label: `Semua (${players.length})` },
              { id: 'UNPAID', label: `Belum (${unpaidPlayers.length})` },
              { id: 'PAID', label: `Lunas (${paidPlayers.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-black border whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200 shadow'
                  : 'bg-[#283147] text-slate-100 border-slate-500/50 hover:border-[#FDE047]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama member..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#2E3752] border-2 border-slate-400/60 shadow-[inset_0_2px_5px_rgba(0,0,0,0.4)] text-xs font-extrabold text-white placeholder:text-slate-300 focus:outline-none focus:border-[#FDE047]"
          />
        </div>
      </div>

      {/* Daftar Pembayaran Member dengan Scroll Kanan-Kiri & Atas-Bawah */}
      {filteredPlayers.length === 0 ? (
        <p className="text-xs font-semibold text-slate-200 text-center py-8">
          Tidak ada data member yang sesuai filter.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex justify-end">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#252D42] border border-slate-500/50 text-[10px] font-black text-[#FDE047]">
              <ArrowLeftRight className="w-3 h-3" />
              Geser ↔ / ↕
            </span>
          </div>

          <div className="w-full max-h-[500px] overflow-y-scroll overflow-x-scroll rounded-[26px] border-2 border-slate-600/65 bg-[#0C101A]/90 p-2.5 shadow-[inset_0_4px_14px_rgba(0,0,0,0.85)]">
            <div className="min-w-full w-max space-y-2.5">
              {filteredPlayers.map((p) => {
                const paid = Boolean(p.is_paid);
                return (
                  <div
                    key={p.id}
                    className={`w-full p-3.5 rounded-[24px] border border-b-[3px] transition flex items-center justify-between gap-4 ${
                      paid
                        ? 'bg-gradient-to-r from-[#133D31] via-[#17332C] to-[#1A2536] border-emerald-400/65 border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]'
                        : 'bg-gradient-to-b from-[#252D42] via-[#1C2234] to-[#151A28] border-slate-500/50 border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-9 h-9 rounded-2xl bg-gradient-to-b from-[#35405E] to-[#1D2438] border border-slate-400/60 flex items-center justify-center text-xs font-black text-[#FDE047]">
                        #{p.arrival_order}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span className="font-black text-sm text-white">
                            {p.name}
                          </span>
                          <span
                            className={`text-xs font-black ${
                              p.gender === 'P'
                                ? 'text-pink-300'
                                : 'text-[#FDE047]'
                            }`}
                          >
                            ({p.gender})
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-200 whitespace-nowrap">
                          {formatSkillLabel(p.skill_level)} · {p.match_count}x
                          Main · {formatRupiah(feePerPlayer)}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => onTogglePaid(p)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black border border-b-[3px] transition cursor-pointer whitespace-nowrap ${
                            paid
                              ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 text-black border-emerald-100 border-b-emerald-900 shadow-[0_4px_12px_rgba(16,185,129,0.35)]'
                              : 'bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-110 text-white border-rose-300 border-b-rose-950 shadow-[0_4px_12px_rgba(244,63,94,0.35)]'
                          }`}
                        >
                          {paid ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lunas (Klik Batal)
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              Belum (Klik Lunas)
                            </>
                          )}
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black border whitespace-nowrap ${
                            paid
                              ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 text-black border-emerald-100'
                              : 'bg-gradient-to-b from-rose-500 to-rose-700 text-white border-rose-300'
                          }`}
                        >
                          {paid ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lunas
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              Belum Lunas
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
