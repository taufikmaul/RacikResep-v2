"use client"

import { useEffect, useState } from 'react'

interface AnimatedTextProps {
  text?: string
  className?: string
  delay?: number
  duration?: number
  center?: boolean
}

export function AnimatedText({ 
  text = "Kelola Resep & Bisnis Lebih Cerdas",
  className = "",
  delay = 60,
  duration = 800,
  center = false
}: AnimatedTextProps) {
  const [isVisible, setIsVisible] = useState(false)
  
  useEffect(() => {
    // Start animation after component mounts
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 100)
    
    return () => clearTimeout(timer)
  }, [])

  // Split text into words and then characters while preserving word boundaries
  const words = text.split(' ')
  let charIndex = 0
  const wordElements = words.map((word, wordIdx) => {
    const wordChars = word.split('').map((char, charIdx) => {
      const currentCharIndex = charIndex
      charIndex++
      return {
        char,
        index: currentCharIndex,
        isLastInWord: charIdx === word.length - 1
      }
    })
    
    // Add space after word (except last word)
    if (wordIdx < words.length - 1) {
      charIndex++ // Account for space
    }
    
    return {
      word,
      chars: wordChars,
      wordIndex: wordIdx,
      isLastWord: wordIdx === words.length - 1
    }
  })

  return (
    <div className={`overflow-hidden ${className}`}>
      <div className={`flex flex-wrap ${center ? 'justify-center' : ''} gap-x-0`}>
        {wordElements.map(({ word, chars, wordIndex, isLastWord }) => (
          <span key={wordIndex} className="inline-flex">
            {chars.map(({ char, index }) => (
              <span
                key={index}
                className={`
                  inline-block transition-all ease-out
                  ${isVisible ? 'animate-letter-enter' : 'opacity-0 translate-y-8 blur-sm'}
                `}
                style={{
                  animationDelay: isVisible ? `${index * delay}ms` : '0ms',
                  animationDuration: `${duration}ms`,
                  animationFillMode: 'both'
                }}
              >
                {char}
              </span>
            ))}
            {!isLastWord && (
              <span
                className={`
                  inline-block transition-all ease-out
                  ${isVisible ? 'animate-letter-enter' : 'opacity-0 translate-y-8 blur-sm'}
                `}
                style={{
                  animationDelay: isVisible ? `${(chars[chars.length - 1].index + 1) * delay}ms` : '0ms',
                  animationDuration: `${duration}ms`,
                  animationFillMode: 'both'
                }}
              >
                &nbsp;
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

// Alternative version with more control over individual effects
export function AnimatedTextAdvanced({ 
  text = "Kelola Resep & Bisnis Lebih Cerdas",
  className = "",
  staggerDelay = 60,
  fadeInDuration = 600,
  slideUpDistance = 32,
  blurAmount = 4,
  center = false
}: AnimatedTextProps & {
  staggerDelay?: number
  fadeInDuration?: number
  slideUpDistance?: number
  blurAmount?: number
}) {
  const [isVisible, setIsVisible] = useState(false)
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 100)
    
    return () => clearTimeout(timer)
  }, [])

  // Split text into words and then characters while preserving word boundaries
  const words = text.split(' ')
  let charIndex = 0
  const wordElements = words.map((word, wordIdx) => {
    const wordChars = word.split('').map((char, charIdx) => {
      const currentCharIndex = charIndex
      charIndex++
      return {
        char,
        index: currentCharIndex,
        isLastInWord: charIdx === word.length - 1
      }
    })
    
    // Add space after word (except last word)
    if (wordIdx < words.length - 1) {
      charIndex++ // Account for space
    }
    
    return {
      word,
      chars: wordChars,
      wordIndex: wordIdx,
      isLastWord: wordIdx === words.length - 1
    }
  })

  return (
    <div className={`overflow-hidden ${className}`}>
      <div className={`flex flex-wrap ${center ? 'justify-center' : ''} gap-x-0`}>
        {wordElements.map(({ word, chars, wordIndex, isLastWord }) => (
          <span key={wordIndex} className="inline-flex">
            {chars.map(({ char, index }) => (
              <span
                key={index}
                className={`
                  inline-block
                  transition-all ease-out
                  ${
                    isVisible 
                      ? 'opacity-100 translate-y-0 blur-0' 
                      : `opacity-0 blur-${blurAmount === 4 ? 'sm' : 'md'}`
                  }
                `}
                style={{
                  transform: isVisible 
                    ? 'translateY(0px)' 
                    : `translateY(${slideUpDistance}px)`,
                  transitionDelay: `${index * staggerDelay}ms`,
                  transitionDuration: `${fadeInDuration}ms`,
                  filter: isVisible ? 'blur(0px)' : `blur(${blurAmount}px)`
                }}
              >
                {char}
              </span>
            ))}
            {!isLastWord && (
              <span
                className={`
                  inline-block
                  transition-all ease-out
                  ${
                    isVisible 
                      ? 'opacity-100 translate-y-0 blur-0' 
                      : `opacity-0 blur-${blurAmount === 4 ? 'sm' : 'md'}`
                  }
                `}
                style={{
                  transform: isVisible 
                    ? 'translateY(0px)' 
                    : `translateY(${slideUpDistance}px)`,
                  transitionDelay: `${(chars[chars.length - 1].index + 1) * staggerDelay}ms`,
                  transitionDuration: `${fadeInDuration}ms`,
                  filter: isVisible ? 'blur(0px)' : `blur(${blurAmount}px)`
                }}
              >
                &nbsp;
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
