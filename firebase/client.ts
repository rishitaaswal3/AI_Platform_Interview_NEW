
import { initializeApp,getApp,getApps } from "firebase/app";
import {getAuth} from 'firebase/auth';
import{getFirestore} from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyDMwY-NzCT8SQ2BCcAMq6ORIUCcTRHvpsI",
    authDomain: "interviewplatformai-148a9.firebaseapp.com",
    projectId: "interviewplatformai-148a9",
    storageBucket: "interviewplatformai-148a9.firebasestorage.app",
    messagingSenderId: "60191235122",
    appId: "1:60191235122:web:21cf289420b13f6788b02b",
    measurementId: "G-C2FWGZNNR5"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db=getFirestore(app);