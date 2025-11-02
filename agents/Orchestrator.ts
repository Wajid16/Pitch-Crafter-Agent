import { GeminiClient, createGeminiClient } from '@/lib/providers/geminiClient'
import { SupabaseTool } from '@/tools/SupabaseTool'
import { LoggerTool } from '@/tools/LoggerTool'
import { IdeaAgent } from './IdeaAgent'
import { NameTaglineAgent } from './NameTaglineAgent'
import { PitchAgent } from './PitchAgent'
import { AudienceAgent } from './AudienceAgent'
import { DesignAgent } from './DesignAgent'
import { LandingAgent } from './LandingAgent'

export interface OrchestratorResult {
  pitchId: string
  idea_data: any
  name: string
  tagline: string
  pitch_content: any
  audience_data: any
  design_data: any
  landing_data: any
  status: 'completed' | 'failed'
}

export class Orchestrator {
  private geminiClient: GeminiClient
  private supabaseTool: SupabaseTool
  private logger: LoggerTool
  private pitchId: string
  private userId: string

  constructor(
    geminiClient: GeminiClient,
    supabaseTool: SupabaseTool,
    logger: LoggerTool,
    pitchId: string,
    userId: string
  ) {
    this.geminiClient = geminiClient
    this.supabaseTool = supabaseTool
    this.logger = logger
    this.pitchId = pitchId
    this.userId = userId
  }

  async execute(idea: string, tone: string): Promise<OrchestratorResult> {
    try {
      console.log(`[Orchestrator] Starting execution for pitch ${this.pitchId}`)
      
      // Update status to processing
      await this.supabaseTool.updatePitch(this.pitchId, { status: 'processing' })

      // Step 1: Idea Agent
      console.log(`[Orchestrator] Step 1/6: Running IdeaAgent...`)
      const ideaAgent = new IdeaAgent(this.geminiClient, this.logger, this.pitchId)
      const ideaData = await ideaAgent.process(idea, tone)
      console.log(`[Orchestrator] Step 1/6: IdeaAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        pitch_content: { idea: ideaData },
      })

      // Step 2: Name & Tagline Agent
      console.log(`[Orchestrator] Step 2/6: Running NameTaglineAgent...`)
      const nameAgent = new NameTaglineAgent(this.geminiClient, this.logger, this.pitchId)
      const nameData = await nameAgent.process(idea, tone, ideaData)
      console.log(`[Orchestrator] Step 2/6: NameTaglineAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        name: nameData.name.en,
        tagline: nameData.tagline.en,
      })

      // Step 3: Pitch Agent
      console.log(`[Orchestrator] Step 3/6: Running PitchAgent...`)
      const pitchAgent = new PitchAgent(this.geminiClient, this.logger, this.pitchId)
      const pitchContent = await pitchAgent.process(
        idea,
        tone,
        nameData.name.en,
        nameData.tagline.en,
        ideaData
      )
      console.log(`[Orchestrator] Step 3/6: PitchAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        pitch_content: pitchContent,
      })

      // Step 4: Audience Agent
      console.log(`[Orchestrator] Step 4/6: Running AudienceAgent...`)
      const audienceAgent = new AudienceAgent(this.geminiClient, this.logger, this.pitchId)
      const audienceData = await audienceAgent.process(
        idea,
        tone,
        pitchContent,
        nameData.name.en
      )
      console.log(`[Orchestrator] Step 4/6: AudienceAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        audience_data: audienceData,
      })

      // Step 5: Design Agent
      console.log(`[Orchestrator] Step 5/6: Running DesignAgent...`)
      const designAgent = new DesignAgent(this.geminiClient, this.logger, this.pitchId)
      const designData = await designAgent.process(
        idea,
        tone,
        nameData.name.en,
        nameData.tagline.en
      )
      console.log(`[Orchestrator] Step 5/6: DesignAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        design_data: designData,
      })

      // Step 6: Landing Agent
      console.log(`[Orchestrator] Step 6/6: Running LandingAgent...`)
      const landingAgent = new LandingAgent(this.geminiClient, this.logger, this.pitchId)
      const landingData = await landingAgent.process(
        idea,
        tone,
        nameData.name.en,
        nameData.tagline.en,
        pitchContent,
        audienceData
      )
      console.log(`[Orchestrator] Step 6/6: LandingAgent completed successfully`)
      
      await this.supabaseTool.updatePitch(this.pitchId, {
        landing_data: landingData,
        status: 'completed',
      })
      
      console.log(`[Orchestrator] Pitch generation completed successfully for pitch ${this.pitchId}`)

      // Aggregate results
      const result: OrchestratorResult = {
        pitchId: this.pitchId,
        idea_data: ideaData,
        name: nameData.name.en,
        tagline: nameData.tagline.en,
        pitch_content: pitchContent,
        audience_data: audienceData,
        design_data: designData,
        landing_data: landingData,
        status: 'completed',
      }

      // Save version
      await this.supabaseTool.saveVersion(this.pitchId, 1, result)

      return result
    } catch (error: any) {
      // Mark as failed
      console.error('Orchestrator execution failed:', {
        pitchId: this.pitchId,
        error: error?.message || String(error),
        stack: error?.stack,
      })
      
      try {
        await this.supabaseTool.updatePitch(this.pitchId, {
          status: 'failed',
        })
      } catch (updateError) {
        console.error('Failed to update pitch status to failed:', updateError)
      }
      
      try {
        await this.logger.logAgentError(this.pitchId, 'Orchestrator', error)
      } catch (logError) {
        console.error('Failed to log error:', logError)
      }
      
      throw error
    }
  }
}

