// Google sign-in via Firebase Auth. Needs NEXT_PUBLIC_FIREBASE_* in .env.local (see .env.example).
export const googleConfigured = () =>
  !!(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
export async function googleSignIn() {
  if (!googleConfigured()) throw new Error('Google sign-in is not configured.');
  const cfg = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  const { initializeApp, getApps } = await import('firebase/app');
  const { getAuth, GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  const app = getApps()[0] || initializeApp(cfg);
  const r = await signInWithPopup(getAuth(app), new GoogleAuthProvider());
  return { providerUid: r.user.uid, email: r.user.email, name: r.user.displayName };
}
