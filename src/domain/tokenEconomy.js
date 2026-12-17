const BASE_COMPLETION_COINS = 50;
const PER_STAGE_COINS = 10;
const MAX_STAGES = 3;
const MAX_INFORMATIONAL_BONUS = 20;
const WEEKLY_RHYTHM_GOAL = 3;
const WEEKLY_RHYTHM_BONUS = 50;

export function calculateSessionReward({
  completedBase = false,
  stagesCompleted = 0,
  informationalBonus = 0,
  weeklySessionsAfterThis = 0,
}) {
  const baseCoins = completedBase ? BASE_COMPLETION_COINS : 0;
  const clampedStages = Math.max(0, Math.min(MAX_STAGES, stagesCompleted));
  const stageCoins = clampedStages * PER_STAGE_COINS;
  const bonusCoins = Math.max(0, Math.min(MAX_INFORMATIONAL_BONUS, informationalBonus));

  const sessionCoins = baseCoins + stageCoins + bonusCoins;
  const weeklyBonusCoins =
    weeklySessionsAfterThis > 0 && weeklySessionsAfterThis % WEEKLY_RHYTHM_GOAL === 0
      ? WEEKLY_RHYTHM_BONUS
      : 0;

  return {
    baseCoins,
    stageCoins,
    bonusCoins,
    sessionCoins,
    weeklyBonusCoins,
    totalAwarded: sessionCoins + weeklyBonusCoins,
  };
}
