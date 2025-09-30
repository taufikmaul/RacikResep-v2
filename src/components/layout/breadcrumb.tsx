'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRightIcon, HomeIcon } from '@radix-ui/react-icons'
import { cn } from '@/lib/utils'

interface BreadcrumbItem {
  label: string
  href: string
  icon?: React.ComponentType<{ className?: string }>
}

interface BreadcrumbProps {
  className?: string
  separator?: React.ReactNode
  maxItems?: number
}

export function Breadcrumb({ className, separator, maxItems = 5 }: BreadcrumbProps) {
  const pathname = usePathname()

  // Define route mappings for better breadcrumb labels
  const routeLabels: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/ingredients': 'Bahan Baku',
    '/recipes': 'Resep',
    '/price': 'Price Manager',
    '/price/price-manager': 'Base Price Manager',
    '/price/channel-price-manager': 'Channel Price Manager',
    '/subscription': 'Subscription',
    '/settings': 'Pengaturan'
  }

  // Generate breadcrumb items from pathname
  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    const segments = pathname.split('/').filter(Boolean)
    const breadcrumbs: BreadcrumbItem[] = [
      { label: 'Home', href: '/dashboard', icon: HomeIcon }
    ]

    let currentPath = ''
    segments.forEach((segment, index) => {
      currentPath += `/${segment}`
      
      // Skip if it's the dashboard (already added as home)
      if (currentPath === '/dashboard') return

      const label = routeLabels[currentPath] || segment.charAt(0).toUpperCase() + segment.slice(1)
      breadcrumbs.push({
        label,
        href: currentPath
      })
    })

    return breadcrumbs
  }

  const breadcrumbs = generateBreadcrumbs()

  // Truncate breadcrumbs if they exceed maxItems
  const displayBreadcrumbs = breadcrumbs.length > maxItems 
    ? [
        breadcrumbs[0],
        { label: '...', href: '#', icon: undefined },
        ...breadcrumbs.slice(-maxItems + 2)
      ]
    : breadcrumbs

  const defaultSeparator = <ChevronRightIcon className="h-4 w-4 text-[var(--gray-8)]" />

  return (
    <nav 
      aria-label="Breadcrumb navigation" 
      className={cn("flex items-center space-x-1 text-sm", className)}
    >
      <ol className="flex items-center space-x-1">
        {displayBreadcrumbs.map((item, index) => {
          const isLast = index === displayBreadcrumbs.length - 1
          const isEllipsis = item.label === '...'

          return (
            <li key={item.href} className="flex items-center">
              {index > 0 && (
                <span className="mx-2" aria-hidden="true">
                  {separator || defaultSeparator}
                </span>
              )}
              
              {isEllipsis ? (
                <span className="text-[var(--gray-11)] px-2">...</span>
              ) : isLast ? (
                <span 
                  className="text-[var(--gray-12)] font-medium flex items-center gap-1"
                  aria-current="page"
                >
                  {item.icon && <item.icon className="h-4 w-4" />}
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="text-[var(--gray-11)] hover:text-[var(--gray-12)] transition-colors flex items-center gap-1 px-1 py-0.5 rounded hover:bg-[var(--gray-3)]"
                  aria-label={`Navigate to ${item.label}`}
                >
                  {item.icon && <item.icon className="h-4 w-4" />}
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

// Breadcrumb context for custom breadcrumb management
interface BreadcrumbContextValue {
  setBreadcrumbs: (breadcrumbs: BreadcrumbItem[]) => void
  breadcrumbs: BreadcrumbItem[]
}

const BreadcrumbContext = React.createContext<BreadcrumbContextValue | null>(null)

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [breadcrumbs, setBreadcrumbs] = React.useState<BreadcrumbItem[]>([])

  return (
    <BreadcrumbContext.Provider value={{ breadcrumbs, setBreadcrumbs }}>
      {children}
    </BreadcrumbContext.Provider>
  )
}

export function useBreadcrumb() {
  const context = React.useContext(BreadcrumbContext)
  if (!context) {
    throw new Error('useBreadcrumb must be used within BreadcrumbProvider')
  }
  return context
}
