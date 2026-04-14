"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirestoreDb,
  isFirebaseConfigured,
} from "@/lib/firebase";
import type { UserProfile, UserRole } from "@/lib/types";

type AuthState = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  role: UserRole | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tokenAdmin, setTokenAdmin] = useState(false);
  const [loading, setLoading] = useState(() => isFirebaseConfigured());

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      return;
    }
    return onAuthStateChanged(getFirebaseAuth(), async (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setTokenAdmin(false);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const snap = await getDoc(doc(getFirestoreDb(), "users", u.uid));
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
        const token = await u.getIdTokenResult();
        setTokenAdmin(token.claims.admin === true);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const role = useMemo<UserRole | null>(() => {
    if (tokenAdmin || profile?.role === "admin") return "admin";
    return profile?.role ?? null;
  }, [tokenAdmin, profile]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      loading,
      role,
      signOut: () => firebaseSignOut(getFirebaseAuth()),
    }),
    [user, profile, loading, role]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
