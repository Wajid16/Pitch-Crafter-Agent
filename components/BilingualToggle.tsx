'use client'

import { Button } from '@/components/ui/button'

export type Language = 'en' | 'ur'

interface BilingualToggleProps {
  language: Language
  onLanguageChange: (lang: Language) => void
}

export function BilingualToggle({ language, onLanguageChange }: BilingualToggleProps) {
  return (
    <div className="flex items-center gap-2 p-1 bg-muted rounded-lg">
      <Button
        variant={language === 'en' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onLanguageChange('en')}
        className="h-8"
      >
        EN
      </Button>
      <Button
        variant={language === 'ur' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onLanguageChange('ur')}
        className="h-8"
      >
        UR
      </Button>
    </div>
  )
}

