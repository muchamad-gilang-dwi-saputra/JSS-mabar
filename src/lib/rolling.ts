import { Match, MatchCategory, Player, SpinResult } from '@/types/mabar';

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';
export type SkillFilterOption = 'ANY' | SkillLevel;
export type SpinMode = 'FIFO' | 'RANDOM' | 'SKILL';

export function formatCategoryLabel(cat: MatchCategory): string {
  switch (cat) {
    case 'MD':
      return 'Ganda Cowok';
    case 'WD':
      return 'Ganda Cewek';
    case 'XD':
      return 'Campuran';
    default:
      return 'Otomatis';
  }
}

export function formatSkillLabel(skill?: SkillLevel | string | null): string {
  if (skill === 'BEGINNER') return 'Beginner';
  if (skill === 'EXPERT') return 'Expert';
  return 'Intermediate';
}

export function getSkillWeight(skill?: SkillLevel | string | null): number {
  if (skill === 'BEGINNER') return 1;
  if (skill === 'EXPERT') return 3;
  return 2; // INTERMEDIATE default
}

function isMatchSkillCompatible(players: Player[]): boolean {
  let hasBeginner = false;
  let hasExpert = false;

  for (const p of players) {
    const w = getSkillWeight(p.skill_level);
    if (w === 1) hasBeginner = true;
    if (w === 3) hasExpert = true;
  }

  // Beginner dan Expert dilarang berada dalam satu pertandingan (baik setim maupun lawan),
  // sehingga hanya membentuk 5 pasangan sah: Beg-Beg, Beg-Int, Int-Int, Int-Exp, Exp-Exp.
  return !(hasBeginner && hasExpert);
}

export function detectCategoryFromTeams(
  teamA: Player[],
  teamB: Player[],
): MatchCategory {
  const all = [...teamA, ...teamB];
  const males = all.filter((p) => p.gender === 'L').length;
  const females = all.filter((p) => p.gender === 'P').length;
  if (males === 4) return 'MD';
  if (females === 4) return 'WD';
  if (males === 2 && females === 2) return 'XD';
  return 'AUTO';
}

function getCooldownIds(
  players: Player[],
  nonQueuedMatches: Match[],
): Set<string> {
  const finishedMatches = nonQueuedMatches
    .filter((m) => m.status === 'FINISHED')
    .sort((a, b) => b.match_number - a.match_number);

  const playingCount = nonQueuedMatches.filter(
    (m) => m.status === 'PLAYING',
  ).length;

  const cooldown = new Set<string>();

  if (finishedMatches.length === 0) {
    const maxLastPlayed = Math.max(
      0,
      ...players.map((p) => p.last_played_match ?? 0),
    );
    if (maxLastPlayed > 0) {
      for (const p of players) {
        if ((p.last_played_match ?? 0) === maxLastPlayed) {
          cooldown.add(p.id);
        }
      }
    }
    return cooldown;
  }

  const recentWindow = Math.min(
    finishedMatches.length,
    Math.max(1, playingCount),
  );
  const recentMatches = finishedMatches.slice(0, recentWindow);
  const minRecentMatchNum =
    recentMatches[recentMatches.length - 1].match_number;

  for (const m of recentMatches) {
    for (const p of [...m.team_a, ...m.team_b]) {
      cooldown.add(p.id);
    }
  }

  for (const p of players) {
    if (
      typeof p.last_played_match === 'number' &&
      p.last_played_match >= minRecentMatchNum
    ) {
      cooldown.add(p.id);
    }
  }

  return cooldown;
}

export function sortByPriority(
  players: Player[],
  latestMatchNum: number,
): Player[] {
  const standby = players.filter((p) => p.status === 'STANDBY');
  return [...standby].sort((a, b) => {
    if (a.match_count !== b.match_count) {
      return a.match_count - b.match_count;
    }
    const aJustPlayed =
      latestMatchNum > 0 && a.last_played_match === latestMatchNum ? 1 : 0;
    const bJustPlayed =
      latestMatchNum > 0 && b.last_played_match === latestMatchNum ? 1 : 0;
    if (aJustPlayed !== bJustPlayed) {
      return aJustPlayed - bJustPlayed;
    }
    return a.arrival_order - b.arrival_order;
  });
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildRotationalPool(
  players: Player[],
  nonQueuedMatches: Match[],
): Player[] {
  const standby = players.filter((p) => p.status === 'STANDBY');
  const cooldownIds = getCooldownIds(standby, nonQueuedMatches);

  const byMatchCount = new Map<number, Player[]>();
  for (const p of standby) {
    const count = Math.max(0, p.match_count ?? 0);
    const list = byMatchCount.get(count) ?? [];
    list.push(p);
    byMatchCount.set(count, list);
  }

  const sortedCounts = Array.from(byMatchCount.keys()).sort((a, b) => a - b);
  const result: Player[] = [];

  for (const count of sortedCounts) {
    const group = byMatchCount.get(count) ?? [];

    if (count === 0) {
      // Putaran ke-1: urut ketat sesuai urutan input awal (arrival_order)
      result.push(
        ...[...group].sort((a, b) => a.arrival_order - b.arrival_order),
      );
    } else {
      // Putaran ke-2 dan seterusnya: acak (random) pemain yang sudah istirahat,
      // sementara yang baru selesai main ditahan di urutan belakang kelompoknya
      const rested = group.filter((p) => !cooldownIds.has(p.id));
      const justFinished = shuffleArray(
        group.filter((p) => cooldownIds.has(p.id)),
      ).sort(
        (a, b) => (a.last_played_match ?? 0) - (b.last_played_match ?? 0),
      );

      result.push(...shuffleArray(rested), ...justFinished);
    }
  }

  return result;
}

function splitFourByCategory(
  pool: Player[],
  category: MatchCategory,
): { teamA: Player[]; teamB: Player[]; resolvedCategory: MatchCategory } | null {
  const males = pool.filter((p) => p.gender === 'L');
  const females = pool.filter((p) => p.gender === 'P');

  if (category === 'MD') {
    if (males.length < 4) return null;
    const chosen = males.slice(0, 4);
    return {
      teamA: [chosen[0], chosen[1]],
      teamB: [chosen[2], chosen[3]],
      resolvedCategory: 'MD',
    };
  }

  if (category === 'WD') {
    if (females.length < 4) return null;
    const chosen = females.slice(0, 4);
    return {
      teamA: [chosen[0], chosen[1]],
      teamB: [chosen[2], chosen[3]],
      resolvedCategory: 'WD',
    };
  }

  if (category === 'XD') {
    if (males.length < 2 || females.length < 2) return null;
    const m = males.slice(0, 2);
    const f = females.slice(0, 2);
    return {
      teamA: [m[0], f[0]],
      teamB: [m[1], f[1]],
      resolvedCategory: 'XD',
    };
  }

  if (pool.length < 4) return null;
  const top4 = pool.slice(0, 4);
  const topMales = top4.filter((p) => p.gender === 'L');
  const topFemales = top4.filter((p) => p.gender === 'P');

  if (topMales.length === 2 && topFemales.length === 2) {
    return {
      teamA: [topMales[0], topFemales[0]],
      teamB: [topMales[1], topFemales[1]],
      resolvedCategory: 'XD',
    };
  }

  const teamA = [top4[0], top4[1]];
  const teamB = [top4[2], top4[3]];
  return {
    teamA,
    teamB,
    resolvedCategory: detectCategoryFromTeams(teamA, teamB),
  };
}

function pickCompatibleTeamOfTwo(
  pool: Player[],
  category: MatchCategory,
  existingPlayers: Player[] = [],
): Player[] | null {
  for (let i = 0; i < pool.length - 1; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const pair = [pool[i], pool[j]];
      if (!isMatchSkillCompatible([...existingPlayers, ...pair])) continue;

      if (category === 'MD' && !(pair[0].gender === 'L' && pair[1].gender === 'L')) {
        continue;
      }
      if (category === 'WD' && !(pair[0].gender === 'P' && pair[1].gender === 'P')) {
        continue;
      }
      if (category === 'XD' && pair[0].gender === pair[1].gender) {
        continue;
      }

      return pair;
    }
  }
  return null;
}

function findBestSkillSplit(
  candidates: Player[],
  category: MatchCategory,
): {
  teamA: Player[];
  teamB: Player[];
  resolvedCategory: MatchCategory;
} | null {
  let bestSplit: {
    teamA: Player[];
    teamB: Player[];
    resolvedCategory: MatchCategory;
    isCloseBalance: boolean;
    matchSum: number;
    diff: number;
    indexSum: number;
  } | null = null;

  for (let i = 0; i < candidates.length - 3; i++) {
    for (let j = i + 1; j < candidates.length - 2; j++) {
      for (let k = j + 1; k < candidates.length - 1; k++) {
        for (let l = k + 1; l < candidates.length; l++) {
          const four = [
            candidates[i],
            candidates[j],
            candidates[k],
            candidates[l],
          ];

          if (!isMatchSkillCompatible(four)) continue;

          const pairings: [Player[], Player[]][] = [
            [
              [four[0], four[1]],
              [four[2], four[3]],
            ],
            [
              [four[0], four[2]],
              [four[1], four[3]],
            ],
            [
              [four[0], four[3]],
              [four[1], four[2]],
            ],
          ];

          const matchSum = four.reduce((acc, p) => acc + p.match_count, 0);
          const indexSum = i + j + k + l;

          for (const [tA, tB] of pairings) {
            const detected = detectCategoryFromTeams(tA, tB);
            if (category !== 'AUTO' && detected !== category) continue;

            const wA =
              getSkillWeight(tA[0].skill_level) +
              getSkillWeight(tA[1].skill_level);
            const wB =
              getSkillWeight(tB[0].skill_level) +
              getSkillWeight(tB[1].skill_level);
            const diff = Math.abs(wA - wB);
            const isCloseBalance = diff <= 1;

            const isBetter =
              !bestSplit ||
              (isCloseBalance && !bestSplit.isCloseBalance) ||
              (isCloseBalance === bestSplit.isCloseBalance &&
                matchSum < bestSplit.matchSum) ||
              (isCloseBalance === bestSplit.isCloseBalance &&
                matchSum === bestSplit.matchSum &&
                diff < bestSplit.diff) ||
              (isCloseBalance === bestSplit.isCloseBalance &&
                matchSum === bestSplit.matchSum &&
                diff === bestSplit.diff &&
                indexSum < bestSplit.indexSum);

            if (isBetter) {
              bestSplit = {
                teamA: tA,
                teamB: tB,
                resolvedCategory: category === 'AUTO' ? detected : category,
                isCloseBalance,
                matchSum,
                diff,
                indexSum,
              };
            }
          }
        }
      }
    }
  }

  return bestSplit
    ? {
        teamA: bestSplit.teamA,
        teamB: bestSplit.teamB,
        resolvedCategory: bestSplit.resolvedCategory,
      }
    : null;
}

function generateBalancedSkillMatch(
  pool: Player[],
  category: MatchCategory,
  skillTeamA: SkillFilterOption,
  skillTeamB: SkillFilterOption,
): SpinResult {
  const byLevel = (lvl: SkillLevel) =>
    pool.filter((p) => (p.skill_level ?? 'INTERMEDIATE') === lvl);

  if (skillTeamA !== 'ANY' && skillTeamB !== 'ANY') {
    if (
      (skillTeamA === 'BEGINNER' && skillTeamB === 'EXPERT') ||
      (skillTeamA === 'EXPERT' && skillTeamB === 'BEGINNER')
    ) {
      throw new Error(
        'Pemain Beginner dan Expert tidak boleh dipertemukan dalam satu pertandingan.',
      );
    }

    if (skillTeamA === skillTeamB) {
      const samePool = byLevel(skillTeamA);
      const split = splitFourByCategory(samePool, category);
      if (!split) {
        throw new Error(
          `Pemain level ${formatSkillLabel(skillTeamA)} (${formatCategoryLabel(category)}) yang standby tidak mencukupi (tersedia ${samePool.length} orang).`,
        );
      }
      return {
        teamA: split.teamA,
        teamB: split.teamB,
        resolvedCategory: split.resolvedCategory,
      };
    }

    const poolA = byLevel(skillTeamA);
    const teamA = pickCompatibleTeamOfTwo(poolA, category);
    if (!teamA) {
      throw new Error(
        `Pemain level ${formatSkillLabel(skillTeamA)} untuk Tim A kurang dari 2 orang sesuai kategori.`,
      );
    }

    const usedIds = new Set(teamA.map((p) => p.id));
    const poolB = byLevel(skillTeamB).filter((p) => !usedIds.has(p.id));
    const teamB = pickCompatibleTeamOfTwo(poolB, category, teamA);
    if (!teamB) {
      throw new Error(
        `Pemain level ${formatSkillLabel(skillTeamB)} untuk Tim B kurang dari 2 orang sesuai kategori.`,
      );
    }

    return {
      teamA,
      teamB,
      resolvedCategory:
        category === 'AUTO'
          ? detectCategoryFromTeams(teamA, teamB)
          : category,
    };
  }

  if (skillTeamA !== 'ANY' && skillTeamB === 'ANY') {
    const poolA = byLevel(skillTeamA);
    const teamA = pickCompatibleTeamOfTwo(poolA, category);
    if (!teamA) {
      throw new Error(
        `Pemain level ${formatSkillLabel(skillTeamA)} untuk Tim A kurang dari 2 orang.`,
      );
    }
    const usedIds = new Set(teamA.map((p) => p.id));
    const remaining = pool.filter((p) => !usedIds.has(p.id));
    const teamB = pickCompatibleTeamOfTwo(remaining, category, teamA);
    if (!teamB) {
      throw new Error(
        'Pemain standby yang seimbang levelnya untuk Tim B tidak mencukupi.',
      );
    }
    return {
      teamA,
      teamB,
      resolvedCategory:
        category === 'AUTO'
          ? detectCategoryFromTeams(teamA, teamB)
          : category,
    };
  }

  if (skillTeamA === 'ANY' && skillTeamB !== 'ANY') {
    const poolB = byLevel(skillTeamB);
    const teamB = pickCompatibleTeamOfTwo(poolB, category);
    if (!teamB) {
      throw new Error(
        `Pemain level ${formatSkillLabel(skillTeamB)} untuk Tim B kurang dari 2 orang.`,
      );
    }
    const usedIds = new Set(teamB.map((p) => p.id));
    const remaining = pool.filter((p) => !usedIds.has(p.id));
    const teamA = pickCompatibleTeamOfTwo(remaining, category, teamB);
    if (!teamA) {
      throw new Error(
        'Pemain standby yang seimbang levelnya untuk Tim A tidak mencukupi.',
      );
    }
    return {
      teamA,
      teamB,
      resolvedCategory:
        category === 'AUTO'
          ? detectCategoryFromTeams(teamA, teamB)
          : category,
    };
  }

  // Cari kombinasi terbaik pada 10 pemain teratas dulu agar giliran tetap terjaga;
  // jika belum ketemu (misal komposisi level terpisah jauh), perluas ke seluruh pool standby.
  const primaryCandidates = pool.slice(0, Math.min(pool.length, 10));
  const bestSplit =
    findBestSkillSplit(primaryCandidates, category) ??
    (pool.length > 10 ? findBestSkillSplit(pool, category) : null);

  if (!bestSplit) {
    throw new Error(
      `Belum ada 4 pemain standby dengan kombinasi level yang seimbang (tanpa Beginner vs Expert) untuk kategori ${formatCategoryLabel(category)}.`,
    );
  }

  return bestSplit;
}

export function generateSpinMatch(
  players: Player[],
  category: MatchCategory,
  nonQueuedMatches: Match[],
  queuedMatches: Match[],
  spinMode: SpinMode = 'RANDOM',
  skillTeamA: SkillFilterOption = 'ANY',
  skillTeamB: SkillFilterOption = 'ANY',
): SpinResult {
  const queuedIds = new Set<string>();
  for (const qm of queuedMatches) {
    for (const p of [...qm.team_a, ...qm.team_b]) {
      queuedIds.add(p.id);
    }
  }

  const availableStandby = players.filter(
    (p) => p.status === 'STANDBY' && !queuedIds.has(p.id),
  );

  if (availableStandby.length < 4) {
    throw new Error(
      `Minimal butuh 4 pemain standby di luar antrean (tersedia ${availableStandby.length} orang).`,
    );
  }

  const orderedPool = buildRotationalPool(availableStandby, nonQueuedMatches);

  if (spinMode === 'SKILL') {
    return generateBalancedSkillMatch(
      orderedPool,
      category,
      skillTeamA,
      skillTeamB,
    );
  }

  const split = splitFourByCategory(orderedPool, category);
  if (!split) {
    throw new Error(
      `Pemain standby tidak mencukupi untuk kategori ${formatCategoryLabel(category)}.`,
    );
  }

  return {
    teamA: split.teamA,
    teamB: split.teamB,
    resolvedCategory: split.resolvedCategory,
  };
}
