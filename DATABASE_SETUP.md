# Database Setup Guide

## Quick Setup

The error you're seeing means the database tables haven't been created yet. Follow these steps:

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase project: https://supabase.com/dashboard
2. Click on **SQL Editor** in the left sidebar
3. Click **New query**

### Step 2: Run the Schema

1. Open the file `supabase/schema.sql` from this project
2. Copy **ALL** the SQL code (from the file)
3. Paste it into the Supabase SQL Editor
4. Click **Run** (or press Ctrl+Enter / Cmd+Enter)

### Step 3: Verify Tables Created

After running the schema, you should see these tables in the **Table Editor**:
- ✅ `users`
- ✅ `pitches`
- ✅ `pitch_versions`
- ✅ `shares`
- ✅ `logs`
- ✅ `rate_limits`

## Alternative: Run Schema in Parts

If you get errors, you can run the schema in parts:

### Part 1: Create Tables

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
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

-- Other tables...
-- (Continue with the rest from schema.sql)
```

### Part 2: Enable RLS

```sql
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
-- ... (rest of tables)
```

### Part 3: Create Policies

```sql
-- Add policies from schema.sql
```

## Troubleshooting

### Error: "relation already exists"

This means some tables already exist. The schema uses `CREATE TABLE IF NOT EXISTS`, so you can safely run it again.

### Error: "permission denied"

Make sure you're running the SQL as the database owner or with proper permissions.

### Error: "extension uuid-ossp does not exist"

Some Supabase projects may need this extension enabled. The schema includes `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"` which should handle this.

## After Setup

Once the tables are created:
1. ✅ The app will work correctly
2. ✅ Rate limiting will be active (10 pitches per hour)
3. ✅ All features will function properly

The error you're seeing will disappear once the `rate_limits` table exists!

