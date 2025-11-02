import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { SupabaseTool } from '@/tools/SupabaseTool'
import { PDFTool } from '@/tools/PDFTool'
import { CloudinaryTool } from '@/tools/CloudinaryTool'
import { LoggerTool } from '@/tools/LoggerTool'
import { ExportAgent } from '@/agents/ExportAgent'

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
    const language = body.language || 'en'

    // Initialize tools
    const pdfTool = new PDFTool()
    const cloudinaryTool = new CloudinaryTool()
    const logger = new LoggerTool(serviceClient)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    // Create export agent
    const exportAgent = new ExportAgent(
      pdfTool,
      supabaseTool,
      cloudinaryTool,
      logger,
      resolvedParams.id,
      baseUrl
    )

    // Process export
    const result = await exportAgent.process(pitch, language as 'en' | 'ur')

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

