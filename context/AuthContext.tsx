// Fix: Use Firebase v8 compat imports
import React, { createContext, useState, useEffect, ReactNode } from 'react';
// Fix: Use Firebase v8 compat import for 'firebase.User' type.
import firebase from 'firebase/compat/app';
import { auth, db } from '../firebase';
import { AuthState, User } from '../types';

export const AuthContext = createContext<AuthState | undefined>(undefined);

// ====================================================================================
// TODO: For admin access, replace this with YOUR OWN email address.
// After updating, register a new account with this email to become an admin.
const ADMIN_EMAIL = 'maheshwebart@gmail.com';
// ====================================================================================

const seedUserProfile = async (firebaseUser: firebase.User | null) => {
  if (!firebaseUser) {
    return;
  }
  const userDocRef = db.collection('users').doc(firebaseUser.uid);
  const userDoc = await userDocRef.get();
  if (!userDoc.exists) {
    await userDocRef.set({
      email: firebaseUser.email,
      credits: 10,
      history: [],
      membershipTier: 'starter',
      freeCreditsLastRefill: Date.now(),
    });
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fix: Use Firebase v8 compat syntax for onAuthStateChanged and User type
    const unsubscribe = auth.onAuthStateChanged((firebaseUser: firebase.User | null) => {
      if (firebaseUser) {
        // Create a plain, serializable user object for our app state.
        // This avoids passing complex objects with circular references into React state.
        const appUser: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          isAdmin: firebaseUser.email === ADMIN_EMAIL,
          emailVerified: firebaseUser.emailVerified,
          photoURL: firebaseUser.photoURL,
        };
        setUser(appUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    // Fix: Use Firebase v8 compat syntax for signInWithEmailAndPassword
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    if (userCredential.user && !userCredential.user.emailVerified) {
      // Resend verification email just in case
      // Fix: Use Firebase v8 compat syntax for sendEmailVerification and signOut
      await userCredential.user.sendEmailVerification();
      await auth.signOut();
      throw new Error('Please verify your email before logging in. A new verification email has been sent.');
    }
  };

  const register = async (email: string, password: string) => {
    // Fix: Use Firebase v8 compat syntax for createUserWithEmailAndPassword
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const newUser = userCredential.user;

    if (!newUser) {
      throw new Error("User creation failed.");
    }

    // Create a user document in Firestore
    // Fix: Use Firebase v8 compat syntax for Firestore doc().set()
    await db.collection('users').doc(newUser.uid).set({
      email: newUser.email,
      credits: 10, // Starting credits
      history: [],
      membershipTier: 'starter',
      freeCreditsLastRefill: Date.now(),
    });

    // Send verification email
    // Fix: Use Firebase v8 compat syntax for sendEmailVerification
    await newUser.sendEmailVerification();

    // Sign the user out to force email verification
    // Fix: Use Firebase v8 compat syntax for signOut
    await auth.signOut();
  };

  const loginWithGoogle = async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await auth.signInWithPopup(provider);
    await seedUserProfile(credential.user);
  };

  const loginWithFacebook = async () => {
    const provider = new firebase.auth.FacebookAuthProvider();
    provider.setCustomParameters({ display: 'popup' });
    const credential = await auth.signInWithPopup(provider);
    await seedUserProfile(credential.user);
  };

  const logout = async () => {
    // Fix: Use Firebase v8 compat syntax for signOut
    await auth.signOut();
  };

  const value: AuthState = {
    user,
    loading,
    login,
    register,
    loginWithGoogle,
    loginWithFacebook,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
