"use client"

import { useEffect, useState, ReactNode } from 'react'
import { usePathname } from 'next/navigation'

interface PageTransitionProps {
  children: ReactNode
  className?: string
}

export function PageTransition({ children, className = "" }: PageTransitionProps) {
  const pathname = usePathname()
  const [displayChildren, setDisplayChildren] = useState(children)
  const [transitionStage, setTransitionStage] = useState<'entering' | 'entered' | 'exiting'>('entered')

  useEffect(() => {
    if (displayChildren !== children) {
      // Start exit animation
      setTransitionStage('exiting')
      
      // After exit animation completes, update content and start enter animation
      const exitTimer = setTimeout(() => {
        setDisplayChildren(children)
        setTransitionStage('entering')
        
        // After enter animation completes, set to entered state
        const enterTimer = setTimeout(() => {
          setTransitionStage('entered')
        }, 350)
        
        return () => clearTimeout(enterTimer)
      }, 350)
      
      return () => clearTimeout(exitTimer)
    }
  }, [children, displayChildren])

  const getTransitionClass = () => {
    switch (transitionStage) {
      case 'exiting':
        return 'animate-page-exit'
      case 'entering':
        return 'animate-page-enter opacity-0'
      case 'entered':
      default:
        return 'opacity-100'
    }
  }

  return (
    <div className={`${getTransitionClass()} ${className}`}>
      {displayChildren}
    </div>
  )
}

// Hook for programmatic page transitions
export function usePageTransition() {
  const [isTransitioning, setIsTransitioning] = useState(false)

  const startTransition = (callback: () => void) => {
    setIsTransitioning(true)
    
    // Start exit animation
    document.documentElement.classList.add('page-exiting')
    
    setTimeout(() => {
      callback()
      document.documentElement.classList.remove('page-exiting')
      document.documentElement.classList.add('page-entering')
      
      setTimeout(() => {
        document.documentElement.classList.remove('page-entering')
        setIsTransitioning(false)
      }, 350)
    }, 350)
  }

  return { isTransitioning, startTransition }
}
