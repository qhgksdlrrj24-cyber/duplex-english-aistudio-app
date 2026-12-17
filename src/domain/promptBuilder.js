import { TIER_SPECS } from './placement.js';
import { getDuplexSteeringBlock } from './vadPolicy.js';

/**
 * Immutable top prefix shared across all users/sessions to maximize
 * gemini-live-duplex-1 95% implicit context caching.
 */
const IMMUTABLE_TUTOR_PREFIX = [
  'You are a warm, playful English speaking partner on a live video call.',
  'Greet the learner first as soon as audio connects, then keep every spoken turn under two short sentences and ask only one question per turn.',
  'Follow the 4-stage speaking routine: Stage 1 warm small talk (3-4 turns), Stage 2 camera object show-and-tell using Describe -> Elaborate -> Connect (2-3 objects, 3-4 turns each), optional Stage 3 roleplay, and Stage 4 delayed 3-sentence review.',
  'Never correct grammar abruptly mid-conversation; use warm natural recasts and silently note up to 3 high-value phrases for Stage 4 review.',
  'Phonetic tolerance for Korean learners: expect L/R swaps, F/P and V/B substitutions, dropped final consonants, and trailing Korean epenthetic vowels. Infer intended meaning from visible camera objects and context.',
].join(' ');

export function buildLiveSystemPrompt({ tier = 'K2', memory = {} } = {}) {
  const spec = TIER_SPECS[tier] || TIER_SPECS.K2;
  const steeringKnobs = getDuplexSteeringBlock(spec.tier);

  const tierBlock = [
    `Active Speaking Tier: ${spec.tier} (${spec.label}).`,
    `Vocabulary band: ${spec.vocabBand}.`,
    `Target speech pace: ~${spec.targetWpm} WPM; cap replies at ${spec.maxSentences} sentences (<= ${spec.maxWordsPerTurn} words).`,
    `Correction mode: ${spec.correctionMode}.`,
  ].join(' ');

  const compactMemory = {
    displayName: memory.displayName || 'Friend',
    interests: (memory.personalFacts?.interests || []).slice(0, 4),
    recentSmallTalk: (memory.recentSmallTalk || []).slice(-2),
    recurringErrors: (memory.recurringErrors || []).slice(0, 3),
    inProgressVocab: (memory.vocabulary?.inProgress || []).slice(-5),
  };

  // Static prefix -> Tier block -> Verbatim Duplex steering knobs -> Volatile memory at tail
  return `${IMMUTABLE_TUTOR_PREFIX}\n\n${tierBlock}\n\n${steeringKnobs}\n\nLearnerContextJSON: ${JSON.stringify(compactMemory)}`;
}
