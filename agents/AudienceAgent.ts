import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const AudienceOutputSchema = z.object({
  primary_audience: z.object({
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    demographics: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    pain_points: z.array(z.object({
      en: z.string(),
      ur: z.string(),
    })).default([]),
  }),
  secondary_audience: z.object({
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  }).optional(),
  personas: z.array(z.object({
    name: z.string(),
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    goals: z.array(z.object({
      en: z.string(),
      ur: z.string(),
    })).default([]),
  })).default([]),
})

export type AudienceOutput = z.infer<typeof AudienceOutputSchema>

export class AudienceAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(idea: string, tone: string, pitch?: any, name?: string): Promise<AudienceOutput> {
    await this.logger.logAgentStart(this.pitchId, 'AudienceAgent', { idea, tone })

    try {
      const ideaContext = idea
      const problemContext = pitch?.problem?.en || ''

      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are a market research expert. Define the target audience for this startup.

Startup: ${name || 'this startup'}
Idea: ${ideaContext}
Problem: ${problemContext}
Tone: ${tone}

You MUST respond with valid JSON that includes ALL required fields:

{
  "primary_audience": {
    "description": {
      "en": "Primary audience description in English",
      "ur": "Primary audience description in Roman Urdu"
    },
    "demographics": {
      "en": "Demographics in English",
      "ur": "Demographics in Roman Urdu"
    },
    "pain_points": [
      {
        "en": "Pain point 1 in English",
        "ur": "Pain point 1 in Roman Urdu"
      }
    ]
  },
  "personas": [
    {
      "name": "Persona Name",
      "description": {
        "en": "Persona description in English",
        "ur": "Persona description in Roman Urdu"
      },
      "goals": [
        {
          "en": "Goal in English",
          "ur": "Goal in Roman Urdu"
        }
      ]
    }
  ],
  "secondary_audience": {
    "description": {
      "en": "Secondary audience (optional)",
      "ur": "Secondary audience (optional)"
    }
  }
}

Define:
1. Primary audience - detailed description, demographics, and key pain points (REQUIRED)
2. Secondary audience (optional) - if applicable
3. 2-3 user personas with names, descriptions, and goals (REQUIRED - array)

CRITICAL: Return ONLY valid JSON, no markdown. Primary audience and personas are REQUIRED.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        AudienceOutputSchema,
        {
          model: 'gemini-2.5-pro',
          temperature: 0.7,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'AudienceAgent', result)
      return result
    } catch (error: any) {
      console.error('AudienceAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'AudienceAgent', error)
      throw error
    }
  }
}

