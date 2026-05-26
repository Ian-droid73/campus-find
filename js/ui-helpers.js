// ══════════════════════════════════════════════════════
//  ui-helpers.js
//  Shared rendering utilities used across all pages.
//  Exports: renderCard, renderEmptyState, formatDate
// ══════════════════════════════════════════════════════

/**
 * CATEGORY_EMOJI — Maps auto-tags to display emoji icons.
 */
const CATEGORY_EMOJI = {
  electronics: "📱", bags: "🎒", clothing: "👕",
  accessories: "💍", stationery: "📚", sports: "⚽", default: "📦"
};

/**
 * formatDate — Converts an ISO date string to a friendly label.
 * @param {string} iso
 * @returns {string}
 */
export function formatDate(iso) {
  if (!iso) return "Unknown date";
  const d    = new Date(iso);
  const now  = new Date();
  const diff = Math.floor((now - d) / 86400000); // days
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7)  return `${diff} days ago`;
  return d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * getItemEmoji — Returns the best emoji for an item based on its tags.
 * @param {Object} item
 * @returns {string}
 */
function getItemEmoji(item) {
  const tags = item.tags || [];
  for (const tag of tags) {
    if (CATEGORY_EMOJI[tag]) return CATEGORY_EMOJI[tag];
  }
  return CATEGORY_EMOJI.default;
}

/**
 * renderCard — Builds and returns a complete item card DOM element.
 * Shows image (or placeholder emoji), badge, description, location,
 * date, tags, contact info, and optional match banner.
 *
 * @param {Object}  item        — Firestore document data + id
 * @param {number}  [matchScore] — Optional AI similarity score
 * @returns {HTMLElement}
 */
export function renderCard(item, matchScore = null) {
  const card = document.createElement("div");
  card.className = "item-card";

  // ── Image or placeholder ───────────────────────────
  const imageHTML = item.imageUrl
    ? `<img class="card-image" src="${item.imageUrl}" alt="${item.name}" loading="lazy" />`
    : `<div class="card-image-placeholder">${getItemEmoji(item)}</div>`;

  // ── Type badge (Lost / Found) ──────────────────────
  const badgeClass = item.type === "lost" ? "badge-lost" : "badge-found";
  const badgeLabel = item.type === "lost" ? "Lost" : "Found";

  // ── Tags ───────────────────────────────────────────
  const tagsHTML = (item.tags || []).map(t =>
    `<span class="tag">${t}</span>`
  ).join("");

  // ── Optional AI match banner ───────────────────────
  const matchHTML = matchScore !== null
    ? `<div class="match-banner">
         🤖 AI match · <strong>${Math.round(matchScore * 100)}% confidence</strong>
       </div>`
    : "";

  // ── Location icon SVG ──────────────────────────────
  const pinIcon = `<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>`;

  const calIcon = `<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>`;

  card.innerHTML = `
    ${imageHTML}
    <div class="card-body">
      <div class="card-header">
        <div class="card-title">${escapeHtml(item.name)}</div>
        <span class="badge ${badgeClass}">${badgeLabel}</span>
      </div>
      ${matchHTML}
      <p class="card-desc">${escapeHtml(item.description || "No description provided.")}</p>
      <div class="card-meta">
        <div class="card-meta-item">${pinIcon} ${escapeHtml(item.location)}</div>
        <div class="card-meta-item">${calIcon} ${formatDate(item.date)}</div>
      </div>
      ${tagsHTML ? `<div class="card-tags">${tagsHTML}</div>` : ""}
      <div class="card-contact">
        📧 ${escapeHtml(item.contact || "No contact provided")}
      </div>
    </div>
  `;

  return card;
}

/**
 * renderEmptyState — Shows a friendly empty state in the grid.
 * @param {HTMLElement} container
 * @param {string}      message
 */
export function renderEmptyState(container, message = "No items found.") {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">🔍</div>
      <h3>Nothing here yet</h3>
      <p>${message}</p>
    </div>`;
}

/**
 * escapeHtml — Prevents XSS by escaping user-supplied strings.
 */
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
