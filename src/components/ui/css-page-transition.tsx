"use client"

import { useEffect, useState, ReactNode } from 'react'
import { usePathname } from 'next/navigation'

interface CSSPageTransitionProps {
  children: ReactNode
  className?: string
  duration?: number
}

export function CSSPageTransition({ 
  children, 
  className = "",
  duration = 350 
}: CSSPageTransitionProps) {
  const pathname = usePathname()
  const [displayChildren, setDisplayChildren] = useState(children)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [transitionClass, setTransitionClass] = useState('')

  useEffect(() => {
    if (displayChildren !== children) {
      setIsTransitioning(true)
      setTransitionClass('page-transition-exit')
      
      // After exit animation completes
      const exitTimer = setTimeout(() => {
        setDisplayChildren(children)
        setTransitionClass('page-transition-enter')
        
        // After enter animation completes
        const enterTimer = setTimeout(() => {
          setTransitionClass('')
          setIsTransitioning(false)
        }, duration)
        
        return () => clearTimeout(enterTimer)
      }, duration)
      
      return () => clearTimeout(exitTimer)
    }
  }, [children, displayChildren, duration])

  return (
    <div 
      className={`${transitionClass} ${className}`}
      style={{
        '--transition-duration': `${duration}ms`
      } as React.CSSProperties}
    >
      {displayChildren}
    </div>
  )
}

// Enhanced version with route-based transitions
interface RoutePageTransitionProps extends CSSPageTransitionProps {
  routeKey?: string
}

export function RoutePageTransition({ 
  children, 
  routeKey,
  className = "",
  duration = 350 
}: RoutePageTransitionProps) {
  const pathname = usePathname()
  const [currentRoute, setCurrentRoute] = useState(routeKey || pathname)
  const [isTransitioning, setIsTransitioning] = useState(false)

  useEffect(() => {
    const newRoute = routeKey || pathname
    if (currentRoute !== newRoute && currentRoute) {
      setIsTransitioning(true)
      
      const timer = setTimeout(() => {
        setCurrentRoute(newRoute)
        setIsTransitioning(false)
      }, duration)
      
      return () => clearTimeout(timer)
    }
  }, [pathname, routeKey, currentRoute, duration])

  return (
    <div 
      className={`
        transition-all ease-in-out
        ${isTransitioning ? 'page-transition-exit' : 'page-transition-enter'}
        ${className}
      `}
      style={{
        transitionDuration: `${duration}ms`
      }}
    >
      {children}
    </div>
  )
}
