/**
 * Level-by-Level Speaking Speed, Banned-Grammar Filter, and Stage 3 Slow Chunked Shadowing Engine
 * Grounded in deep EFL pedagogy research (K1 Pre-SR ~ Adult B2-C1).
 */

export const PEDAGOGY_PROFILES = {
  K1: {
    tier: 'K1',
    wpmRange: [75, 90],
    ttsRate: 0.68,
    maxWordsPerTurn: 10,
    shadowSpeed: 0.75,
    chunkSizeWords: 2,
    chunkPauseMs: 700,
    zeroShameMode: true,
    bannedPatterns: [/\bpiece of cake\b/i, /\bfigure out\b/i, /\bhang out\b/i, /\bwould have\b/i],
  },
  K2: {
    tier: 'K2',
    wpmRange: [90, 110],
    ttsRate: 0.78,
    maxWordsPerTurn: 16,
    shadowSpeed: 0.75,
    chunkSizeWords: 3,
    chunkPauseMs: 650,
    zeroShameMode: true,
    bannedPatterns: [/\bpiece of cake\b/i, /\bunder the weather\b/i, /\bwould have\b/i],
  },
  K3: {
    tier: 'K3',
    wpmRange: [110, 130],
    ttsRate: 0.88,
    maxWordsPerTurn: 26,
    shadowSpeed: 0.8,
    chunkSizeWords: 4,
    chunkPauseMs: 500,
    zeroShameMode: false,
    bannedPatterns: [/\bburn the midnight oil\b/i, /\bthrow under the bus\b/i],
  },
  K4: {
    tier: 'K4',
    wpmRange: [130, 150],
    ttsRate: 0.95,
    maxWordsPerTurn: 35,
    shadowSpeed: 0.82,
    chunkSizeWords: 4,
    chunkPauseMs: 450,
    zeroShameMode: false,
    bannedPatterns: [/\bthrow under the bus\b/i],
  },
  A1_A2: {
    tier: 'A1_A2',
    wpmRange: [125, 145],
    ttsRate: 0.92,
    maxWordsPerTurn: 35,
    shadowSpeed: 0.85,
    chunkSizeWords: 4,
    chunkPauseMs: 400,
    zeroShameMode: false,
    bannedPatterns: [/\bmove the needle\b/i, /\bthrow under the bus\b/i],
  },
  A3_A4: {
    tier: 'A3_A4',
    wpmRange: [155, 180],
    ttsRate: 1.04,
    maxWordsPerTurn: 60,
    shadowSpeed: 0.85,
    chunkSizeWords: 5,
    chunkPauseMs: 350,
    zeroShameMode: false,
    bannedPatterns: [],
  },
};

const SHAME_WORD_REGEX = /\b(wrong|mistake|error|incorrect|bad grammar)\b/i;

export function getPedagogyProfile(tier) {
  const profile = PEDAGOGY_PROFILES[tier];
  if (!profile) throw new Error(`UNKNOWN_PEDAGOGY_TIER: ${tier}`);
  return { ...profile };
}

export function validateTutorUtterance(tier, text) {
  const profile = getPedagogyProfile(tier);
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const violations = [];

  if (words.length > profile.maxWordsPerTurn) {
    violations.push(`WORD_CAP_EXCEEDED:${words.length}>${profile.maxWordsPerTurn}`);
  }
  for (const regex of profile.bannedPatterns) {
    if (regex.test(text)) {
      violations.push(`BANNED_EXPRESSION:${regex.source}`);
    }
  }
  if (profile.zeroShameMode && SHAME_WORD_REGEX.test(text)) {
    violations.push('ZERO_SHAME_VIOLATION');
  }

  return {
    ok: violations.length === 0,
    wordCount: words.length,
    violations,
  };
}

export function chunkSentenceForSlowShadowing(sentence, chunkSizeWords = 3) {
  const words = (sentence || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSizeWords) {
    chunks.push(words.slice(i, i + chunkSizeWords).join(' '));
  }
  return chunks;
}

export function buildSlowShadowingPlan(tier, sentences = []) {
  const profile = getPedagogyProfile(tier);
  if (!Array.isArray(sentences) || sentences.length === 0) {
    throw new Error('SHADOWING_REQUIRES_SENTENCES');
  }

  const selected = sentences.slice(0, 3);
  return {
    tier: profile.tier,
    shadowSpeed: profile.shadowSpeed,
    chunkPauseMs: profile.chunkPauseMs,
    includeNaturalReplay: tier === 'A1_A2' || tier === 'A3_A4',
    framingTitle: profile.zeroShameMode ? '3 Magic Echo Sentences' : '3 Power Upgrades',
    items: selected.map((item) => ({
      original: item.original,
      corrected: item.corrected,
      reason: item.reason,
      chunks: chunkSentenceForSlowShadowing(item.corrected, profile.chunkSizeWords),
    })),
  };
}
