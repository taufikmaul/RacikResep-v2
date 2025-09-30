"use client"

import { PageTransitionProvider } from '@/components/providers/page-transition-provider'

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <PageTransitionProvider>
      {children}
    </PageTransitionProvider>
  )
}
