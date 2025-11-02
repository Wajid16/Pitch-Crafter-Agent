# Troubleshooting Pitch Creation

## Common Issues

### 1. Pitch Creation Fails

If pitch creation fails, check:

**Server Logs (Terminal where `npm run dev` is running):**
- Look for "Orchestrator error:" messages
- Look for "Gemini API error:" messages
- Look for "Failed to parse structured output:" messages

**Browser Console (F12):**
- Check for any error messages
- Look at Network tab to see if API calls are failing

### 2. Gemini API Model Errors

If you see model-related errors, the available Gemini models might be different. Try these:

Current models in use:
- `gemini-1.5-pro` (for main generation)
- `gemini-1.5-flash` (for quick drafts)

If these don't work, you might need:
- `gemini-pro` (older model)
- Check Google AI Studio for available models: https://makersuite.google.com/app/apikey

### 3. JSON Parsing Errors

If you see "Failed to parse structured output", it means:
- Gemini returned invalid JSON
- The response doesn't match the expected schema

Check server logs for the "Raw content" to see what Gemini actually returned.

### 4. Authentication Errors

If you see "Unauthorized":
- Make sure you're logged in
- Check that Supabase auth is working
- Try logging out and back in

### 5. Database Errors

If you see table errors:
- Make sure you ran the SQL schema from `supabase/schema.sql`
- Check that all tables exist in Supabase

## Getting Help

When reporting an issue, please include:

1. **The exact error message** (from browser or terminal)
2. **Server logs** (from the terminal running `npm run dev`)
3. **What you were trying to do** when it failed
4. **Your environment** (are you using the correct API keys?)

## Quick Debugging

1. Check server terminal for errors
2. Check browser console (F12 → Console tab)
3. Check Network tab in browser DevTools for failed requests
4. Verify all environment variables are set in `.env.local`
5. Verify database tables exist in Supabase

