'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { PitchCard } from '@/components/PitchCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Pitch {
  id: string
  name?: string
  tagline?: string
  idea: string
  status: 'draft' | 'processing' | 'completed' | 'failed'
  created_at: string
}

export default function DashboardPage() {
  const [pitches, setPitches] = useState<Pitch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchPitches = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          router.push('/login')
          return
        }

        const response = await fetch('/api/pitches')
        if (!response.ok) {
          throw new Error('Failed to fetch pitches')
        }

        const data = await response.json()
        setPitches(data.pitches || [])
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchPitches()
  }, [router, supabase])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading your pitches...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="pt-6">
            <p className="text-red-600">Error: {error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Pitches</h1>
          <p className="text-muted-foreground">
            Manage and view all your startup pitches
          </p>
        </div>
        <Link href="/create">
          <Button size="lg">Create New Pitch</Button>
        </Link>
      </div>

      {pitches.length === 0 ? (
        <Card className="max-w-2xl mx-auto">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="text-6xl mb-4">🚀</div>
            <h2 className="text-2xl font-semibold mb-2">No pitches yet</h2>
            <p className="text-muted-foreground mb-6">
              Get started by creating your first startup pitch with AI assistance
            </p>
            <Link href="/create">
              <Button size="lg">Create Your First Pitch</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pitches.map((pitch) => (
            <PitchCard key={pitch.id} {...pitch} />
          ))}
        </div>
      )}
    </div>
  )
}

