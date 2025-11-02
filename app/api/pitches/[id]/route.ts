import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { SupabaseTool } from '@/tools/SupabaseTool'

export async function GET(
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

    return NextResponse.json({ pitch })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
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

    // Parse updates
    const body = await request.json()
    const updates = {
      name: body.name,
      tagline: body.tagline,
      pitch_content: body.pitch_content,
      audience_data: body.audience_data,
      design_data: body.design_data,
      landing_data: body.landing_data,
    }

    // Update pitch
    const updated = await supabaseTool.updatePitch(resolvedParams.id, updates)

    return NextResponse.json({ pitch: updated })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

