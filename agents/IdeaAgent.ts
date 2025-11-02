import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const IdeaOutputSchema = z.object({
  enhanced_idea: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  key_points: z.array(z.object({
    en: z.string(),
    ur: z.string(),
  })).default([]),
  potential_challenges: z.array(z.object({
    en: z.string(),
    ur: z.string(),
  })).default([]),
})

export type IdeaOutput = z.infer<typeof IdeaOutputSchema>

export class IdeaAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(idea: string, tone: string): Promise<IdeaOutput> {
    await this.logger.logAgentStart(this.pitchId, 'IdeaAgent', { idea, tone })

    try {
      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are an expert startup consultant. Analyze and enhance this startup idea.

User's Idea: "${idea}"
Tone: ${tone}

You MUST respond with valid JSON that includes ALL of the following fields:

{
  "enhanced_idea": {
    "en": "English enhanced idea text here",
    "ur": "Roman Urdu enhanced idea text here"
  },
  "key_points": [
    {
      "en": "First key point in English",
      "ur": "Pehla key point Roman Urdu mein"
    },
    {
      "en": "Second key point in English",
      "ur": "Dusra key point Roman Urdu mein"
    }
  ],
  "potential_challenges": [
    {
      "en": "First challenge in English",
      "ur": "Pehla challenge Roman Urdu mein"
    }
  ]
}

Provide:
1. An enhanced version of the idea in both English and Roman Urdu
2. 3-5 key points that make this idea compelling (array of objects with en and ur)
3. 2-3 potential challenges to consider (array of objects with en and ur)

CRITICAL: Return ONLY valid JSON, no markdown, no explanations, just the JSON object.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        IdeaOutputSchema,
        {
          model: 'gemini-2.5-flash', // Use flash for initial drafts
          temperature: 0.8,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'IdeaAgent', result)
      return result
    } catch (error: any) {
      console.error('IdeaAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'IdeaAgent', error)
      throw error
    }
  }
}

