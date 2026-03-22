import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, Timestamp, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  emailVerified: boolean;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
  enterAdminDemoMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [emailVerified, setEmailVerified] = useState(true);

  useEffect(() => {
    // Check if we were in demo mode previously (session-based)
    const savedDemo = sessionStorage.getItem('isDemoMode') === 'true';
    if (savedDemo) {
      setIsDemoMode(true);
      setProfile({
        id: 'demo-user',
        name: 'Demo Guest',
        email: 'guest@example.com',
        role: 'customer',
        createdAt: Timestamp.now()
      });
      setUser({ uid: 'demo-user', email: 'guest@example.com' } as User);
      setLoading(false);
      return;
    }

    let profileUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(firebaseUser?.emailVerified ?? true);
      
      if (firebaseUser) {
        // Listen for profile changes
        profileUnsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), async (userDoc) => {
          if (userDoc.exists()) {
            setProfile(userDoc.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || 'User',
              email: firebaseUser.email || '',
              role: 'customer',
              createdAt: Timestamp.now()
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setProfile(newProfile);
          }
          setLoading(false);
        }, (error) => {
          console.error("Profile listener error:", error);
          setLoading(false);
        });
      } else {
        if (profileUnsubscribe) profileUnsubscribe();
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      authUnsubscribe();
      if (profileUnsubscribe) profileUnsubscribe();
    };
  }, []);

  const signOut = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      sessionStorage.removeItem('isDemoMode');
      setUser(null);
      setProfile(null);
    } else {
      await auth.signOut();
    }
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    sessionStorage.setItem('isDemoMode', 'true');
    setUser({ uid: 'demo-user', email: 'guest@example.com' } as User);
    setProfile({
      id: 'demo-user',
      name: 'Demo Guest',
      email: 'guest@example.com',
      role: 'customer',
      createdAt: Timestamp.now()
    });
  };

  const enterAdminDemoMode = () => {
    // Disabled in production — admin role must come from Firestore, not local state.
    if (import.meta.env.PROD) return;
    setIsDemoMode(true);
    sessionStorage.setItem('isDemoMode', 'true');
    setUser({ uid: 'demo-admin', email: 'admin@example.com' } as User);
    setProfile({
      id: 'demo-admin',
      name: 'Demo Admin',
      email: 'admin@example.com',
      role: 'admin',
      createdAt: Timestamp.now()
    });
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, isDemoMode, emailVerified, signOut, enterDemoMode, enterAdminDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
