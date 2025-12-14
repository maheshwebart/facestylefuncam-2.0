// Fix: Use Firebase v8 compat imports and initialization
// Fix: Use Firebase v8 compat imports to resolve errors.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';

// ====================================================================================
// TODO: PASTE YOUR FIREBASE CONFIGURATION OBJECT HERE
// ====================================================================================
// You can find this in your Firebase project settings under "General" -> "Your apps".
// It's critical that you replace this placeholder with your actual project credentials.
// The app will not work without it.
//
const firebaseConfig = {
  apiKey: "AIzaSyDqK3dY-UVOooBudWqrdkzEUf-6KXNlck0",
  authDomain: "facestyle-905bd.firebaseapp.com",
  databaseURL: "https://facestyle-905bd-default-rtdb.firebaseio.com",
  projectId: "facestyle-905bd",
  storageBucket: "facestyle-905bd.appspot.com",
  messagingSenderId: "288238738745",
  appId: "1:288238738745:web:b7eb3fe8d46589f01c9ce8"
};
// ====================================================================================


// Initialize Firebase
// Fix: Use Firebase v8 compat initialization
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Set Firestore log level to 'error' to prevent verbose logging which may cause
// serialization errors on complex objects like the Firebase user object during registration.
// This is a workaround for a suspected SDK issue.
// Fix: Use Firebase v8 compat syntax for setLogLevel
// FIX: Corrected call to setLogLevel, which is a static method on the firestore namespace, not an instance method.
firebase.firestore.setLogLevel('error');

// Get Firebase services
// Fix: Use Firebase v8 compat service getters
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

export { auth, db, storage };

