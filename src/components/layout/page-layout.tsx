"use client"

import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageTransitionWrapper } from '@/components/ui/page-transition-wrapper'
import { CSSPageTransition } from '@/components/ui/css-page-transition'

interface PageLayoutProps {
  children: ReactNode
  useFramerMotion?: boolean
  duration?: number
  className?: string
}

export function PageLayout({ 
  children, 
  useFramerMotion = true,
  duration = 350,
  className = ""
}: PageLayoutProps) {
  const pathname = usePathname()

  if (useFramerMotion) {
    return (
      <PageTransitionWrapper routeKey={pathname} className={className}>
        {children}
      </PageTransitionWrapper>
    )
  }

  return (
    <CSSPageTransition duration={duration} className={className}>
      {children}
    </CSSPageTransition>
  )
}

// Specific layout for main app pages
export function AppPageLayout({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <PageLayout className={`min-h-screen ${className}`} useFramerMotion={true}>
      {children}
    </PageLayout>
  )
}

// Layout for dashboard pages
export function DashboardPageLayout({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <PageLayout className={`page-transition-container ${className}`} useFramerMotion={false} duration={300}>
      {children}
    </PageLayout>
  )
}

// Layout for auth pages
export function AuthPageLayout({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <PageLayout className={`min-h-screen flex items-center justify-center ${className}`} useFramerMotion={true}>
      {children}
    </PageLayout>
  )
}
