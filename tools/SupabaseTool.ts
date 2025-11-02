import { createServiceClient } from '@/lib/supabase/server'

export interface PitchData {
  id?: string
  user_id: string
  idea: string
  tone: string
  status: 'draft' | 'processing' | 'completed' | 'failed'
  name?: string
  tagline?: string
  pitch_content?: any
  audience_data?: any
  design_data?: any
  landing_data?: any
}

export class SupabaseTool {
  protected supabase: any

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async getUser(userId: string) {
    const { data, error } = await this.supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      throw new Error(`Failed to get user: ${error.message}`)
    }

    return data
  }

  async createUser(userId: string, email: string, fullName?: string) {
    const { data, error } = await this.supabase
      .from('users')
      .insert({
        id: userId,
        email,
        full_name: fullName,
      })
      .select()
      .single()

    if (error) {
      // User might already exist, try to get it
      if (error.code === '23505') {
        return await this.getUser(userId)
      }
      throw new Error(`Failed to create user: ${error.message}`)
    }

    return data
  }

  async savePitch(pitchData: PitchData) {
    const { data, error } = await this.supabase
      .from('pitches')
      .insert(pitchData)
      .select()
      .single()

    if (error) {
      // Provide helpful error message if table doesn't exist
      if (error.message?.includes('does not exist') || error.message?.includes('schema cache')) {
        throw new Error(
          `Database tables not set up! Please run the SQL schema:\n\n` +
          `1. Go to Supabase Dashboard → SQL Editor\n` +
          `2. Open supabase/schema.sql from this project\n` +
          `3. Copy and paste ALL the SQL code\n` +
          `4. Click "Run" button\n\n` +
          `See QUICK_DATABASE_SETUP.md for detailed instructions.\n\n` +
          `Original error: ${error.message}`
        )
      }
      throw new Error(`Failed to save pitch: ${error.message}`)
    }

    return data
  }

  async updatePitch(pitchId: string, updates: Partial<PitchData>) {
    const { data, error } = await this.supabase
      .from('pitches')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', pitchId)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update pitch: ${error.message}`)
    }

    return data
  }

  async getPitch(pitchId: string) {
    const { data, error } = await this.supabase
      .from('pitches')
      .select('*')
      .eq('id', pitchId)
      .single()

    if (error) {
      if (error.message?.includes('does not exist') || error.message?.includes('schema cache')) {
        throw new Error(
          `Database tables not set up! Please run the SQL schema from supabase/schema.sql in your Supabase SQL Editor.`
        )
      }
      throw new Error(`Failed to get pitch: ${error.message}`)
    }

    return data
  }

  async getUserPitches(userId: string) {
    const { data, error } = await this.supabase
      .from('pitches')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to get user pitches: ${error.message}`)
    }

    return data || []
  }

  async saveVersion(pitchId: string, versionNumber: number, data: any) {
    const { data: versionData, error } = await this.supabase
      .from('pitch_versions')
      .upsert({
        pitch_id: pitchId,
        version_number: versionNumber,
        data,
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to save version: ${error.message}`)
    }

    return versionData
  }

  async getVersions(pitchId: string) {
    const { data, error } = await this.supabase
      .from('pitch_versions')
      .select('*')
      .eq('pitch_id', pitchId)
      .order('version_number', { ascending: false })

    if (error) {
      throw new Error(`Failed to get versions: ${error.message}`)
    }

    return data || []
  }

  async createShare(pitchId: string, token: string, expiresAt?: Date) {
    const { data, error } = await this.supabase
      .from('shares')
      .insert({
        pitch_id: pitchId,
        token,
        expires_at: expiresAt?.toISOString(),
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create share: ${error.message}`)
    }

    return data
  }

  async getShareByToken(token: string) {
    const { data, error } = await this.supabase
      .from('shares')
      .select('*')
      .eq('token', token)
      .single()

    if (error) {
      throw new Error(`Failed to get share: ${error.message}`)
    }

    // Check if expired
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      throw new Error('Share link has expired')
    }

    return data
  }
}

