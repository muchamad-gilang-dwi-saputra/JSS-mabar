'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, ListOrdered, CalendarCheck } from 'lucide-react';
import { Match, Session } from '@/types/mabar';
import { formatCategoryLabel } from '@/lib/rolling';

export type ActiveNotification =
  | {
      key: string;
      type: 'PLAYING' | 'QUEUED';
      match: Match;
    }
  | {
      key: string;
      type: 'SCHEDULE';
      session: Session;
      isUpdate?: boolean;
    };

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

    const autoClose = setTimeout(() => {
      onDismiss();
    }, 8000);

    return () => clearTimeout(autoClose);
  }, [notification, onDismiss]);

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          key={notification.key}
          initial={{ y: -90, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -90, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] w-[94%] max-w-lg"
        >
          <div className="p-4 rounded-3xl bg-[#09090C]/95 backdrop-blur-xl border-2 border-[#F5B82E] shadow-[0_18px_50px_rgba(245,184,46,0.4)] flex items-start justify-between gap-3">
            {notification.type === 'SCHEDULE' ? (
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#F5B82E] text-black flex items-center justify-center shrink-0 mt-0.5 shadow">
                  <CalendarCheck className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F5B82E] text-black text-[11px] font-black uppercase">
                      {notification.isUpdate ? 'JADWAL MABAR DIPERBARUI' : 'JADWAL MABAR BARU'}
                    </span>
                    <span className="text-[11px] font-extrabold text-zinc-300">
                      {new Date(notification.session.play_date + 'T00:00:00').toLocaleDateString(
                        'id-ID',
                        {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        }
                      )}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-black text-white mt-1.5 leading-snug">
                    {notification.session.title || `Mabar JSS ${notification.session.play_date}`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#F5B82E] text-black flex items-center justify-center shrink-0 mt-0.5 shadow">
                  {notification.type === 'PLAYING' ? (
                    <Trophy className="w-5 h-5" />
                  ) : (
                    <ListOrdered className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F5B82E] text-black text-[11px] font-black uppercase">
                      {notification.type === 'PLAYING'
                        ? `GILIRAN MAIN · LAPANGAN ${notification.match.court_number ?? 1}`
                        : 'MASUK ANTREAN BERIKUTNYA'}
                    </span>
                    <span className="text-[11px] font-extrabold text-zinc-300">
                      Partai #{notification.match.match_number} ·{' '}
                      {formatCategoryLabel(notification.match.category)}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-black text-white mt-1.5 leading-snug">
                    {notification.match.team_a.map((p) => p.name).join(' & ')}{' '}
                    <span className="text-[#F5B82E] mx-1">VS</span>{' '}
                    {notification.match.team_b.map((p) => p.name).join(' & ')}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
