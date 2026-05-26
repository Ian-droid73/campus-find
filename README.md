# CampusFind — Smart Campus Lost & Found System

> **IBL 1 Assignment | Question 1** — Application developed using AI-assisted coding tools (Claude by Anthropic).

---

## Problem Statement

Every semester, hundreds of students lose items on university campuses — phones, bags, keys, ID cards — with no centralised, smart system to report or recover them. Existing notice boards are physical, slow, and offer no matching.

**CampusFind** solves this by providing a digital lost & found platform where students can:
- Report lost or found items with photos and details
- Get **AI-powered match suggestions** between lost and found items
- Search and filter all reports in real-time
- Contact item reporters directly

---

## Features

| Feature | Description |
|---|---|
| **Report Lost Item** | Form with name, description, location, date, image upload, contact |
| **Report Found Item** | Same form for found items, with current holding location |
| **Image Upload** | Photos uploaded to Firebase Storage with drag-and-drop |
| **AI Auto-Tagging** | Automatically categorises items as you type (electronics, bags, etc.) |
| **AI Keyword Matching** | Jaccard similarity algorithm finds possible matches between lost & found reports |
| **Smart Suggestions** | Match confidence score shown (e.g. "67% — Strong match") |
| **Search & Filter** | Real-time keyword search + filter by type, category, and location |
| **Firebase Firestore** | All reports stored in a live NoSQL cloud database |
| **Real-time Stats** | Homepage shows live item counts |
| **Responsive Design** | Works on mobile, tablet, and desktop |
| **Demo Mode** | App works with sample data even before Firebase is configured |

---

## Project Structure

```
campus-lost-found/
├── index.html                  ← Homepage
├── css/
│   └── main.css                ← All styles (responsive, modern)
├── js/
│   ├── firebase-config.js      ← Firebase app initialisation ⚠ edit this
│   ├── ai-matcher.js           ← AI keyword matching engine
│   ├── ui-helpers.js           ← Shared card renderer
│   ├── home.js                 ← Homepage logic
│   ├── report-lost.js          ← Lost form logic
│   ├── report-found.js         ← Found form logic
│   ├── search.js               ← Search & filter logic
│   └── nav.js                  ← Navigation / hamburger menu
└── pages/
    ├── report-lost.html        ← Report Lost page
    ├── report-found.html       ← Report Found page
    └── search.html             ← Search page
```

---

## Setup Instructions

### Step 1 — Run locally (no server needed)

Since the app uses Firebase (client SDK), you can open it directly:

```bash
# Option A: VS Code Live Server extension (recommended)
# Right-click index.html → Open with Live Server

# Option B: Python simple server
python3 -m http.server 5500
# Then open: http://localhost:5500
```

> ⚠ Do NOT open `index.html` directly as a file:// URL — Firebase SDK requires an HTTP server.

---

### Step 2 — Connect Firebase (for live data)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project → Add a **Web app**
3. Copy your config object
4. Open `js/firebase-config.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};
```

5. In Firebase Console:
   - Enable **Firestore Database** (start in test mode)
   - Enable **Storage** (start in test mode)

---

### Step 3 — Firestore Rules (for test/development)

In Firebase Console → Firestore → Rules, paste:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;  // Open for development
    }
  }
}
```

---

## AI Matching — How It Works

The AI matching uses **Jaccard similarity** between item records:

1. **Tokenisation** — item name, description, and location are split into meaningful keywords (stop words removed)
2. **Intersection / Union** — shared keywords vs total unique keywords
3. **Tag bonus** — items with matching auto-tags (e.g. both tagged "electronics") get a score boost
4. **Threshold** — pairs scoring ≥ 0.12 are shown as possible matches
5. **Top 3** — only the 3 highest-scoring matches are shown

Match labels:
- **Strong match** — ≥ 50% similarity
- **Likely match** — ≥ 30%
- **Possible match** — ≥ 12%

---

## AI Tool Used

This application was developed with the assistance of **Claude** (by Anthropic) — an AI coding assistant used to design the architecture, write all code, implement the matching algorithm, and style the interface.

---

## Author

**[Your Name]**
[Your Student ID]
[Your Course / Institution]
Submitted: May 2026
