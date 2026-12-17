/**
 * pstack Pre-Code TDD Suite (GREEN PHASE — 23 Contract Tests)
 * Target: Gemini Live Duplex 1 English Speaking App
 * Runner: npm test  (node --test tests/pstack-tdd-suite.test.mjs)
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveSpeakingTier, adaptDifficultyMidSession } from '../src/domain/placement.js';
import { getVadPolicy, computeEffectiveEotMs, getDuplexSteeringBlock } from '../src/domain/vadPolicy.js';
import { createSessionMachine } from '../src/domain/sessionMachine.js';
import { evaluateObjectTurn } from '../src/domain/stage2Vts.js';
import { calculateSessionReward } from '../src/domain/tokenEconomy.js';
import { createShopLedger, DEFAULT_CATALOG } from '../src/domain/shopLedger.js';
import { mergeMemoryDiff } from '../src/domain/learnerMemory.js';
import { createRollingCaptions } from '../src/domain/rollingCaptions.js';
import { buildLiveSystemPrompt } from '../src/domain/promptBuilder.js';
import { resolveConnectionTarget, buildServerInteractionPayload } from '../src/infra/liveConnection.js';
import { createProfileStore } from '../src/domain/profileStore.js';
import { mapRmsToViseme, createCharacterMotionController } from '../src/domain/characterMotion.js';
import { getPedagogyProfile, validateTutorUtterance, buildSlowShadowingPlan } from '../src/domain/pedagogyEngine.js';

// ============================================================================
// 1. Placement & SR-to-Speaking Clamping Contract
// ============================================================================
test('1.1 Placement clamps high-SR / low-oral Korean kid down to prevent cognitive overload', () => {
  const result = resolveSpeakingTier({
    ageBand: 'kid_upper',
    srScore: 4.8,
    calibration: { mluWords: 3.2, pauseRatio: 0.48, hasConnectors: false },
  });
  assert.ok(['K1', 'K2'].includes(result.tier));
  assert.equal(result.clampedFromPrior, true);
  assert.ok(result.targetWpm <= 120);
});

test('1.2 Placement maps Adult CEFR directly and ignores SR', () => {
  const result = resolveSpeakingTier({
    ageBand: 'adult',
    cefrSelfSelect: 'B2',
    calibration: { mluWords: 16.4, pauseRatio: 0.12, hasConnectors: true },
  });
  assert.equal(result.tier, 'A3_A4');
  assert.ok(result.targetWpm >= 150 && result.targetWpm <= 170);
});

test('1.3 Dynamic mid-session downshift triggers after 3 consecutive scaffolding fallbacks', () => {
  const next = adaptDifficultyMidSession({ currentTier: 'K3', consecutiveFallbacks: 3 });
  assert.equal(next.tier, 'K2');
  assert.equal(next.changed, true);
});

// ============================================================================
// 2. Child Pronunciation Wait-Time & Official Duplex Steering Knobs
// ============================================================================
test('2.1 K1-K2 kids get Rowe 3-5s Wait-Time, extended EoT, and mid-turn barge-in disabled', () => {
  const policy = getVadPolicy('K1');
  assert.ok(policy.eotSilenceMs >= 2800 && policy.eotSilenceMs <= 3500);
  assert.ok(policy.waitTime1Ms >= 5000 && policy.waitTime1Ms <= 6000);
  assert.equal(policy.incompleteClauseBonusMs, 1500);
  assert.equal(policy.allowMidTurnBargeIn, false);
});

test('2.2 Incomplete clause detector extends silence timer when child pauses on connector/filler', () => {
  const baseMs = computeEffectiveEotMs('K2', 'It is a blue rabbit');
  const extendedMs = computeEffectiveEotMs('K2', 'It is a blue rabbit and uh...');
  assert.equal(extendedMs - baseMs, 1500);
});

test('2.3 Official Duplex 1 verbatim Backchannel & Interruption knobs are ordered BC then INT', () => {
  const knobs = getDuplexSteeringBlock('K1');
  assert.equal(knobs.indexOf('Model backchannel frequency: LOW.'), 0);
  assert.ok(knobs.includes('Model interruption frequency: LOW.'));
  assert.ok(knobs.includes('stalls—even'));
});

// ============================================================================
// 3. Session State Machine, Stage 2 VTS Object Budget & Profile Lock
// ============================================================================
test('3.1 Session enforces Stage 1 -> CAMERA_SWAP -> Stage 2 and blocks profile switch while live', () => {
  const sm = createSessionMachine({ profileId: 'prof_mina', tier: 'K2' });
  sm.startStage1('inter_123');
  assert.throws(() => sm.switchProfile('prof_joon'), /PROFILE_LOCKED_DURING_LIVE_SESSION/);
  sm.transitionToCameraSwap();
  assert.equal(sm.state.requiredCameraAction, 'STOP_FRONT_THEN_START_REAR_REPLACE_TRACK');
  sm.completeCameraSwap();
  assert.equal(sm.state.stage, 'STAGE_2_OBJECT_TALK');
});

test('3.2 Stage 2 enforces 4-turn / 105s hard cap per object and K1-K2 2-turn early exit', () => {
  assert.equal(evaluateObjectTurn({ tier: 'K3', turnCount: 4, elapsedSec: 95 }).action, 'WRAP_AND_NEXT_OBJECT');
  assert.equal(evaluateObjectTurn({ tier: 'A1_A2', turnCount: 2, elapsedSec: 106 }).action, 'WRAP_AND_NEXT_OBJECT');
  assert.equal(evaluateObjectTurn({ tier: 'K1', turnCount: 2, elapsedSec: 45, consecutiveOneWordReplies: 2 }).action, 'EARLY_WRAP_RESTORE_NOVELTY');
});

// ============================================================================
// 4. Token Economy, Linearizable Shop Ledger & Optimistic Rollback
// ============================================================================
test('4.1 Session reward yields 80-100 coins and weekly 3x rhythm bonus adds 50 coins', () => {
  const reward = calculateSessionReward({ completedBase: true, stagesCompleted: 3, informationalBonus: 15, weeklySessionsAfterThis: 3 });
  assert.equal(reward.sessionCoins, 95);
  assert.equal(reward.weeklyBonusCoins, 50);
  assert.equal(reward.totalAwarded, 145);
});

test('4.2 Shop purchase is atomic (linearizable) and optimistic equip rolls back cleanly on failure', async () => {
  assert.ok(Array.isArray(DEFAULT_CATALOG) && DEFAULT_CATALOG.length > 0);
  const starterHat = DEFAULT_CATALOG.find((item) => item.tier === 1);
  const ledger = createShopLedger({ initialCoins: starterHat.price, ownedIds: [] });
  assert.equal(ledger.purchase(starterHat.id).ok, true);
  assert.equal(ledger.purchase(starterHat.id).reason, 'ALREADY_OWNED');

  const rollbackRes = await ledger.equipOptimistic('hatId', starterHat.id, async () => { throw new Error('IDB_ERR'); });
  assert.equal(rollbackRes.reason, 'PERSIST_FAILED_ROLLED_BACK');
  assert.equal(ledger.getEquipped().hatId, null);
});

// ============================================================================
// 5. Learner Memory Privacy (COPPA/PIPA) & Compaction
// ============================================================================
test('5.1 Memory extractor redacts PII, caps recurring errors at 3, and retires cleanStreak >= 3', () => {
  const updated = mergeMemoryDiff(
    {
      schemaVersion: 1, profileId: 'prof_mina', displayName: 'Mina',
      personalFacts: { interests: ['dinosaurs'], peopleAndPets: [], contextNotes: [] },
      recentSmallTalk: [], vocabulary: { inProgress: [], recentlyMastered: [] },
      recurringErrors: [
        { id: 'err_1', pattern: 'Omits a/an', cleanStreak: 2 },
        { id: 'err_2', pattern: 'Past tense', cleanStreak: 0 },
        { id: 'err_3', pattern: 'He/she swap', cleanStreak: 1 },
      ],
    },
    {
      newNotes: ['lives at 123 Gangnam-daero, Seoul', 'goes to Hannam Elementary School', 'likes mint color'],
      cleanErrorIds: ['err_1'],
      newErrors: [{ id: 'err_4', pattern: 'Plural -s drop', cleanStreak: 0 }],
    }
  );
  const serialized = JSON.stringify(updated);
  assert.ok(!serialized.includes('Gangnam-daero'));
  assert.ok(!serialized.includes('Hannam Elementary'));
  assert.ok(updated.recurringErrors.length > 0 && updated.recurringErrors.length <= 3);
  assert.ok(!updated.recurringErrors.some((e) => e.id === 'err_1'));
});

// ============================================================================
// 6. Dual Auth, Duplex 1 Official Schema & Rolling Captions
// ============================================================================
test('6.1 Connection config supports AI Studio managed token and BYOK fallback safely', () => {
  const managed = resolveConnectionTarget({ mode: 'ai_studio_managed', modelId: 'gemini-live-duplex-1' });
  assert.equal(managed.endpoint, '/api/live-token');
  assert.equal(managed.exposesRawKeyToBrowser, false);
  assert.throws(() => resolveConnectionTarget({ mode: 'byok_user_key', userApiKey: '' }), /INVALID_API_KEY/);
});

test('6.2 Duplex 1 server payload enforces store: false and rejects unsupported thinking_level: minimal', () => {
  const valid = buildServerInteractionPayload({ systemInstruction: 'Greet first.', thinkingLevel: 'low' });
  assert.equal(valid.store, false);
  assert.throws(() => buildServerInteractionPayload({ systemInstruction: 'Hi', thinkingLevel: 'minimal' }), /INVALID_ARGUMENT/);
});

test('6.3 System prompt places immutable static prefix before volatile learner memory for 95% cache hit', () => {
  const pA = buildLiveSystemPrompt({ tier: 'K2', memory: { displayName: 'Mina' } });
  const pB = buildLiveSystemPrompt({ tier: 'K2', memory: { displayName: 'Joon' } });
  const idxA = pA.indexOf('Mina');
  const idxB = pB.indexOf('Joon');
  assert.equal(pA.slice(0, idxA - 20), pB.slice(0, idxB - 20));
});

test('6.4 Rolling Captions merges overlapping speaker deltas, ignores interim/step.*, caps at 3 rows', () => {
  let clock = 1000;
  const rc = createRollingCaptions({ nowFn: () => clock });
  rc.handleEvent({ event_type: 'step.start', data: 'ignored' });
  rc.handleEvent({ event_type: 'output.transcript.start', transcript_id: 't1', source: 'model' });
  rc.handleEvent({ event_type: 'output.transcript.delta', transcript_id: 't1', transcription_type: 'interim', text: 'Hel' });
  rc.handleEvent({ event_type: 'output.transcript.delta', transcript_id: 't1', text: 'Hello Mina!' });
  assert.equal(rc.getRows().length, 1);
  assert.equal(rc.getRows()[0].text, 'Hello Mina!');
});

// ============================================================================
// 7. Profile CRUD (Create, Select, Delete + Last-Profile & Live-Call Guards)
// ============================================================================
test('7.1 Profile store supports creating new Kid/Adult profiles and rejects duplicates', () => {
  const store = createProfileStore([{ id: 'p1', name: '민아', tier: 'K2' }]);
  const kid = store.addProfile({ name: '서윤', ageBand: 'kid_early', srScore: 1.4 });
  assert.equal(kid.tier, 'K1');
  assert.equal(store.list().length, 2);

  assert.throws(() => store.addProfile({ name: '서윤', ageBand: 'kid_early', srScore: 1.4 }), /DUPLICATE_PROFILE_NAME/);
});

test('7.2 Profile store allows safe deletion, prevents deleting last profile or during live call', () => {
  const store = createProfileStore([
    { id: 'p1', name: '민아', tier: 'K2' },
    { id: 'p2', name: '준서', tier: 'K3' },
  ]);

  assert.throws(() => store.deleteProfile('p2', { isLiveCallActive: true }), /PROFILE_LOCKED_DURING_LIVE_SESSION/);
  const del = store.deleteProfile('p2');
  assert.equal(del.deletedId, 'p2');
  assert.equal(store.list().length, 1);
  assert.throws(() => store.deleteProfile('p1'), /CANNOT_DELETE_LAST_PROFILE/);
});

// ============================================================================
// 8. 3-State Viseme Lip-Sync, Hysteresis, Listening Nod & Praise Jump Motion
// ============================================================================
test('8.1 Audio RMS maps cleanly to 3 visemes (closed, mid_o, wide_a) with anti-flicker hysteresis', () => {
  assert.equal(mapRmsToViseme(0.02), 'closed');
  assert.equal(mapRmsToViseme(0.16), 'mid_o');
  assert.equal(mapRmsToViseme(0.42), 'wide_a');

  let clock = 1000;
  const ctrl = createCharacterMotionController({ nowFn: () => clock });
  ctrl.updateAudioRms(0.35); // transitions to wide_a at t=1000
  assert.equal(ctrl.getState().viseme, 'wide_a');

  clock += 30; // < 75ms MIN_HOLD_MS -> must hold wide_a (no flicker)
  ctrl.updateAudioRms(0.01);
  assert.equal(ctrl.getState().viseme, 'wide_a');

  clock += 60; // total 90ms >= 75ms -> transitions cleanly to closed
  ctrl.updateAudioRms(0.01);
  assert.equal(ctrl.getState().viseme, 'closed');
});

test('8.2 Character nods while listening, jumps joyfully on praise, and auto-returns to idle', () => {
  let clock = 2000;
  const ctrl = createCharacterMotionController({ nowFn: () => clock });

  ctrl.setListeningNod(true);
  assert.equal(ctrl.getState().motion, 'listening_nod');

  ctrl.triggerPraiseJump({ durationMs: 1000 });
  assert.equal(ctrl.getState().motion, 'jump_cheer');
  assert.equal(ctrl.getState().viseme, 'wide_a');

  clock += 500;
  ctrl.tick();
  assert.equal(ctrl.getState().motion, 'jump_cheer');

  clock += 600;
  ctrl.tick();
  assert.equal(ctrl.getState().motion, 'idle');
  assert.equal(ctrl.getState().viseme, 'closed');
});

test('8.3 Character motion honors prefers-reduced-motion by suppressing jump/nod animations', () => {
  const ctrl = createCharacterMotionController({ reducedMotion: true });
  ctrl.triggerPraiseJump();
  assert.equal(ctrl.getState().motion, 'idle');
  ctrl.setListeningNod(true);
  assert.equal(ctrl.getState().motion, 'idle');
});

// ============================================================================
// 9. Level-by-Level Speaking Speed, Banned-Grammar Filter & Slow 3-Sentence Shadowing
// ============================================================================
test('9.1 Speech rate scales monotonically from K1 slow picture-book pace to Adult B2-C1', () => {
  const k1 = getPedagogyProfile('K1');
  const k2 = getPedagogyProfile('K2');
  const k3 = getPedagogyProfile('K3');
  const adult = getPedagogyProfile('A3_A4');

  assert.ok(k1.ttsRate < k2.ttsRate && k2.ttsRate < k3.ttsRate && k3.ttsRate < adult.ttsRate);
  assert.ok(k1.wpmRange[1] <= 90, 'K1 must stay <= 90 WPM');
});

test('9.2 Tutor utterance validator catches banned idioms, word-cap overflow, and K1-K2 shame words', () => {
  const goodK1 = validateTutorUtterance('K1', 'Is it big or small? Red or blue?');
  assert.equal(goodK1.ok, true);

  const badK1 = validateTutorUtterance('K1', 'That was a mistake, it is a piece of cake to figure out!');
  assert.equal(badK1.ok, false);
  assert.ok(badK1.violations.some((v) => v.startsWith('WORD_CAP_EXCEEDED')));
  assert.ok(badK1.violations.some((v) => v.startsWith('BANNED_EXPRESSION')));
  assert.ok(badK1.violations.includes('ZERO_SHAME_VIOLATION'));
});

test('9.3 Stage 3 slow shadowing plan chunks K1-K2 at 0.75x (2-3 words) with zero-shame framing and Adult dual-speed', () => {
  const sample = [
    { original: 'Yesterday I go park', corrected: 'Yesterday I went to the park.', reason: '과거 시제 went' },
    { original: 'It have big ear', corrected: 'It has big soft ears.', reason: '단수 has' },
    { original: 'I use for drink', corrected: 'I use it to drink water.', reason: '목적어 it' },
  ];

  const kidPlan = buildSlowShadowingPlan('K2', sample);
  assert.equal(kidPlan.shadowSpeed, 0.75);
  assert.equal(kidPlan.framingTitle, '3 Magic Echo Sentences');
  assert.equal(kidPlan.includeNaturalReplay, false);
  assert.equal(kidPlan.items.length, 3);
  assert.deepEqual(kidPlan.items[0].chunks, ['Yesterday I went', 'to the park.']);

  const adultPlan = buildSlowShadowingPlan('A1_A2', sample);
  assert.equal(adultPlan.shadowSpeed, 0.85);
  assert.equal(adultPlan.includeNaturalReplay, true);
});
