"use client"

import { motion, AnimatePresence, Transition } from 'framer-motion'
import { ReactNode } from 'react'

interface PageTransitionWrapperProps {
  children: ReactNode
  routeKey: string // Use pathname or unique identifier
  className?: string
}

export function PageTransitionWrapper({ children, routeKey, className = "" }: PageTransitionWrapperProps) {
  const pageVariants = {
    initial: {
      opacity: 0,
      x: 20,
    },
    in: {
      opacity: 1,
      x: 0,
    },
    out: {
      opacity: 0,
      x: -20,
    },
  }

  const pageTransition: Transition = {
    type: 'tween',
    ease: [0.4, 0, 0.2, 1] as const,
    duration: 0.35,
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial="initial"
        animate="in"
        exit="out"
        variants={pageVariants}
        transition={pageTransition}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

// Simpler CSS-only version without Framer Motion dependency
export function CSSPageTransition({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <div className={`transition-all duration-350 ease-in-out ${className}`}>
      {children}
    </div>
  )
}

// Page transition variants for different animation types
export const pageTransitionVariants = {
  slideRight: {
    initial: { opacity: 0, x: 20 },
    in: { opacity: 1, x: 0 },
    out: { opacity: 0, x: -20 },
  },
  slideLeft: {
    initial: { opacity: 0, x: -20 },
    in: { opacity: 1, x: 0 },
    out: { opacity: 0, x: 20 },
  },
  slideUp: {
    initial: { opacity: 0, y: 20 },
    in: { opacity: 1, y: 0 },
    out: { opacity: 0, y: -20 },
  },
  slideDown: {
    initial: { opacity: 0, y: -20 },
    in: { opacity: 1, y: 0 },
    out: { opacity: 0, y: 20 },
  },
  fade: {
    initial: { opacity: 0 },
    in: { opacity: 1 },
    out: { opacity: 0 },
  },
  scale: {
    initial: { opacity: 0, scale: 0.95 },
    in: { opacity: 1, scale: 1 },
    out: { opacity: 0, scale: 1.05 },
  },
}

// Custom page transition with configurable variant
interface CustomPageTransitionProps extends PageTransitionWrapperProps {
  variant?: keyof typeof pageTransitionVariants
  duration?: number
}

export function CustomPageTransition({ 
  children, 
  routeKey, 
  className = "",
  variant = 'slideRight',
  duration = 0.35 
}: CustomPageTransitionProps) {
  const transition: Transition = {
    type: 'tween',
    ease: [0.4, 0, 0.2, 1] as const,
    duration,
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial="initial"
        animate="in"
        exit="out"
        variants={pageTransitionVariants[variant]}
        transition={transition}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
