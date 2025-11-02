import { createServiceClient } from '@/lib/supabase/server'

export interface RateLimitConfig {
  maxRequests: number
  windowMinutes: number
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 10, // 10 pitches per hour
  windowMinutes: 60,
}

export class RateLimitTool {
  private supabase: any
  private config: RateLimitConfig

  constructor(supabase: any, config: RateLimitConfig = DEFAULT_CONFIG) {
    this.supabase = supabase
    this.config = config
  }

  async checkRateLimit(userId: string): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
    const now = new Date()
    const resetAt = new Date(now.getTime() + this.config.windowMinutes * 60 * 1000)

    // Get or create rate limit record
    const { data: existing, error: fetchError } = await this.supabase
      .from('rate_limits')
      .select('*')
      .eq('user_id', userId)
      .single()

    // Handle table not found error gracefully
    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        // Row not found - that's okay, we'll create it
      } else if (fetchError.message?.includes('does not exist') || fetchError.message?.includes('schema cache')) {
        // Table doesn't exist - return allowed with warning
        console.warn('rate_limits table not found. Please run the SQL schema from supabase/schema.sql')
        return {
          allowed: true,
          remaining: this.config.maxRequests,
          resetAt,
        }
      } else {
        throw new Error(`Failed to check rate limit: ${fetchError.message}`)
      }
    }

    // If no record exists or reset time has passed, create/reset
    if (!existing || new Date(existing.reset_at) < now) {
      const { error: upsertError } = await this.supabase
        .from('rate_limits')
        .upsert({
          user_id: userId,
          count: 0,
          reset_at: resetAt.toISOString(),
        })

      if (upsertError) {
        // If table doesn't exist, allow the request but warn
        if (upsertError.message?.includes('does not exist') || upsertError.message?.includes('schema cache')) {
          console.warn('rate_limits table not found. Please run the SQL schema from supabase/schema.sql')
          return {
            allowed: true,
            remaining: this.config.maxRequests,
            resetAt,
          }
        }
        throw new Error(`Failed to initialize rate limit: ${upsertError.message}`)
      }

      return {
        allowed: true,
        remaining: this.config.maxRequests,
        resetAt,
      }
    }

    // Check if limit exceeded
    if (existing.count >= this.config.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(existing.reset_at),
      }
    }

    // Increment count
    const { error: incrementError } = await this.supabase
      .from('rate_limits')
      .update({
        count: existing.count + 1,
        updated_at: now.toISOString(),
      })
      .eq('user_id', userId)

    if (incrementError) {
      throw new Error(`Failed to increment rate limit: ${incrementError.message}`)
    }

    return {
      allowed: true,
      remaining: this.config.maxRequests - existing.count - 1,
      resetAt: new Date(existing.reset_at),
    }
  }

  async getRemainingRequests(userId: string): Promise<number> {
    const result = await this.checkRateLimit(userId)
    return result.remaining
  }
}

