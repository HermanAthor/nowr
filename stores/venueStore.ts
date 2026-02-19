import { create } from 'zustand';
import { supabase, Tables } from '@/services/supabase';
import type { Venue, Coordinates } from '@/types';

interface VenueState {
  nearbyVenues: Venue[];
  currentVenue: Venue | null;
  isLoading: boolean;
  
  // Actions
  fetchNearbyVenues: (coords: Coordinates) => Promise<void>;
  setCurrentVenue: (venue: Venue | null) => void;
  getVenueById: (venueId: string) => Promise<Venue | null>;
}

export const useVenueStore = create<VenueState>((set, get) => ({
  nearbyVenues: [],
  currentVenue: null,
  isLoading: false,

  fetchNearbyVenues: async (coords) => {
    set({ isLoading: true });
    try {
      // Fetch venues within ~500m radius
      // Note: In production, use PostGIS or a proper geospatial query
      const { data, error } = await supabase
        .from(Tables.VENUES)
        .select('*')
        .gte('lat', coords.latitude - 0.005)
        .lte('lat', coords.latitude + 0.005)
        .gte('lng', coords.longitude - 0.005)
        .lte('lng', coords.longitude + 0.005);

      if (error) throw error;
      
      // Get active counts for each venue
      const venuesWithCounts = await Promise.all(
        (data || []).map(async (venue) => {
          const { count } = await supabase
            .from(Tables.PRESENCE)
            .select('*', { count: 'exact', head: true })
            .eq('venue_id', venue.id)
            .eq('is_visible', true)
            .gt('expires_at', new Date().toISOString());
          
          return { ...venue, active_count: count || 0 } as Venue;
        })
      );

      set({ nearbyVenues: venuesWithCounts });
    } catch (error) {
      console.error('Error fetching venues:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setCurrentVenue: (venue) => {
    set({ currentVenue: venue });
  },

  getVenueById: async (venueId) => {
    const { data, error } = await supabase
      .from(Tables.VENUES)
      .select('*')
      .eq('id', venueId)
      .single();

    if (error) return null;
    return data as Venue;
  },
}));
