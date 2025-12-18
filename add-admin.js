// Manual steps to add admin user to Firestore admins collection
// Since Firebase Console doesn't show custom claims option, we'll use Firestore documents

// Step 1: Go to Firebase Console > Firestore Database
// Step 2: Create a new collection called "admins"
// Step 3: Add a document with ID = the admin user's UID (from Authentication > Users)
// Step 4: Add fields:
//    - email: "malaikaashfaq.official@gmail.com"
//    - role: "admin"
//    - createdAt: (timestamp)

// Alternative: Run this code in browser console while logged in as admin

/*
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js';

const db = getFirestore();
const auth = getAuth();

auth.onAuthStateChanged(async (user) => {
  if (user && user.email === 'malaikaashfaq.official@gmail.com') {
    try {
      await setDoc(doc(db, 'admins', user.uid), {
        email: user.email,
        role: 'admin',
        createdAt: serverTimestamp()
      });
      console.log('✅ Admin permissions set successfully');
    } catch (error) {
      console.error('❌ Error setting admin permissions:', error);
    }
  }
});
*/

// Node.js version (requires admin password)
const firebase = require('firebase/app');
require('firebase/firestore');
require('firebase/auth');

const firebaseConfig = {
  apiKey: "AIzaSyCmfAL2mUEYiev4PLgtMquQMoj-9AIJ-bM",
  authDomain: "mini-shop-project.firebaseapp.com",
  projectId: "mini-shop-project",
  storageBucket: "mini-shop-project.firebasestorage.app",
  messagingSenderId: "1084510908341",
  appId: "1:1084510908341:web:1869fd5c0cbf76af4473fc",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const adminEmail = "malaikaashfaq.official@gmail.com";
// Replace 'YOUR_ADMIN_PASSWORD' with the actual admin password
const adminPassword = "YOUR_ADMIN_PASSWORD";

async function addAdmin() {
  try {
    const userCredential = await auth.signInWithEmailAndPassword(adminEmail, adminPassword);
    const uid = userCredential.user.uid;

    await db.collection('admins').doc(uid).set({
      email: adminEmail,
      role: 'admin',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    console.log('✅ Admin user added to admins collection');
    console.log('UID:', uid);

    await auth.signOut();
  } catch (error) {
    console.error('❌ Error adding admin:', error);
  }
}

// Uncomment to run:
// addAdmin();
