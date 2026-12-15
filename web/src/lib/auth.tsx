import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, PRIMARY_ADMIN_EMAIL } from './firebase';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isPrimaryAdmin: boolean;
  isAdmin: boolean;
  needsAdminEmailVerification: boolean;
  adminEmails: string[];
  authProviders: string[];
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, displayName: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendAdminVerification: () => Promise<void>;
  refreshUserToken: () => Promise<void>;
  updateAdminEmails: (emails: string[]) => Promise<void>;
  updateAuthDisplayName: (displayName: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function translateFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/user-disabled':
      return 'Ce compte a été désactivé.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/requires-recent-login':
      return 'Par sécurité, reconnecte-toi puis réessaie cette action sensible.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessayez dans quelques minutes.';
    case 'auth/popup-closed-by-user':
      return 'La fenêtre de connexion Google a été refermée avant la fin.';
    case 'auth/popup-blocked':
      return 'La fenêtre pop-up a été bloquée par votre navigateur. Autorisez les pop-ups pour ce site.';
    case 'auth/unauthorized-domain':
      return 'Ce domaine n’est pas encore autorisé dans Firebase Console (Authentication → Paramètres → Domaines autorisés).';
    case 'auth/operation-not-allowed':
      return 'Ce mode de connexion n’est pas encore activé dans Firebase Console (Authentication → Sign-in method).';
    case 'auth/network-request-failed':
      return 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.';
    default:
      return (error as Error)?.message || 'Une erreur d’authentification est survenue.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminEmails, setAdminEmails] = useState<string[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) {
      setAdminEmails([]);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'config', 'admins'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { adminEmails?: unknown };
          if (Array.isArray(data.adminEmails)) {
            setAdminEmails(
              data.adminEmails
                .filter((e): e is string => typeof e === 'string')
                .map((e) => e.trim().toLowerCase())
                .filter(Boolean),
            );
            return;
          }
        }
        setAdminEmails([]);
      },
      () => {
        setAdminEmails([]);
      },
    );

    return unsub;
  }, [user]);

  const normalizedEmail = user?.email?.trim().toLowerCase() ?? '';
  const isPrimaryAdminEmail = normalizedEmail === PRIMARY_ADMIN_EMAIL;
  const needsAdminEmailVerification = Boolean(user && isPrimaryAdminEmail && !user.emailVerified);
  const isPrimaryAdmin = Boolean(user && isPrimaryAdminEmail && user.emailVerified);
  const isSecondaryAdmin = Boolean(
    user && user.emailVerified && normalizedEmail && adminEmails.includes(normalizedEmail),
  );
  const isAdmin = isPrimaryAdmin || isSecondaryAdmin;

  const authProviders = useMemo(
    () => user?.providerData.map((p) => p.providerId).filter(Boolean) ?? [],
    [user],
  );

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpEmail = useCallback(async (email: string, password: string, displayName: string) => {
    const cleanEmail = email.trim();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    if (cleanEmail.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      await sendEmailVerification(cred.user);
    }
    setUser(auth.currentUser);
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendAdminVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshUserToken = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser({ ...auth.currentUser } as User);
  }, []);

  const updateAdminEmails = useCallback(
    async (emails: string[]) => {
      if (!isPrimaryAdmin) {
        throw new Error('Seul le compte administrateur principal peut gérer ces accès.');
      }
      const cleaned = Array.from(
        new Set(
          emails
            .map((e) => e.trim().toLowerCase())
            .filter((e) => e && e !== PRIMARY_ADMIN_EMAIL),
        ),
      ).slice(0, 10);

      await setDoc(doc(db, 'config', 'admins'), {
        adminEmails: cleaned,
        updatedAt: new Date().toISOString(),
      });
    },
    [isPrimaryAdmin],
  );

  const updateAuthDisplayName = useCallback(async (displayName: string) => {
    if (!auth.currentUser) return;
    const clean = displayName.trim().slice(0, 100);
    await updateProfile(auth.currentUser, { displayName: clean });
    await auth.currentUser.reload();
    setUser({ ...auth.currentUser } as User);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('Aucun compte actif avec adresse e-mail.');
    }
    const credential = EmailAuthProvider.credential(current.email, currentPassword);
    await reauthenticateWithCredential(current, credential);
    await updatePassword(current, newPassword);
  }, []);

  const deleteAccount = useCallback(async (currentPassword?: string) => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Aucun compte connecté.');
    }
    const providers = current.providerData.map((p) => p.providerId);
    if (providers.includes('password') && current.email) {
      if (!currentPassword) {
        throw new Error('Saisis ton mot de passe actuel pour confirmer la suppression.');
      }
      const credential = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, credential);
    } else if (providers.includes('google.com')) {
      await reauthenticateWithPopup(current, googleProvider);
    }

    const uid = current.uid;
    const notesSnap = await getDocs(collection(db, 'users', uid, 'notes'));
    await Promise.all(notesSnap.docs.map((noteDoc) => deleteDoc(noteDoc.ref)));
    await deleteDoc(doc(db, 'users', uid));

    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith('revisel3')) {
          keysToRemove.push(key);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage failures
    }

    await deleteUser(current);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isPrimaryAdmin,
      isAdmin,
      needsAdminEmailVerification,
      adminEmails,
      authProviders,
      signInEmail,
      signUpEmail,
      signInGoogle,
      resetPassword,
      resendAdminVerification,
      refreshUserToken,
      updateAdminEmails,
      updateAuthDisplayName,
      changePassword,
      deleteAccount,
      logout,
    }),
    [
      user,
      loading,
      isPrimaryAdmin,
      isAdmin,
      needsAdminEmailVerification,
      adminEmails,
      authProviders,
      signInEmail,
      signUpEmail,
      signInGoogle,
      resetPassword,
      resendAdminVerification,
      refreshUserToken,
      updateAdminEmails,
      updateAuthDisplayName,
      changePassword,
      deleteAccount,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans AuthProvider.');
  }
  return ctx;
}
