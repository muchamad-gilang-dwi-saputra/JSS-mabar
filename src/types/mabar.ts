import { Player, MatchCategory, StoredCategory } from '@/lib/rolling';

export type { Player, MatchCategory, StoredCategory };

export const COURTS = [1, 2, 3] as const;

export interface Session {
  id: string;
  play_date: string;
  title: string | null;
}

export interface Match {
  id: string;
  session_id: string;
  match_number: number;
  category: StoredCategory;
  team_a: Player[];
  team_b: Player[];
  is_finished: boolean;
  status?: 'QUEUED' | 'PLAYING' | 'FINISHED';
  court_number?: number | null;
}

export interface SpinResult {
  teamA: Player[];
  teamB: Player[];
  resolvedCategory: StoredCategory;
  isRequest?: boolean;
}

export function getMatchBadge(count: number) {
  if (count === 0) {
    return {
      label: '0x Belum',
      style: 'bg-white text-black border-white font-black shadow-[0_0_12px_rgba(255,255,255,0.3)]',
    };
  }
  if (count === 1) {
    return {
      label: '1x Main',
      style: 'bg-[#FACC15]/20 text-[#FDE047] border-[#FACC15] font-extrabold shadow-[0_0_10px_rgba(250,204,21,0.2)]',
    };
  }
  if (count === 2) {
    return {
      label: '2x Main',
      style: 'bg-sky-400/20 text-sky-300 border-sky-400 font-extrabold shadow-[0_0_10px_rgba(56,189,248,0.2)]',
    };
  }
  if (count === 3) {
    return {
      label: '3x Main',
      style: 'bg-purple-400/20 text-purple-300 border-purple-400 font-extrabold shadow-[0_0_10px_rgba(192,132,252,0.2)]',
    };
  }
  return {
    label: `${count}x Main`,
    style: 'bg-rose-500/20 text-rose-300 border-rose-400 font-extrabold shadow-[0_0_10px_rgba(251,113,133,0.25)]',
  };
}
