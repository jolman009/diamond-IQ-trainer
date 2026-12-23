import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { User, LoginCredentials, SignupCredentials } from '@/types/auth';
import { getProfile } from '@/services/profileService';
import { syncService } from '@/services/syncService';
import { peekPendingInvite } from '@/services/clubService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  needsOnboarding: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  /** Resolves to 'confirm-email' when the person must open an emailed link first. */
  signup: (credentials: SignupCredentials) => Promise<'signed-in' | 'confirm-email'>;
  logout: () => Promise<void>;
  clearError: () => void;
  refreshProfile: () => Promise<void>;
  /** True after opening a password reset link, until a new password is saved. */
  isRecoveringPassword: boolean;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Convert Supabase user to app User type (basic info from auth)
 */
function mapSupabaseUserBasic(supabaseUser: SupabaseUser): User {
  const metadata = supabaseUser.user_metadata || {};
  return {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    name:
      (metadata['display_name'] as string) ||
      supabaseUser.email?.split('@')[0] ||
      'User',
    avatarUrl: metadata['avatar_url'] as string | undefined,
  };
}

const PROFILE_CACHE_KEY = 'diamondiq-profile';
const PROFILE_RETRY_MS = 15000;

/** The last profile loaded on this device, for when there's no signal. */
function readCachedUser(userId: string): User | null {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    const cached = raw ? (JSON.parse(raw) as User) : null;
    return cached?.id === userId ? cached : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: User): void {
  try {
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(user));
  } catch {
    // Storage full or blocked: the app only loses its offline fallback.
  }
}

/**
 * AuthProvider
 *
 * Manages authentication state with Supabase Auth.
 * Falls back to demo mode when Supabase is not configured.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  const [profileStale, setProfileStale] = useState(false);
  const userRef = useRef<User | null>(null);

  /**
   * Supabase repeats its "signed in" event every time the person comes back
   * to the tab. Keep the same object when nothing changed, so pages don't
   * reload themselves in the middle of a drill.
   */
  const setUser = (next: User | null) => {
    if (JSON.stringify(userRef.current) === JSON.stringify(next)) return;
    userRef.current = next;
    setUserState(next);
  };

  /**
   * Load full profile data from Supabase and merge with user
   */
  const loadUserProfile = async (supabaseUser: SupabaseUser): Promise<User> => {
    const basicUser = mapSupabaseUserBasic(supabaseUser);

    if (!isSupabaseConfigured) {
      return basicUser;
    }

    let profile;
    try {
      profile = await getProfile(supabaseUser.id);
      setProfileStale(false);
    } catch {
      // No signal is not the same as a new account: use what we knew before
      // and try again shortly, instead of asking them to set up their profile.
      setProfileStale(true);
      const known = userRef.current?.id === supabaseUser.id ? userRef.current : null;
      return known ?? readCachedUser(supabaseUser.id) ?? basicUser;
    }

    if (profile) {
      setNeedsOnboarding(!profile.onboardingCompleted);
      const fullUser: User = {
        ...basicUser,
        name: profile.displayName || basicUser.name,
        avatarUrl: profile.avatarUrl || basicUser.avatarUrl,
        role: profile.role,
        onboardingCompleted: profile.onboardingCompleted,
        organization: profile.organization,
        isPremium: profile.isPremium,
      };
      if (profile.onboardingCompleted) writeCachedUser(fullUser);
      return fullUser;
    }

    // New user without profile data - needs onboarding
    setNeedsOnboarding(true);
    return basicUser;
  };

  /**
   * Refresh profile data (called after onboarding completion)
   */
  const refreshProfile = async () => {
    if (!isSupabaseConfigured) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const updatedUser = await loadUserProfile(session.user);
      setUser(updatedUser);
    }
  };

  // Profile couldn't be loaded: try again when back online, or in a while.
  useEffect(() => {
    if (!profileStale) return;
    const retry = () => void refreshProfile().catch(console.error);
    window.addEventListener('online', retry);
    const timer = setInterval(retry, PROFILE_RETRY_MS);
    return () => {
      window.removeEventListener('online', retry);
      clearInterval(timer);
    };
  }, [profileStale]);

  useEffect(() => {
    let isMounted = true;

    if (!isSupabaseConfigured) {
      // Demo mode: load from localStorage
      const savedUser = localStorage.getItem('adaptive-trainer-user');
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser) as User;
          if (isMounted) {
            setUser(parsed);
            setNeedsOnboarding(!parsed.onboardingCompleted);
          }
        } catch {
          localStorage.removeItem('adaptive-trainer-user');
        }
      }
      if (isMounted) setIsLoading(false);
      return;
    }

    // Get initial session and load profile
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!isMounted) return;
      if (session?.user) {
        const userWithProfile = await loadUserProfile(session.user);
        if (isMounted) setUser(userWithProfile);
      }
      if (isMounted) setIsLoading(false);
    }).catch((err: unknown) => {
      // Ignore abort errors from unmount
      if (!(err instanceof Error && err.name === 'AbortError')) {
        console.error('Session fetch error:', err);
      }
      if (isMounted) setIsLoading(false);
    });

    // Listen for auth changes.
    //
    // The callback must stay synchronous. Supabase runs it while holding its
    // internal auth lock, so awaiting any Supabase call in here (like the
    // profile query in loadUserProfile) waits on that same lock and never
    // finishes, which left the app stuck on the loading spinner.
    // setTimeout runs the profile load after the lock is released.
    // See https://supabase.com/docs/reference/javascript/auth-onauthstatechange
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event: string, session: Session | null) => {
        if (!isMounted) return;
        if (event === 'PASSWORD_RECOVERY') setIsRecoveringPassword(true);

        if (!session?.user) {
          setUser(null);
          setNeedsOnboarding(false);
          setIsRecoveringPassword(false);
          setProfileStale(false);
          setIsLoading(false);
          return;
        }

        const sessionUser = session.user;
        setTimeout(() => {
          if (!isMounted) return;
          loadUserProfile(sessionUser)
            .then((userWithProfile) => {
              if (isMounted) setUser(userWithProfile);
            })
            .catch((err: unknown) => {
              // Ignore abort errors
              if (err instanceof Error && err.name !== 'AbortError') {
                console.error('Auth state change error:', err);
              }
            })
            .finally(() => {
              if (isMounted) setIsLoading(false);
            });
        }, 0);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (!credentials.email || !credentials.password) {
        throw new Error('Email and password are required');
      }

      if (!isSupabaseConfigured) {
        // Demo mode
        await new Promise((resolve) => setTimeout(resolve, 500));
        const demoUser: User = {
          id: `demo-${Date.now()}`,
          email: credentials.email,
          name: credentials.email.split('@')[0] || 'User',
        };
        setUser(demoUser);
        localStorage.setItem('adaptive-trainer-user', JSON.stringify(demoUser));
        return;
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (authError) {
        throw new Error(authError.message);
      }

      if (data.user) {
        const userWithProfile = await loadUserProfile(data.user);
        setUser(userWithProfile);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    credentials: SignupCredentials
  ): Promise<'signed-in' | 'confirm-email'> => {
    setIsLoading(true);
    setError(null);

    try {
      if (!credentials.email || !credentials.password) {
        throw new Error('Email and password are required');
      }

      if (credentials.password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      if (!isSupabaseConfigured) {
        // Demo mode: treat signup as login
        await new Promise((resolve) => setTimeout(resolve, 500));
        const demoUser: User = {
          id: `demo-${Date.now()}`,
          email: credentials.email,
          name: credentials.displayName || credentials.email.split('@')[0] || 'User',
        };
        setUser(demoUser);
        localStorage.setItem('adaptive-trainer-user', JSON.stringify(demoUser));
        return 'signed-in';
      }

      // The confirmation link may be opened on another device, so it carries
      // the invite the person came from.
      const invite = peekPendingInvite();
      const { data, error: authError } = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          emailRedirectTo: `${window.location.origin}${invite ? `/join/${invite}` : '/'}`,
          data: {
            display_name: credentials.displayName || credentials.email.split('@')[0],
          },
        },
      });

      if (authError) {
        throw new Error(authError.message);
      }

      // Check if email confirmation is required
      if (data.user && !data.session) {
        return 'confirm-email';
      }

      if (data.user) {
        const userWithProfile = await loadUserProfile(data.user);
        setUser(userWithProfile);
      }
      return 'signed-in';
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Signup failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setError(null);

    if (!isSupabaseConfigured) {
      // Demo mode
      setUser(null);
      localStorage.removeItem('adaptive-trainer-user');
      return;
    }

    await syncService.signOut();
    localStorage.removeItem(PROFILE_CACHE_KEY);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error('Logout error:', signOutError);
    }
    setUser(null);
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (resetError) throw new Error(resetError.message);
  };

  const updatePassword = async (password: string): Promise<void> => {
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) throw new Error(updateError.message);
    setIsRecoveringPassword(false);
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        needsOnboarding,
        error,
        login,
        signup,
        logout,
        clearError,
        refreshProfile,
        isRecoveringPassword,
        sendPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/**
 * useAuth Hook
 *
 * Access auth state and methods from anywhere in the app.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
