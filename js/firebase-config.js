import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBpp4MToVitAZMdbhHrRGMLShpxHCvpJMI",
  authDomain: "campus-find-2a9c8.firebaseapp.com",
  projectId: "campus-find-2a9c8",
  storageBucket: "campus-find-2a9c8.firebasestorage.app",
  messagingSenderId: "933278687385",
  appId: "1:933278687385:web:df3aae07ee4ab9f9fe1808",
  measurementId: "G-PG1ZBFS2QN"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);