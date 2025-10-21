// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBkF37WOGQzmL5NEFIaiGuHEDyBEeKG4kI",
  authDomain: "herbomark-35772.firebaseapp.com",
  projectId: "herbomark-35772",
  storageBucket: "herbomark-35772.firebasestorage.app",
  messagingSenderId: "91051983015",
  appId: "1:91051983015:web:bc3b69097e7d93a3595b82",
  measurementId: "G-T2DMQBWF5Q"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize Firebase Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Firebase Storage
export const storage = getStorage(app);
