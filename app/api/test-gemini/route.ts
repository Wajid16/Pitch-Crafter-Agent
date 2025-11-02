import { NextRequest, NextResponse } from 'next/server'
import { createGeminiClient } from '@/lib/providers/geminiClient'

export async function GET(request: NextRequest) {
  try {
    const geminiClient = createGeminiClient()
    
    // Test with a simple prompt
    const response = await geminiClient.chatCompletionsCreate({
      model: 'gemini-2.5-flash',
      messages: [
        {
          role: 'user',
          content: 'Say hello in JSON format: {"message": "your response"}',
        },
      ],
      response_format: { type: 'json_object' },
    })

    return NextResponse.json({
      success: true,
      model: response.model,
      message: response.choices[0]?.message?.content,
    })
  } catch (error: any) {
    console.error('Gemini test error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        stack: error.stack?.substring(0, 500),
      },
      { status: 500 }
    )
  }
}

