/**
 * Google Places API service for venue detection
 * 
 * Setup:
 * 1. Create a Google Cloud project
 * 2. Enable Places API (New)
 * 3. Create an API key and add it to your .env as EXPO_PUBLIC_GOOGLE_PLACES_API_KEY
 * 4. Restrict the key to your app's bundle ID for production
 */

import type { Coordinates, Venue } from '@/types';
import { supabase, Tables } from './supabase';

const PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';

// Place types relevant for nightlife
const NIGHTLIFE_TYPES = [
  'bar',
  'night_club',
  'pub', 
  'restaurant', // Some restaurants have bar areas
  'cafe', // Late-night cafes
];

// Raw response from Google Places API
interface PlaceResult {
  id: string;
  displayName: {
    text: string;
  };
  formattedAddress: string;
  location: {
    latitude: number;
    longitude: number;
  };
  types: string[];
  primaryType?: string;
}

interface NearbySearchResponse {
  places: PlaceResult[];
}

/**
 * Search for nearby nightlife venues using Google Places API (New)
 */
export async function searchNearbyVenues(
  coords: Coordinates,
  radiusMeters: number = 500
): Promise<Venue[]> {
  if (!PLACES_API_KEY) {
    console.warn('Google Places API key not configured');
    return [];
  }

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places:searchNearby',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': PLACES_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.types,places.primaryType',
        },
        body: JSON.stringify({
          includedTypes: NIGHTLIFE_TYPES,
          maxResultCount: 20,
          locationRestriction: {
            circle: {
              center: {
                latitude: coords.latitude,
                longitude: coords.longitude,
              },
              radius: radiusMeters,
            },
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Places API error: ${response.status}`);
    }

    const data: NearbySearchResponse = await response.json();
    
    if (!data.places || data.places.length === 0) {
      return [];
    }

    // Convert to our Venue type
    return data.places.map((place) => ({
      id: '', // Will be set after upserting to Supabase
      place_id: place.id,
      name: place.displayName.text,
      address: place.formattedAddress,
      lat: place.location.latitude,
      lng: place.location.longitude,
    }));
  } catch (error) {
    console.error('Error searching nearby venues:', error);
    return [];
  }
}

/**
 * Search for venues by text query (for manual search)
 */
export async function searchVenuesByText(
  query: string,
  coords?: Coordinates
): Promise<Venue[]> {
  if (!PLACES_API_KEY) {
    console.warn('Google Places API key not configured');
    return [];
  }

  try {
    const body: any = {
      textQuery: query,
      includedType: 'bar', // Bias towards nightlife
      maxResultCount: 10,
    };

    // Add location bias if coordinates provided
    if (coords) {
      body.locationBias = {
        circle: {
          center: {
            latitude: coords.latitude,
            longitude: coords.longitude,
          },
          radius: 5000, // 5km for text search
        },
      };
    }

    const response = await fetch(
      'https://places.googleapis.com/v1/places:searchText',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': PLACES_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.types',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      throw new Error(`Places API error: ${response.status}`);
    }

    const data: NearbySearchResponse = await response.json();
    
    if (!data.places || data.places.length === 0) {
      return [];
    }

    return data.places.map((place) => ({
      id: '',
      place_id: place.id,
      name: place.displayName.text,
      address: place.formattedAddress,
      lat: place.location.latitude,
      lng: place.location.longitude,
    }));
  } catch (error) {
    console.error('Error searching venues by text:', error);
    return [];
  }
}

/**
 * Upsert venue to our database
 * Returns the venue with our internal ID
 */
export async function upsertVenue(venue: Omit<Venue, 'id'>): Promise<Venue | null> {
  try {
    // Check if venue exists by place_id
    const { data: existing } = await supabase
      .from(Tables.VENUES)
      .select('*')
      .eq('place_id', venue.place_id)
      .single();

    if (existing) {
      return existing as Venue;
    }

    // Insert new venue
    const { data: inserted, error } = await supabase
      .from(Tables.VENUES)
      .insert({
        place_id: venue.place_id,
        name: venue.name,
        address: venue.address,
        lat: venue.lat,
        lng: venue.lng,
      })
      .select()
      .single();

    if (error) throw error;
    return inserted as Venue;
  } catch (error) {
    console.error('Error upserting venue:', error);
    return null;
  }
}

/**
 * Get active user count for a venue
 */
export async function getVenueActiveCount(venueId: string): Promise<number> {
  try {
    const { count } = await supabase
      .from(Tables.PRESENCE)
      .select('*', { count: 'exact', head: true })
      .eq('venue_id', venueId)
      .eq('is_visible', true)
      .gt('expires_at', new Date().toISOString());

    return count || 0;
  } catch (error) {
    return 0;
  }
}

/**
 * Find and save nearby venues, returning them with active counts
 */
export async function findAndSaveNearbyVenues(coords: Coordinates): Promise<Venue[]> {
  // Search for nearby venues
  const placesVenues = await searchNearbyVenues(coords);
  
  if (placesVenues.length === 0) {
    return [];
  }

  // Upsert all venues and get active counts
  const venuesWithIds = await Promise.all(
    placesVenues.map(async (venue) => {
      const saved = await upsertVenue(venue);
      if (!saved) return null;
      
      const activeCount = await getVenueActiveCount(saved.id);
      return { ...saved, active_count: activeCount };
    })
  );

  return venuesWithIds.filter((v): v is Venue => v !== null);
}

/**
 * Calculate distance between two coordinates in meters
 */
export function calculateDistance(
  coord1: Coordinates,
  coord2: Coordinates
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (coord1.latitude * Math.PI) / 180;
  const φ2 = (coord2.latitude * Math.PI) / 180;
  const Δφ = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const Δλ = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Find the closest venue to current location
 */
export function findClosestVenue(
  coords: Coordinates,
  venues: Venue[],
  maxDistanceMeters: number = 100
): Venue | null {
  if (venues.length === 0) return null;

  let closestVenue: Venue | null = null;
  let closestDistance = Infinity;

  for (const venue of venues) {
    const distance = calculateDistance(coords, {
      latitude: venue.lat,
      longitude: venue.lng,
    });

    if (distance < closestDistance && distance <= maxDistanceMeters) {
      closestVenue = venue;
      closestDistance = distance;
    }
  }

  return closestVenue;
}
