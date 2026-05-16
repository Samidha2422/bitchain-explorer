import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

let db;

try {
  // If the placeholder is present, we won't actually initialize to prevent crashing
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PROJECT_ID !== "your-project-id") {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
    db = admin.firestore();
    console.log("Firebase Admin initialized");
  } else {
    console.warn("Firebase config is using placeholders. Running in mock DB mode.");
    db = null; // We will handle null db in routes
  }
} catch (error) {
  console.error("Firebase initialization error:", error);
  db = null;
}

export { admin, db };
