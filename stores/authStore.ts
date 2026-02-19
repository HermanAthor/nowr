import { create } from 'zustand';
import { supabase, Tables } from '@/services/supabase';
import { getErrorMessage } from '@/utils/errors';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  clerkId: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isNewUser: boolean;
  
  // Actions
  setClerkUser: (clerkId: string, email?: string) => Promise<void>;
  clearAuth: () => void;
  fetchUserProfile: (clerkId: string) => Promise<User | null>;
  createUserProfile: (clerkId: string, alias: string) => Promise<{ error: Error | null }>;
  updateUserProfile: (updates: Partial<User>) => Promise<{ error: Error | null }>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  clerkId: null,
  isLoading: false,
  isAuthenticated: false,
  isNewUser: false,

  setClerkUser: async (clerkId, email) => {
    set({ isLoading: true, clerkId });
    try {
      // Check if user profile exists in Supabase
      const existingUser = await get().fetchUserProfile(clerkId);
      
      if (existingUser) {
        set({ 
          user: existingUser, 
          isAuthenticated: true, 
          isNewUser: false,
          isLoading: false 
        });
      } else {
        // New user - needs onboarding
        set({ 
          isAuthenticated: true, 
          isNewUser: true,
          isLoading: false 
        });
      }
    } catch (error) {
      console.error('Error setting clerk user:', error);
      set({ isLoading: false });
    }
  },

  clearAuth: () => {
    set({ 
      user: null, 
      clerkId: null, 
      isAuthenticated: false, 
      isNewUser: false 
    });
  },

  fetchUserProfile: async (clerkId) => {
    const { data, error } = await supabase
      .from(Tables.USERS)
      .select('*')
      .eq('id', clerkId)
      .single();

    if (!error && data) {
      return data as User;
    }
    return null;
  },

  createUserProfile: async (clerkId, alias) => {
    try {
      const { error } = await supabase.from(Tables.USERS).insert({
        id: clerkId,
        alias,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (error) {
        // Log raw error for debugging
        if (__DEV__) console.error('[createUserProfile]', error);
        throw new Error(getErrorMessage(error));
      }
      
      // Fetch the created profile
      const user = await get().fetchUserProfile(clerkId);
      if (user) {
        set({ user, isNewUser: false });
      }
      
      return { error: null };
    } catch (error) {
      // Return user-friendly error
      const message = error instanceof Error ? error.message : getErrorMessage(error);
      return { error: new Error(message) };
    }
  },

  updateUserProfile: async (updates) => {
    const { user, clerkId } = get();
    if (!clerkId) return { error: new Error('Please sign in to continue') };

    try {
      const { error } = await supabase
        .from(Tables.USERS)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', clerkId);

      if (error) {
        if (__DEV__) console.error('[updateUserProfile]', error);
        throw new Error(getErrorMessage(error));
      }
      
      if (user) {
        set({ user: { ...user, ...updates } });
      }
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : getErrorMessage(error);
      return { error: new Error(message) };
    }
  },
}));
