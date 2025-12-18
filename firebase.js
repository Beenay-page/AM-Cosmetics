// firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-analytics.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCmfAL2mUEYiev4PLgtMquQMoj-9AIJ-bM",
  authDomain: "mini-shop-project.firebaseapp.com",
  projectId: "mini-shop-project",
  storageBucket: "mini-shop-project.firebasestorage.app",
  messagingSenderId: "1084510908341",
  appId: "1:1084510908341:web:1869fd5c0cbf76af4473fc",
  measurementId: "G-XZ4JK2HGNM",
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);

// Set persistence to LOCAL so users stay logged in across browser sessions
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('Error setting auth persistence:', error);
});

const db = getFirestore(app);

export { auth, db };
