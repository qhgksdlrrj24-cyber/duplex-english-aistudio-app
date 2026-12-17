export const TIER_SPECS = {
  K1: {
    tier: 'K1',
    label: 'Explorer (Pre-A1 / Pre-SR~1.9)',
    targetWpm: 100,
    maxSentences: 2,
    maxWordsPerTurn: 12,
    vocabBand: 'Dolch ~220 + Cambridge Starters ~500',
    correctionMode: 'implicit_recast_only',
  },
  K2: {
    tier: 'K2',
    label: 'Builder (A1 / SR 2.0~3.9)',
    targetWpm: 112,
    maxSentences: 2,
    maxWordsPerTurn: 20,
    vocabBand: 'Fry 1~500 + Cambridge Movers ~900',
    correctionMode: 'recast_plus_soft_delayed',
  },
  K3: {
    tier: 'K3',
    label: 'Storyteller (A2 / SR 4.0~5.9)',
    targetWpm: 128,
    maxSentences: 3,
    maxWordsPerTurn: 35,
    vocabBand: 'Fry 1~1000 + Cambridge Flyers ~1400',
    correctionMode: 'light_prompt_plus_3_review',
  },
  K4: {
    tier: 'K4',
    label: 'Debater (B1+ / SR 6.0~7.0+)',
    targetWpm: 142,
    maxSentences: 3,
    maxWordsPerTurn: 45,
    vocabBand: 'NGSL 2000~2800 + Academic Core',
    correctionMode: 'self_repair_prompt_plus_3_review',
  },
  A1_A2: {
    tier: 'A1_A2',
    label: 'Adult Functional (CEFR A2~B1)',
    targetWpm: 138,
    maxSentences: 3,
    maxWordsPerTurn: 45,
    vocabBand: 'NGSL 2800 Everyday Core',
    correctionMode: 'recast_plus_3_review',
  },
  A3_A4: {
    tier: 'A3_A4',
    label: 'Adult Professional (CEFR B2~C1)',
    targetWpm: 160,
    maxSentences: 3,
    maxWordsPerTurn: 60,
    vocabBand: 'NGSL + Business/Academic 5000+',
    correctionMode: 'metalinguistic_plus_3_upgrade',
  },
};

const KID_ORDER = ['K1', 'K2', 'K3', 'K4'];
const ADULT_ORDER = ['A1_A2', 'A3_A4'];

function srPriorIndex(srScore) {
  if (typeof srScore !== 'number' || Number.isNaN(srScore) || srScore < 2.0) return 0; // K1
  if (srScore < 4.0) return 1; // K2
  if (srScore < 6.0) return 2; // K3
  return 3; // K4
}

function calibrationKidIndex(calibration) {
  const { mluWords = 0, pauseRatio = 0, hasConnectors = false } = calibration;
  let idx = 0;
  if (mluWords >= 11 && hasConnectors) idx = 3;
  else if (mluWords >= 7 && hasConnectors) idx = 2;
  else if (mluWords >= 4) idx = 1;
  else idx = 0;

  if (pauseRatio > 0.4) {
    idx = Math.max(0, idx - 1);
  }
  return idx;
}

export function resolveSpeakingTier(input) {
  const { ageBand, srScore, cefrSelfSelect, calibration } = input || {};

  if (ageBand === 'adult') {
    let tier = cefrSelfSelect === 'B2' || cefrSelfSelect === 'C1' ? 'A3_A4' : 'A1_A2';
    let clampedFromPrior = false;

    if (calibration) {
      if (tier === 'A3_A4' && (calibration.mluWords < 8 || calibration.pauseRatio > 0.4)) {
        tier = 'A1_A2';
        clampedFromPrior = true;
      } else if (
        tier === 'A1_A2' &&
        calibration.mluWords >= 15 &&
        calibration.hasConnectors &&
        calibration.pauseRatio < 0.2
      ) {
        tier = 'A3_A4';
        clampedFromPrior = true;
      }
    }

    return {
      ...TIER_SPECS[tier],
      clampedFromPrior,
    };
  }

  const priorIdx = srPriorIndex(srScore);
  let finalIdx = priorIdx;
  let clampedFromPrior = false;

  if (calibration) {
    const calIdx = calibrationKidIndex(calibration);
    const delta = Math.max(-2, Math.min(2, calIdx - priorIdx));
    finalIdx = Math.max(0, Math.min(KID_ORDER.length - 1, priorIdx + delta));
    clampedFromPrior = finalIdx !== priorIdx;
  }

  const tier = KID_ORDER[finalIdx];
  return {
    ...TIER_SPECS[tier],
    clampedFromPrior,
  };
}

export function adaptDifficultyMidSession({
  currentTier,
  consecutiveFallbacks = 0,
  consecutiveAboveTargetTurns = 0,
}) {
  const ladder = KID_ORDER.includes(currentTier) ? KID_ORDER : ADULT_ORDER;
  const idx = ladder.indexOf(currentTier);
  if (idx === -1) {
    throw new Error(`UNKNOWN_TIER: ${currentTier}`);
  }

  let nextIdx = idx;
  if (consecutiveFallbacks >= 3) {
    nextIdx = Math.max(0, idx - 1);
  } else if (consecutiveAboveTargetTurns >= 3) {
    nextIdx = Math.min(ladder.length - 1, idx + 1);
  }

  const nextTier = ladder[nextIdx];
  return {
    ...TIER_SPECS[nextTier],
    changed: nextTier !== currentTier,
  };
}
