const LIVE_STAGES = new Set([
  'STAGE_1_SMALLTALK',
  'CAMERA_SWAP',
  'STAGE_2_OBJECT_TALK',
  'STAGE_3_ROLEPLAY',
]);

export function createSessionMachine({ profileId, tier, enableRoleplay = false }) {
  const state = {
    profileId,
    tier,
    enableRoleplay,
    stage: 'CHARACTER_SELECT',
    requiredCameraAction: null,
    reconnectionRequired: false,
    activeInteractionId: null,
    stage1Turns: 0,
    objectsCompleted: 0,
    recordedMistakes: [], // 1 per stage (max 3)
  };

  return {
    get state() {
      return { ...state, recordedMistakes: [...state.recordedMistakes] };
    },

    switchProfile(nextProfileId) {
      if (LIVE_STAGES.has(state.stage)) {
        throw new Error('PROFILE_LOCKED_DURING_LIVE_SESSION');
      }
      state.profileId = nextProfileId;
      state.stage = 'CHARACTER_SELECT';
    },

    startStage1(interactionId = null) {
      state.stage = 'STAGE_1_SMALLTALK';
      state.activeInteractionId = interactionId;
      state.requiredCameraAction = 'START_FRONT_SELFIE_AVATAR';
      state.reconnectionRequired = false;
    },

    recordStageMistake(stageTag, original, improved, reason) {
      if (state.recordedMistakes.length >= 3) return;
      state.recordedMistakes.push({ stageTag, original, improved, reason });
    },

    transitionToCameraSwap() {
      if (state.stage !== 'STAGE_1_SMALLTALK') {
        throw new Error(`INVALID_TRANSITION_FROM_${state.stage}`);
      }
      state.stage = 'CAMERA_SWAP';
      // Mandatory iOS Safari sequence: stop front track before getUserMedia(environment) + replaceTrack
      state.requiredCameraAction = 'STOP_FRONT_THEN_START_REAR_REPLACE_TRACK';
    },

    completeCameraSwap() {
      if (state.stage !== 'CAMERA_SWAP') {
        throw new Error(`INVALID_TRANSITION_FROM_${state.stage}`);
      }
      state.stage = 'STAGE_2_OBJECT_TALK';
      state.requiredCameraAction = null;
    },

    completeStage2() {
      if (state.stage !== 'STAGE_2_OBJECT_TALK') {
        throw new Error(`INVALID_TRANSITION_FROM_${state.stage}`);
      }
      // Per /docs/live-api/duplex: stop/remove video track instead of setVideoEnabled(false)
      state.requiredCameraAction = 'STOP_AND_REMOVE_VIDEO_TRACK';
      state.stage = state.enableRoleplay ? 'STAGE_3_ROLEPLAY' : 'STAGE_4_REVIEW';
    },

    completeStage3() {
      if (state.stage !== 'STAGE_3_ROLEPLAY') {
        throw new Error(`INVALID_TRANSITION_FROM_${state.stage}`);
      }
      state.stage = 'STAGE_4_REVIEW';
    },

    completeReview() {
      if (state.stage !== 'STAGE_4_REVIEW') {
        throw new Error(`INVALID_TRANSITION_FROM_${state.stage}`);
      }
      state.stage = 'REWARD_SUMMARY';
    },

    markRequiresReconnection() {
      if (LIVE_STAGES.has(state.stage)) {
        state.reconnectionRequired = true;
      }
    },

    clearReconnection() {
      state.reconnectionRequired = false;
    },
  };
}
