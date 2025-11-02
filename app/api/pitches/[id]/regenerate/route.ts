import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { createGeminiClient } from '@/lib/providers/geminiClient'
import { SupabaseTool } from '@/tools/SupabaseTool'
import { LoggerTool } from '@/tools/LoggerTool'
import { RegenerateAgent, SectionType } from '@/agents/RegenerateAgent'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    // Get authenticated user
    const resolvedParams = await Promise.resolve(params)
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get pitch
    const serviceClient = await createServiceClient()
    const supabaseTool = new SupabaseTool(serviceClient)
    const pitch = await supabaseTool.getPitch(resolvedParams.id)

    // Check ownership
    if (pitch.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    // Parse request
    const body = await request.json()
    const { section } = body

    if (!section || !['idea', 'name', 'pitch', 'audience', 'design', 'landing'].includes(section)) {
      return NextResponse.json(
        { error: 'Invalid section. Must be one of: idea, name, pitch, audience, design, landing' },
        { status: 400 }
      )
    }

    // Initialize tools
    const geminiClient = createGeminiClient()
    const logger = new LoggerTool(serviceClient)

    // Create regenerate agent
    const regenerateAgent = new RegenerateAgent(
      geminiClient,
      logger,
      resolvedParams.id,
      pitch
    )

    // Regenerate section
    const result = await regenerateAgent.regenerateSection(
      section as SectionType,
      pitch.idea,
      pitch.tone
    )

    // Update pitch with new data
    const updates: any = {}
    switch (section) {
      case 'idea':
        updates.pitch_content = { ...pitch.pitch_content, idea: result }
        break
      case 'name':
        updates.name = result.name.en
        updates.tagline = result.tagline.en
        break
      case 'pitch':
        updates.pitch_content = { ...pitch.pitch_content, ...result }
        break
      case 'audience':
        updates.audience_data = result
        break
      case 'design':
        updates.design_data = result
        break
      case 'landing':
        updates.landing_data = result
        break
    }

    await supabaseTool.updatePitch(resolvedParams.id, updates)

    return NextResponse.json({
      section,
      result,
      message: 'Section regenerated successfully',
    })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

