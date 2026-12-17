/**
 * 3-State Viseme Lip-Sync & Expressive Character Motion Controller
 * - Visemes: 'closed' | 'mid_o' | 'wide_a'
 * - Motions: 'idle' | 'talking' | 'listening_nod' | 'thinking_tilt' | 'jump_cheer'
 * - Anti-flicker hysteresis (minHoldMs = 75ms) + prefers-reduced-motion compliance
 */

export const VISEME_THRESHOLDS = {
  MID_O: 0.08,
  WIDE_A: 0.28,
  MIN_HOLD_MS: 75,
};

export function mapRmsToViseme(rms) {
  if (typeof rms !== 'number' || Number.isNaN(rms) || rms < VISEME_THRESHOLDS.MID_O) {
    return 'closed';
  }
  if (rms < VISEME_THRESHOLDS.WIDE_A) {
    return 'mid_o';
  }
  return 'wide_a';
}

export function createCharacterMotionController({ reducedMotion = false, nowFn = () => Date.now() } = {}) {
  const state = {
    viseme: 'closed',
    motion: 'idle',
    lastVisemeChangeAt: 0,
    celebrationUntil: 0,
    reducedMotion,
  };

  return {
    getState() {
      return { ...state };
    },

    updateAudioRms(rms) {
      const now = nowFn();
      if (now < state.celebrationUntil) {
        return this.getState();
      }
      const target = mapRmsToViseme(rms);
      if (target !== state.viseme && now - state.lastVisemeChangeAt >= VISEME_THRESHOLDS.MIN_HOLD_MS) {
        state.viseme = target;
        state.lastVisemeChangeAt = now;
      }
      state.motion = state.viseme === 'closed' ? 'idle' : (state.reducedMotion ? 'idle' : 'talking');
      return this.getState();
    },

    setListeningNod(active) {
      const now = nowFn();
      if (now < state.celebrationUntil) return this.getState();
      state.viseme = 'closed';
      state.motion = active && !state.reducedMotion ? 'listening_nod' : 'idle';
      return this.getState();
    },

    setThinkingTilt(active) {
      const now = nowFn();
      if (now < state.celebrationUntil) return this.getState();
      state.viseme = 'closed';
      state.motion = active && !state.reducedMotion ? 'thinking_tilt' : 'idle';
      return this.getState();
    },

    triggerPraiseJump({ durationMs = 1200 } = {}) {
      const now = nowFn();
      state.viseme = 'wide_a';
      state.motion = state.reducedMotion ? 'idle' : 'jump_cheer';
      state.celebrationUntil = now + durationMs;
      return this.getState();
    },

    tick() {
      const now = nowFn();
      if (state.celebrationUntil > 0 && now >= state.celebrationUntil) {
        state.celebrationUntil = 0;
        state.viseme = 'closed';
        state.motion = 'idle';
      }
      return this.getState();
    },
  };
}
