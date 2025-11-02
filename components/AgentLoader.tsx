'use client'

import { motion } from 'framer-motion'

interface AgentLoaderProps {
  agentName: string
  message?: string
}

const agentMessages: Record<string, string> = {
  IdeaAgent: 'Analyzing and enhancing your idea...',
  NameTaglineAgent: 'Crafting your startup name and tagline...',
  PitchAgent: 'Creating your elevator pitch...',
  AudienceAgent: 'Defining your target audience...',
  DesignAgent: 'Designing your visual identity...',
  LandingAgent: 'Building your landing page content...',
  ExportAgent: 'Preparing your export...',
}

export function AgentLoader({ agentName, message }: AgentLoaderProps) {
  const displayMessage = message || agentMessages[agentName] || 'Processing...'

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <motion.div
        className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <p className="mt-4 text-lg font-medium text-muted-foreground">
        {displayMessage}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {agentName}
      </p>
    </div>
  )
}

