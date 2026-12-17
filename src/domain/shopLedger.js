export const DEFAULT_CATALOG = [
  {
    id: 'hat_dino_cap',
    name: 'Dino Cap',
    slot: 'hat',
    tier: 1,
    price: 120,
    anchor: { x: 0.5, y: 0.16, scale: 0.55 },
  },
  {
    id: 'glasses_star_round',
    name: 'Star Round Glasses',
    slot: 'glasses',
    tier: 1,
    price: 100,
    anchor: { x: 0.5, y: 0.36, scale: 0.44 },
  },
  {
    id: 'bg_treehouse_day',
    name: 'Sunlit Treehouse',
    slot: 'background',
    tier: 2,
    price: 240,
    anchor: null,
  },
  {
    id: 'outfit_explorer_vest',
    name: 'Explorer Vest',
    slot: 'outfit',
    tier: 3,
    price: 380,
    anchor: null,
  },
  {
    id: 'bundle_space_cadet',
    name: 'Space Cadet Bundle',
    slot: 'bundle',
    tier: 4,
    price: 680,
    anchor: null,
  },
];

export function createShopLedger({
  initialCoins = 0,
  ownedIds = [],
  equipped = { outfitId: null, hatId: null, glassesId: null, bgId: null },
  catalog = DEFAULT_CATALOG,
} = {}) {
  let balance = Math.max(0, initialCoins);
  const owned = new Set(ownedIds);
  let currentEquipped = { ...equipped };
  const catalogById = new Map(catalog.map((item) => [item.id, item]));

  return {
    getBalance: () => balance,
    getOwnedIds: () => Array.from(owned),
    getEquipped: () => ({ ...currentEquipped }),

    credit(amount) {
      if (typeof amount !== 'number' || amount < 0 || !Number.isFinite(amount)) {
        throw new Error('INVALID_CREDIT_AMOUNT');
      }
      balance += Math.floor(amount);
      return balance;
    },

    purchase(itemId) {
      const item = catalogById.get(itemId);
      if (!item) return { ok: false, reason: 'ITEM_NOT_FOUND', balance };
      if (owned.has(itemId)) return { ok: false, reason: 'ALREADY_OWNED', balance };
      if (balance < item.price) return { ok: false, reason: 'INSUFFICIENT_COINS', balance };

      // Atomic deduction + grant
      balance -= item.price;
      owned.add(itemId);
      return { ok: true, item, balance };
    },

    /**
     * Optimistic equip with rollback helper (engineering-quality-gate).
     */
    async equipOptimistic(slotKey, itemId, persistFn = async () => true) {
      if (itemId !== null && !owned.has(itemId)) {
        return { ok: false, reason: 'NOT_OWNED', equipped: { ...currentEquipped } };
      }
      const snapshot = { ...currentEquipped };
      currentEquipped = { ...currentEquipped, [slotKey]: itemId };

      try {
        const persisted = await persistFn(currentEquipped);
        if (!persisted) throw new Error('PERSIST_REJECTED');
        return { ok: true, equipped: { ...currentEquipped } };
      } catch (err) {
        currentEquipped = snapshot;
        return {
          ok: false,
          reason: 'PERSIST_FAILED_ROLLED_BACK',
          error: err.message,
          equipped: { ...currentEquipped },
        };
      }
    },
  };
}
