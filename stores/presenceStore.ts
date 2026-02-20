import { create } from 'zustand';
import { supabase, Tables, Channels } from '@/services/supabase';
import { useAuthStore } from './authStore';
import { getErrorMessage } from '@/utils/errors';
import type { Presence, Intent, Venue, User } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

// Helper to get current user ID from auth store
const getCurrentUserId = (): string | null => {
  return useAuthStore.getState().clerkId;
};

// Default presence duration: 2 hours
const PRESENCE_DURATION_MS = 2 * 60 * 60 * 1000;

interface PresenceState {
  // Current user's presence
  isVisible: boolean;
  intent: Intent | null;
  wingMode: boolean;
  expiresAt: string | null;
  
  // Other users at current venue
  nearbyUsers: (Presence & { user: User })[];
  isLoading: boolean;
  
  // Realtime subscription
  channel: RealtimeChannel | null;
  
  // Actions
  goLive: (venue: Venue, intent: Intent, wingMode?: boolean) => Promise<{ error: Error | null }>;
  goOffline: () => Promise<void>;
  updateIntent: (intent: Intent) => Promise<void>;
  toggleWingMode: () => Promise<void>;
  subscribeToVenue: (venueId: string) => void;
  unsubscribe: () => void;
  fetchNearbyUsers: (venueId: string) => Promise<void>;
}

export const usePresenceStore = create<PresenceState>((set, get) => ({
  isVisible: false,
  intent: null,
  wingMode: false,
  expiresAt: null,
  nearbyUsers: [],
  isLoading: false,
  channel: null,

  goLive: async (venue, intent, wingMode = false) => {
    try {
      const userId = getCurrentUserId();
      if (!userId) throw new Error('Please sign in to go live');

      const expiresAt = new Date(Date.now() + PRESENCE_DURATION_MS).toISOString();
      
      // Upsert presence (insert or update if exists)
      const { error } = await supabase
        .from(Tables.PRESENCE)
        .upsert({
          user_id: userId,
          venue_id: venue.id,
          intent,
          is_visible: true,
          wing_mode: wingMode,
          expires_at: expiresAt,
        }, {
          onConflict: 'user_id',
        });

      if (error) {
        console.error('[goLive] Error:', error);
        throw new Error(getErrorMessage(error));
      }

      set({
        isVisible: true,
        intent,
        wingMode,
        expiresAt,
      });

      // Subscribe to venue presence updates
      get().subscribeToVenue(venue.id);
      
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : getErrorMessage(error);
      return { error: new Error(message) };
    }
  },

  goOffline: async () => {
    try {
      const userId = getCurrentUserId();
      if (!userId) return;

      await supabase
        .from(Tables.PRESENCE)
        .update({ is_visible: false })
        .eq('user_id', userId);

      get().unsubscribe();
      
      set({
        isVisible: false,
        intent: null,
        wingMode: false,
        expiresAt: null,
        nearbyUsers: [],
      });
    } catch (error) {
      console.error('Error going offline:', error);
    }
  },

  updateIntent: async (intent) => {
    const userId = getCurrentUserId();
    if (!userId) return;

    await supabase
      .from(Tables.PRESENCE)
      .update({ intent })
      .eq('user_id', userId);

    set({ intent });
  },

  toggleWingMode: async () => {
    const { wingMode } = get();
    const userId = getCurrentUserId();
    if (!userId) return;

    await supabase
      .from(Tables.PRESENCE)
      .update({ wing_mode: !wingMode })
      .eq('user_id', userId);

    set({ wingMode: !wingMode });
  },

  subscribeToVenue: (venueId) => {
    // Unsubscribe from previous channel if exists
    get().unsubscribe();

    const channel = supabase
      .channel(Channels.presence(venueId))
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: Tables.PRESENCE,
          filter: `venue_id=eq.${venueId}`,
        },
        () => {
          // Refetch nearby users on any presence change
          get().fetchNearbyUsers(venueId);
        }
      )
      .subscribe();

    set({ channel });
    
    // Initial fetch
    get().fetchNearbyUsers(venueId);
  },

  unsubscribe: () => {
    const { channel } = get();
    if (channel) {
      supabase.removeChannel(channel);
      set({ channel: null });
    }
  },

  fetchNearbyUsers: async (venueId) => {
    set({ isLoading: true });
    try {
      const currentUserId = getCurrentUserId();
      
      const { data, error } = await supabase
        .from(Tables.PRESENCE)
        .select(`
          *,
          user:users(*)
        `)
        .eq('venue_id', venueId)
        .eq('is_visible', true)
        .gt('expires_at', new Date().toISOString())
        .neq('user_id', currentUserId || '');

      if (error) throw error;
      
      set({ nearbyUsers: (data || []) as (Presence & { user: User })[] });
    } catch (error) {
      console.error('Error fetching nearby users:', error);
    } finally {
      set({ isLoading: false });
    }
  },
}));
