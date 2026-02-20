import { create } from 'zustand';
import { supabase, Tables } from '@/services/supabase';
import { findAndSaveNearbyVenues, findClosestVenue } from '@/services/places';
import type { Venue, Coordinates } from '@/types';

interface VenueState {
  nearbyVenues: Venue[];
  currentVenue: Venue | null;
  detectedVenue: Venue | null; // Auto-detected closest venue
  isLoading: boolean;
  lastFetchCoords: Coordinates | null;
  
  // Actions
  fetchNearbyVenues: (coords: Coordinates) => Promise<void>;
  setCurrentVenue: (venue: Venue | null) => void;
  autoDetectVenue: (coords: Coordinates) => void;
  getVenueById: (venueId: string) => Promise<Venue | null>;
  clearVenues: () => void;
}

export const useVenueStore = create<VenueState>((set, get) => ({
  nearbyVenues: [],
  currentVenue: null,
  detectedVenue: null,
  isLoading: false,
  lastFetchCoords: null,

  fetchNearbyVenues: async (coords) => {
    set({ isLoading: true });
    try {
      // Use Places API to find nearby venues
      const venues = await findAndSaveNearbyVenues(coords);
      
      // Sort by active count (most active first)
      const sortedVenues = venues.sort((a, b) => 
        (b.active_count || 0) - (a.active_count || 0)
      );
      
      set({ 
        nearbyVenues: sortedVenues,
        lastFetchCoords: coords,
      });
      
      // Auto-detect closest venue
      get().autoDetectVenue(coords);
    } catch (error) {
      console.error('Error fetching venues:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setCurrentVenue: (venue) => {
    set({ currentVenue: venue });
  },

  autoDetectVenue: (coords) => {
    const { nearbyVenues, currentVenue } = get();
    
    // Find closest venue within 100m
    const closest = findClosestVenue(coords, nearbyVenues, 100);
    
    set({ detectedVenue: closest });
    
    // Auto-set as current venue if none selected
    if (!currentVenue && closest) {
      set({ currentVenue: closest });
    }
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

  clearVenues: () => {
    set({
      nearbyVenues: [],
      currentVenue: null,
      detectedVenue: null,
      lastFetchCoords: null,
    });
  },
}));
