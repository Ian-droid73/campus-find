// ══════════════════════════════════════════════════════
//  home.js
//  Loads recent items from Firestore for the homepage.
//  Handles tab filtering (All / Lost / Found).
//  Updates live stats counters.
// ══════════════════════════════════════════════════════

import { db }                    from "./firebase-config.js";
import { collection, getDocs,
         query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { renderCard, renderEmptyState } from "./ui-helpers.js";

const grid       = document.getElementById("recentItemsGrid");
const tabs       = document.querySelectorAll(".filter-tabs .tab");
const statTotal  = document.getElementById("statTotal");
const statLost   = document.getElementById("statLost");
const statFound  = document.getElementById("statFound");

let allItems = [];   // cache fetched items

// ── Fetch latest 12 items from Firestore on page load ─
async function loadRecentItems() {
  grid.innerHTML = `<div class="loading-spinner"><div class="spinner"></div><p>Loading items…</p></div>`;

  try {
    // Query Firestore: items collection, ordered by submission date, newest first
    const q    = query(collection(db, "items"), orderBy("createdAt", "desc"), limit(12));
    const snap = await getDocs(q);

    allItems = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Compute and display stats
    const lostCount  = allItems.filter(i => i.type === "lost").length;
    const foundCount = allItems.filter(i => i.type === "found").length;
    animateCounter(statTotal.querySelector(".stat-num"), allItems.length);
    animateCounter(statLost.querySelector(".stat-num"),  lostCount);
    animateCounter(statFound.querySelector(".stat-num"), foundCount);

    displayItems("all");
  } catch (err) {
    console.error("Firestore error:", err);
    // Show demo cards when Firebase isn't configured yet
    showDemoItems();
  }
}

// ── Render items filtered by type ─────────────────────
function displayItems(filter) {
  grid.innerHTML = "";

  const filtered = filter === "all"
    ? allItems
    : allItems.filter(i => i.type === filter);

  if (filtered.length === 0) {
    renderEmptyState(grid, `No ${filter === "all" ? "" : filter} items reported yet.`);
    return;
  }

  // Render max 6 cards on the homepage
  filtered.slice(0, 6).forEach(item => grid.appendChild(renderCard(item)));
}

// ── Tab click handler ──────────────────────────────────
tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    displayItems(tab.dataset.filter);
  });
});

// ── Animate stat counters (0 → n) ─────────────────────
function animateCounter(el, target) {
  let current  = 0;
  const step   = Math.max(1, Math.ceil(target / 30));
  const timer  = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 40);
}

// ── Demo data shown when Firebase is not yet configured ─
// This lets you preview the app UI without a live database.
function showDemoItems() {
  const demos = [
    { id:"d1", type:"lost",  name:"Black Backpack",    description:"Leather straps, Adidas logo, contains textbooks and a MacBook.", location:"Library 2nd Floor",    date:"2026-05-12", contact:"john@student.edu",   tags:["bags","electronics"] },
    { id:"d2", type:"found", name:"iPhone 14 Pro",      description:"Silver case, cracked corner. Found near a table.",             location:"Main Cafeteria",        date:"2026-05-13", contact:"mary@student.edu",   tags:["electronics"] },
    { id:"d3", type:"found", name:"Key Bundle",          description:"3 keys + car remote. Found in the parking lot.",              location:"Parking Lot B",         date:"2026-05-11", contact:"security@campus.edu",tags:["accessories"] },
    { id:"d4", type:"lost",  name:"Laptop Charger",      description:"Dell 65W USB-C charger, white cable.",                        location:"Computer Lab C3",       date:"2026-05-10", contact:"ali@student.edu",    tags:["electronics"] },
    { id:"d5", type:"lost",  name:"Student ID Card",     description:"ID with photo, name on it is Patricia M.",                   location:"Sports Complex",        date:"2026-05-09", contact:"patricia@student.edu",tags:["stationery"] },
    { id:"d6", type:"found", name:"Blue Water Bottle",   description:"Stainless steel, blue, 750ml. Has a sticker on the lid.",     location:"Science Block Hallway", date:"2026-05-13", contact:"found@campus.edu",   tags:["sports"] },
  ];

  allItems = demos;
  animateCounter(statTotal.querySelector(".stat-num"), demos.length);
  animateCounter(statLost.querySelector(".stat-num"),  demos.filter(i => i.type==="lost").length);
  animateCounter(statFound.querySelector(".stat-num"), demos.filter(i => i.type==="found").length);
  displayItems("all");
}

// Start
loadRecentItems();
