// ══════════════════════════════════════════════════════
//  search.js
//  Powers the Search page:
//    - Fetches all items from Firestore on load
//    - Real-time client-side keyword filtering
//    - Type filter (All / Lost / Found)
//    - Category & location dropdown filters
//    - AI match suggestions when searching
//    - Demo data fallback if Firebase not configured
// ══════════════════════════════════════════════════════

import { db }                        from "./firebase-config.js";
import { collection, getDocs,
         query, orderBy }            from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { renderCard, renderEmptyState } from "./ui-helpers.js";
import { findMatches, scoreLabel }   from "./ai-matcher.js";

const searchInput    = document.getElementById("searchInput");
const grid           = document.getElementById("searchGrid");
const resultsInfo    = document.getElementById("resultsInfo");
const tabs           = document.querySelectorAll(".search-filters .tab");
const categoryFilter = document.getElementById("categoryFilter");
const locationFilter = document.getElementById("locationFilter");

let allItems   = [];      // full Firestore dataset (cached)
let activeType = "all";   // current type filter

// ── Load all items from Firestore ─────────────────────
async function loadAllItems() {
  grid.innerHTML = `<div class="loading-spinner"><div class="spinner"></div><p>Fetching items…</p></div>`;

  try {
    const q    = query(collection(db, "items"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allItems   = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    applyFilters();
  } catch {
    // Fall back to demo data when Firebase isn't set up
    loadDemoData();
  }
}

// ── Apply all active filters & render ─────────────────
function applyFilters() {
  const keyword  = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const location = locationFilter.value;

  // Step 1: filter by type
  let results = activeType === "all"
    ? allItems
    : allItems.filter(i => i.type === activeType);

  // Step 2: filter by category (tag-based)
  if (category) {
    results = results.filter(i => (i.tags || []).includes(category));
  }

  // Step 3: filter by location
  if (location) {
    results = results.filter(i =>
      (i.location || "").toLowerCase().includes(location.toLowerCase())
    );
  }

  // Step 4: keyword search across name, description, location
  if (keyword) {
    results = results.filter(i =>
      `${i.name} ${i.description} ${i.location}`.toLowerCase().includes(keyword)
    );
  }

  // Update results count
  resultsInfo.textContent = `Showing ${results.length} item${results.length !== 1 ? "s" : ""}${keyword ? ` for "${keyword}"` : ""}`;

  // Render results
  grid.innerHTML = "";
  if (results.length === 0) {
    renderEmptyState(grid, "Try different keywords or remove some filters.");
    return;
  }

  // If keyword is active, show AI match hints on items with counterparts
  results.forEach(item => {
    let matchScore = null;

    if (keyword && results.length <= 20) {
      // For each displayed item, find its best AI match from the opposite type
      const counterparts = findMatches(item, allItems);
      if (counterparts.length > 0) matchScore = counterparts[0].score;
    }

    grid.appendChild(renderCard(item, matchScore));
  });
}

// ── Event listeners ───────────────────────────────────

// Debounced search input (waits 250ms after typing stops)
let debounceTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyFilters, 250);
});

// Type filter tabs
tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    activeType = tab.dataset.type;
    applyFilters();
  });
});

// Dropdown filters
categoryFilter.addEventListener("change", applyFilters);
locationFilter.addEventListener("change", applyFilters);

// ── Demo data (used when Firebase is not configured) ──
function loadDemoData() {
  allItems = [
    { id:"1", type:"lost",  name:"Black Adidas Backpack",  description:"Contains MacBook, notes and a water bottle. Left near study tables.", location:"Main Library",    date:"2026-05-12", contact:"john@student.edu",    tags:["bags","electronics"] },
    { id:"2", type:"found", name:"iPhone 14 Pro",           description:"Silver, slightly cracked bottom corner. Found near chairs.",          location:"Main Cafeteria",  date:"2026-05-13", contact:"mary@student.edu",    tags:["electronics"] },
    { id:"3", type:"found", name:"Key Bundle",              description:"Three keys and a Toyota remote. Tied with a blue cord.",              location:"Parking Lot",     date:"2026-05-11", contact:"security@campus.edu", tags:["accessories"] },
    { id:"4", type:"lost",  name:"Dell Laptop Charger",     description:"65W USB-C charger, white, with blue cable tie.",                      location:"Computer Lab",    date:"2026-05-10", contact:"ali@student.edu",     tags:["electronics"] },
    { id:"5", type:"lost",  name:"Student ID Card",         description:"Photo ID for Patricia M. Year 3 student.",                           location:"Sports Complex",  date:"2026-05-09", contact:"pat@student.edu",     tags:["stationery"] },
    { id:"6", type:"found", name:"Blue Water Bottle",       description:"Stainless steel Contigo 750ml, blue. Sticker on lid.",                location:"Science Block",   date:"2026-05-13", contact:"found@campus.edu",    tags:["sports"] },
    { id:"7", type:"lost",  name:"Calculus Textbook",        description:"Kreyszig Advanced Engineering Mathematics, 10th ed. Name inside.",   location:"Lecture Hall A",  date:"2026-05-08", contact:"eng@student.edu",     tags:["stationery"] },
    { id:"8", type:"found", name:"AirPods Pro",              description:"White case, left earbud has a small scratch. No name inside.",       location:"Student Centre",  date:"2026-05-14", contact:"found2@student.edu",  tags:["electronics"] },
    { id:"9", type:"lost",  name:"Grey Nike Hoodie",         description:"Size M, 'Just Do It' print on back. Left after gym.",               location:"Sports Complex",  date:"2026-05-07", contact:"mike@student.edu",    tags:["clothing"] },
    { id:"10",type:"found", name:"Gold Ring",                description:"Plain gold band, small engraving inside that reads 'JM'.",          location:"Administration Block",date:"2026-05-06",contact:"admin@campus.edu",  tags:["accessories"] },
    { id:"11",type:"lost",  name:"Purple Laptop Bag",        description:"HP branded bag, purple/black. Contains charger and notebooks.",      location:"Arts Faculty",    date:"2026-05-05", contact:"art@student.edu",     tags:["bags","electronics"] },
    { id:"12",type:"found", name:"Scientific Calculator",    description:"Casio FX-991EX, black. Name sticker peeling off.",                  location:"Lecture Hall B",  date:"2026-05-04", contact:"math@student.edu",    tags:["stationery","electronics"] },
  ];
  applyFilters();
}

// Initialise
loadAllItems();
