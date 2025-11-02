// Environment variable checker - can be removed after setup
export function checkEnvVars() {
  const required = {
    'NEXT_PUBLIC_SUPABASE_URL': process.env.NEXT_PUBLIC_SUPABASE_URL,
    'NEXT_PUBLIC_SUPABASE_ANON_KEY': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    'SUPABASE_SERVICE_ROLE_KEY': process.env.SUPABASE_SERVICE_ROLE_KEY,
    'GEMINI_API_KEY': process.env.GEMINI_API_KEY,
  }

  const missing: string[] = []
  const empty: string[] = []

  for (const [key, value] of Object.entries(required)) {
    if (!value) {
      missing.push(key)
    } else if (value.trim() === '' || value.includes('your_') || value.includes('YOUR_')) {
      empty.push(key)
    }
  }

  if (missing.length > 0) {
    console.error('\n❌ Missing environment variables:')
    missing.forEach(key => console.error(`   - ${key}`))
  }

  if (empty.length > 0) {
    console.warn('\n⚠️  Environment variables appear to be placeholders:')
    empty.forEach(key => console.warn(`   - ${key}`))
  }

  if (missing.length === 0 && empty.length === 0) {
    console.log('\n✅ All required environment variables are set!')
  }

  return missing.length === 0 && empty.length === 0
}

