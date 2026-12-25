export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';
export type SkillFilterOption = 'ANY' | SkillLevel;
export type SpinMode = 'FIFO' | 'RANDOM' | 'SKILL';

export type MatchCategory = 'AUTO' | 'MD' | 'WD' | 'XD';
export type StoredCategory = MatchCategory;

export type PlayerStatus = 'STANDBY' | 'PLAYING' | 'REST' | 'OUT';

export interface Player {
  id: string;
  session_id?: string;
  arrival_order: number;
  name: string;
  gender: 'L' | 'P';
  skill_level?: SkillLevel | null;
  match_count: number;
  last_played_match: number;
  status: PlayerStatus;
  is_paid?: boolean | null;
  created_at?: string;
}

export interface Session {
  id: string;
  play_date: string;
  title?: string | null;
  is_completed?: boolean | null;
  is_hidden?: boolean | null;
  created_at?: string;
}

export interface SetRecord {
  set: number;
  a: number;
  b: number;
}

export interface Match {
  id: string;
  session_id?: string;
  match_number: number;
  category: StoredCategory;
  team_a: Player[];
  team_b: Player[];
  is_finished: boolean;
  status?: 'PLAYING' | 'QUEUED' | 'FINISHED' | string | null;
  court_number?: number | null;
  score_a?: number | null;
  score_b?: number | null;
  set_number?: number | null;
  sets_a?: number | null;
  sets_b?: number | null;
  set_history?: SetRecord[] | null;
  started_at?: string | null;
  created_at?: string;
}

export interface SpinResult {
  teamA: Player[];
  teamB: Player[];
  resolvedCategory: StoredCategory;
  isRequest?: boolean;
}

export const COURTS = [1, 2, 3];

export function getMatchBadge(matchCount: number): {
  label: string;
  style: string;
} {
  if (matchCount <= 0) {
    return {
      label: '0x Belum',
      style: 'bg-white text-black border-white font-black shadow-sm',
    };
  }
  if (matchCount === 1) {
    return {
      label: '1x Main',
      style: 'bg-[#FACC15] text-black border-[#FDE047] font-black shadow-sm',
    };
  }
  if (matchCount === 2) {
    return {
      label: '2x Main',
      style: 'bg-sky-400 text-black border-sky-200 font-black shadow-sm',
    };
  }
  if (matchCount === 3) {
    return {
      label: '3x Main',
      style: 'bg-purple-400 text-black border-purple-200 font-black shadow-sm',
    };
  }
  return {
    label: `${matchCount}x Main`,
    style: 'bg-rose-500 text-white border-rose-300 font-black shadow-sm',
  };
}
