'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ReactNode } from 'react'

interface SectionCardProps {
  title: string
  children: ReactNode
  action?: ReactNode
  className?: string
}

export function SectionCard({ title, children, action, className }: SectionCardProps) {
  return (
    <Card className={`bg-gradient-to-br from-white to-gray-50 ${className || ''}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xl font-semibold">{title}</CardTitle>
        {action && <div>{action}</div>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

