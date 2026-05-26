// ══════════════════════════════════════════════════════
//  ai-matcher.js
//  Smart keyword matching engine between lost & found items.
//  Provides: auto-tagging, similarity scoring, match detection.
// ══════════════════════════════════════════════════════

// ── Common category keywords for automatic tagging ────
const CATEGORY_KEYWORDS = {
  electronics: ["phone", "laptop", "charger", "iphone", "samsung", "tablet", "ipad",
                "airpods", "earphone", "headphone", "kindle", "camera", "watch",
                "powerbank", "usb", "cable", "mouse", "keyboard"],
  bags:        ["bag", "backpack", "purse", "wallet", "handbag", "tote",
                "suitcase", "pouch", "luggage", "briefcase"],
  clothing:    ["jacket", "coat", "shirt", "hoodie", "cap", "hat", "scarf",
                "gloves", "shoes", "umbrella", "glasses", "sunglasses", "spectacles"],
  accessories: ["key", "keys", "keychain", "ring", "necklace", "bracelet",
                "watch", "earring", "pendant", "band"],
  stationery:  ["book", "notebook", "pen", "pencil", "calculator", "folder",
                "binder", "notes", "textbook", "id card", "student card", "pass"],
  sports:      ["ball", "jersey", "racket", "helmet", "bottle", "gym", "equipment"],
};

/**
 * autoTag — Analyses text and returns matching category tags.
 * Used to auto-populate item tags when a report is submitted.
 * @param {string} text — item name + description combined
 * @returns {string[]} — array of matching category names
 */
export function autoTag(text) {
  const lower = text.toLowerCase();
  const tags  = [];
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      tags.push(category);
    }
  }
  return tags;
}

/**
 * tokenise — Splits text into unique meaningful words (removes noise).
 * @param {string} text
 * @returns {Set<string>}
 */
function tokenise(text) {
  const stopWords = new Set(["a","an","the","is","it","in","on","at","to","for",
                              "of","and","or","my","was","were","have","has","i","me"]);
  return new Set(
    text.toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(w => w.length > 2 && !stopWords.has(w))
  );
}

/**
 * similarityScore — Computes keyword overlap between two item records.
 * Returns a value between 0 (no match) and 1 (identical).
 * Uses Jaccard similarity on keyword tokens.
 *
 * @param {Object} itemA — Firestore item document
 * @param {Object} itemB — Firestore item document
 * @returns {number} — similarity score 0–1
 */
export function similarityScore(itemA, itemB) {
  const textA = `${itemA.name} ${itemA.description} ${itemA.location}`.toLowerCase();
  const textB = `${itemB.name} ${itemB.description} ${itemB.location}`.toLowerCase();

  const tokensA = tokenise(textA);
  const tokensB = tokenise(textB);

  // Intersection: words present in both
  const intersection = [...tokensA].filter(t => tokensB.has(t));

  // Union: all unique words across both
  const union = new Set([...tokensA, ...tokensB]);

  if (union.size === 0) return 0;

  // Jaccard: intersection / union
  const jaccard = intersection.length / union.size;

  // Bonus: same tags increase score
  const tagsA   = new Set(itemA.tags || []);
  const tagsB   = new Set(itemB.tags || []);
  const tagHits  = [...tagsA].filter(t => tagsB.has(t)).length;
  const tagBonus = tagHits > 0 ? Math.min(tagHits * 0.1, 0.3) : 0;

  return Math.min(jaccard + tagBonus, 1);
}

/**
 * MATCH_THRESHOLD — Minimum score to be considered a "possible match".
 * Tune this based on how aggressive you want matching to be.
 */
export const MATCH_THRESHOLD = 0.12;

/**
 * findMatches — Given one item, finds possible counterpart matches
 * from a list of all items (opposite type).
 *
 * @param {Object}   targetItem — the item to find matches for
 * @param {Object[]} allItems   — all Firestore items
 * @returns {Object[]} — sorted array of matching items (highest score first)
 */
export function findMatches(targetItem, allItems) {
  const oppositeType = targetItem.type === "lost" ? "found" : "lost";

  return allItems
    .filter(item => item.id !== targetItem.id && item.type === oppositeType)
    .map(item => ({ ...item, score: similarityScore(targetItem, item) }))
    .filter(item => item.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);   // return top 3 matches only
}

/**
 * scoreLabel — Converts a numeric score to a human-readable label.
 * @param {number} score
 * @returns {string}
 */
export function scoreLabel(score) {
  if (score >= 0.5) return "Strong match";
  if (score >= 0.3) return "Likely match";
  return "Possible match";
}
