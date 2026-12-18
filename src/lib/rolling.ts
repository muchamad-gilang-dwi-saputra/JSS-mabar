export interface Player {
  id: string;
  session_id: string;
  arrival_order: number;
  name: string;
  gender: 'L' | 'P';
  match_count: number;
  last_played_match: number;
  status: 'STANDBY' | 'PLAYING' | 'REST' | 'OUT';
  is_paid?: boolean;
}

export interface MatchHistory {
  match_number: number;
  team_a: Player[];
  team_b: Player[];
}

export type BalancedFormat = 'MD' | 'XD' | 'WD';
export type StoredCategory = BalancedFormat | 'FREE';
export type MatchCategory = 'AUTO' | BalancedFormat;

export function formatCategoryLabel(cat: string): string {
  if (cat === 'MD') return 'Ganda Cowok';
  if (cat === 'XD') return 'Campuran';
  if (cat === 'WD') return 'Ganda Cewek';
  if (cat === 'FREE') return 'Request Bebas';
  return 'Otomatis';
}

export function detectCategoryFromTeams(teamA: Player[], teamB: Player[]): StoredCategory {
  const all = [...teamA, ...teamB];
  if (all.every((p) => p.gender === 'L')) return 'MD';
  if (all.every((p) => p.gender === 'P')) return 'WD';
  const aL = teamA.filter((p) => p.gender === 'L').length;
  const bL = teamB.filter((p) => p.gender === 'L').length;
  if (aL === 1 && bL === 1) return 'XD';
  return 'FREE';
}

export function sortByPriority(players: Player[], latestMatchNum = 0): Player[] {
  return [...players]
    .filter((p) => p.status === 'STANDBY')
    .sort((a, b) => {
      if (a.match_count !== b.match_count) return a.match_count - b.match_count;
      if (a.match_count === 0) return a.arrival_order - b.arrival_order;

      const aJustPlayed = latestMatchNum > 0 && a.last_played_match === latestMatchNum ? 1 : 0;
      const bJustPlayed = latestMatchNum > 0 && b.last_played_match === latestMatchNum ? 1 : 0;
      if (aJustPlayed !== bJustPlayed) return aJustPlayed - bJustPlayed;

      if (a.last_played_match !== b.last_played_match) {
        return a.last_played_match - b.last_played_match;
      }
      return a.arrival_order - b.arrival_order;
    });
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickFairPool(candidates: Player[], count: number, strictArrivalOrder: boolean): Player[] {
  const tiers = new Map<number, Player[]>();
  for (const p of candidates) {
    const group = tiers.get(p.match_count) ?? [];
    group.push(p);
    tiers.set(p.match_count, group);
  }

  const sortedCounts = Array.from(tiers.keys()).sort((a, b) => a - b);
  const picked: Player[] = [];

  for (const mc of sortedCounts) {
    if (picked.length >= count) break;
    const tierPlayers = tiers.get(mc) ?? [];
    const useArrival = strictArrivalOrder ? true : mc === 0;
    const orderedTier = useArrival
      ? [...tierPlayers].sort((a, b) => a.arrival_order - b.arrival_order)
      : shuffle(tierPlayers);

    const needed = count - picked.length;
    picked.push(...orderedTier.slice(0, needed));
  }

  return picked;
}

function applyCooldownPool(standbyList: Player[], neededCount: number, latestMatchNum: number): Player[] {
  if (latestMatchNum <= 0) return standbyList;
  if (standbyList.length <= neededCount) return standbyList;

  const rested = standbyList.filter((p) => p.last_played_match !== latestMatchNum);
  const justPlayed = standbyList.filter((p) => p.last_played_match === latestMatchNum);

  if (rested.length >= neededCount) {
    return rested;
  }

  const shortage = neededCount - rested.length;
  return [...rested, ...shuffle(justPlayed).slice(0, shortage)];
}

function getFairnessRank(selected: Player[]): { maxCount: number; sumCount: number } {
  const counts = selected.map((p) => p.match_count);
  return {
    maxCount: Math.max(...counts),
    sumCount: counts.reduce((acc, val) => acc + val, 0),
  };
}

function calculateRepeatScore(
  teamA: Player[],
  teamB: Player[],
  pastMatches: MatchHistory[],
  latestMatchNum: number
): number {
  let penalty = 0;
  const pairKey = (id1: string, id2: string) => [id1, id2].sort().join(':');
  const pastPartners = new Set<string>();
  const pastOpponents = new Map<string, number>();

  for (const m of pastMatches) {
    if (m.team_a.length === 2) pastPartners.add(pairKey(m.team_a[0].id, m.team_a[1].id));
    if (m.team_b.length === 2) pastPartners.add(pairKey(m.team_b[0].id, m.team_b[1].id));

    for (const a of m.team_a) {
      for (const b of m.team_b) {
        const key = pairKey(a.id, b.id);
        pastOpponents.set(key, (pastOpponents.get(key) ?? 0) + 1);
      }
    }
  }

  if (pastPartners.has(pairKey(teamA[0].id, teamA[1].id))) penalty += 120;
  if (pastPartners.has(pairKey(teamB[0].id, teamB[1].id))) penalty += 120;

  for (const a of teamA) {
    for (const b of teamB) {
      const metCount = pastOpponents.get(pairKey(a.id, b.id)) ?? 0;
      penalty += metCount * 35;
    }
  }

  if (latestMatchNum > 0) {
    for (const p of [...teamA, ...teamB]) {
      if (p.last_played_match === latestMatchNum) penalty += 200;
    }
  }

  return penalty;
}

function buildSplitForFormat(
  standbyL: Player[],
  standbyP: Player[],
  format: BalancedFormat,
  latestMatchNum: number,
  isFirstMatch: boolean
): { teamA: Player[]; teamB: Player[]; resolvedCategory: BalancedFormat } {
  if (format === 'MD') {
    const eligibleL = applyCooldownPool(standbyL, 4, latestMatchNum);
    const picked = pickFairPool(eligibleL, 4, isFirstMatch);
    const arranged = isFirstMatch ? picked : shuffle(picked);
    return {
      teamA: [arranged[0], arranged[1]],
      teamB: [arranged[2], arranged[3]],
      resolvedCategory: 'MD',
    };
  }

  if (format === 'WD') {
    const eligibleP = applyCooldownPool(standbyP, 4, latestMatchNum);
    const picked = pickFairPool(eligibleP, 4, isFirstMatch);
    const arranged = isFirstMatch ? picked : shuffle(picked);
    return {
      teamA: [arranged[0], arranged[1]],
      teamB: [arranged[2], arranged[3]],
      resolvedCategory: 'WD',
    };
  }

  const eligibleL = applyCooldownPool(standbyL, 2, latestMatchNum);
  const eligibleP = applyCooldownPool(standbyP, 2, latestMatchNum);
  const pickedMen = pickFairPool(eligibleL, 2, isFirstMatch);
  const pickedWomen = pickFairPool(eligibleP, 2, isFirstMatch);
  const men = isFirstMatch ? pickedMen : shuffle(pickedMen);
  const women = isFirstMatch ? pickedWomen : shuffle(pickedWomen);

  return {
    teamA: [men[0], women[0]],
    teamB: [men[1], women[1]],
    resolvedCategory: 'XD',
  };
}

export function generateSpinMatch(
  players: Player[],
  category: MatchCategory,
  pastMatches: MatchHistory[] = [],
  queuedMatches: MatchHistory[] = []
): { teamA: Player[]; teamB: Player[]; resolvedCategory: BalancedFormat } {
  // Kecualikan pemain yang sedang bermain maupun yang sudah terdaftar di Antrean Partai berikutnya
  const queuedIds = new Set<string>();
  for (const qm of queuedMatches) {
    for (const p of [...qm.team_a, ...qm.team_b]) {
      queuedIds.add(p.id);
    }
  }

  const standby = players.filter((p) => p.status === 'STANDBY' && !queuedIds.has(p.id));
  const standbyL = standby.filter((p) => p.gender === 'L');
  const standbyP = standby.filter((p) => p.gender === 'P');

  const combinedHistory = [...pastMatches, ...queuedMatches];
  const isFirstMatch = combinedHistory.length === 0;
  const latestMatchNum =
    pastMatches.length > 0 ? Math.max(...pastMatches.map((m) => m.match_number)) : 0;

  let allowedFormats: BalancedFormat[] = [];
  if (category === 'AUTO') {
    if (standbyL.length >= 4) allowedFormats.push('MD');
    if (standbyL.length >= 2 && standbyP.length >= 2) allowedFormats.push('XD');
    if (standbyP.length >= 4) allowedFormats.push('WD');

    if (allowedFormats.length === 0) {
      throw new Error(
        `Pemain STANDBY bebas antrean (${standbyL.length} L, ${standbyP.length} P) belum cukup untuk Ganda Cowok, Campuran, atau Ganda Cewek.`
      );
    }

    const rankedFormats = allowedFormats.map((fmt) => {
      const sample = buildSplitForFormat(standbyL, standbyP, fmt, latestMatchNum, isFirstMatch);
      const rank = getFairnessRank([...sample.teamA, ...sample.teamB]);
      return { fmt, ...rank };
    });

    rankedFormats.sort((a, b) => {
      if (a.maxCount !== b.maxCount) return a.maxCount - b.maxCount;
      return a.sumCount - b.sumCount;
    });

    const bestMax = rankedFormats[0].maxCount;
    const bestSum = rankedFormats[0].sumCount;
    allowedFormats = rankedFormats
      .filter((r) => r.maxCount === bestMax && r.sumCount === bestSum)
      .map((r) => r.fmt);
  } else {
    if (category === 'MD' && standbyL.length < 4) {
      throw new Error(
        `Butuh minimal 4 Cowok STANDBY bebas antrean untuk Ganda Cowok (tersedia ${standbyL.length} L).`
      );
    }
    if (category === 'WD' && standbyP.length < 4) {
      throw new Error(
        `Butuh minimal 4 Cewek STANDBY bebas antrean untuk Ganda Cewek (tersedia ${standbyP.length} P).`
      );
    }
    if (category === 'XD') {
      if (standbyL.length < 2) {
        throw new Error(
          `Butuh minimal 2 Cowok & 2 Cewek STANDBY bebas antrean untuk Campuran (tersedia ${standbyL.length} L, ${standbyP.length} P).`
        );
      }
      if (standbyP.length < 2) {
        throw new Error(
          `Butuh minimal 2 Cowok & 2 Cewek STANDBY bebas antrean untuk Campuran (tersedia ${standbyL.length} L, ${standbyP.length} P).`
        );
      }
    }
    allowedFormats = [category];
  }

  if (isFirstMatch) {
    return buildSplitForFormat(standbyL, standbyP, allowedFormats[0], 0, true);
  }

  let bestMatch: { teamA: Player[]; teamB: Player[]; resolvedCategory: BalancedFormat } | null = null;
  let lowestPenalty = Infinity;

  for (let attempt = 0; attempt < 40; attempt++) {
    const chosenFmt = allowedFormats[attempt % allowedFormats.length];
    const candidate = buildSplitForFormat(standbyL, standbyP, chosenFmt, latestMatchNum, false);
    const penalty = calculateRepeatScore(
      candidate.teamA,
      candidate.teamB,
      combinedHistory,
      latestMatchNum
    );

    if (penalty < lowestPenalty) {
      lowestPenalty = penalty;
      bestMatch = candidate;
    }
    if (penalty === 0) break;
  }

  return bestMatch!;
}
