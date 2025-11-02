import { z } from 'zod'
import { GeminiClient, ChatMessage } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'

const LandingOutputSchema = z.object({
  hero_section: z.object({
    headline: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    subheadline: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    cta_button: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  }),
  features: z.array(z.object({
    title: z.object({
      en: z.string(),
      ur: z.string(),
    }),
    description: z.object({
      en: z.string(),
      ur: z.string(),
    }),
  })).default([]),
  social_proof: z.object({
    en: z.string(),
    ur: z.string(),
  }).optional(),
  footer_cta: z.object({
    en: z.string(),
    ur: z.string(),
  }),
})

export type LandingOutput = z.infer<typeof LandingOutputSchema>

export class LandingAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId?: string

  constructor(geminiClient: GeminiClient, logger: LoggerTool, pitchId?: string) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
  }

  async process(
    idea: string,
    tone: string,
    name?: string,
    tagline?: string,
    pitch?: any,
    audience?: any
  ): Promise<LandingOutput> {
    await this.logger.logAgentStart(this.pitchId, 'LandingAgent', { idea, tone })

    try {
      const valueProp = pitch?.value_proposition?.en || ''
      const audienceDesc = audience?.primary_audience?.description?.en || ''

      const messages: ChatMessage[] = [
        {
          role: 'user',
          content: `You are a landing page copy expert. Create compelling landing page content for this startup.

Startup Name: ${name || 'this startup'}
Tagline: ${tagline || ''}
Value Proposition: ${valueProp}
Target Audience: ${audienceDesc}
Tone: ${tone}

You MUST respond with valid JSON that includes ALL of the following fields:

{
  "hero_section": {
    "headline": {
      "en": "Compelling headline in English",
      "ur": "Compelling headline in Roman Urdu"
    },
    "subheadline": {
      "en": "Subheadline in English",
      "ur": "Subheadline in Roman Urdu"
    },
    "cta_button": {
      "en": "CTA button text in English",
      "ur": "CTA button text in Roman Urdu"
    }
  },
  "features": [
    {
      "title": {
        "en": "Feature title in English",
        "ur": "Feature title in Roman Urdu"
      },
      "description": {
        "en": "Feature description in English",
        "ur": "Feature description in Roman Urdu"
      }
    }
  ],
  "footer_cta": {
    "en": "Footer CTA in English",
    "ur": "Footer CTA in Roman Urdu"
  },
  "social_proof": {
    "en": "Social proof statement (optional)",
    "ur": "Social proof statement (optional)"
  }
}

Create:
1. Hero section - compelling headline, subheadline, and CTA button text (REQUIRED)
2. 3-5 key features/benefits with titles and descriptions (REQUIRED - array)
3. Optional social proof statement
4. Footer CTA text (REQUIRED)

CRITICAL: Return ONLY valid JSON, no markdown. Hero section, features array, and footer_cta are REQUIRED.`,
        },
      ]

      const result = await this.geminiClient.generateStructuredOutput(
        messages,
        LandingOutputSchema,
        {
          model: 'gemini-2.5-pro',
          temperature: 0.8,
        }
      )

      await this.logger.logAgentComplete(this.pitchId, 'LandingAgent', result)
      return result
    } catch (error: any) {
      console.error('LandingAgent error:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      await this.logger.logAgentError(this.pitchId, 'LandingAgent', error)
      throw error
    }
  }
}

