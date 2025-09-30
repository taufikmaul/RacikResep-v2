'use client'

import type { ReactNode } from 'react'
import { Lightbulb } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type FormTipType = 'info' | 'warning' | 'success' | 'tip'

export interface FormTipItem {
  id?: string
  icon?: ReactNode
  title: string
  description: string
  type?: FormTipType
  badgeLabel?: string
}

interface FormTipsProps {
  tips: FormTipItem[]
  className?: string
  title?: string
  headingIcon?: ReactNode
}

const DEFAULT_BADGE_LABELS: Record<FormTipType, string> = {
  info: 'Info',
  warning: 'Perhatian',
  success: 'Penting',
  tip: 'Tips'
}

const ICON_COLOR_BY_TYPE: Record<FormTipType, string> = {
  info: 'text-gray-600',
  warning: 'text-amber-600',
  success: 'text-green-600',
  tip: 'text-blue-600'
}

const BADGE_VARIANT_BY_TYPE: Record<FormTipType, 'default' | 'secondary' | 'outline'> = {
  info: 'outline',
  warning: 'secondary',
  success: 'default',
  tip: 'secondary'
}

export function FormTipsCard({
  tips,
  className,
  title = 'Tips Pengisian Form',
  headingIcon
}: FormTipsProps) {
  if (!tips?.length) return null

  return (
    <Card className={cn('bg-blue-50 border-blue-200', className)}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          {headingIcon ?? <Lightbulb className="h-5 w-5 text-blue-600" />}
          <h3 className="font-medium text-blue-900">{title}</h3>
        </div>
        <div className="space-y-3">
          {tips.map((tip, index) => {
            const type: FormTipType = tip.type ?? 'info'
            const badgeVariant = BADGE_VARIANT_BY_TYPE[type]
            const iconColor = ICON_COLOR_BY_TYPE[type]
            const badgeText = tip.badgeLabel ?? DEFAULT_BADGE_LABELS[type]

            return (
              <div key={tip.id ?? `${type}-${index}`} className="flex items-start gap-3">
                <div className={cn('mt-0.5', iconColor)}>
                  {tip.icon ?? <Lightbulb className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-medium text-gray-900">{tip.title}</h4>
                    <Badge variant={badgeVariant} className="text-xs">
                      {badgeText}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">{tip.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
