import { resolveSpeakingTier } from './placement.js';

export function createProfileStore(initialProfiles = []) {
  const profiles = new Map();
  for (const p of initialProfiles) {
    profiles.set(p.id, structuredClone(p));
  }

  let activeProfileId = initialProfiles[0]?.id || null;

  return {
    list() {
      return Array.from(profiles.values()).map((p) => structuredClone(p));
    },

    getActive() {
      return activeProfileId ? structuredClone(profiles.get(activeProfileId)) : null;
    },

    select(profileId, { isLiveCallActive = false } = {}) {
      if (isLiveCallActive) {
        throw new Error('PROFILE_LOCKED_DURING_LIVE_SESSION');
      }
      if (!profiles.has(profileId)) {
        throw new Error(`PROFILE_NOT_FOUND: ${profileId}`);
      }
      activeProfileId = profileId;
      return this.getActive();
    },

    addProfile({ name, ageBand, srScore, cefrSelfSelect, equippedSkin = 'default' }) {
      const trimmed = (name || '').trim();
      if (trimmed.length < 1 || trimmed.length > 20) {
        throw new Error('INVALID_PROFILE_NAME');
      }
      const duplicate = Array.from(profiles.values()).some(
        (p) => p.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        throw new Error('DUPLICATE_PROFILE_NAME');
      }

      const placement = resolveSpeakingTier({ ageBand, srScore, cefrSelfSelect });
      const id = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const created = {
        id,
        name: trimmed,
        ageBand,
        srScore: ageBand === 'adult' ? null : (typeof srScore === 'number' ? srScore : 2.0),
        cefrSelfSelect: ageBand === 'adult' ? (cefrSelfSelect || 'B1') : null,
        tier: placement.tier,
        coins: 100, // Starter welcome coins
        weeklySessions: 0,
        ownedIds: [],
        equippedSkin,
        memory: {
          displayName: trimmed,
          interests: [],
          recentSmallTalk: [],
          recurringErrors: [],
        },
      };

      profiles.set(id, created);
      activeProfileId = id;
      return structuredClone(created);
    },

    deleteProfile(profileId, { isLiveCallActive = false } = {}) {
      if (isLiveCallActive) {
        throw new Error('PROFILE_LOCKED_DURING_LIVE_SESSION');
      }
      if (!profiles.has(profileId)) {
        throw new Error(`PROFILE_NOT_FOUND: ${profileId}`);
      }
      if (profiles.size <= 1) {
        throw new Error('CANNOT_DELETE_LAST_PROFILE');
      }

      profiles.delete(profileId);
      if (activeProfileId === profileId) {
        activeProfileId = profiles.keys().next().value || null;
      }
      return { deletedId: profileId, nextActiveId: activeProfileId };
    },
  };
}
