import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const DesignOutputSchema = z.object({
  color_palette: z.object({
    primary: z.string(),
    secondary: z.string(),
    accent: z.string(),
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  }),
  typography: z.object({
    heading: z.string(),
    body: z.string(),
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  }),
  style_direction: z.object({
    en: z.string(),
    ur: z.string(),
  }),
  visual_elements: z.array(z.object({
    en: z.string(),
    ur: z.string(),
  })).default([]),
  mood: z.object({
    en: z.string(),
    ur: z.string(),
  }),
})

export type DesignOutput = z.infer<typeof DesignOutputSchema>

export class DesignAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(idea: string, tone: string, name?: string, tagline?: string): Promise<DesignOutput> {
    await this.logger.logAgentStart(this.pitchId, 'DesignAgent', { idea, tone })

    try {
      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are a brand design expert. Suggest a visual design direction for this startup.

Startup Name: ${name || 'this startup'}
Tagline: ${tagline || ''}
Idea: ${idea}
Tone: ${tone}

You MUST respond with valid JSON that includes ALL of the following fields:

{
  "color_palette": {
    "primary": "#HEXCODE",
    "secondary": "#HEXCODE",
    "accent": "#HEXCODE",
    "description": {
      "en": "Color palette description in English",
      "ur": "Color palette description in Roman Urdu"
    }
  },
  "typography": {
    "heading": "Font Name",
    "body": "Font Name",
    "description": {
      "en": "Typography description in English",
      "ur": "Typography description in Roman Urdu"
    }
  },
  "style_direction": {
    "en": "Style direction in English",
    "ur": "Style direction in Roman Urdu"
  },
  "visual_elements": [
    {
      "en": "Visual element in English",
      "ur": "Visual element in Roman Urdu"
    }
  ],
  "mood": {
    "en": "Design mood in English",
    "ur": "Design mood in Roman Urdu"
  }
}

Suggest:
1. Color palette - primary, secondary, and accent colors (hex codes) (REQUIRED)
2. Typography - heading and body font recommendations (REQUIRED)
3. Style direction - overall visual aesthetic description (REQUIRED)
4. Key visual elements - what visual motifs should be used? (REQUIRED - array)
5. Overall mood - what feeling should the design evoke? (REQUIRED)

CRITICAL: Return ONLY valid JSON, no markdown. All fields are REQUIRED.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        DesignOutputSchema,
        {
          model: 'gemini-2.5-pro',
          temperature: 0.8,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'DesignAgent', result)
      return result
    } catch (error: any) {
      console.error('DesignAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'DesignAgent', error)
      throw error
    }
  }
}

