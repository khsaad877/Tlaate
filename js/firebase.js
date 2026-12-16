import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBDabN0TM_XOaP-EhI3JsAOkDM1MjK53_A",
  authDomain: "tlaate.firebaseapp.com",
  projectId: "tlaate",
  storageBucket: "tlaate.firebasestorage.app",
  messagingSenderId: "289746617760",
  appId: "1:289746617760:web:7be750f1aba9f289e6d0c5",
  measurementId: "G-KV6TF4F8DC"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
