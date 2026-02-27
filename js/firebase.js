/**
 * Firebase Configuration & Initialization
 * Uses Firebase v9 compat mode for simplicity
 */

const firebaseConfig = {
    apiKey: "AIzaSyA2XPO_YJN_mVKNogozzuPl9LdXp-A_BXY",
    authDomain: "ultimaflow-6a531.firebaseapp.com",
    projectId: "ultimaflow-6a531",
    storageBucket: "ultimaflow-6a531.firebasestorage.app",
    messagingSenderId: "554146568687",
    appId: "1:554146568687:web:bdc07bce4e18008c997e1a"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Firestore instance
const db = firebase.firestore();

// Enable offline persistence
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence: Multiple tabs open');
    } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence not available');
    }
});
