'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import {
  LogOut,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import {
  DashboardIcon,
  Component1Icon,
  FileTextIcon,
  TokensIcon,
  StarIcon,
  GearIcon,
  PersonIcon,
  ExitIcon,
  HamburgerMenuIcon,
  Cross1Icon
} from '@radix-ui/react-icons'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarGroup,
  SidebarGroupLabel,
  useSidebar,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { AnimatedTextAdvanced } from '../ui/animated-text'

type NavItem = 
  | { href: string; label: string; icon: React.ComponentType<{ className?: string }> }
  | { key: string; label: string; icon: React.ComponentType<{ className?: string }>; submenu: { href: string; label: string }[] }

export function AppSidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [bizInfo, setBizInfo] = useState<{ name: string; address?: string; logo?: string } | null>(null)
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])
  const { collapsed, toggle } = useSidebar()

  // Load sidebar state from localStorage
  useEffect(() => {
    const savedCollapsed = localStorage.getItem('sidebar-collapsed')
    const savedExpandedMenus = localStorage.getItem('sidebar-expanded-menus')
    
    if (savedCollapsed !== null) {
      const isCollapsed = JSON.parse(savedCollapsed)
      if (isCollapsed !== collapsed) {
        toggle()
      }
    }
    
    if (savedExpandedMenus) {
      setExpandedMenus(JSON.parse(savedExpandedMenus))
    }
  }, [])

  // Save sidebar state to localStorage
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', JSON.stringify(collapsed))
  }, [collapsed])

  useEffect(() => {
    localStorage.setItem('sidebar-expanded-menus', JSON.stringify(expandedMenus))
  }, [expandedMenus])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Toggle sidebar with Ctrl/Cmd + B
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault()
        toggle()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [toggle])

  useEffect(() => {
    // Fetch business info to display in Informasi Aplikasi
    const loadBiz = async () => {
      try {
        const res = await fetch('/api/business/profile')
        if (res.ok) {
          const data = await res.json()
          setBizInfo({ 
            name: data?.name ?? 'Bisnis', 
            address: data?.address ?? '', 
            logo: data?.logo
          })
        }
      } catch {
        // Silent fail
      }
    }
    loadBiz()
  }, [])

  // Auto-expand price manager menu if user is on a price manager page
  useEffect(() => {
    if (pathname.startsWith('/price/price-manager') || pathname.startsWith('/price/channel-price-manager')) {
      setExpandedMenus(prev => prev.includes('price-manager') ? prev : [...prev, 'price-manager'])
    }
  }, [pathname])

  const navItems: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { href: '/ingredients', label: 'Bahan Baku', icon: Component1Icon },
    { href: '/suppliers', label: 'Supplier', icon: PersonIcon },
    { href: '/recipes', label: 'Resep', icon: FileTextIcon },
    {
      key: 'price-manager',
      label: 'Price Manager',
      icon: TokensIcon,
      submenu: [
        { href: '/price/price-manager', label: 'Base Price Manager' },
        { href: '/price/channel-price-manager', label: 'Channel Price Manager' }
      ]
    },
    { href: '/subscription', label: 'Subscription', icon: StarIcon },
    { href: '/settings', label: 'Pengaturan', icon: GearIcon }
  ]

  const toggleMenu = (key: string) => {
    setExpandedMenus(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    )
  }

  const isMenuExpanded = (key: string) => expandedMenus.includes(key)

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  const hasSubmenu = (item: NavItem): item is { key: string; label: string; icon: React.ComponentType<{ className?: string }>; submenu: { href: string; label: string }[] } => {
    return 'submenu' in item
  }

  return (
    <Sidebar role="navigation" aria-label="Main navigation">
      <SidebarHeader>
        {/* Business Info & Toggle */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <div className="relative h-10 w-10">
                <Image
                  src="/Icons/RacikResep Icon.png"
                  alt="RacikResep logo"
                  fill
                  sizes="40px"
                  className="rounded-lg object-cover"
                />
              </div>
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <AnimatedTextAdvanced
                  text="RacikResep"
                  staggerDelay={200}
                  blurAmount={8}
                  slideUpDistance={48}
                />
                <p className="text-xs text-muted-foreground truncate">
                  COGS & Pricing
                </p>
              </div>
            )}
          </div>
          
          {/* Toggle Button */}
          <SidebarMenuButton
            onClick={toggle}
            tooltip={collapsed ? "Expand sidebar (⌘B)" : "Collapse sidebar (⌘B)"}
            className="h-8 w-8 p-0 hover:bg-[var(--gray-4)]"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
          </SidebarMenuButton>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {navItems.map((item) => {
              if (hasSubmenu(item)) {
                // Submenu item
                const expanded = isMenuExpanded(item.key)
                const hasActiveChild = item.submenu.some(sub => isActive(sub.href))
                const IconComponent = item.icon
                
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      onClick={() => toggleMenu(item.key)}
                      isActive={hasActiveChild}
                      tooltip={collapsed ? item.label : undefined}
                      className="w-full"
                      aria-expanded={expanded}
                      aria-controls={`submenu-${item.key}`}
                      aria-label={`${item.label} menu`}
                    >
                      <div className="flex items-center gap-2">
                        <IconComponent className="h-4 w-4" />
                        {!collapsed && <span>{item.label}</span>}
                      </div>
                      {!collapsed && (
                        expanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )
                      )}
                    </SidebarMenuButton>
                    
                    {expanded && !collapsed && (
                      <SidebarMenuSub id={`submenu-${item.key}`} role="group" aria-labelledby={`menu-${item.key}`}>
                        {item.submenu.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.href}>
                            <SidebarMenuSubButton asChild isActive={isActive(subItem.href)}>
                              <Link href={subItem.href} aria-label={`Navigate to ${subItem.label}`}>
                                {subItem.label}
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                )
              } else {
                // Regular menu item
                const IconComponent = item.icon
                const href = item.href
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={isActive(href)} tooltip={collapsed ? item.label : undefined}>
                      <Link href={href} className="flex items-center gap-2" aria-label={`Navigate to ${item.label}`}>
                        <IconComponent className="h-4 w-4" />
                        {!collapsed && <span>{item.label}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              }
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* User Section */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2 px-2 py-1">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                <PersonIcon className="h-4 w-4" />
              </div>
              {!collapsed && (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {session?.user?.name || 'User'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {session?.user?.email || 'user@example.com'}
                    </p>
                  </div>
                  <SidebarMenuButton
                    onClick={() => signOut()}
                    tooltip="Sign out"
                    className="h-8 w-8 p-0"
                  >
                    <ExitIcon className="h-4 w-4" />
                  </SidebarMenuButton>
                </>
              )}
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
