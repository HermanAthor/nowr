-- Nowr App Database Schema
-- Run this in your Supabase SQL Editor to create all tables

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY, -- Clerk user ID
  alias TEXT NOT NULL,
  photo_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Users can read all profiles (for discovery)
CREATE POLICY "Users can view all profiles" ON public.users
  FOR SELECT USING (true);

-- Users can only update their own profile
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (id = current_setting('request.jwt.claims', true)::json->>'sub');

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (true); -- Clerk handles auth

-- ============================================
-- VENUES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id TEXT UNIQUE, -- Google Places ID
  name TEXT NOT NULL,
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view venues" ON public.venues
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert venues" ON public.venues
  FOR INSERT WITH CHECK (true);

-- ============================================
-- PRESENCE TABLE (Real-time)
-- ============================================
CREATE TABLE IF NOT EXISTS public.presence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  intent TEXT NOT NULL CHECK (intent IN ('chat', 'drink', 'hang', 'wing')),
  is_visible BOOLEAN DEFAULT true,
  wing_mode BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- One presence per user per venue
  UNIQUE(user_id, venue_id)
);

ALTER TABLE public.presence ENABLE ROW LEVEL SECURITY;

-- Users can view presence at their venue
CREATE POLICY "Users can view presence" ON public.presence
  FOR SELECT USING (is_visible = true);

-- Users can manage their own presence
CREATE POLICY "Users can manage own presence" ON public.presence
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- Index for real-time venue queries
CREATE INDEX IF NOT EXISTS idx_presence_venue ON public.presence(venue_id, is_visible) WHERE is_visible = true;
CREATE INDEX IF NOT EXISTS idx_presence_expires ON public.presence(expires_at);

-- ============================================
-- CHATS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user1_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user2_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique chat between two users
  UNIQUE(user1_id, user2_id),
  CHECK (user1_id < user2_id) -- Enforce ordering to prevent duplicates
);

ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own chats" ON public.chats
  FOR SELECT USING (
    user1_id = current_setting('request.jwt.claims', true)::json->>'sub' OR
    user2_id = current_setting('request.jwt.claims', true)::json->>'sub'
  );

CREATE POLICY "Users can create chats" ON public.chats
  FOR INSERT WITH CHECK (true);

-- ============================================
-- MESSAGES TABLE (Real-time)
-- ============================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages in their chats
CREATE POLICY "Users can view own messages" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.chats
      WHERE id = chat_id AND (
        user1_id = current_setting('request.jwt.claims', true)::json->>'sub' OR
        user2_id = current_setting('request.jwt.claims', true)::json->>'sub'
      )
    )
  );

CREATE POLICY "Users can send messages" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = current_setting('request.jwt.claims', true)::json->>'sub'
  );

CREATE INDEX IF NOT EXISTS idx_messages_chat ON public.messages(chat_id, created_at DESC);

-- ============================================
-- MEETUPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.meetups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES public.venues(id),
  initiator_id TEXT NOT NULL REFERENCES public.users(id),
  meet_spot TEXT, -- e.g., "by the bar", "entrance"
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'cancelled')),
  shared_with_contact TEXT, -- Phone/email of trusted contact
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.meetups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meetups" ON public.meetups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.chats
      WHERE id = chat_id AND (
        user1_id = current_setting('request.jwt.claims', true)::json->>'sub' OR
        user2_id = current_setting('request.jwt.claims', true)::json->>'sub'
      )
    )
  );

CREATE POLICY "Users can create meetups" ON public.meetups
  FOR INSERT WITH CHECK (
    initiator_id = current_setting('request.jwt.claims', true)::json->>'sub'
  );

CREATE POLICY "Users can update own meetups" ON public.meetups
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.chats
      WHERE id = chat_id AND (
        user1_id = current_setting('request.jwt.claims', true)::json->>'sub' OR
        user2_id = current_setting('request.jwt.claims', true)::json->>'sub'
      )
    )
  );

-- ============================================
-- BLOCKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(blocker_id, blocked_id)
);

ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own blocks" ON public.blocks
  FOR SELECT USING (blocker_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users can create blocks" ON public.blocks
  FOR INSERT WITH CHECK (blocker_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users can delete own blocks" ON public.blocks
  FOR DELETE USING (blocker_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- REPORTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('harassment', 'spam', 'inappropriate', 'fake', 'other')),
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports" ON public.reports
  FOR INSERT WITH CHECK (reporter_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Auto-cleanup expired presence
CREATE OR REPLACE FUNCTION cleanup_expired_presence()
RETURNS void AS $$
BEGIN
  DELETE FROM public.presence WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Enable realtime for presence and messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.presence;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
