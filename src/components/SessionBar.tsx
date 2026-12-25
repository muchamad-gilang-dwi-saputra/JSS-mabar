'use client';

import {
  Calendar,
  Trophy,
  Wallet,
  Copy,
  CalendarPlus,
  Clock,
  Radio,
} from 'lucide-react';
import { Session } from '@/types/mabar';

export type MainTab = 'ARENA' | 'LIVE_SCORE' | 'PAYMENT';

interface SessionBarProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  sessions: Session[];
  currentSession: Session | null;
  mainTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  liveMatchesCount: number;
  paidCount: number;
  unpaidCount: number;
  totalPlayers: number;
  isAdmin: boolean;
  onCreateSession: (copyFromLatest: boolean) => void;
  onOpenScheduleModal: () => void;
}

export function SessionBar({
  selectedDate,
  onDateChange,
  sessions,
  currentSession,
  mainTab,
  onTabChange,
  liveMatchesCount,
  paidCount,
  unpaidCount,
  totalPlayers,
  isAdmin,
  onCreateSession,
  onOpenScheduleModal,
}: SessionBarProps) {
  const sortedPills = [...sessions].sort((a, b) =>
    a.play_date.localeCompare(b.play_date),
  );

  return (
    <section className="p-4 sm:p-5 rounded-[30px] bg-gradient-to-b from-[#13151E] to-[#08080B] border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_16px_36px_rgba(0,0,0,0.88)] space-y-3.5">
      {/* Baris 1: Pilih Tanggal & Pill Jadwal Terdaftar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:h-1.5">
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/90 border border-[#F5B82E]/60 shadow-inner shrink-0">
          <Calendar className="w-4 h-4 text-[#F5B82E]" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="bg-transparent text-base sm:text-sm font-bold text-white focus:outline-none [color-scheme:dark]"
          />
        </div>

        {sortedPills.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onDateChange(s.play_date)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition cursor-pointer shrink-0 ${
              selectedDate === s.play_date
                ? 'bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black border-[#FDE047] shadow-[0_6px_16px_rgba(245,184,46,0.35)]'
                : 'bg-zinc-900/90 text-zinc-200 border-zinc-700 hover:border-zinc-500'
            }`}
          >
            {new Date(s.play_date + 'T00:00:00').toLocaleDateString('id-ID', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}
          </button>
        ))}
      </div>

      {/* Baris 2: Menu Utama 2x2 Rapi */}
      {currentSession ? (
        isAdmin ? (
          <div className="grid grid-cols-2 gap-2.5">
            {/* Kiri Atas: Input Jadwal */}
            <button
              type="button"
              onClick={onOpenScheduleModal}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 border border-[#F5B82E]/60 border-b-4 border-b-black active:translate-y-[1px] text-[#FDE047] font-black text-xs transition cursor-pointer shadow"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" />
              <span className="truncate">Input Jadwal</span>
            </button>

            {/* Kanan Atas: Menu Pembayaran */}
            <button
              type="button"
              onClick={() => onTabChange('PAYMENT')}
              className={`w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs font-black transition cursor-pointer border-b-4 active:translate-y-[1px] ${
                mainTab === 'PAYMENT'
                  ? 'bg-gradient-to-b from-white to-zinc-200 text-black border-zinc-500 shadow-[0_6px_16px_rgba(255,255,255,0.28)]'
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-200 border border-zinc-700 border-b-black hover:border-zinc-500'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="truncate">Menu Pembayaran</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                  unpaidCount === 0
                    ? 'bg-emerald-500 text-black'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {paidCount}/{totalPlayers}
              </span>
            </button>

            {/* Kiri Bawah: Arena & Antrean */}
            <button
              type="button"
              onClick={() => onTabChange('ARENA')}
              className={`w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs font-black transition cursor-pointer border-b-4 active:translate-y-[1px] ${
                mainTab === 'ARENA'
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black border-[#A16207] shadow-[0_6px_16px_rgba(245,184,46,0.35)]'
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-200 border border-zinc-700 border-b-black hover:border-zinc-500'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span className="truncate">Arena &amp; Antrean</span>
            </button>

            {/* Kanan Bawah: Live Skor */}
            <button
              type="button"
              onClick={() => onTabChange('LIVE_SCORE')}
              className={`w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs font-black transition cursor-pointer border-b-4 active:translate-y-[1px] ${
                mainTab === 'LIVE_SCORE'
                  ? 'bg-gradient-to-b from-rose-400 to-rose-600 text-white border-rose-900 shadow-[0_6px_16px_rgba(244,63,94,0.4)]'
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-200 border border-zinc-700 border-b-black hover:border-zinc-500'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span className="truncate">Live Skor</span>
              {liveMatchesCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    mainTab === 'LIVE_SCORE'
                      ? 'bg-black/30 text-white'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  {liveMatchesCount}
                </span>
              )}
            </button>
          </div>
        ) : (
          /* Member (Non-Admin): 2 Kolom Sejajar */
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onTabChange('ARENA')}
              className={`w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs font-black transition cursor-pointer border-b-4 ${
                mainTab === 'ARENA'
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black border-[#A16207] shadow-[0_6px_16px_rgba(245,184,46,0.35)]'
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-200 border border-zinc-700 border-b-black'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span className="truncate">Arena &amp; Antrean</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('PAYMENT')}
              className={`w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs font-black transition cursor-pointer border-b-4 ${
                mainTab === 'PAYMENT'
                  ? 'bg-gradient-to-b from-white to-zinc-200 text-black border-zinc-500 shadow-[0_6px_16px_rgba(255,255,255,0.28)]'
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-200 border border-zinc-700 border-b-black'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="truncate">Menu Pembayaran</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                  unpaidCount === 0
                    ? 'bg-emerald-500 text-black'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {paidCount}/{totalPlayers}
              </span>
            </button>
          </div>
        )
      ) : (
        isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenScheduleModal}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 border border-[#F5B82E]/60 text-[#FDE047] font-black text-xs cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Input Jadwal
            </button>
            <button
              type="button"
              onClick={() => onCreateSession(false)}
              className="px-4 py-2.5 rounded-full bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black font-black text-xs border-b-4 border-[#A16207] transition cursor-pointer shadow-lg"
            >
              + Buka Sesi Tanggal Ini
            </button>
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={() => onCreateSession(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 border border-zinc-700 text-white font-bold text-xs transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#F5B82E]" />
                Salin Member Sesi Lalu
              </button>
            )}
          </div>
        )
      )}

      {/* Baris 3: Keterangan Jadwal */}
      {currentSession?.title && (
        <div className="px-4 py-2 rounded-full bg-black/85 border border-zinc-800/90 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#F5B82E] whitespace-nowrap">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {new Date(currentSession.play_date + 'T00:00:00').toLocaleDateString(
                'id-ID',
                {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                },
              )}{' '}
              — <span className="text-white">{currentSession.title}</span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
