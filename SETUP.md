# Environment Setup Guide

## Quick Start

1. **Create `.env.local` file** in the root directory:

```bash
# Copy the example file
cp .env.local.example .env.local
```

2. **Fill in your environment variables** in `.env.local`:

### Supabase Setup

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create a new project or select an existing one
3. Go to **Settings** → **API**
4. Copy the following values:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`

### Gemini API Setup

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key → `GEMINI_API_KEY`

### Cloudinary Setup

1. Go to [Cloudinary Dashboard](https://cloudinary.com/console)
2. Sign up or log in
3. Copy the following from your dashboard:
   - **Cloud name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET`

### Database Setup

1. In your Supabase project, go to **SQL Editor**
2. Copy and run the SQL schema from `supabase/schema.sql`
3. This will create all necessary tables and policies

### Enable Authentication

1. In Supabase, go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Configure email settings if needed

## Example `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

GEMINI_API_KEY=AIzaSy...

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=123456789
CLOUDINARY_API_SECRET=abcdefghijklmnop

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## After Setup

1. Install dependencies (if not done):
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000)

## Troubleshooting

### "Missing Supabase environment variables" error

- Make sure `.env.local` exists in the root directory
- Make sure variable names start with `NEXT_PUBLIC_` for client-side variables
- Restart the development server after adding environment variables
- Check that there are no typos in variable names

### Database errors

- Make sure you've run the SQL schema from `supabase/schema.sql`
- Check that RLS (Row Level Security) policies are enabled
- Verify your Supabase project is active

### Authentication errors

- Ensure Email provider is enabled in Supabase
- Check that your Supabase URLs and keys are correct

