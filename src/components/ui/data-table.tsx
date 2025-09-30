'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ChevronLeft, ChevronRight, Search, ArrowUpDown, ArrowUp, ArrowDown, Info } from 'lucide-react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'

export interface Column<T> {
  key: string
  header: string
  sortable?: boolean
  render?: (item: T, searchTerm?: string) => React.ReactNode
  className?: string
}

export interface PaginationInfo {
  page: number
  limit: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  pagination: PaginationInfo
  loading?: boolean
  searchTerm: string
  sortBy: string
  sortOrder: 'asc' | 'desc'
  onSearchChange: (search: string) => void
  onSortChange: (sortBy: string, sortOrder: 'asc' | 'desc') => void
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  searchPlaceholder?: string
  emptyState?: React.ReactNode
  // Optional: render a mobile-friendly card for each item. If omitted, only the table view is shown.
  renderItemCard?: (item: T, searchTerm?: string) => React.ReactNode
  // Optional: separate data for mobile view. If not provided, uses the main data prop.
  mobileData?: T[]
  // Bulk actions support
  bulkActions?: React.ReactNode
  // Selection support
  selectedItems?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
  // Filter controls support
  filterControls?: React.ReactNode
  // Minimum search length
  minSearchLength?: number
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  pagination,
  loading = false,
  searchTerm,
  sortBy,
  sortOrder,
  onSearchChange,
  onSortChange,
  onPageChange,
  onLimitChange,
  searchPlaceholder = "Cari...",
  emptyState,
  renderItemCard,
  mobileData,
  bulkActions,
  selectedItems = [],
  onSelectionChange,
  filterControls,
  minSearchLength = 3
}: DataTableProps<T>) {
  // Debounced search handling for better UX and to avoid excessive fetches
  const [internalSearch, setInternalSearch] = useState(searchTerm || '')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep internal state in sync when parent searchTerm changes externally
  useEffect(() => {
    setInternalSearch(searchTerm)
  }, [searchTerm])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleSearchInput = (value: string) => {
    setInternalSearch(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const trimmedValue = value.trim()
      // Only trigger search if the value is empty or meets minimum length requirement
      if (trimmedValue === '' || trimmedValue.length >= minSearchLength) {
        onSearchChange(trimmedValue)
      }
    }, 300)
  }
  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      onSortChange(columnKey, sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      onSortChange(columnKey, 'asc')
    }
  }

  const getSortIcon = (columnKey: string) => {
    if (sortBy !== columnKey) {
      return <ArrowUpDown className="h-4 w-4 text-gray-400" />
    }
    return sortOrder === 'asc' 
      ? <ArrowUp className="h-4 w-4 text-blue-600" />
      : <ArrowDown className="h-4 w-4 text-blue-600" />
  }

  const pageNumbers = []
  const maxVisiblePages = 5
  const startPage = Math.max(1, pagination.page - Math.floor(maxVisiblePages / 2))
  const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1)

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i)
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent>
            <div className="animate-pulse">
              <div className="h-10 bg-gray-200 rounded mb-4"></div>
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters - Sticky */}
      <Card className="shadow-sm border-2 backdrop-blur-sm"  
      style={{ 
        background: "var(--color-panel-solid)/98", border: "1px solid var(--gray-6)"
      }}>
        <CardContent>
          <div className="space-y-4">
            {/* Search and Controls Row */}
            <div className="flex flex-col justify-between lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 max-w-sm">
                <div className="relative">
                  <Input
                    placeholder={searchPlaceholder}
                    value={internalSearch || ''}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (debounceRef.current) clearTimeout(debounceRef.current)
                        const trimmedValue = (internalSearch || '').trim()
                        if (trimmedValue === '' || trimmedValue.length >= minSearchLength) {
                          onSearchChange(trimmedValue)
                        }
                      }
                    }}
                    onBlur={() => {
                      if (debounceRef.current) clearTimeout(debounceRef.current)
                      const trimmedValue = (internalSearch || '').trim()
                      if (trimmedValue === '' || trimmedValue.length >= minSearchLength) {
                        onSearchChange(trimmedValue)
                      }
                    }}
                    startIcon={<Search className="h-4 w-4 text-gray-400" />}
                    className={internalSearch && internalSearch.length > 0 && internalSearch.length < minSearchLength ? 'border-orange-300 focus:border-orange-500' : ''}
                  />
                  {internalSearch && internalSearch.length > 0 && internalSearch.length < minSearchLength && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <HoverCard>
                        <HoverCardTrigger>
                          <Info className="h-4 w-4 text-orange-500 cursor-help" />
                        </HoverCardTrigger>
                        <HoverCardContent className="w-64">
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm">Minimum Pencarian</h4>
                            <p className="text-sm text-gray-600">
                              Masukkan minimal {minSearchLength} karakter untuk memulai pencarian.
                            </p>
                            <p className="text-xs text-gray-500">
                              Saat ini: {internalSearch.length} karakter
                            </p>
                          </div>
                        </HoverCardContent>
                      </HoverCard>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Right side controls */}
              <div className="flex flex-col items-center justify-between sm:flex-row gap-3">
                {/* Filter Controls */}
                {filterControls && (
                  <div className="flex-shrink-0">
                    {filterControls}
                  </div>
                )}
                
                {/* Items per page */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-sm text-gray-600">Tampilkan:</span>
                  <Select value={pagination.limit.toString()} onValueChange={(value) => onLimitChange(parseInt(value))}>
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards on mobile (if provided) */}
      {renderItemCard && (
        <div className="sm:hidden">
          {(mobileData || data).length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {(mobileData || data).map((item) => (
                <Card 
                  key={item.id}
                  className={`${
                    (item as any).isVariant 
                      ? 'bg-gray-50 border-gray-200' 
                      : 'bg-white'
                  }`}
                >
                  <CardContent className="p-4">
                    {renderItemCard(item, searchTerm)}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="p-4">
              {emptyState || (
                <div className="text-center">
                  <p className="text-gray-500">Tidak ada data yang ditemukan</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Table on sm and up */}
      <Card className={renderItemCard ? 'hidden sm:block' : ''}>
        <CardContent className="p-0">
          {/* Bulk Actions */}
          {bulkActions}
          
          {data.length > 0 ? (
            <div className="overflow-x-auto max-h-[70vh] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-gray-200 bg-gray-50">
                    {onSelectionChange && (
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            checked={selectedItems.length === data.length && data.length > 0}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                onSelectionChange(data.map(item => item.id))
                              } else {
                                onSelectionChange([])
                              }
                            }}
                          />
                        </div>
                      </th>
                    )}
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        className={`px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                          column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                        } ${column.className || ''}`}
                        onClick={column.sortable ? () => handleSort(column.key) : undefined}
                      >
                        <div className="flex items-center gap-2">
                          {column.header}
                          {column.sortable && getSortIcon(column.key)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200" 
                  style={{ 
                    background: "var(--color-panel-solid)"
                  }} 
                >
                  {data.map((item) => (
                    <tr 
                      key={item.id} 
                      className={`${
                        (item as any).isVariant 
                          ? 'bg-gray-50 hover:bg-gray-100' 
                          : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      {onSelectionChange && !(item as any).isVariant && (
                        <td className="px-4 py-4 whitespace-nowrap text-sm w-12 align-top">
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={selectedItems.includes(item.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  onSelectionChange([...selectedItems, item.id])
                                } else {
                                  onSelectionChange(selectedItems.filter(id => id !== item.id))
                                }
                              }}
                            />
                          </div>
                        </td>
                      )}
                      {onSelectionChange && (item as any).isVariant && (
                        <td className="px-4 py-4 whitespace-nowrap text-sm w-12 align-top">
                          <div className="flex items-center justify-center">
                            {/* Empty cell for variants to maintain table alignment */}
                          </div>
                        </td>
                      )}
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={`px-4 py-4 whitespace-nowrap text-sm align-top ${column.className || ''}`}
                        >
                          {column.render 
                            ? column.render(item, searchTerm)
                            : (item as any)[column.key]
                          }
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12">
              {emptyState || (
                <div className="text-center">
                  <p className="text-gray-500">Tidak ada data yang ditemukan</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Menampilkan {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.totalCount)} dari {pagination.totalCount} data
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(pagination.page - 1)}
                  disabled={!pagination.hasPrev}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </Button>
                
                <div className="flex items-center gap-1">
                  {pageNumbers.map((pageNum) => (
                    <Button
                      key={pageNum}
                      variant={pageNum === pagination.page ? "default" : "outline"}
                      size="sm"
                      onClick={() => onPageChange(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={!pagination.hasNext}
                >
                  Selanjutnya
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
