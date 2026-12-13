import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;

export const isFirebaseWebConfigured = Boolean(apiKey && authDomain && projectId);

let app: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

if (isFirebaseWebConfigured) {
  app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey,
          authDomain,
          projectId,
        });
  firebaseAuth = getAuth(app);
}

export { firebaseAuth };
