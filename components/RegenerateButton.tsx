'use client'

import { Button } from '@/components/ui/button'

interface RegenerateButtonProps {
  section: string
  onRegenerate: (section: string) => void
  isRegenerating: boolean
  disabled?: boolean
}

export function RegenerateButton({ 
  section, 
  onRegenerate, 
  isRegenerating,
  disabled 
}: RegenerateButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => onRegenerate(section)}
      disabled={disabled || isRegenerating}
    >
      {isRegenerating ? 'Regenerating...' : 'Regenerate'}
    </Button>
  )
}

