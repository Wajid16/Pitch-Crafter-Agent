import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const NameTaglineOutputSchema = z.object({
  name: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  tagline: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  alternatives: z.array(z.object({
    name: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    tagline: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  })).optional(),
})

export type NameTaglineOutput = z.infer<typeof NameTaglineOutputSchema>

export class NameTaglineAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(idea: string, tone: string, enhancedIdea?: any): Promise<NameTaglineOutput> {
    await this.logger.logAgentStart(this.pitchId, 'NameTaglineAgent', { idea, tone })

    try {
      const ideaContext = enhancedIdea 
        ? `Enhanced Idea:\nEnglish: ${enhancedIdea.enhanced_idea?.en || idea}\nRoman Urdu: ${enhancedIdea.enhanced_idea?.ur || idea}`
        : idea

      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are a branding expert. Create a compelling startup name and tagline for this idea.

${ideaContext}
Tone: ${tone}

You MUST respond with valid JSON that includes ALL of the following fields:

{
  "name": {
    "en": "Startup Name in English",
    "ur": "Startup Name in Roman Urdu"
  },
  "tagline": {
    "en": "Compelling tagline in English",
    "ur": "Compelling tagline in Roman Urdu"
  },
  "alternatives": [
    {
      "name": {
        "en": "Alternative name 1 in English",
        "ur": "Alternative name 1 in Roman Urdu"
      },
      "tagline": {
        "en": "Alternative tagline 1 in English",
        "ur": "Alternative tagline 1 in Roman Urdu"
      }
    }
  ]
}

Generate:
1. A catchy, memorable startup name (REQUIRED - must have both en and ur fields)
2. A compelling tagline that captures the essence (REQUIRED - must have both en and ur fields)
3. Optionally, 2-3 alternative name/tagline combinations

The name should be:
- Memorable and brandable
- Easy to pronounce in both languages
- Reflective of the startup's mission

CRITICAL: Return ONLY valid JSON, no markdown, no explanations. The "name" and "tagline" fields are REQUIRED.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        NameTaglineOutputSchema,
        {
          model: 'gemini-2.5-pro', // Use pro for creative content
          temperature: 0.9,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'NameTaglineAgent', result)
      return result
    } catch (error: any) {
      console.error('NameTaglineAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'NameTaglineAgent', error)
      throw error
    }
  }
}

