'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { motion } from 'framer-motion'

interface PitchCardProps {
  id: string
  name?: string
  tagline?: string
  idea: string
  status: 'draft' | 'processing' | 'completed' | 'failed'
  createdAt: string
}

const statusColors = {
  draft: 'bg-gray-100 text-gray-800',
  processing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
}

export function PitchCard({ id, name, tagline, idea, status, createdAt }: PitchCardProps) {
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="h-full hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-xl mb-2">
                {name || 'Untitled Pitch'}
              </CardTitle>
              {tagline && (
                <CardDescription className="text-sm italic">
                  {tagline}
                </CardDescription>
              )}
            </div>
            <Badge className={statusColors[status]}>
              {status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-3">
            {idea}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Created {formattedDate}
          </p>
        </CardContent>
        <CardFooter>
          <Link href={`/result/${id}`} className="w-full">
            <Button variant="outline" className="w-full">
              {status === 'completed' ? 'View Pitch' : 'View Progress'}
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </motion.div>
  )
}

