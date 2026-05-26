// ══════════════════════════════════════════════════════
//  report-found.js
//  Handles "Report Found Item" form:
//    1. Live AI auto-tagging
//    2. Image upload to Firebase Storage
//    3. Saves found item to Firestore
//    4. AI matching against existing lost items
//    5. Shows possible owners to the reporter
// ══════════════════════════════════════════════════════

import { db, storage }           from "./firebase-config.js";
import { collection, addDoc,
         getDocs, query,
         where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { ref, uploadBytes,
         getDownloadURL }         from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { autoTag, findMatches }  from "./ai-matcher.js";
import { renderCard }            from "./ui-helpers.js";

const form         = document.getElementById("reportForm");
const submitBtn    = document.getElementById("submitBtn");
const successMsg   = document.getElementById("formSuccess");
const errorMsg     = document.getElementById("formError");
const aiTagHint    = document.getElementById("aiTagHint");
const aiTagList    = document.getElementById("aiTagList");
const matchSection = document.getElementById("matchSection");
const matchGrid    = document.getElementById("matchGrid");
const uploadZone   = document.getElementById("uploadZone");
const uploadPreview= document.getElementById("uploadPreview");
const imageFile    = document.getElementById("imageFile");

// Set max date to today
document.getElementById("dateFound").max = new Date().toISOString().split("T")[0];

// ── Live auto-tag on input ─────────────────────────────
function updateTags() {
  const text = `${document.getElementById("itemName").value} ${document.getElementById("description").value}`;
  const tags = autoTag(text);
  if (tags.length > 0) {
    aiTagList.textContent  = tags.join(", ");
    aiTagHint.style.display = "block";
  } else {
    aiTagHint.style.display = "none";
  }
}
document.getElementById("itemName").addEventListener("input", updateTags);
document.getElementById("description").addEventListener("input", updateTags);

// ── Image preview ──────────────────────────────────────
imageFile.addEventListener("change", () => {
  const file = imageFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    uploadPreview.src   = e.target.result;
    uploadPreview.style.display = "block";
  };
  reader.readAsDataURL(file);
});

// Drag-and-drop
uploadZone.addEventListener("dragover",  e => { e.preventDefault(); uploadZone.classList.add("dragover"); });
uploadZone.addEventListener("dragleave", ()=> uploadZone.classList.remove("dragover"));
uploadZone.addEventListener("drop",      e => {
  e.preventDefault(); uploadZone.classList.remove("dragover");
  const file = e.dataTransfer.files[0];
  if (file?.type.startsWith("image/")) {
    const dt = new DataTransfer(); dt.items.add(file);
    imageFile.files = dt.files;
    imageFile.dispatchEvent(new Event("change"));
  }
});

// ── Submit handler ────────────────────────────────────
form.addEventListener("submit", async e => {
  e.preventDefault();
  successMsg.style.display = "none";
  errorMsg.style.display   = "none";

  const name            = document.getElementById("itemName").value.trim();
  const desc            = document.getElementById("description").value.trim();
  const location        = document.getElementById("location").value;
  const date            = document.getElementById("dateFound").value;
  const contact         = document.getElementById("contact").value.trim();
  const currentLocation = document.getElementById("currentLocation").value.trim();
  const file            = imageFile.files[0];

  if (!name || !desc || !location || !date || !contact) {
    errorMsg.textContent   = "⚠ Please fill in all required fields.";
    errorMsg.style.display = "block";
    return;
  }

  const tags = autoTag(`${name} ${desc}`);
  submitBtn.disabled    = true;
  submitBtn.textContent = "Submitting…";

  try {
    // Step 1: Upload image if provided
    let imageUrl = null;
    if (file) {
      const storageRef = ref(storage, `items/${Date.now()}_${file.name}`);
      const snapshot   = await uploadBytes(storageRef, file);
      imageUrl         = await getDownloadURL(snapshot.ref);
    }

    // Step 2: Save found item to Firestore
    const docRef = await addDoc(collection(db, "items"), {
      type:            "found",
      name,
      description:     desc,
      location,
      currentLocation,
      date,
      contact,
      tags,
      imageUrl,
      createdAt:       serverTimestamp(),
    });

    // Step 3: AI match against lost items
    const lostSnap  = await getDocs(query(collection(db, "items"), where("type", "==", "lost")));
    const lostItems = lostSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const newItem   = { id: docRef.id, type:"found", name, description:desc, location, date, contact, tags };
    const matches   = findMatches(newItem, lostItems);

    // Step 4: Display matches
    if (matches.length > 0) {
      matchSection.style.display = "block";
      matchGrid.innerHTML        = "";
      matches.forEach(m => matchGrid.appendChild(renderCard(m, m.score)));
    }

    successMsg.style.display = "block";
    form.reset();
    uploadPreview.style.display = "none";
    aiTagHint.style.display     = "none";
    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (err) {
    console.error(err);
    errorMsg.textContent  = err.message.includes("projectId")
      ? "⚠ Firebase not configured yet. See js/firebase-config.js."
      : "⚠ Submission failed: " + err.message;
    errorMsg.style.display = "block";
  } finally {
    submitBtn.disabled    = false;
    submitBtn.textContent = "🤝 Submit Found Item Report";
  }
});
