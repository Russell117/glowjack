export let catalogue = { items: [], loot_tables: {}, rarities: [] };
export const byId = new Map();

export async function loadCatalogue() {
  const r = await fetch("./items/catalogue.json");
  catalogue = await r.json();
  byId.clear();
  for (const it of catalogue.items) byId.set(it.id, it);
  return catalogue;
}

export function iconUrl(it) {
  if (!it) return "";
  return `./items/icons/${it.icon_file || it.icon + "_" + String(it.color || "888").replace("#","") + ".png"}`;
}

export function rollLoot(tableName) {
  const table = catalogue.loot_tables[tableName] || [];
  const total = table.reduce((s, r) => s + (r.w || 1), 0) || 1;
  let n = Math.random() * total;
  for (const row of table) {
    n -= row.w || 1;
    if (n <= 0) return byId.get(row.id);
  }
  return byId.get(table[0]?.id);
}

// Very rare party-hat sprinkle on crate/treasure rolls
export function rollWithUniques(tableName) {
  if (tableName === "crate" && Math.random() < 0.03) return rollLoot("party_drop");
  if (tableName === "treasure" && Math.random() < 0.12) return rollLoot("party_drop");
  return rollLoot(tableName);
}

export function rarityClass(r) { return "rarity-" + (r || "common"); }

export function ownedDefIds(inv) {
  const ids = new Set();
  for (const row of inv || []) {
    const id = row.item?.def_id ?? row.def_id;
    const qty = row.remaining ?? row.item?.qty ?? 1;
    if (id && qty > 0) ids.add(id);
  }
  return ids;
}

/** Highest bonus reached for each set the player has pieces of. */
export function activeSetBonuses(inv) {
  const have = ownedDefIds(inv);
  const out = [];
  for (const set of catalogue.sets || []) {
    const got = set.item_ids.filter((id) => have.has(id));
    const n = got.length;
    const reached = (set.bonuses || []).filter((b) => n >= b.count).sort((a, b) => a.count - b.count);
    const best = reached[reached.length - 1] || null;
    out.push({
      ...set,
      owned: n,
      total: set.item_ids.length,
      complete: n >= set.item_ids.length,
      bonus: best,
      allBonuses: reached,
    });
  }
  return out;
}

export function summedSetStats(inv) {
  const acc = {};
  for (const s of activeSetBonuses(inv)) {
    if (!s.bonus?.stats) continue;
    for (const [k, v] of Object.entries(s.bonus.stats)) acc[k] = (acc[k] || 0) + v;
  }
  return acc;
}

export const WEAR_SLOTS = ["head", "face", "chest", "legs", "back", "hands"];

export function itemDef(row) {
  const id = row?.item?.def_id ?? row?.def_id ?? row?.id;
  return byId.get(id);
}

export function isWearable(def) {
  if (!def) return false;
  return !!(def.slot || (def.tags || []).includes("wearable") || def.category === "costume" || def.category === "apparel");
}

export function isCard(def) { return def?.category === "card" || (def?.tags || []).includes("card"); }
export function isDisk(def) { return def?.id === 999 || def?.id === 698 || (def?.tags || []).includes("disk"); }

/** Merge inventory rows into backpack stacks. Vaulted rows are excluded. */
export function packStacks(inv) {
  const stacks = [];
  const byKey = new Map();
  for (const row of inv || []) {
    if (row.vaulted || (row.remaining ?? row.item?.qty ?? 0) <= 0) continue;
    const def = itemDef(row);
    const unique = row.item?.unique || def?.unique;
    const qty = row.remaining ?? row.item?.qty ?? 1;
    if (unique) {
      stacks.push({ key: "u:" + (row.hash || stacks.length), def, defId: def?.id, qty, unique: true, rows: [row] });
    } else {
      const k = "d:" + (def?.id || row.item?.def_id);
      if (!byKey.has(k)) {
        const s = { key: k, def, defId: def?.id, qty: 0, unique: false, rows: [] };
        byKey.set(k, s);
        stacks.push(s);
      }
      const s = byKey.get(k);
      s.qty += qty;
      s.rows.push(row);
    }
  }
  return stacks;
}

export function packUsed(inv) {
  return packStacks(inv).length;
}

export function costumeSets() {
  return (catalogue.sets || []).filter((s) => (s.item_ids || []).some((id) => id >= 800 && id <= 871));
}
