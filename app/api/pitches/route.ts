import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createGeminiClient } from '@/lib/providers/geminiClient'
import { createServiceClient } from '@/lib/supabase/server'
import { SupabaseTool } from '@/tools/SupabaseTool'
import { LoggerTool } from '@/tools/LoggerTool'
import { RateLimitTool } from '@/tools/RateLimitTool'
import { Orchestrator } from '@/agents/Orchestrator'

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { idea, tone } = body

    if (!idea || !tone) {
      return NextResponse.json(
        { error: 'Idea and tone are required' },
        { status: 400 }
      )
    }

    // Initialize tools
    const serviceClient = await createServiceClient()
    const supabaseTool = new SupabaseTool(serviceClient)
    const logger = new LoggerTool(serviceClient)
    const rateLimitTool = new RateLimitTool(serviceClient)

    // Check rate limit (gracefully handle if table doesn't exist)
    try {
      const rateLimitCheck = await rateLimitTool.checkRateLimit(user.id)
      if (!rateLimitCheck.allowed) {
        return NextResponse.json(
          { 
            error: 'Rate limit exceeded',
            resetAt: rateLimitCheck.resetAt.toISOString(),
          },
          { status: 429 }
        )
      }
    } catch (rateLimitError: any) {
      // If rate_limits table doesn't exist, log warning but continue
      console.warn('Rate limit check failed (table may not exist):', rateLimitError.message)
      // Continue without rate limiting - user should run schema.sql
    }

    // Create pitch record
    const pitch = await supabaseTool.savePitch({
      user_id: user.id,
      idea,
      tone,
      status: 'draft',
    })

    // Initialize orchestrator
    const geminiClient = createGeminiClient()
    const orchestrator = new Orchestrator(
      geminiClient,
      supabaseTool,
      logger,
      pitch.id,
      user.id
    )

    // Execute orchestrator asynchronously (fire and forget)
    // In production, you might want to use a queue system
    orchestrator.execute(idea, tone).catch(async (error) => {
      console.error('\n❌ Orchestrator error:', error)
      console.error('Error details:', {
        message: error?.message,
        stack: error?.stack?.substring(0, 500),
        pitchId: pitch.id,
        errorName: error?.name,
      })
      
      // Try to extract more specific error information
      if (error?.message) {
        console.error('Error message:', error.message)
        if (error.message.includes('model')) {
          console.error('⚠️  Model availability issue - Gemini 2.5 models may be overloaded')
        }
        if (error.message.includes('API key')) {
          console.error('⚠️  API key issue - check your GEMINI_API_KEY')
        }
      }
      
      // Update pitch status to failed
      try {
        await supabaseTool.updatePitch(pitch.id, { status: 'failed' })
        console.error(`✅ Pitch ${pitch.id} marked as failed`)
      } catch (updateError) {
        console.error('❌ Failed to update pitch status:', updateError)
      }
    })

    return NextResponse.json({
      pitchId: pitch.id,
      status: 'processing',
      message: 'Pitch generation started',
    })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get user's pitches
    const serviceClient = await createServiceClient()
    const supabaseTool = new SupabaseTool(serviceClient)
    const pitches = await supabaseTool.getUserPitches(user.id)

    return NextResponse.json({ pitches })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

