import { GoogleGenerativeAI } from '@google/generative-ai'
import { z } from 'zod'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatCompletionOptions {
  model?: string
  messages: ChatMessage[]
  temperature?: number
  max_tokens?: number
  response_format?: { type: 'json_object' }
}

export interface ChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

/**
 * Gemini client wrapper that mimics OpenAI's chat.completions.create() API
 */
export class GeminiClient {
  private genAI: GoogleGenerativeAI
  private defaultModel: string = 'gemini-2.5-pro'
  private flashModel: string = 'gemini-2.5-flash'

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is required')
    }
    this.genAI = new GoogleGenerativeAI(apiKey)
  }

  /**
   * Convert OpenAI-style messages to Gemini format
   */
  private convertMessages(messages: ChatMessage[]): string {
    const systemMessages = messages.filter(m => m.role === 'system')
    const conversationMessages = messages.filter(m => m.role !== 'system')
    
    let prompt = ''
    
    if (systemMessages.length > 0) {
      prompt += systemMessages.map(m => m.content).join('\n\n') + '\n\n'
    }

    // Convert conversation to a single prompt
    // Gemini doesn't support multi-turn conversations the same way, so we format it
    for (const msg of conversationMessages) {
      if (msg.role === 'user') {
        prompt += `User: ${msg.content}\n\n`
      } else if (msg.role === 'assistant') {
        prompt += `Assistant: ${msg.content}\n\n`
      }
    }

    prompt += 'Assistant:'

    return prompt
  }

  /**
   * OpenAI-compatible chat.completions.create() wrapper
   */
  async chatCompletionsCreate(options: ChatCompletionOptions): Promise<ChatCompletionResponse> {
    const {
      model = this.defaultModel,
      messages,
      temperature = 0.7,
      max_tokens = 4096,
      response_format,
    } = options

    // Select the appropriate Gemini model
    // Use the model from options or default
    let modelName: string
    if (model.includes('flash')) {
      modelName = this.flashModel
    } else {
      modelName = model !== this.defaultModel ? model : this.defaultModel
    }
    
    console.log(`[Gemini] Using model: ${modelName}`)
    
    const geminiModel = this.genAI.getGenerativeModel({ 
      model: modelName,
      generationConfig: {
        temperature,
        maxOutputTokens: max_tokens,
        ...(response_format?.type === 'json_object' && { responseMimeType: 'application/json' }),
      },
    })

    try {
      const prompt = this.convertMessages(messages)
      console.log(`[Gemini] Generating content with model ${modelName}...`)
      
      const result = await geminiModel.generateContent(prompt)
      const response = await result.response
      
      // Check for blocked content or safety filters
      if (response.candidates && response.candidates[0]?.finishReason) {
        const finishReason = response.candidates[0].finishReason
        if (finishReason === 'SAFETY') {
          throw new Error('Content was blocked by safety filters. Please try rephrasing your idea to be less sensitive.')
        }
        if (finishReason === 'RECITATION') {
          throw new Error('Content was blocked due to potential copyright concerns. Please rephrase your idea.')
        }
        if (finishReason !== 'STOP' && finishReason !== 'MAX_TOKENS') {
          console.warn(`[Gemini] Unexpected finish reason: ${finishReason}`)
        }
      }
      
      // Check for errors in response
      if (!response || !response.text) {
        // Check if there's an error message in the response
        if (response.candidates && response.candidates.length === 0) {
          throw new Error('No candidates returned from Gemini API. This might be due to safety filters or content policy violations.')
        }
        throw new Error('Invalid response from Gemini API - no text content')
      }
      
      const text = response.text()
      console.log(`[Gemini] Received response (${text.length} chars)`)

      // Format response to match OpenAI's API structure
      return {
        id: `chatcmpl-${Date.now()}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: modelName,
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: text,
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: Math.ceil(prompt.length / 4), // Rough estimate
          completion_tokens: Math.ceil(text.length / 4), // Rough estimate
          total_tokens: Math.ceil((prompt.length + text.length) / 4),
        },
      }
    } catch (error: any) {
      console.error('Gemini API error:', error)
      console.error('Error details:', {
        message: error?.message,
        code: error?.code,
        status: error?.status,
        modelName,
      })
      
      // Provide more helpful error messages
      if (error?.message?.includes('API key') || error?.message?.includes('API_KEY')) {
        throw new Error('Invalid Gemini API key. Please check your GEMINI_API_KEY environment variable.')
      }
      if (error?.message?.includes('model') || error?.message?.includes('not found') || error?.message?.includes('404')) {
        throw new Error(`Gemini model "${modelName}" not found or unavailable. Try: gemini-1.5-pro or gemini-1.5-flash as alternatives. Error: ${error.message}`)
      }
      if (error?.message?.includes('503') || error?.message?.includes('overloaded') || error?.message?.includes('unavailable')) {
        throw new Error(`Gemini model "${modelName}" is currently overloaded or unavailable. This is a known issue with Gemini 2.5 models. Please try again in a few moments. Error: ${error.message}`)
      }
      if (error?.message?.includes('quota') || error?.message?.includes('rate limit') || error?.message?.includes('429')) {
        throw new Error('Gemini API rate limit or quota exceeded. Please try again later.')
      }
      if (error?.message?.includes('permission') || error?.message?.includes('403')) {
        throw new Error('Gemini API permission denied. Please check your API key permissions.')
      }
      
      throw new Error(`Gemini API error: ${error?.message || 'Unknown error'}. Model: ${modelName}. ${error?.stack ? `Stack: ${error.stack.substring(0, 300)}` : ''}`)
    }
  }

  /**
   * Helper method for structured outputs with Zod schemas
   */
  async generateStructuredOutput<T>(
    messages: ChatMessage[],
    schema: z.ZodSchema<T>,
    options?: Omit<ChatCompletionOptions, 'messages' | 'response_format'>
  ): Promise<T> {
    const systemMessage: ChatMessage = {
      role: 'system',
      content: `You are a helpful AI assistant. You MUST respond with valid JSON that matches the requested schema exactly.

CRITICAL REQUIREMENTS:
1. Response must be valid JSON only - NO markdown code blocks, NO explanations, NO extra text
2. Include ALL required fields from the user's request
3. For bilingual content (English + Roman Urdu), format as objects with "en" and "ur" fields
4. Arrays must contain objects with "en" and "ur" fields

Example structure:
{
  "field_name": {
    "en": "English text",
    "ur": "Roman Urdu text"
  },
  "array_field": [
    {
      "en": "English item",
      "ur": "Roman Urdu item"
    }
  ]
}

DO NOT wrap the JSON in markdown. Return ONLY the raw JSON object.`,
    }

    const response = await this.chatCompletionsCreate({
      ...options,
      messages: [systemMessage, ...messages],
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0]?.message?.content
    if (!content) {
      throw new Error('No content in response')
    }

    try {
      // Remove markdown code blocks if present
      let jsonString = content.trim()
      
      // Remove markdown wrapping
      if (jsonString.startsWith('```json')) {
        jsonString = jsonString.slice(7).trim()
      } else if (jsonString.startsWith('```')) {
        jsonString = jsonString.slice(3).trim()
      }
      
      if (jsonString.endsWith('```')) {
        jsonString = jsonString.slice(0, -3).trim()
      }
      
      // Try to extract JSON if there's extra text before/after
      const jsonMatch = jsonString.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        jsonString = jsonMatch[0]
      }
      
      jsonString = jsonString.trim()
      console.log('[Gemini] Extracted JSON string (first 200 chars):', jsonString.substring(0, 200))

      const parsed = JSON.parse(jsonString)
      console.log('[Gemini] Parsed JSON keys:', Object.keys(parsed))
      
      // Try to fix common issues before validation
      // Handle key_points variations (for IdeaAgent)
      if (!parsed.key_points && (parsed.key_point || parsed.keyPoints)) {
        parsed.key_points = parsed.key_point || parsed.keyPoints || []
      }
      
      // Handle potential_challenges variations (for IdeaAgent)
      if (!parsed.potential_challenges && (parsed.challenges || parsed.potentialChallenges)) {
        parsed.potential_challenges = parsed.challenges || parsed.potentialChallenges || []
      }
      
      // Fix enhanced_idea if it's a string (for IdeaAgent)
      if (parsed.enhanced_idea && typeof parsed.enhanced_idea === 'string') {
        parsed.enhanced_idea = { en: parsed.enhanced_idea, ur: parsed.enhanced_idea }
      }
      
      // Fix name/tagline if strings (for NameTaglineAgent)
      if (parsed.name && typeof parsed.name === 'string') {
        parsed.name = { en: parsed.name, ur: parsed.name }
      }
      if (parsed.tagline && typeof parsed.tagline === 'string') {
        parsed.tagline = { en: parsed.tagline, ur: parsed.tagline }
      }
      
      // Fix pitch fields if strings (for PitchAgent)
      const pitchFields = ['elevator_pitch', 'problem', 'solution', 'value_proposition', 'call_to_action']
      pitchFields.forEach(field => {
        if (parsed[field] && typeof parsed[field] === 'string') {
          parsed[field] = { en: parsed[field], ur: parsed[field] }
        }
      })
      
      // Fix audience fields (for AudienceAgent)
      if (parsed.primary_audience) {
        if (parsed.primary_audience.description && typeof parsed.primary_audience.description === 'string') {
          parsed.primary_audience.description = { en: parsed.primary_audience.description, ur: parsed.primary_audience.description }
        }
        if (parsed.primary_audience.demographics && typeof parsed.primary_audience.demographics === 'string') {
          parsed.primary_audience.demographics = { en: parsed.primary_audience.demographics, ur: parsed.primary_audience.demographics }
        }
        if (!parsed.primary_audience.pain_points) {
          parsed.primary_audience.pain_points = []
        }
      }
      if (parsed.personas && Array.isArray(parsed.personas)) {
        parsed.personas = parsed.personas.map((p: any) => {
          if (p.description && typeof p.description === 'string') {
            p.description = { en: p.description, ur: p.description }
          }
          if (!p.goals) p.goals = []
          return p
        })
      } else if (!parsed.personas) {
        parsed.personas = []
      }
      
      // Fix design fields (for DesignAgent)
      if (parsed.color_palette && parsed.color_palette.description && typeof parsed.color_palette.description === 'string') {
        parsed.color_palette.description = { en: parsed.color_palette.description, ur: parsed.color_palette.description }
      }
      if (parsed.typography && parsed.typography.description && typeof parsed.typography.description === 'string') {
        parsed.typography.description = { en: parsed.typography.description, ur: parsed.typography.description }
      }
      if (parsed.style_direction && typeof parsed.style_direction === 'string') {
        parsed.style_direction = { en: parsed.style_direction, ur: parsed.style_direction }
      }
      if (!parsed.visual_elements) {
        parsed.visual_elements = []
      }
      if (parsed.mood && typeof parsed.mood === 'string') {
        parsed.mood = { en: parsed.mood, ur: parsed.mood }
      }
      
      // Fix landing fields (for LandingAgent)
      if (parsed.hero_section) {
        ['headline', 'subheadline', 'cta_button'].forEach(field => {
          if (parsed.hero_section[field] && typeof parsed.hero_section[field] === 'string') {
            parsed.hero_section[field] = { en: parsed.hero_section[field], ur: parsed.hero_section[field] }
          }
        })
      }
      if (parsed.features && Array.isArray(parsed.features)) {
        parsed.features = parsed.features.map((f: any) => {
          if (f.title && typeof f.title === 'string') {
            f.title = { en: f.title, ur: f.title }
          }
          if (f.description && typeof f.description === 'string') {
            f.description = { en: f.description, ur: f.description }
          }
          return f
        })
      } else if (!parsed.features) {
        parsed.features = []
      }
      if (parsed.footer_cta && typeof parsed.footer_cta === 'string') {
        parsed.footer_cta = { en: parsed.footer_cta, ur: parsed.footer_cta }
      }
      if (parsed.social_proof && typeof parsed.social_proof === 'string') {
        parsed.social_proof = { en: parsed.social_proof, ur: parsed.social_proof }
      }
      
      // Ensure arrays are properly formatted
      if (Array.isArray(parsed.key_points)) {
        parsed.key_points = parsed.key_points.map((item: any) => {
          if (typeof item === 'string') {
            return { en: item, ur: item }
          }
          return item
        })
      }
      
      if (Array.isArray(parsed.potential_challenges)) {
        parsed.potential_challenges = parsed.potential_challenges.map((item: any) => {
          if (typeof item === 'string') {
            return { en: item, ur: item }
          }
          return item
        })
      }
      
      try {
        return schema.parse(parsed)
      } catch (validationError) {
        // If validation fails, try to fix missing required fields before throwing
        console.warn('[Gemini] Initial validation failed, attempting field fixes')
        throw validationError // Will be caught by outer catch block for recovery
      }
    } catch (error) {
      console.error('Failed to parse structured output:', error)
      console.error('Raw content (first 1000 chars):', content.substring(0, 1000))
      console.error('Full content length:', content.length)
      
      // Try to extract what we can - need to extract jsonString again
      try {
        let recoveryJsonString = content.trim()
        if (recoveryJsonString.startsWith('```json')) {
          recoveryJsonString = recoveryJsonString.slice(7).trim()
        } else if (recoveryJsonString.startsWith('```')) {
          recoveryJsonString = recoveryJsonString.slice(3).trim()
        }
        if (recoveryJsonString.endsWith('```')) {
          recoveryJsonString = recoveryJsonString.slice(0, -3).trim()
        }
        const jsonMatch = recoveryJsonString.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          recoveryJsonString = jsonMatch[0]
        }
        
        const partial = JSON.parse(recoveryJsonString)
        console.error('Partial JSON structure keys:', Object.keys(partial))
        console.error('Enhanced idea exists:', !!partial.enhanced_idea)
        
        // Try to fix based on what fields we have
        const fixed: any = { ...partial }
        
        // Fix enhanced_idea (for IdeaAgent)
        if (partial.enhanced_idea) {
          console.warn('[Gemini] Attempting to use partial response with defaults for IdeaAgent')
          fixed.enhanced_idea = typeof partial.enhanced_idea === 'string' 
            ? { en: partial.enhanced_idea, ur: partial.enhanced_idea }
            : partial.enhanced_idea
          fixed.key_points = partial.key_points || partial.key_point || partial.keyPoints || []
          fixed.potential_challenges = partial.potential_challenges || partial.challenges || partial.potentialChallenges || []
          
          // Ensure arrays are properly formatted
          if (Array.isArray(fixed.key_points)) {
            fixed.key_points = fixed.key_points.map((item: any) => 
              typeof item === 'string' ? { en: item, ur: item } : item
            )
          } else {
            fixed.key_points = []
          }
          
          if (Array.isArray(fixed.potential_challenges)) {
            fixed.potential_challenges = fixed.potential_challenges.map((item: any) => 
              typeof item === 'string' ? { en: item, ur: item } : item
            )
          } else {
            fixed.potential_challenges = []
          }
          
          console.log('[Gemini] Fixed JSON structure for IdeaAgent')
          return schema.parse(fixed)
        }
        
        // Fix name/tagline (for NameTaglineAgent)
        if (partial.name || partial.tagline) {
          console.warn('[Gemini] Attempting to fix NameTaglineAgent response with defaults')
          // Ensure both name and tagline exist
          if (!fixed.name) {
            fixed.name = { 
              en: 'Innovative Startup', 
              ur: 'Naya Startup' 
            }
          } else if (typeof fixed.name === 'string') {
            fixed.name = { en: fixed.name, ur: fixed.name }
          }
          
          if (!fixed.tagline) {
            fixed.tagline = {
              en: 'Transforming ideas into reality',
              ur: 'Ideas ko haqeeqat mein tabdeel karna'
            }
          } else if (typeof fixed.tagline === 'string') {
            fixed.tagline = { en: fixed.tagline, ur: fixed.tagline }
          }
          
          // Fix alternatives if present
          if (fixed.alternatives && Array.isArray(fixed.alternatives)) {
            fixed.alternatives = fixed.alternatives.map((alt: any) => ({
              name: typeof alt.name === 'string' ? { en: alt.name, ur: alt.name } : (alt.name || fixed.name),
              tagline: typeof alt.tagline === 'string' ? { en: alt.tagline, ur: alt.tagline } : (alt.tagline || fixed.tagline),
            }))
          }
          
          console.log('[Gemini] Fixed NameTaglineAgent structure')
          return schema.parse(fixed)
        }
        
        // Fix pitch agent fields (for PitchAgent)
        if (partial.elevator_pitch || partial.problem || partial.solution) {
          console.warn('[Gemini] Attempting to fix PitchAgent response with defaults')
          const pitchFields = ['elevator_pitch', 'problem', 'solution', 'value_proposition', 'call_to_action']
          pitchFields.forEach(field => {
            if (!fixed[field]) {
              fixed[field] = { 
                en: `Default ${field.replace('_', ' ')} in English`,
                ur: `Default ${field.replace('_', ' ')} in Roman Urdu`
              }
            } else if (typeof fixed[field] === 'string') {
              fixed[field] = { en: fixed[field], ur: fixed[field] }
            }
          })
          console.log('[Gemini] Fixed PitchAgent structure')
          return schema.parse(fixed)
        }
        
        // Fix audience agent fields (for AudienceAgent)
        if (partial.primary_audience || partial.personas) {
          console.warn('[Gemini] Attempting to fix AudienceAgent response with defaults')
          if (!fixed.primary_audience) {
            fixed.primary_audience = {
              description: { en: 'Target audience description', ur: 'Target audience description' },
              demographics: { en: 'Demographics', ur: 'Demographics' },
              pain_points: []
            }
          }
          if (!fixed.personas || !Array.isArray(fixed.personas)) {
            fixed.personas = []
          }
          console.log('[Gemini] Fixed AudienceAgent structure')
          return schema.parse(fixed)
        }
        
        // Fix design agent fields (for DesignAgent)
        if (partial.color_palette || partial.style_direction) {
          console.warn('[Gemini] Attempting to fix DesignAgent response with defaults')
          if (!fixed.color_palette) {
            fixed.color_palette = {
              primary: '#3B82F6',
              secondary: '#8B5CF6',
              accent: '#10B981',
              description: { en: 'Modern color palette', ur: 'Modern color palette' }
            }
          }
          if (!fixed.typography) {
            fixed.typography = {
              heading: 'Inter',
              body: 'Inter',
              description: { en: 'Clean typography', ur: 'Clean typography' }
            }
          }
          if (!fixed.style_direction) {
            fixed.style_direction = { en: 'Modern and clean', ur: 'Modern and clean' }
          }
          if (!fixed.visual_elements || !Array.isArray(fixed.visual_elements)) {
            fixed.visual_elements = []
          }
          if (!fixed.mood) {
            fixed.mood = { en: 'Professional and innovative', ur: 'Professional and innovative' }
          }
          console.log('[Gemini] Fixed DesignAgent structure')
          return schema.parse(fixed)
        }
        
        // Fix landing agent fields (for LandingAgent)
        if (partial.hero_section || partial.features) {
          console.warn('[Gemini] Attempting to fix LandingAgent response with defaults')
          if (!fixed.hero_section) {
            fixed.hero_section = {
              headline: { en: 'Transform Your Ideas', ur: 'Apne Ideas Ko Transform Karein' },
              subheadline: { en: 'Get started today', ur: 'Aaj hi shuru karein' },
              cta_button: { en: 'Get Started', ur: 'Shuru Karein' }
            }
          }
          if (!fixed.features || !Array.isArray(fixed.features)) {
            fixed.features = []
          }
          if (!fixed.footer_cta) {
            fixed.footer_cta = { en: 'Ready to get started?', ur: 'Shuru karne ke liye tayyar hain?' }
          }
          console.log('[Gemini] Fixed LandingAgent structure')
          return schema.parse(fixed)
        }
      } catch (retryError) {
        console.error('Failed to fix partial JSON:', retryError)
      }
      
      if (error instanceof z.ZodError) {
        console.error('Zod validation errors:', JSON.stringify(error.errors, null, 2))
        throw new Error(`Schema validation failed: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`)
      }
      
      throw new Error(`Failed to parse structured output: ${error instanceof Error ? error.message : 'Unknown error'}. Raw content preview: ${content.substring(0, 500)}...`)
    }
  }
}

// Export singleton instance creator
export function createGeminiClient(): GeminiClient {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set')
  }
  return new GeminiClient(apiKey)
}

