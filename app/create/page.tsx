'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AgentLoader } from '@/components/AgentLoader'

const TONES = [
  { value: 'Professional', label: 'Professional' },
  { value: 'Casual', label: 'Casual' },
  { value: 'Bold', label: 'Bold & Confident' },
  { value: 'Friendly', label: 'Friendly & Approachable' },
  { value: 'Technical', label: 'Technical' },
  { value: 'Creative', label: 'Creative & Playful' },
]

export default function CreatePage() {
  const [idea, setIdea] = useState('')
  const [tone, setTone] = useState('Professional')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }

      const response = await fetch('/api/pitches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idea, tone }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || `Failed to create pitch: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.pitchId) {
        router.push(`/result/${data.pitchId}`)
      } else {
        throw new Error('No pitch ID returned from server')
      }
    } catch (err: any) {
      console.error('Create pitch error:', err)
      setError(err.message || 'Failed to create pitch. Please check your console and server logs for more details.')
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Card className="bg-gradient-to-br from-white to-blue-50/30">
        <CardHeader>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Create Your Startup Pitch
          </CardTitle>
          <CardDescription className="text-base">
            Describe your startup idea and let AI help you craft a compelling pitch
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <AgentLoader agentName="IdeaAgent" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 text-sm text-red-600 bg-red-50 rounded-md border border-red-200">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="idea" className="block text-sm font-medium mb-2">
                  Your Startup Idea
                </label>
                <Textarea
                  id="idea"
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  required
                  placeholder="Describe your startup idea in detail. What problem are you solving? Who is your target audience? What makes your solution unique?"
                  rows={8}
                  className="resize-none"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Be as detailed as possible for better results
                </p>
              </div>

              <div>
                <label htmlFor="tone" className="block text-sm font-medium mb-2">
                  Tone & Style
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {TONES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTone(t.value)}
                      className={`px-4 py-2 rounded-md border transition-colors ${
                        tone === t.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background hover:bg-muted'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> All generated content will be in both English and Roman Urdu. 
                  The AI will analyze your idea and create a comprehensive pitch including name, tagline, 
                  elevator pitch, target audience, design direction, and landing page content.
                </p>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                Generate Pitch
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

