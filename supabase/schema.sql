-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Pitches table
CREATE TABLE IF NOT EXISTS public.pitches (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  idea TEXT NOT NULL,
  tone TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'completed', 'failed')),
  name TEXT,
  tagline TEXT,
  pitch_content JSONB,
  audience_data JSONB,
  design_data JSONB,
  landing_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Pitch versions table for version history
CREATE TABLE IF NOT EXISTS public.pitch_versions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  pitch_id UUID REFERENCES public.pitches(id) ON DELETE CASCADE NOT NULL,
  version_number INTEGER NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(pitch_id, version_number)
);

-- Shares table for public sharing
CREATE TABLE IF NOT EXISTS public.shares (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  pitch_id UUID REFERENCES public.pitches(id) ON DELETE CASCADE NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Logs table for agent actions
CREATE TABLE IF NOT EXISTS public.logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  pitch_id UUID REFERENCES public.pitches(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  action TEXT NOT NULL,
  data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Rate limiting table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  count INTEGER DEFAULT 0,
  reset_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(user_id)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pitches_user_id ON public.pitches(user_id);
CREATE INDEX IF NOT EXISTS idx_pitches_status ON public.pitches(status);
CREATE INDEX IF NOT EXISTS idx_pitch_versions_pitch_id ON public.pitch_versions(pitch_id);
CREATE INDEX IF NOT EXISTS idx_shares_token ON public.shares(token);
CREATE INDEX IF NOT EXISTS idx_shares_pitch_id ON public.shares(pitch_id);
CREATE INDEX IF NOT EXISTS idx_logs_pitch_id ON public.logs(pitch_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_user_id ON public.rate_limits(user_id);

-- Row Level Security (RLS) Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitch_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Users: Users can read and update their own data
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Pitches: Users can only access their own pitches
CREATE POLICY "Users can view own pitches" ON public.pitches
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own pitches" ON public.pitches
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own pitches" ON public.pitches
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own pitches" ON public.pitches
  FOR DELETE USING (auth.uid() = user_id);

-- Pitch versions: Users can access versions of their pitches
CREATE POLICY "Users can view own pitch versions" ON public.pitch_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.pitches
      WHERE pitches.id = pitch_versions.pitch_id
      AND pitches.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create own pitch versions" ON public.pitch_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pitches
      WHERE pitches.id = pitch_versions.pitch_id
      AND pitches.user_id = auth.uid()
    )
  );

-- Shares: Public read access for valid tokens, users can manage their shares
CREATE POLICY "Public can view shares by token" ON public.shares
  FOR SELECT USING (
    token IS NOT NULL AND
    (expires_at IS NULL OR expires_at > NOW())
  );

CREATE POLICY "Users can create shares for own pitches" ON public.shares
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pitches
      WHERE pitches.id = shares.pitch_id
      AND pitches.user_id = auth.uid()
    )
  );

-- Logs: Users can view logs for their pitches
CREATE POLICY "Users can view own pitch logs" ON public.logs
  FOR SELECT USING (
    pitch_id IS NULL OR
    EXISTS (
      SELECT 1 FROM public.pitches
      WHERE pitches.id = logs.pitch_id
      AND pitches.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert logs" ON public.logs
  FOR INSERT WITH CHECK (true);

-- Rate limits: Users can view their own rate limits
CREATE POLICY "Users can view own rate limits" ON public.rate_limits
  FOR SELECT USING (auth.uid() = user_id);

