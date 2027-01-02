import { Match, MatchCategory, Player, SpinResult } from '@/types/mabar';

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';

export type SymmetricSkillTemplate =
  | 'BEG_BEG'
  | 'BEG_INT'
  | 'INT_INT'
  | 'INT_EXP'
  | 'EXP_EXP';

export type SkillFilterOption =
  | 'ANY'
  | SkillLevel
  | SymmetricSkillTemplate;

export type SpinMode = 'FIFO' | 'RANDOM' | 'SKILL';

const ALL_SYMMETRIC_TEMPLATES: SymmetricSkillTemplate[] = [
  'BEG_BEG',
  'BEG_INT',
  'INT_INT',
  'INT_EXP',
  'EXP_EXP',
];

let lastSpinSignature = '';

interface PartnerHistory {
  recentPairs: Set<string>;
  pairCounts: Map<string, number>;
}

function makePairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
}

function buildPartnerHistory(nonQueuedMatches: Match[]): PartnerHistory {
  const sortedMatches = [...nonQueuedMatches].sort(
    (a, b) => b.match_number - a.match_number,
  );
  const playingCount = sortedMatches.filter(
    (m) => m.status === 'PLAYING',
  ).length;
  const recentWindow = Math.max(2, playingCount + 1);

  const recentPairs = new Set<string>();
  const pairCounts = new Map<string, number>();

  sortedMatches.forEach((m, idx) => {
    const teams = [m.team_a, m.team_b];
    for (const team of teams) {
      if (Array.isArray(team) && team.length === 2) {
        const key = makePairKey(team[0].id, team[1].id);
        pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
        if (idx < recentWindow) {
          recentPairs.add(key);
        }
      }
    }
  });

  return { recentPairs, pairCounts };
}

function computePartnerRepeatPenalty(
  teamA: Player[],
  teamB: Player[],
  history: PartnerHistory,
): number {
  let penalty = 0;

  for (const team of [teamA, teamB]) {
    if (team.length === 2) {
      const key = makePairKey(team[0].id, team[1].id);
      if (history.recentPairs.has(key)) {
        penalty += 10;
      }
      penalty += history.pairCounts.get(key) ?? 0;
    }
  }

  return penalty;
}

function isTeamLL(team: Player[]): boolean {
  return team.length === 2 && team.every((p) => p.gender === 'L');
}

function isTeamPP(team: Player[]): boolean {
  return team.length === 2 && team.every((p) => p.gender === 'P');
}

function isTeamPL(team: Player[]): boolean {
  return (
    team.length === 2 &&
    team.some((p) => p.gender === 'P') &&
    team.some((p) => p.gender === 'L')
  );
}

function isSymmetricGenderMatch(teamA: Player[], teamB: Player[]): boolean {
  return (
    (isTeamLL(teamA) && isTeamLL(teamB)) ||
    (isTeamPP(teamA) && isTeamPP(teamB)) ||
    (isTeamPL(teamA) && isTeamPL(teamB))
  );
}

function normalizeTeamDisplayOrder(team: Player[]): Player[] {
  if (isTeamPL(team)) {
    const female = team.find((p) => p.gender === 'P');
    const male = team.find((p) => p.gender === 'L');
    if (female && male) return [female, male];
  }
  return team;
}

export function formatCategoryLabel(cat: MatchCategory): string {
  switch (cat) {
    case 'MD':
      return 'LL vs LL';
    case 'WD':
      return 'PP vs PP';
    case 'XD':
      return 'PL vs PL';
    default:
      return 'Campuran / Bebas';
  }
}

export function formatSkillLabel(skill?: SkillLevel | string | null): string {
  if (skill === 'BEGINNER') return 'Beginner';
  if (skill === 'EXPERT') return 'Expert';
  return 'Intermediate';
}

export function formatTeamTemplateLabel(
  option: SkillFilterOption,
): string {
  switch (option) {
    case 'BEG_BEG':
      return 'Beg - Beg';
    case 'BEG_INT':
      return 'Beg - Int';
    case 'INT_INT':
      return 'Int - Int';
    case 'INT_EXP':
      return 'Int - Exp';
    case 'EXP_EXP':
      return 'Exp - Exp';
    case 'BEGINNER':
      return 'Beginner';
    case 'INTERMEDIATE':
      return 'Intermediate';
    case 'EXPERT':
      return 'Expert';
    default:
      return 'Semua Kombinasi (Seimbang)';
  }
}

export function getSkillWeight(skill?: SkillLevel | string | null): number {
  if (skill === 'BEGINNER') return 1;
  if (skill === 'EXPERT') return 3;
  return 2; // INTERMEDIATE default
}

function normalizeSkill(skill?: SkillLevel | string | null): SkillLevel {
  if (skill === 'BEGINNER') return 'BEGINNER';
  if (skill === 'EXPERT') return 'EXPERT';
  return 'INTERMEDIATE';
}

function isMatchSkillCompatible(players: Player[]): boolean {
  let hasBeginner = false;
  let hasExpert = false;

  for (const p of players) {
    const w = getSkillWeight(p.skill_level);
    if (w === 1) hasBeginner = true;
    if (w === 3) hasExpert = true;
  }

  return !(hasBeginner && hasExpert);
}

function classifyTeamTemplate(team: Player[]): SymmetricSkillTemplate | null {
  if (team.length !== 2) return null;
  const s1 = normalizeSkill(team[0].skill_level);
  const s2 = normalizeSkill(team[1].skill_level);

  if (s1 === 'BEGINNER' && s2 === 'BEGINNER') return 'BEG_BEG';
  if (
    (s1 === 'BEGINNER' && s2 === 'INTERMEDIATE') ||
    (s1 === 'INTERMEDIATE' && s2 === 'BEGINNER')
  ) {
    return 'BEG_INT';
  }
  if (s1 === 'INTERMEDIATE' && s2 === 'INTERMEDIATE') return 'INT_INT';
  if (
    (s1 === 'INTERMEDIATE' && s2 === 'EXPERT') ||
    (s1 === 'EXPERT' && s2 === 'INTERMEDIATE')
  ) {
    return 'INT_EXP';
  }
  if (s1 === 'EXPERT' && s2 === 'EXPERT') return 'EXP_EXP';

  return null;
}

function expandFilterToTemplates(
  option: SkillFilterOption,
): SymmetricSkillTemplate[] {
  switch (option) {
    case 'BEG_BEG':
      return ['BEG_BEG'];
    case 'BEG_INT':
      return ['BEG_INT'];
    case 'INT_INT':
      return ['INT_INT'];
    case 'INT_EXP':
      return ['INT_EXP'];
    case 'EXP_EXP':
      return ['EXP_EXP'];
    case 'BEGINNER':
      return ['BEG_BEG', 'BEG_INT'];
    case 'INTERMEDIATE':
      return ['BEG_INT', 'INT_INT', 'INT_EXP'];
    case 'EXPERT':
      return ['INT_EXP', 'EXP_EXP'];
    default:
      return ALL_SYMMETRIC_TEMPLATES;
  }
}

export function detectCategoryFromTeams(
  teamA: Player[],
  teamB: Player[],
): MatchCategory {
  if (isTeamLL(teamA) && isTeamLL(teamB)) return 'MD';
  if (isTeamPP(teamA) && isTeamPP(teamB)) return 'WD';
  if (isTeamPL(teamA) && isTeamPL(teamB)) return 'XD';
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
  isReroll: boolean,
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
      const byArrival = [...group].sort(
        (a, b) => a.arrival_order - b.arrival_order,
      );
      if (isReroll) {
        result.push(...shuffleArray(byArrival));
      } else {
        result.push(...byArrival);
      }
    } else {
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

function pickBestPairingForFour(
  four: Player[],
  history: PartnerHistory,
  requireSymmetric: boolean,
): {
  teamA: Player[];
  teamB: Player[];
  resolvedCategory: MatchCategory;
  penalty: number;
} | null {
  const candidateSplits: [Player[], Player[]][] = [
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

  let best: {
    teamA: Player[];
    teamB: Player[];
    resolvedCategory: MatchCategory;
    penalty: number;
    jitter: number;
  } | null = null;

  for (const [rawA, rawB] of candidateSplits) {
    const tA = normalizeTeamDisplayOrder(rawA);
    const tB = normalizeTeamDisplayOrder(rawB);
    const symmetric = isSymmetricGenderMatch(tA, tB);

    if (requireSymmetric && !symmetric) continue;

    const penalty = computePartnerRepeatPenalty(tA, tB, history);
    const jitter = Math.random();

    if (
      !best ||
      penalty < best.penalty ||
      (penalty === best.penalty && jitter < best.jitter)
    ) {
      best = {
        teamA: tA,
        teamB: tB,
        resolvedCategory: detectCategoryFromTeams(tA, tB),
        penalty,
        jitter,
      };
    }
  }

  return best
    ? {
        teamA: best.teamA,
        teamB: best.teamB,
        resolvedCategory: best.resolvedCategory,
        penalty: best.penalty,
      }
    : null;
}

function splitFourByCategory(
  pool: Player[],
  category: MatchCategory,
  history: PartnerHistory,
): { teamA: Player[]; teamB: Player[]; resolvedCategory: MatchCategory } | null {
  const males = pool.filter((p) => p.gender === 'L');
  const females = pool.filter((p) => p.gender === 'P');

  if (category === 'MD') {
    if (males.length < 4) return null;
    const chosen = males.slice(0, 4);
    const best = pickBestPairingForFour(chosen, history, true);
    return best
      ? { teamA: best.teamA, teamB: best.teamB, resolvedCategory: 'MD' }
      : null;
  }

  if (category === 'WD') {
    if (females.length < 4) return null;
    const chosen = females.slice(0, 4);
    const best = pickBestPairingForFour(chosen, history, true);
    return best
      ? { teamA: best.teamA, teamB: best.teamB, resolvedCategory: 'WD' }
      : null;
  }

  if (category === 'XD') {
    if (males.length < 2 || females.length < 2) return null;
    const chosen = [females[0], females[1], males[0], males[1]];
    const best = pickBestPairingForFour(chosen, history, true);
    return best
      ? { teamA: best.teamA, teamB: best.teamB, resolvedCategory: 'XD' }
      : null;
  }

  if (pool.length < 4) return null;

  const top4 = pool.slice(0, 4);
  const directSymmetric = pickBestPairingForFour(top4, history, true);
  if (directSymmetric && directSymmetric.penalty === 0) {
    return {
      teamA: directSymmetric.teamA,
      teamB: directSymmetric.teamB,
      resolvedCategory: directSymmetric.resolvedCategory,
    };
  }

  // Cari kombinasi terbaik dalam tier match_count yang sama agar LL vs LL, PL vs PL, PP vs PP
  // tetap terbentuk sekaligus menghindari pasangan berulang
  const thresholdMatchCount = top4[3].match_count;
  const sameTierPool = pool.filter((p) => p.match_count <= thresholdMatchCount);
  const sameTierLimit = Math.min(sameTierPool.length, 10);

  let bestSameTier: {
    teamA: Player[];
    teamB: Player[];
    resolvedCategory: MatchCategory;
    penalty: number;
    indexSum: number;
  } | null = null;

  for (let i = 0; i < sameTierLimit - 3; i++) {
    for (let j = i + 1; j < sameTierLimit - 2; j++) {
      for (let k = j + 1; k < sameTierLimit - 1; k++) {
        for (let l = k + 1; l < sameTierLimit; l++) {
          const candidateFour = [
            sameTierPool[i],
            sameTierPool[j],
            sameTierPool[k],
            sameTierPool[l],
          ];
          const symmetric = pickBestPairingForFour(
            candidateFour,
            history,
            true,
          );
          if (!symmetric) continue;

          const indexSum = i + j + k + l;
          if (
            !bestSameTier ||
            symmetric.penalty < bestSameTier.penalty ||
            (symmetric.penalty === bestSameTier.penalty &&
              indexSum < bestSameTier.indexSum)
          ) {
            bestSameTier = {
              teamA: symmetric.teamA,
              teamB: symmetric.teamB,
              resolvedCategory: symmetric.resolvedCategory,
              penalty: symmetric.penalty,
              indexSum,
            };
          }
        }
      }
    }
  }

  if (bestSameTier) {
    return {
      teamA: bestSameTier.teamA,
      teamB: bestSameTier.teamB,
      resolvedCategory: bestSameTier.resolvedCategory,
    };
  }

  // Cek pool standby lebih luas jika tier terbawah tidak punya komposisi gender simetris
  const fullLimit = Math.min(pool.length, 12);
  for (let i = 0; i < fullLimit - 3; i++) {
    for (let j = i + 1; j < fullLimit - 2; j++) {
      for (let k = j + 1; k < fullLimit - 1; k++) {
        for (let l = k + 1; l < fullLimit; l++) {
          const candidateFour = [pool[i], pool[j], pool[k], pool[l]];
          const symmetric = pickBestPairingForFour(
            candidateFour,
            history,
            true,
          );
          if (symmetric) {
            return {
              teamA: symmetric.teamA,
              teamB: symmetric.teamB,
              resolvedCategory: symmetric.resolvedCategory,
            };
          }
        }
      }
    }
  }

  // Fallback terakhir jika sisa pemain di GOR ganjil (misal 3L + 1P)
  const fallback = pickBestPairingForFour(top4, history, false);
  if (fallback) {
    return {
      teamA: fallback.teamA,
      teamB: fallback.teamB,
      resolvedCategory: fallback.resolvedCategory,
    };
  }

  const teamA = normalizeTeamDisplayOrder([top4[0], top4[1]]);
  const teamB = normalizeTeamDisplayOrder([top4[2], top4[3]]);
  return {
    teamA,
    teamB,
    resolvedCategory: detectCategoryFromTeams(teamA, teamB),
  };
}

function findSkillMatchSplit(
  candidates: Player[],
  category: MatchCategory,
  allowedA: Set<SymmetricSkillTemplate>,
  allowedB: Set<SymmetricSkillTemplate>,
  requireSameTemplate: boolean,
  history: PartnerHistory,
  allowAsymmetricGenderFallback = false,
): SpinResult | null {
  let bestSplit: {
    teamA: Player[];
    teamB: Player[];
    resolvedCategory: MatchCategory;
    matchSum: number;
    symmetricGenderScore: number;
    diff: number;
    partnerPenalty: number;
    tieScore: number;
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

          const rawPairings: [Player[], Player[]][] = [
            [
              [four[0], four[1]],
              [four[2], four[3]],
            ],
            [
              [four[2], four[3]],
              [four[0], four[1]],
            ],
            [
              [four[0], four[2]],
              [four[1], four[3]],
            ],
            [
              [four[1], four[3]],
              [four[0], four[2]],
            ],
            [
              [four[0], four[3]],
              [four[1], four[2]],
            ],
            [
              [four[1], four[2]],
              [four[0], four[3]],
            ],
          ];

          const matchSum = four.reduce((acc, p) => acc + p.match_count, 0);
          const baseIndexSum = i + j + k + l;

          for (const [rawA, rawB] of rawPairings) {
            const tplA = classifyTeamTemplate(rawA);
            const tplB = classifyTeamTemplate(rawB);

            if (!tplA || !tplB) continue;
            if (!allowedA.has(tplA) || !allowedB.has(tplB)) continue;
            if (requireSameTemplate && tplA !== tplB) continue;

            const wA =
              getSkillWeight(rawA[0].skill_level) +
              getSkillWeight(rawA[1].skill_level);
            const wB =
              getSkillWeight(rawB[0].skill_level) +
              getSkillWeight(rawB[1].skill_level);
            const diff = Math.abs(wA - wB);
            if (diff > 1) continue;

            const tA = normalizeTeamDisplayOrder(rawA);
            const tB = normalizeTeamDisplayOrder(rawB);

            const isLL = isTeamLL(tA) && isTeamLL(tB);
            const isPP = isTeamPP(tA) && isTeamPP(tB);
            const isPL = isTeamPL(tA) && isTeamPL(tB);

            if (category === 'MD' && !isLL) continue;
            if (category === 'WD' && !isPP) continue;
            if (category === 'XD' && !isPL) continue;

            const symmetricGender = isSymmetricGenderMatch(tA, tB);
            if (
              category === 'AUTO' &&
              !symmetricGender &&
              !allowAsymmetricGenderFallback
            ) {
              continue;
            }

            const symmetricGenderScore = symmetricGender ? 1 : 0;
            const partnerPenalty = computePartnerRepeatPenalty(
              tA,
              tB,
              history,
            );
            const detected = detectCategoryFromTeams(tA, tB);
            const tieScore = baseIndexSum + Math.random() * 1.5;

            const isBetter =
              !bestSplit ||
              matchSum < bestSplit.matchSum ||
              (matchSum === bestSplit.matchSum &&
                symmetricGenderScore > bestSplit.symmetricGenderScore) ||
              (matchSum === bestSplit.matchSum &&
                symmetricGenderScore === bestSplit.symmetricGenderScore &&
                diff < bestSplit.diff) ||
              (matchSum === bestSplit.matchSum &&
                symmetricGenderScore === bestSplit.symmetricGenderScore &&
                diff === bestSplit.diff &&
                partnerPenalty < bestSplit.partnerPenalty) ||
              (matchSum === bestSplit.matchSum &&
                symmetricGenderScore === bestSplit.symmetricGenderScore &&
                diff === bestSplit.diff &&
                partnerPenalty === bestSplit.partnerPenalty &&
                tieScore < bestSplit.tieScore);

            if (isBetter) {
              bestSplit = {
                teamA: tA,
                teamB: tB,
                resolvedCategory: category === 'AUTO' ? detected : category,
                matchSum,
                symmetricGenderScore,
                diff,
                partnerPenalty,
                tieScore,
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
  history: PartnerHistory,
): SpinResult {
  const listA = expandFilterToTemplates(skillTeamA);
  const listB = expandFilterToTemplates(skillTeamB);

  const requireSameTemplate =
    skillTeamA === 'ANY' || skillTeamB === 'ANY';

  const allowedA = new Set<SymmetricSkillTemplate>(
    skillTeamA === 'ANY' && skillTeamB !== 'ANY' ? listB : listA,
  );
  const allowedB = new Set<SymmetricSkillTemplate>(
    skillTeamB === 'ANY' && skillTeamA !== 'ANY' ? listA : listB,
  );

  const primaryCandidates = pool.slice(0, Math.min(pool.length, 12));
  const secondaryCandidates =
    pool.length > 12 ? pool.slice(0, Math.min(pool.length, 20)) : null;

  const bestSplit =
    findSkillMatchSplit(
      primaryCandidates,
      category,
      allowedA,
      allowedB,
      requireSameTemplate,
      history,
      false,
    ) ??
    (secondaryCandidates
      ? findSkillMatchSplit(
          secondaryCandidates,
          category,
          allowedA,
          allowedB,
          requireSameTemplate,
          history,
          false,
        )
      : null) ??
    (category === 'AUTO'
      ? findSkillMatchSplit(
          primaryCandidates,
          category,
          allowedA,
          allowedB,
          requireSameTemplate,
          history,
          true,
        )
      : null);

  if (!bestSplit) {
    throw new Error(
      `Pemain standby belum mencukupi atau kombinasi (${formatTeamTemplateLabel(skillTeamA)} vs ${formatTeamTemplateLabel(skillTeamB)}) tidak seimbang untuk ${formatCategoryLabel(category)}.`,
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

  const currentSignature = `${spinMode}|${category}|${skillTeamA}|${skillTeamB}|${nonQueuedMatches.length}|${queuedMatches.length}|${availableStandby.map((p) => `${p.id}:${p.match_count}`).join(',')}`;
  const isReroll = currentSignature === lastSpinSignature;
  lastSpinSignature = currentSignature;

  const history = buildPartnerHistory([
    ...nonQueuedMatches,
    ...queuedMatches,
  ]);
  const orderedPool = buildRotationalPool(
    availableStandby,
    nonQueuedMatches,
    isReroll,
  );

  if (spinMode === 'SKILL') {
    return generateBalancedSkillMatch(
      orderedPool,
      category,
      skillTeamA,
      skillTeamB,
      history,
    );
  }

  const split = splitFourByCategory(orderedPool, category, history);
  if (!split) {
    throw new Error(
      `Pemain standby tidak mencukupi untuk format ${formatCategoryLabel(category)}.`,
    );
  }

  return {
    teamA: split.teamA,
    teamB: split.teamB,
    resolvedCategory: split.resolvedCategory,
  };
}
