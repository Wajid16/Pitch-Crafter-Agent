export interface LogData {
  pitch_id?: string
  agent_name: string
  action: string
  data?: any
}

export class LoggerTool {
  private supabase: any

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async log(logData: LogData): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('logs')
        .insert({
          pitch_id: logData.pitch_id || null,
          agent_name: logData.agent_name,
          action: logData.action,
          data: logData.data || null,
        })

      if (error) {
        console.error('Failed to log:', error)
        // Don't throw - logging failures shouldn't break the app
      }
    } catch (error) {
      console.error('Logger error:', error)
      // Silently fail - logging is non-critical
    }
  }

  async logAgentStart(pitchId: string | undefined, agentName: string, input?: any): Promise<void> {
    await this.log({
      pitch_id: pitchId,
      agent_name: agentName,
      action: 'start',
      data: { input },
    })
  }

  async logAgentComplete(pitchId: string | undefined, agentName: string, output?: any): Promise<void> {
    await this.log({
      pitch_id: pitchId,
      agent_name: agentName,
      action: 'complete',
      data: { output },
    })
  }

  async logAgentError(pitchId: string | undefined, agentName: string, error: any): Promise<void> {
    await this.log({
      pitch_id: pitchId,
      agent_name: agentName,
      action: 'error',
      data: { 
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
    })
  }
}

