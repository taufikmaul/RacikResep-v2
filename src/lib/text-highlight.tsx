import React from 'react'

interface HighlightTextProps {
  text: string
  searchTerm: string
  className?: string
  highlightClassName?: string
}

export function HighlightText({ 
  text, 
  searchTerm, 
  className = '', 
  highlightClassName = 'bg-yellow-200 text-yellow-900 px-0.5 rounded' 
}: HighlightTextProps) {
  if (!searchTerm || !text) {
    return <span className={className}>{text}</span>
  }

  // Escape special regex characters in search term
  const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  
  // Create regex for case-insensitive matching
  const regex = new RegExp(`(${escapedSearchTerm})`, 'gi')
  
  // Split text by matches
  const parts = text.split(regex)
  
  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Check if this part matches the search term (case-insensitive)
        const isMatch = regex.test(part)
        regex.lastIndex = 0 // Reset regex for next test
        
        return isMatch ? (
          <mark key={index} className={highlightClassName}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      })}
    </span>
  )
}

// Utility function to highlight text in any string
export function highlightSearchTerm(text: string, searchTerm: string): React.ReactNode {
  return <HighlightText text={text} searchTerm={searchTerm} />
}

// Utility function to check if text contains search term
export function containsSearchTerm(text: string, searchTerm: string): boolean {
  if (!searchTerm || !text) return false
  return text.toLowerCase().includes(searchTerm.toLowerCase())
}
