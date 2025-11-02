'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { SectionCard } from '@/components/SectionCard'
import { BilingualToggle, Language } from '@/components/BilingualToggle'
import { Card, CardContent } from '@/components/ui/card'

interface Pitch {
  id: string
  name?: string
  tagline?: string
  idea: string
  pitch_content?: any
  audience_data?: any
  design_data?: any
  landing_data?: any
}

const getContent = (obj: any, lang: Language): string => {
  if (!obj) return ''
  if (typeof obj === 'string') return obj
  if (obj[lang]) return obj[lang]
  if (obj.en) return obj.en
  if (obj.ur) return obj.ur
  return JSON.stringify(obj)
}

export default function SharePage() {
  const params = useParams()
  const [pitch, setPitch] = useState<Pitch | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [language, setLanguage] = useState<Language>('en')

  useEffect(() => {
    const fetchPitch = async () => {
      try {
        const response = await fetch(`/api/share/${params?.token}`)
        if (!response.ok) {
          throw new Error('Failed to fetch pitch')
        }

        const data = await response.json()
        setPitch(data.pitch)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (params?.token) {
      fetchPitch()
    }
  }, [params?.token])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading pitch...</p>
          </div>
        </div>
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
        <BilingualToggle language={language} onLanguageChange={setLanguage} />
      </div>

      {pitch.pitch_content && (
        <SectionCard title="Elevator Pitch" className="mb-6">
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
        <SectionCard title="Target Audience" className="mb-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Primary Audience</h3>
              <p className="text-muted-foreground">
                {getContent(pitch.audience_data?.primary_audience?.description, language)}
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
        <SectionCard title="Design Direction" className="mb-6">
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
        <SectionCard title="Landing Page Content" className="mb-6">
          <div className="space-y-4">
            {pitch.landing_data?.hero_section && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-md">
                <h2 className="text-2xl font-bold mb-2">
                  {getContent(pitch.landing_data.hero_section.headline, language)}
                </h2>
                <p className="text-lg mb-4">
                  {getContent(pitch.landing_data.hero_section.subheadline, language)}
                </p>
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
          Generated by PitchCraft - AI Startup Partner
        </p>
      </div>
    </div>
  )
}

