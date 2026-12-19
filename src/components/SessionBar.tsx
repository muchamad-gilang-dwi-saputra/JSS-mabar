'use client';

import { Calendar, Trophy, Wallet, Copy, CalendarPlus, Clock } from 'lucide-react';
import { Session } from '@/types/mabar';

interface SessionBarProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  sessions: Session[];
  currentSession: Session | null;
  mainTab: 'ARENA' | 'PAYMENT';
  onTabChange: (tab: 'ARENA' | 'PAYMENT') => void;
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
  paidCount,
  unpaidCount,
  totalPlayers,
  isAdmin,
  onCreateSession,
  onOpenScheduleModal,
}: SessionBarProps) {
  const sortedPills = [...sessions].sort((a, b) => a.play_date.localeCompare(b.play_date));

  return (
    <section className="p-4 rounded-3xl bg-[#08080A] border border-zinc-800 shadow-[0_12px_30px_rgba(0,0,0,0.85)] space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-[#F5B82E]/60 shrink-0">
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
              onClick={() => onDateChange(s.play_date)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                selectedDate === s.play_date
                  ? 'bg-[#F5B82E] text-black border-[#FDE047] shadow-[0_0_15px_rgba(245,184,46,0.35)]'
                  : 'bg-[#000000] text-zinc-200 border-zinc-800 hover:border-zinc-600'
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

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              onClick={onOpenScheduleModal}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-[#F5B82E]/60 text-[#F5B82E] font-black text-xs transition cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Input Jadwal
            </button>
          )}

          {currentSession ? (
            <div className="flex items-center gap-2 bg-[#000000] p-1.5 rounded-2xl border border-zinc-800">
              <button
                onClick={() => onTabChange('ARENA')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  mainTab === 'ARENA'
                    ? 'bg-[#F5B82E] text-black shadow-[0_0_15px_rgba(245,184,46,0.3)]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Trophy className="w-4 h-4" />
                Arena &amp; Antrean
              </button>
              <button
                onClick={() => onTabChange('PAYMENT')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  mainTab === 'PAYMENT'
                    ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.25)]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Wallet className="w-4 h-4" />
                Menu Pembayaran
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    unpaidCount === 0 ? 'bg-emerald-500 text-black' : 'bg-rose-500 text-white'
                  }`}
                >
                  {paidCount}/{totalPlayers}
                </span>
              </button>
            </div>
          ) : (
            isAdmin && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onCreateSession(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-xs transition cursor-pointer shadow-lg"
                >
                  + Buka Sesi Tanggal Ini
                </button>
                {sessions.length > 0 && (
                  <button
                    onClick={() => onCreateSession(true)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-xs transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#F5B82E]" />
                    Salin Member Sesi Lalu
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </div>

      {/* INFO JAM & LAPANGAN UNTUK TANGGAL AKTIF */}
      {currentSession?.title && (
        <div className="px-3.5 py-2 rounded-2xl bg-[#000000] border border-zinc-800/90 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#F5B82E]">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {new Date(currentSession.play_date + 'T00:00:00').toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}{' '}
              — <span className="text-white">{currentSession.title}</span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
