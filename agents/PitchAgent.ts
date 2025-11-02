import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const PitchOutputSchema = z.object({
  elevator_pitch: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  problem: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  solution: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  value_proposition: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  call_to_action: z.object({
    en: z.string(),
    ur: z.string(),
  }),
})

export type PitchOutput = z.infer<typeof PitchOutputSchema>

export class PitchAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(idea: string, tone: string, name?: string, tagline?: string, enhancedIdea?: any): Promise<PitchOutput> {
    await this.logger.logAgentStart(this.pitchId, 'PitchAgent', { idea, tone })

    try {
      const ideaContext = enhancedIdea?.enhanced_idea?.en || idea
      const nameContext = name || 'this startup'
      const taglineContext = tagline || ''

      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are a pitch deck expert. Create a compelling elevator pitch for this startup.

Startup Name: ${nameContext}
Tagline: ${taglineContext}
Idea: ${ideaContext}
Tone: ${tone}

You MUST respond with valid JSON that includes ALL of the following fields:

{
  "elevator_pitch": {
    "en": "30-60 second elevator pitch in English (2-3 sentences)",
    "ur": "30-60 second elevator pitch in Roman Urdu (2-3 sentences)"
  },
  "problem": {
    "en": "Problem statement in English",
    "ur": "Problem statement in Roman Urdu"
  },
  "solution": {
    "en": "Solution description in English",
    "ur": "Solution description in Roman Urdu"
  },
  "value_proposition": {
    "en": "Value proposition in English",
    "ur": "Value proposition in Roman Urdu"
  },
  "call_to_action": {
    "en": "Call to action in English",
    "ur": "Call to action in Roman Urdu"
  }
}

Create:
1. A 30-60 second elevator pitch (REQUIRED - must have both en and ur)
2. Problem statement - what problem are we solving? (REQUIRED)
3. Solution - how does this startup solve it? (REQUIRED)
4. Value proposition - what makes this unique? (REQUIRED)
5. Call to action - what should the audience do? (REQUIRED)

CRITICAL: Return ONLY valid JSON, no markdown, no explanations. All fields are REQUIRED.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        PitchOutputSchema,
        {
          model: 'gemini-2.5-pro',
          temperature: 0.8,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'PitchAgent', result)
      return result
    } catch (error: any) {
      console.error('PitchAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'PitchAgent', error)
      throw error
    }
  }
}

