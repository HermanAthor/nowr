// User intent options for presence
export type Intent = 'chat' | 'drink' | 'hangout' | 'wingperson';

// Meetup status
export type MeetupStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

// User profile
export interface User {
  id: string;
  alias: string;
  photo_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

// Real-time presence at a venue
export interface Presence {
  id: string;
  user_id: string;
  venue_id: string;
  intent: Intent;
  is_visible: boolean;
  wing_mode: boolean;
  expires_at: string;
  created_at: string;
  // Joined data
  user?: User;
}

// Venue information
export interface Venue {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  place_id: string; // Google Places or Foursquare ID
  // Computed fields
  active_count?: number;
}

// Chat conversation between two users
export interface Chat {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
  // Joined data
  other_user?: User;
  last_message?: Message;
}

// Individual message in a chat
export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

// Meetup confirmation
export interface Meetup {
  id: string;
  chat_id: string;
  venue_id: string;
  meet_spot: string | null;
  status: MeetupStatus;
  shared_with_contact: string | null;
  created_at: string;
  // Joined data
  venue?: Venue;
  other_user?: User;
}

// Block record
export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  reason: string | null;
  created_at: string;
}

// Report record
export interface Report {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

// Location coordinates
export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Auth state
export interface AuthState {
  user: User | null;
  session: { access_token: string; refresh_token: string } | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// Presence state for current user
export interface UserPresenceState {
  currentVenue: Venue | null;
  intent: Intent | null;
  isVisible: boolean;
  wingMode: boolean;
  expiresAt: string | null;
}
