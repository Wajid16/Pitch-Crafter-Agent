import { GeminiClient } from '@/lib/providers/geminiClient'
import { LoggerTool } from '@/tools/LoggerTool'
import { IdeaAgent } from './IdeaAgent'
import { NameTaglineAgent } from './NameTaglineAgent'
import { PitchAgent } from './PitchAgent'
import { AudienceAgent } from './AudienceAgent'
import { DesignAgent } from './DesignAgent'
import { LandingAgent } from './LandingAgent'

export type SectionType = 'idea' | 'name' | 'pitch' | 'audience' | 'design' | 'landing'

export class RegenerateAgent {
  private geminiClient: GeminiClient
  private logger: LoggerTool
  private pitchId: string
  private currentPitchData: any

  constructor(
    geminiClient: GeminiClient,
    logger: LoggerTool,
    pitchId: string,
    currentPitchData: any
  ) {
    this.geminiClient = geminiClient
    this.logger = logger
    this.pitchId = pitchId
    this.currentPitchData = currentPitchData
  }

  async regenerateSection(section: SectionType, idea: string, tone: string): Promise<any> {
    await this.logger.logAgentStart(this.pitchId, 'RegenerateAgent', { section })

    try {
      let result

      switch (section) {
        case 'idea': {
          const agent = new IdeaAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(idea, tone)
          break
        }
        case 'name': {
          const agent = new NameTaglineAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(idea, tone, this.currentPitchData.idea_data)
          break
        }
        case 'pitch': {
          const agent = new PitchAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(
            idea,
            tone,
            this.currentPitchData.name,
            this.currentPitchData.tagline,
            this.currentPitchData.idea_data
          )
          break
        }
        case 'audience': {
          const agent = new AudienceAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(
            idea,
            tone,
            this.currentPitchData.pitch_content,
            this.currentPitchData.name
          )
          break
        }
        case 'design': {
          const agent = new DesignAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(
            idea,
            tone,
            this.currentPitchData.name,
            this.currentPitchData.tagline
          )
          break
        }
        case 'landing': {
          const agent = new LandingAgent(this.geminiClient, this.logger, this.pitchId)
          result = await agent.process(
            idea,
            tone,
            this.currentPitchData.name,
            this.currentPitchData.tagline,
            this.currentPitchData.pitch_content,
            this.currentPitchData.audience_data
          )
          break
        }
        default:
          throw new Error(`Unknown section: ${section}`)
      }

      await this.logger.logAgentComplete(this.pitchId, 'RegenerateAgent', { section, result })
      return result
    } catch (error) {
      await this.logger.logAgentError(this.pitchId, 'RegenerateAgent', error)
      throw error
    }
  }
}

