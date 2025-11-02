# PitchCraft - Tumhara AI Startup Partner

A bilingual (English + Roman Urdu) startup pitch generator using multi-agent orchestration with Gemini 2.5, Supabase, and Cloudinary.

## Features

- 🤖 **Multi-Agent AI System**: Orchestrated agents generate complete startup pitches
- 🌐 **Bilingual Support**: All content in English and Roman Urdu
- 🎨 **Modern UI**: Startup aesthetic with gradients, animations, and clean design
- 📊 **Complete Pitch Generation**: Name, tagline, elevator pitch, audience, design, and landing page
- 🔄 **Regeneration**: Regenerate individual sections on demand
- 📤 **Export & Share**: Share pitches via public links
- 🔐 **Authentication**: Secure user authentication with Supabase

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **UI**: TailwindCSS + ShadCN UI
- **AI**: Google Gemini 2.5 (Pro & Flash)
- **Database**: Supabase (PostgreSQL)
- **Storage**: Cloudinary
- **Auth**: Supabase Auth

## Setup Instructions

### 1. Clone and Install

```bash
npm install
```

### 2. Environment Variables

**IMPORTANT**: Create a `.env.local` file in the root directory (not `.env.example`). Next.js will automatically load this file.

Copy the example file if it exists, or create `.env.local` with:

```env
# REQUIRED: Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# REQUIRED: Gemini AI Configuration  
GEMINI_API_KEY=your_gemini_api_key

# REQUIRED: Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Optional: App URL (defaults to http://localhost:3000)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Where to get these values:**
- **Supabase**: Go to your project → Settings → API
- **Gemini**: https://makersuite.google.com/app/apikey
- **Cloudinary**: https://cloudinary.com/console

⚠️ **After creating/updating `.env.local`, restart your dev server!**

### 3. Supabase Setup

1. Create a new Supabase project
2. Run the SQL schema from `supabase/schema.sql` in your Supabase SQL editor
3. Enable email/password authentication in Supabase Auth settings

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── dashboard/         # User dashboard
│   ├── create/            # Pitch creation page
│   ├── result/[id]/       # Pitch results page
│   ├── share/[token]/     # Public share page
│   └── login/register/    # Auth pages
├── agents/                # AI agents
│   ├── IdeaAgent.ts
│   ├── NameTaglineAgent.ts
│   ├── PitchAgent.ts
│   ├── AudienceAgent.ts
│   ├── DesignAgent.ts
│   ├── LandingAgent.ts
│   ├── ExportAgent.ts
│   ├── RegenerateAgent.ts
│   └── Orchestrator.ts
├── tools/                 # Utility tools
│   ├── SupabaseTool.ts
│   ├── CloudinaryTool.ts
│   ├── PDFTool.ts
│   ├── LoggerTool.ts
│   └── RateLimitTool.ts
├── components/            # React components
│   ├── ui/               # ShadCN UI components
│   ├── Navigation.tsx
│   ├── PitchCard.tsx
│   ├── AgentLoader.tsx
│   ├── SectionCard.tsx
│   └── BilingualToggle.tsx
├── lib/                   # Utilities
│   ├── providers/        # Gemini client
│   └── supabase/         # Supabase clients
└── supabase/             # Database schema
    └── schema.sql
```

## How It Works

1. **User Input**: User provides startup idea and selects tone
2. **Orchestration**: Orchestrator coordinates multiple AI agents:
   - IdeaAgent: Enhances the initial idea
   - NameTaglineAgent: Generates name and tagline
   - PitchAgent: Creates elevator pitch
   - AudienceAgent: Defines target audience
   - DesignAgent: Suggests design direction
   - LandingAgent: Generates landing page content
3. **Storage**: All results saved to Supabase
4. **Display**: Results shown in organized sections with bilingual support
5. **Regeneration**: Users can regenerate individual sections
6. **Export**: Users can export and share pitches

## API Endpoints

- `POST /api/pitches` - Create new pitch
- `GET /api/pitches` - Get user's pitches
- `GET /api/pitches/[id]` - Get specific pitch
- `PUT /api/pitches/[id]` - Update pitch
- `POST /api/pitches/[id]/regenerate` - Regenerate section
- `POST /api/pitches/[id]/export` - Export and create share link
- `GET /api/share/[token]` - Get public pitch by token

## Deployment

### Vercel Deployment

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production

Make sure to set all environment variables in your hosting platform:
- Vercel: Project Settings → Environment Variables
- Update `NEXT_PUBLIC_APP_URL` to your production domain

## Notes

- PDF generation currently returns HTML. For actual PDF generation, integrate Puppeteer or a PDF service.
- Rate limiting is set to 10 pitches per hour per user (configurable).
- All AI-generated content includes disclaimers that it's for idea assistance only.

## License

MIT

