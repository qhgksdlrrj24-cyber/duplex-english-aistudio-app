/**
 * Client-side Rowe Wait-Time & Pause UI Policy + Official gemini-live-duplex-1
 * Verbatim System-Instruction Steering Knobs.
 *
 * Per official /docs/live-api/duplex:
 * - Server-side custom VAD knobs are NOT supported on gemini-live-duplex-1.
 * - Backchanneling & interruption are steered via exact verbatim prompt blocks.
 * - Client-side UI Wait-Time timers drive the breathing orb and Hint/Done controls.
 */

const VAD_POLICIES = {
  K1: {
    eotSilenceMs: 3200,
    waitTime1Ms: 5500,
    incompleteClauseBonusMs: 1500,
    allowMidTurnBargeIn: false,
    backchannelLevel: 'LOW',
    interruptionLevel: 'LOW',
  },
  K2: {
    eotSilenceMs: 3000,
    waitTime1Ms: 5000,
    incompleteClauseBonusMs: 1500,
    allowMidTurnBargeIn: false,
    backchannelLevel: 'HIGH',
    interruptionLevel: 'LOW',
  },
  K3: {
    eotSilenceMs: 2300,
    waitTime1Ms: 4500,
    incompleteClauseBonusMs: 1000,
    allowMidTurnBargeIn: false,
    backchannelLevel: 'HIGH',
    interruptionLevel: 'LOW',
  },
  K4: {
    eotSilenceMs: 2000,
    waitTime1Ms: 4500,
    incompleteClauseBonusMs: 1000,
    allowMidTurnBargeIn: false,
    backchannelLevel: 'HIGH',
    interruptionLevel: 'LOW',
  },
  A1_A2: {
    eotSilenceMs: 1800,
    waitTime1Ms: 3500,
    incompleteClauseBonusMs: 800,
    allowMidTurnBargeIn: true,
    backchannelLevel: 'HIGH',
    interruptionLevel: 'LOW',
  },
  A3_A4: {
    eotSilenceMs: 1200,
    waitTime1Ms: 3000,
    incompleteClauseBonusMs: 800,
    allowMidTurnBargeIn: true,
    backchannelLevel: 'HIGH',
    interruptionLevel: 'HIGH',
  },
};

const INCOMPLETE_TRAILING_REGEX =
  /\b(and|but|so|because|then|the|a|an|my|your|to|in|on|with|uh|um|er|like)\s*\.{0,3}$/i;

export const DUPLEX_VERBATIM_KNOBS = {
  BACKCHANNEL_LOW:
    'Model backchannel frequency: LOW.\n' +
    '- Do not emit mid-turn backchannels (e.g., "mm-hmm", "yeah", "right") while the user is speaking; remain completely silent until the user finishes their turn (unless explicitly asked to echo or confirm).',
  BACKCHANNEL_HIGH:
    'Model backchannel frequency: HIGH.\n' +
    '- Emit brief, warm listening cues (e.g., "mm-hmm", "yeah", "ooh") naturally while the user speaks without cutting them off.',
  INTERRUPTION_LOW:
    'Model interruption frequency: LOW.\n' +
    '- Do not interrupt the user mid-turn or jump in during thinking stalls—even if they pause to search for a word; wait patiently until they clearly finish.',
  INTERRUPTION_HIGH:
    'Model interruption frequency: HIGH.\n' +
    '- Feel free to chime in briefly mid-turn for natural collaborative sparring or quick course corrections.',
};

export function getVadPolicy(tier) {
  const policy = VAD_POLICIES[tier];
  if (!policy) {
    throw new Error(`UNKNOWN_TIER_FOR_VAD: ${tier}`);
  }
  return { ...policy };
}

export function isIncompleteTrailingUtterance(transcript) {
  if (!transcript || typeof transcript !== 'string') return false;
  return INCOMPLETE_TRAILING_REGEX.test(transcript.trim());
}

export function computeEffectiveEotMs(tier, currentTranscript = '') {
  const policy = getVadPolicy(tier);
  if (isIncompleteTrailingUtterance(currentTranscript)) {
    return policy.eotSilenceMs + policy.incompleteClauseBonusMs;
  }
  return policy.eotSilenceMs;
}

export function getDuplexSteeringBlock(tier) {
  const policy = getVadPolicy(tier);
  const bcBlock =
    policy.backchannelLevel === 'LOW'
      ? DUPLEX_VERBATIM_KNOBS.BACKCHANNEL_LOW
      : DUPLEX_VERBATIM_KNOBS.BACKCHANNEL_HIGH;
  const intBlock =
    policy.interruptionLevel === 'LOW'
      ? DUPLEX_VERBATIM_KNOBS.INTERRUPTION_LOW
      : DUPLEX_VERBATIM_KNOBS.INTERRUPTION_HIGH;

  // Per official docs: place BC first, then \n\n, then INT.
  return `${bcBlock}\n\n${intBlock}`;
}
