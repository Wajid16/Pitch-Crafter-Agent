import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { SupabaseTool } from '@/tools/SupabaseTool'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> | { token: string } }
) {
  try {
    // Get share by token
    const resolvedParams = await Promise.resolve(params)
    const serviceClient = await createServiceClient()
    const supabaseTool = new SupabaseTool(serviceClient)
    
    const share = await supabaseTool.getShareByToken(resolvedParams.token)
    
    // Get the actual pitch
    const pitch = await supabaseTool.getPitch(share.pitch_id)

    if (!pitch) {
      return NextResponse.json(
        { error: 'Pitch not found' },
        { status: 404 }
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

