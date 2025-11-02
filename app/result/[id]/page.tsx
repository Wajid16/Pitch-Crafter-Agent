'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SectionCard } from '@/components/SectionCard'
import { BilingualToggle, Language } from '@/components/BilingualToggle'
import { AgentLoader } from '@/components/AgentLoader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { motion } from 'framer-motion'

interface Pitch {
  id: string
  name?: string
  tagline?: string
  idea: string
  tone: string
  status: 'draft' | 'processing' | 'completed' | 'failed'
  pitch_content?: any
  audience_data?: any
  design_data?: any
  landing_data?: any
  created_at: string
}

const getContent = (obj: any, lang: Language): string => {
  if (!obj) return ''
  if (typeof obj === 'string') return obj
  if (obj[lang]) return obj[lang]
  if (obj.en) return obj.en
  if (obj.ur) return obj.ur
  return JSON.stringify(obj)
}

export default function ResultPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const [pitch, setPitch] = useState<Pitch | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [language, setLanguage] = useState<Language>('en')
  const [regenerating, setRegenerating] = useState<string | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)

  useEffect(() => {
    const fetchPitch = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/login')
          return
        }

        const response = await fetch(`/api/pitches/${params?.id}`)
        if (!response.ok) {
          throw new Error('Failed to fetch pitch')
        }

        const data = await response.json()
        setPitch(data.pitch)

        // Poll for updates if processing
        if (data.pitch.status === 'processing') {
          const interval = setInterval(async () => {
            const res = await fetch(`/api/pitches/${params?.id}`)
            if (res.ok) {
              const updated = await res.json()
              setPitch(updated.pitch)
              if (updated.pitch.status !== 'processing') {
                clearInterval(interval)
              }
            }
          }, 3000)

          return () => clearInterval(interval)
        }
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (params?.id) {
      fetchPitch()
    }
  }, [params?.id, router])

  const handleRegenerate = async (section: string) => {
    setRegenerating(section)
    try {
      const response = await fetch(`/api/pitches/${params?.id}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section }),
      })

      if (!response.ok) {
        throw new Error('Failed to regenerate')
      }

      const data = await response.json()
      setPitch((prev) => prev ? { ...prev, ...data.result } : null)
    } catch (err: any) {
      alert(`Error: ${err.message}`)
    } finally {
      setRegenerating(null)
    }
  }

  const handleExport = async () => {
    try {
      const response = await fetch(`/api/pitches/${params?.id}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      })

      if (!response.ok) {
        throw new Error('Failed to export')
      }

      const data = await response.json()
      setShareUrl(data.shareUrl)
      
      // Copy to clipboard
      navigator.clipboard.writeText(data.shareUrl)
      alert('Share link copied to clipboard!')
    } catch (err: any) {
      alert(`Error: ${err.message}`)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <AgentLoader agentName="IdeaAgent" message="Loading pitch..." />
      </div>
    )
  }

  if (error || !pitch) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-600">Error: {error || 'Pitch not found'}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isProcessing = pitch.status === 'processing'
  const isFailed = pitch.status === 'failed'

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            {pitch.name || 'Untitled Pitch'}
          </h1>
          {pitch.tagline && (
            <p className="text-lg text-muted-foreground italic">{pitch.tagline}</p>
          )}
        </div>
        <div className="flex items-center gap-4">
          <Badge className={
            pitch.status === 'completed' 
              ? 'bg-green-100 text-green-800' 
              : pitch.status === 'failed'
              ? 'bg-red-100 text-red-800'
              : 'bg-blue-100 text-blue-800'
          }>
            {pitch.status}
          </Badge>
          <BilingualToggle language={language} onLanguageChange={setLanguage} />
          {pitch.status === 'completed' && (
            <Button onClick={handleExport}>Export & Share</Button>
          )}
        </div>
      </div>

      {isFailed && (
        <Card className="mb-6 bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-4xl mb-4">⚠️</div>
              <h2 className="text-xl font-semibold text-red-800 mb-2">Pitch Generation Failed</h2>
              <p className="text-red-700 mb-4">
                The AI agents encountered an error while generating your pitch. This could be due to:
              </p>
              <ul className="text-left text-sm text-red-600 mb-4 space-y-1 max-w-md mx-auto">
                <li>• Gemini API connection issues</li>
                <li>• Invalid API key or quota exceeded</li>
                <li>• Model availability issues</li>
                <li>• Network connectivity problems</li>
              </ul>
              <div className="space-x-2">
                <Button 
                  onClick={() => router.push('/create')}
                  variant="default"
                >
                  Try Again
                </Button>
                <Button 
                  onClick={() => router.push('/dashboard')}
                  variant="outline"
                >
                  Go to Dashboard
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                Check your server terminal/logs for detailed error information.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {isProcessing && !isFailed && (
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <AgentLoader agentName="PitchAgent" message="AI agents are crafting your pitch..." />
            <p className="text-center text-sm text-muted-foreground mt-4">
              This may take a few moments. The page will update automatically.
            </p>
          </CardContent>
        </Card>
      )}

      {isFailed && (
        <div className="text-center text-muted-foreground py-8">
          <p>No content available. The pitch generation failed before completion.</p>
        </div>
      )}

      {!isProcessing && !isFailed && (
        <>
      {pitch.pitch_content && (
        <SectionCard
          title="Elevator Pitch"
          action={
            !isProcessing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerate('pitch')}
                disabled={!!regenerating}
              >
                {regenerating === 'pitch' ? 'Regenerating...' : 'Regenerate'}
              </Button>
            )
          }
          className="mb-6"
        >
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Problem</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.pitch_content?.problem, language)}
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Solution</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.pitch_content?.solution, language)}
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Value Proposition</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.pitch_content?.value_proposition, language)}
              </p>
            </div>
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-md">
              <p className="font-medium">
                {getContent(pitch.pitch_content?.elevator_pitch, language)}
              </p>
            </div>
          </div>
        </SectionCard>
      )}

      {pitch.audience_data && (
        <SectionCard
          title="Target Audience"
          action={
            !isProcessing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerate('audience')}
                disabled={!!regenerating}
              >
                {regenerating === 'audience' ? 'Regenerating...' : 'Regenerate'}
              </Button>
            )
          }
          className="mb-6"
        >
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Primary Audience</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.audience_data?.primary_audience?.description, language)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                <strong>Demographics:</strong>{' '}
                {getContent(pitch.audience_data?.primary_audience?.demographics, language)}
              </p>
            </div>
            {pitch.audience_data?.personas && pitch.audience_data.personas.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">User Personas</h3>
                <div className="space-y-3">
                  {pitch.audience_data.personas.map((persona: any, idx: number) => (
                    <div key={idx} className="bg-muted p-3 rounded-md">
                      <h4 className="font-medium">{persona.name}</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {getContent(persona.description, language)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      )}

      {pitch.design_data && (
        <SectionCard
          title="Design Direction"
          action={
            !isProcessing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerate('design')}
                disabled={!!regenerating}
              >
                {regenerating === 'design' ? 'Regenerating...' : 'Regenerate'}
              </Button>
            )
          }
          className="mb-6"
        >
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Color Palette</h3>
              <div className="flex gap-2 mb-2">
                {pitch.design_data.color_palette?.primary && (
                  <div
                    className="w-12 h-12 rounded-md border"
                    style={{ backgroundColor: pitch.design_data.color_palette.primary }}
                  />
                )}
                {pitch.design_data.color_palette?.secondary && (
                  <div
                    className="w-12 h-12 rounded-md border"
                    style={{ backgroundColor: pitch.design_data.color_palette.secondary }}
                  />
                )}
                {pitch.design_data.color_palette?.accent && (
                  <div
                    className="w-12 h-12 rounded-md border"
                    style={{ backgroundColor: pitch.design_data.color_palette.accent }}
                  />
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {getContent(pitch.design_data.color_palette?.description, language)}
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Style Direction</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.design_data?.style_direction, language)}
              </p>
            </div>
          </div>
        </SectionCard>
      )}

      {pitch.landing_data && (
        <SectionCard
          title="Landing Page Content"
          action={
            !isProcessing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerate('landing')}
                disabled={!!regenerating}
              >
                {regenerating === 'landing' ? 'Regenerating...' : 'Regenerate'}
              </Button>
            )
          }
          className="mb-6"
        >
          <div className="space-y-4">
            {pitch.landing_data?.hero_section && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-md">
                <h2 className="text-2xl font-bold mb-2">
                  {getContent(pitch.landing_data.hero_section.headline, language)}
                </h2>
                <p className="text-lg mb-4">
                  {getContent(pitch.landing_data.hero_section.subheadline, language)}
                </p>
                <Button>
                  {getContent(pitch.landing_data.hero_section.cta_button, language)}
                </Button>
              </div>
            )}
            {pitch.landing_data?.features && pitch.landing_data.features.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Key Features</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {pitch.landing_data.features.map((feature: any, idx: number) => (
                    <div key={idx} className="border p-4 rounded-md">
                      <h4 className="font-medium mb-1">
                        {getContent(feature.title, language)}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {getContent(feature.description, language)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      )}

      <div className="mt-8 p-4 bg-muted rounded-md text-sm text-muted-foreground text-center">
        <p>
          This content is AI-generated and for idea assistance only. Please review and customize as needed.
        </p>
      </div>
        </>
      )}
    </div>
  )
}

