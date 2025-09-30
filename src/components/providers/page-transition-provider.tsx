"use client"

import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageTransitionWrapper, CustomPageTransition, pageTransitionVariants } from '@/components/ui/page-transition-wrapper'
import { CSSPageTransition } from '@/components/ui/css-page-transition'

interface PageTransitionProviderProps {
  children: ReactNode
}

// Pages that use DashboardLayout and should have minimal transitions
const isDashboardPage = (pathname: string) => {
  return pathname.startsWith('/dashboard') || 
         pathname.startsWith('/recipes') || 
         pathname.startsWith('/ingredients') || 
         pathname.startsWith('/settings') || 
         pathname.startsWith('/price') || 
         pathname.startsWith('/suppliers')
}

// Route-specific configurations
const getTransitionConfig = (pathname: string) => {
  // Auth pages - fade transition for smoother experience
  if (pathname.startsWith('/auth')) {
    return {
      variant: 'fade' as keyof typeof pageTransitionVariants,
      duration: 0.4,
      useFramerMotion: true,
      isDashboard: false
    }
  }
  
  // Dashboard pages - minimal transitions since they have their own layout
  if (isDashboardPage(pathname)) {
    return {
      variant: 'slideRight' as keyof typeof pageTransitionVariants,
      duration: 0.25,
      useFramerMotion: false, // CSS-only for better performance
      isDashboard: true
    }
  }
  
  // Demo pages - showcase all capabilities
  if (pathname.startsWith('/demo') || pathname.startsWith('/test-')) {
    return {
      variant: 'slideRight' as keyof typeof pageTransitionVariants,
      duration: 0.35,
      useFramerMotion: true,
      isDashboard: false
    }
  }
  
  // Default configuration for landing pages and others
  return {
    variant: 'slideRight' as keyof typeof pageTransitionVariants,
    duration: 0.35,
    useFramerMotion: true,
    isDashboard: false
  }
}

export function PageTransitionProvider({ children }: PageTransitionProviderProps) {
  const pathname = usePathname()
  const config = getTransitionConfig(pathname)
  
  // For dashboard pages, use minimal container-only transitions
  // since DashboardLayout already provides the structure
  if (config.isDashboard) {
    return (
      <div className="page-transition-container">
        <CSSPageTransition 
          duration={config.duration * 1000} // Convert to milliseconds
          className="" // No min-h-screen since DashboardLayout handles it
        >
          {children}
        </CSSPageTransition>
      </div>
    )
  }
  
  // Use CSS-only transitions for better performance on non-dashboard routes
  if (!config.useFramerMotion) {
    return (
      <CSSPageTransition 
        duration={config.duration * 1000} // Convert to milliseconds
        className="min-h-screen"
      >
        {children}
      </CSSPageTransition>
    )
  }
  
  // Use Framer Motion for routes that benefit from advanced animations
  return (
    <CustomPageTransition
      routeKey={pathname}
      variant={config.variant}
      duration={config.duration}
      className="min-h-screen"
    >
      {children}
    </CustomPageTransition>
  )
}

// Simplified provider for consistent slide-right transitions
export function SimplePageTransitionProvider({ children }: PageTransitionProviderProps) {
  const pathname = usePathname()
  
  return (
    <PageTransitionWrapper routeKey={pathname} className="min-h-screen">
      {children}
    </PageTransitionWrapper>
  )
}
