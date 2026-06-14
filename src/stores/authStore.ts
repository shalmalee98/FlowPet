import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  createDemoProfile,
  clearDemoSession,
  loadDemoSession,
  saveDemoSession,
  updateDemoProfile,
  DEMO_USER_ID,
} from '@/lib/demo';
import { Profile } from '@/types';
import { identifyUser, resetAnalytics, trackEvent } from '@/lib/posthog';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isDemoMode: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  loadProfile: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

function createDemoUser(): User {
  return {
    id: DEMO_USER_ID,
    email: 'demo@flowpet.app',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
  } as User;
}

function createDemoAuthSession(): Session {
  return {
    access_token: 'demo',
    refresh_token: 'demo',
    expires_in: 3600,
    token_type: 'bearer',
    user: createDemoUser(),
  } as Session;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isDemoMode: false,
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    if (!isSupabaseConfigured()) {
      const demoSession = await loadDemoSession();
      if (demoSession) {
        const profile = createDemoProfile(demoSession.onboarding_completed);
        set({
          session: createDemoAuthSession(),
          user: createDemoUser(),
          profile,
          isDemoMode: true,
          isInitialized: true,
        });
      } else {
        set({ isInitialized: true });
      }
      return;
    }

    const supabase = getSupabase();
    const { data: { session } } = await supabase.auth.getSession();
    set({ session, user: session?.user ?? null, isInitialized: true, isDemoMode: false });

    if (session?.user) {
      identifyUser(session.user.id, { email: session.user.email ?? '' });
      await get().loadProfile();
    }

    supabase.auth.onAuthStateChange(async (_event, session) => {
      set({ session, user: session?.user ?? null, isDemoMode: false });
      if (session?.user) {
        identifyUser(session.user.id);
        await get().loadProfile();
      } else {
        set({ profile: null });
        resetAnalytics();
      }
    });
  },

  signIn: async (email, password) => {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase not configured. Use "Try Demo Mode" instead.');
    }
    set({ isLoading: true });
    try {
      const { error } = await getSupabase().auth.signInWithPassword({ email, password });
      if (error) throw error;
      trackEvent('user_signed_in');
    } finally {
      set({ isLoading: false });
    }
  },

  signUp: async (email, password) => {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase not configured. Use "Try Demo Mode" instead.');
    }
    set({ isLoading: true });
    try {
      const { error } = await getSupabase().auth.signUp({ email, password });
      if (error) throw error;
      trackEvent('user_signed_up');
    } finally {
      set({ isLoading: false });
    }
  },

  signInDemo: async () => {
    set({ isLoading: true });
    try {
      await saveDemoSession({ email: 'demo@flowpet.app', onboarding_completed: false });
      const profile = createDemoProfile(false);
      set({
        session: createDemoAuthSession(),
        user: createDemoUser(),
        profile,
        isDemoMode: true,
      });
      trackEvent('demo_mode_started');
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    if (get().isDemoMode) {
      await clearDemoSession();
      set({ session: null, user: null, profile: null, isDemoMode: false });
    } else if (isSupabaseConfigured()) {
      await getSupabase().auth.signOut();
    }
    resetAnalytics();
    trackEvent('user_signed_out');
  },

  loadProfile: async () => {
    const user = get().user;
    if (!user) return;

    if (get().isDemoMode) {
      const demoSession = await loadDemoSession();
      set({ profile: createDemoProfile(demoSession?.onboarding_completed ?? false) });
      return;
    }

    const { data, error } = await getSupabase()
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!error && data) set({ profile: data });
  },

  updateProfile: async (updates) => {
    const user = get().user;
    if (!user) return;

    if (get().isDemoMode) {
      const profile = await updateDemoProfile(updates);
      set({ profile });
      return;
    }

    const { data, error } = await getSupabase()
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (!error && data) set({ profile: data });
  },
}));
