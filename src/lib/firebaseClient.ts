import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBkF37WOGQzmL5NEFIaiGuHEDyBEeKG4kI",
  authDomain: "herbomark-35772.firebaseapp.com",
  projectId: "herbomark-35772",
  storageBucket: "herbomark-35772.firebasestorage.app",
  messagingSenderId: "91051983015",
  appId: "1:91051983015:web:bc3b69097e7d93a3595b82",
  measurementId: "G-T2DMQBWF5Q"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
