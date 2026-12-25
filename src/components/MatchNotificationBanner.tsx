'use client';

import { useEffect } from 'react';
import { BellRing, Trophy, ListOrdered, Calendar, X } from 'lucide-react';
import { Match, Session } from '@/types/mabar';

export type ActiveNotification =
  | { key: string; type: 'PLAYING' | 'QUEUED'; match: Match }
  | { key: string; type: 'SCHEDULE'; session: Session; isUpdate?: boolean };

interface MatchNotificationBannerProps {
  notification: ActiveNotification | null;
  onDismiss: () => void;
}

export function MatchNotificationBanner({
  notification,
  onDismiss,
}: MatchNotificationBannerProps) {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 9000);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  const isPlaying = notification.type === 'PLAYING';
  const isQueued = notification.type === 'QUEUED';

  const containerStyle = isPlaying
    ? 'from-[#144738] via-[#0D2E24] to-[#081C16] border-emerald-300/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_18px_45px_rgba(16,185,129,0.4)]'
    : isQueued
    ? 'from-[#2A316B] via-[#1C214A] to-[#121633] border-indigo-300/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_18px_45px_rgba(99,102,241,0.4)]'
    : 'from-[#3D3115] via-[#261E0D] to-[#171207] border-[#FDE047]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_18px_45px_rgba(245,184,46,0.4)]';

  const iconBubbleStyle = isPlaying
    ? 'from-emerald-200 to-emerald-400 text-black'
    : isQueued
    ? 'from-indigo-200 to-indigo-400 text-black'
    : 'from-[#FEF08A] to-[#EAB308] text-black';

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg">
      <div
        className={`p-4 rounded-[28px] bg-gradient-to-b ${containerStyle} border-2 border-b-[4px] border-b-black backdrop-blur-md flex items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-full bg-gradient-to-b ${iconBubbleStyle} flex items-center justify-center shrink-0 shadow`}
          >
            {isPlaying ? (
              <Trophy className="w-5 h-5" />
            ) : isQueued ? (
              <ListOrdered className="w-5 h-5" />
            ) : (
              <Calendar className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            {notification.type === 'SCHEDULE' ? (
              <>
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#FDE047]">
                  <BellRing className="w-3 h-3" />
                  {notification.isUpdate
                    ? 'Jadwal Mabar Diperbarui'
                    : 'Jadwal Mabar Baru'}
                </span>
                <p className="text-xs sm:text-sm font-black text-white truncate">
                  {notification.session.play_date} ·{' '}
                  {notification.session.title || 'Mabar JSS'}
                </p>
              </>
            ) : (
              <>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider ${
                    isPlaying ? 'text-emerald-200' : 'text-indigo-200'
                  }`}
                >
                  <BellRing className="w-3 h-3" />
                  {isPlaying
                    ? `Giliran Main · Lapangan ${notification.match.court_number ?? 1}`
                    : `Masuk Antrean · Partai #${notification.match.match_number}`}
                </span>
                <p className="text-xs sm:text-sm font-black text-white truncate">
                  {notification.match.team_a.map((p) => p.name).join(' & ')}{' '}
                  <span className="text-[#FDE047]">VS</span>{' '}
                  {notification.match.team_b.map((p) => p.name).join(' & ')}
                </p>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
