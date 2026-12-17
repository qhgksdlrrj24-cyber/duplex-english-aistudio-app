export const STAGE2_QUESTION_BANKS = {
  K1: {
    describe: ['Is that big or small?', 'What color is it? Is it red or blue?'],
    elaborate: ['Is it soft or hard?', 'Does it make a sound?'],
    connect: ['Do you like playing with it?', 'Do you sleep with it?'],
  },
  K2: {
    describe: ['What is this? What color is it?', 'Is it big or small, soft or hard?'],
    elaborate: ['What can you do with it?', 'Show me your favorite part! Why do you like it?'],
    connect: ['Where did you get it?', 'Do you play with it every day or sometimes?'],
  },
  K3: {
    describe: ['Tell me three things you notice about it!', 'What does it feel like when you hold it?'],
    elaborate: ['How does it work, step by step?', 'What makes this one special?'],
    connect: ['Tell me about a fun time you used it.', 'If this could talk, what would it say?'],
  },
  K4: {
    describe: ['How would you describe this to someone who cannot see it?'],
    elaborate: ['Why do you think the designer made it this way?', 'What would you upgrade?'],
    connect: ['What memory or story is connected to this?'],
  },
  A1_A2: {
    describe: ['What is the item you are showing me, and what catches your eye about it?'],
    elaborate: ['How does it fit into your daily routine? What feature do you rely on most?'],
    connect: ['Why did you choose this one? Would you recommend it to a friend?'],
  },
  A3_A4: {
    describe: ['Walk me through this object and the story behind its design or condition.'],
    elaborate: ['What trade-offs does it have between functionality and aesthetics?'],
    connect: ['If this object represented your current work style, what would it say about you?'],
  },
};

export function evaluateObjectTurn({
  tier,
  turnCount,
  elapsedSec,
  consecutiveOneWordReplies = 0,
}) {
  // Hard cap: max 4 learner turns OR 105 seconds per object
  if (turnCount >= 4 || elapsedSec > 105) {
    return {
      action: 'WRAP_AND_NEXT_OBJECT',
      nextVtsStep: 'wrap',
      reason: turnCount >= 4 ? 'MAX_TURNS_REACHED' : 'MAX_SECONDS_REACHED',
    };
  }

  // Early exit for K1-K2 if child gives 2 consecutive 1-word / off-topic answers
  if ((tier === 'K1' || tier === 'K2') && turnCount >= 2 && consecutiveOneWordReplies >= 2) {
    return {
      action: 'EARLY_WRAP_RESTORE_NOVELTY',
      nextVtsStep: 'wrap',
      reason: 'LOW_ENGAGEMENT_EARLY_PIVOT',
    };
  }

  const stepOrder = ['describe', 'elaborate', 'connect', 'wrap'];
  const nextVtsStep = stepOrder[Math.min(turnCount, stepOrder.length - 1)];

  return {
    action: 'CONTINUE_OBJECT',
    nextVtsStep,
    reason: 'IN_PROGRESS',
  };
}
