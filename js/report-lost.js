// ══════════════════════════════════════════════════════
//  report-lost.js
//  Handles the "Report Lost Item" form:
//    1. Auto-tags item as user types (AI feature)
//    2. Uploads image to Firebase Storage
//    3. Saves item document to Firestore
//    4. Runs AI matching against existing found items
//    5. Displays possible matches to the user
// ══════════════════════════════════════════════════════

console.log("File loaded: report-lost.js");

import { db, storage } from "./firebase-config.js";
console.log("DB status:", db ? "Connected" : "MISSING");
import { collection, addDoc, getDocs, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { autoTag, findMatches } from "./ai-matcher.js";
import { renderCard } from "./ui-helpers.js";

// ── DOM references ─────────────────────────────────────
const form = document.getElementById("reportForm");
const submitBtn = document.getElementById("submitBtn");
const successMsg = document.getElementById("formSuccess");
const errorMsg = document.getElementById("formError");
const aiTagHint = document.getElementById("aiTagHint");
const aiTagList = document.getElementById("aiTagList");
const matchSection = document.getElementById("matchSection");
const matchGrid = document.getElementById("matchGrid");
const uploadZone = document.getElementById("uploadZone");
const uploadPreview = document.getElementById("uploadPreview");
const imageFile = document.getElementById("imageFile");

// Set max date for dateLost to today
document.getElementById("dateLost").max = new Date().toISOString().split("T")[0];

// ── Live AI auto-tagging as user types ────────────────
// Combines item name + description for better tag detection
function updateTags() {
  const name = document.getElementById("itemName").value;
  const desc = document.getElementById("description").value;
  const tags = autoTag(`${name} ${desc}`);

  if (tags.length > 0) {
    aiTagList.textContent = tags.join(", ");
    aiTagHint.style.display = "block";
  } else {
    aiTagHint.style.display = "none";
  }
}

document.getElementById("itemName").addEventListener("input", updateTags);
document.getElementById("description").addEventListener("input", updateTags);

// ── Image preview on file select ──────────────────────
imageFile.addEventListener("change", () => {
  const file = imageFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    uploadPreview.src = e.target.result;
    uploadPreview.style.display = "block";
  };
  reader.readAsDataURL(file);
});

// Drag-and-drop support
uploadZone.addEventListener("dragover", e => {
  e.preventDefault();
  uploadZone.classList.add("dragover");
});
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("dragover"));
uploadZone.addEventListener("drop", e => {
  e.preventDefault();
  uploadZone.classList.remove("dragover");
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) {
    // Assign dropped file to the input
    const dt = new DataTransfer();
    dt.items.add(file);
    imageFile.files = dt.files;
    imageFile.dispatchEvent(new Event("change"));
  }
});

// ── Form submission ────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Hide previous messages
  successMsg.style.display = "none";
  errorMsg.style.display = "none";

  // Collect form values
  const name = document.getElementById("itemName").value.trim();
  const desc = document.getElementById("description").value.trim();
  const location = document.getElementById("location").value;
  const date = document.getElementById("dateLost").value;
  const contact = document.getElementById("contact").value.trim();
  const file = imageFile.files[0];

  // Basic validation
  if (!db) {
    console.error("Database not initialized! Check firebase-config.js exports.");
    return;
  }
  if (!name || !desc || !location || !date || !contact) {
    errorMsg.textContent = "⚠ Please fill in all required fields.";
    errorMsg.style.display = "block";
    return;
  }

  // Compute auto-tags for this item
  const tags = autoTag(`${name} ${desc}`);

  // UI: loading state
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting…";

  try {
    // ── Step 1: Upload image to Firebase Storage (if provided) ──
    let imageUrl = null;
    if (file) {
      // Store under items/<timestamp>_<filename>
      const storageRef = ref(storage, `items/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      imageUrl = await getDownloadURL(snapshot.ref);
    }

    // ── Step 2: Save item document to Firestore ──────────────
    const docRef = await addDoc(collection(db, "items"), {
      type: "lost",       // This is a lost item report
      name,
      description: desc,
      location,
      date,
      contact,
      tags,
      imageUrl,
      createdAt: serverTimestamp(),
    });

    // ── Step 3: AI Matching — find possible found items ──────
    // Fetch all found items from Firestore
    const foundSnap = await getDocs(
      query(collection(db, "items"), where("type", "==", "found"))
    );
    const foundItems = foundSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Run the matcher against our new lost item
    const newItem = { id: docRef.id, type: "lost", name, description: desc, location, date, contact, tags };
    const matches = findMatches(newItem, foundItems);

    // ── Step 4: Display matches ──────────────────────────────
    if (matches.length > 0) {
      matchSection.style.display = "block";
      matchGrid.innerHTML = "";
      matches.forEach(m => {
        const card = renderCard(m, m.score);
        matchGrid.appendChild(card);
      });
    }

    // Show success message
    successMsg.style.display = "block";
    form.reset();
    uploadPreview.style.display = "none";
    aiTagHint.style.display = "none";
    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (err) {
    console.error("Submission error:", err);
    // Friendly error for unconfigured Firebase
    errorMsg.textContent = err.message.includes("projectId")
      ? "⚠ Firebase not configured yet. See js/firebase-config.js to add your credentials."
      : "⚠ Submission failed: " + err.message;
    errorMsg.style.display = "block";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Lost Item Report";
  }
});
