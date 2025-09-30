'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from '@/components/ui/button'
import { DataTable, Column, PaginationInfo } from '@/components/ui/data-table'
import { BulkActions } from '@/components/ui/bulk-actions'
import { Plus, Edit, Trash2, ChefHat, Calculator, Heart, Filter, MoreHorizontal, Copy, Package, ChevronRight, ChevronDown } from 'lucide-react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Info } from 'lucide-react'
import { ImagePreview } from '@/components/ui/image-preview'
import { QuickEditDialog } from '@/components/recipes/quick-edit-dialog'
import { useDecimalSettings } from '@/hooks/useDecimalSettings'
import { formatCurrency } from '@/lib/utils'
import { ConfirmationDialog } from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import toast from 'react-hot-toast'

interface Recipe {
  id: string
  sku?: string
  name: string
  description?: string
  instructions?: string
  imageUrl?: string
  yield: number
  yieldUnitId?: string
  laborCost: number
  operationalCost: number
  packagingCost: number
  totalCOGS: number
  cogsPerServing: number
  profitMargin: number
  marginType: string
  sellingPrice: number
  canBeUsedAsIngredient: boolean
  isFavorite?: boolean
  categoryId?: string
  parentRecipeId?: string
  variantName?: string
  variantType?: string
  isVariant: boolean
  category?: {
    id: string
    name: string
    color: string
  }
  yieldUnit?: {
    id: string
    name: string
    symbol: string
  }
  parentRecipe?: {
    id: string
    name: string
    sku?: string
  }
  variants?: Recipe[]
  ingredients: Array<{
    id: string
    quantity: number
    cost: number
    ingredient: {
      id: string
      name: string
    }
    unit: {
      id: string
      name: string
      symbol: string
    }
  }>
  subRecipes?: Array<{
    id: string
    quantity: number
    cost: number
    subRecipe: {
      id: string
      name: string
    }
  }>
  createdAt: string
  updatedAt: string
}

export default function RecipesPage() {
  const { data: session } = useSession()
  const { settings: decimalSettings } = useDecimalSettings()
  const router = useRouter()
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  })
  const [isQuickEditOpen, setIsQuickEditOpen] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [categories, setCategories] = useState<Array<{ id: string; name: string; color: string }>>([])
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {}
  })

  const fetchRecipes = async () => {
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
        ...(searchTerm && { search: searchTerm }),
        ...(showFavoritesOnly && { favorites: 'true' }),
        ...(selectedCategory && { category: selectedCategory }),
        includeVariants: 'true' // Include variants in the response
      })
      
      const response = await fetch(`/api/recipes?${params}`)
      if (response.ok) {
        const result = await response.json()
        setRecipes(result.data)
        setPagination(result.pagination)
      }
    } catch (error) {
      console.error('Error fetching recipes:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories?type=recipe')
      if (response.ok) {
        const result = await response.json()
        setCategories(result || [])
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
      setCategories([]) // Ensure categories is always an array
    }
  }

  useEffect(() => {
    if (session) {
      fetchRecipes()
      fetchCategories()
    }
  }, [session, pagination.page, pagination.limit, sortBy, sortOrder, searchTerm, showFavoritesOnly, selectedCategory])

  // Close image preview on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewUrl(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleDelete = (id: string) => {
    setConfirmDialog({
      open: true,
      title: 'Hapus Resep',
      description: 'Apakah Anda yakin ingin menghapus resep ini? Tindakan ini tidak dapat dibatalkan.',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/recipes/${id}`, {
            method: 'DELETE'
          })

          if (response.ok) {
            fetchRecipes()
            toast.success('Resep berhasil dihapus')
          } else {
            toast.error('Gagal menghapus resep')
          }
        } catch (error) {
          console.error('Error deleting recipe:', error)
          toast.error('Gagal menghapus resep')
        }
      }
    })
  }

  const handleEdit = (recipe: Recipe) => {
    // Navigate to edit page
    window.location.href = `/recipes/${recipe.id}/edit`
  }

  const handleQuickEdit = (recipe: Recipe) => {
    setEditingRecipe(recipe)
    setIsQuickEditOpen(true)
  }

  const handleDuplicate = (recipe: Recipe) => {
    // Navigate to duplicate page with recipe data
    window.location.href = `/recipes/duplicate?id=${recipe.id}`
  }

  // Convert page recipe format to dialog format
  const convertToDialogFormat = (recipe: Recipe | null) => {
    if (!recipe) return undefined
    return {
      id: recipe.id,
      sku: recipe.sku || '',
      name: recipe.name,
      imageUrl: recipe.imageUrl,
      yield: recipe.yield,
      yieldUnitId: recipe.yieldUnitId,
      laborCost: recipe.laborCost,
      operationalCost: recipe.operationalCost,
      packagingCost: recipe.packagingCost,
      profitMargin: recipe.profitMargin,
      marginType: recipe.marginType,
      canBeUsedAsIngredient: recipe.canBeUsedAsIngredient,
      categoryId: recipe.categoryId,
      ingredients: recipe.ingredients.map(ing => ({
        ingredientId: ing.ingredient.id,
        quantity: ing.quantity,
        unitId: ing.unit.id
      })),
      subRecipes: recipe.subRecipes?.map(sub => ({
        subRecipeId: sub.subRecipe.id,
        quantity: sub.quantity
      })) || []
    }
  }

  const handleQuickEditClose = () => {
    setIsQuickEditOpen(false)
    setEditingRecipe(null)
    fetchRecipes()
  }

  const handleSearchChange = (search: string) => {
    setSearchTerm(search)
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const handleSortChange = (newSortBy: string, newSortOrder: 'asc' | 'desc') => {
    setSortBy(newSortBy)
    setSortOrder(newSortOrder)
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, page }))
  }

  const handleBulkResepDelete = (ids: string[]) => {
    setConfirmDialog({
      open: true,
      title: 'Hapus Resep Terpilih',
      description: `Apakah Anda yakin ingin menghapus ${ids.length} resep yang dipilih? Tindakan ini tidak dapat dibatalkan.`,
      onConfirm: async () => {
        try {
          const response = await fetch('/api/recipes/bulk-delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids })
          })
          
          if (response.ok) {
            const result = await response.json()
            setRecipes(recipes.filter(recipe => !ids.includes(recipe.id)))
            setSelectedItems([])
            // Refresh data if current page becomes empty
            if (recipes.length <= ids.length && pagination.page > 1) {
              setPagination(prev => ({ ...prev, page: prev.page - 1 }))
            }
            toast.success(result.message)
          } else {
            const error = await response.json()
            toast.error(`Gagal menghapus resep: ${error.error}`)
          }
        } catch (error) {
          console.error('Error bulk deleting recipes:', error)
          toast.error('Gagal menghapus resep yang dipilih')
        }
      }
    })
  }

  const handleBulkExport = async (ids: string[]) => {
    try {
      const params = new URLSearchParams({ ids: ids.join(',') })
      window.open(`/api/recipes/export?${params}`, '_blank')
      toast.success('Export resep berhasil dimulai')
    } catch (error) {
      console.error('Error bulk exporting recipes:', error)
      toast.error('Gagal export resep yang dipilih')
    }
  }

  const handleBulkCategoryChange = async (ids: string[], categoryId: string) => {
    try {
      const response = await fetch('/api/recipes/bulk-category', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, categoryId })
      })
      
      if (response.ok) {
        const result = await response.json()
        // Update local state
        setRecipes(recipes.map(recipe => 
          ids.includes(recipe.id) 
            ? { ...recipe, categoryId, category: categories?.find(c => c.id === categoryId) }
            : recipe
        ))
        setSelectedItems([])
        toast.success(result.message)
      } else {
        const error = await response.json()
        toast.error(`Gagal mengubah kategori: ${error.error}`)
      }
    } catch (error) {
      console.error('Error bulk changing categories:', error)
      toast.error('Gagal mengubah kategori resep yang dipilih')
    }
  }

  const handleBulkSetBasicRecipe = async (ids: string[], isBasic: boolean) => {
    try {
      const response = await fetch('/api/recipes/bulk-basic-recipe', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, isBasic })
      })
      
      if (response.ok) {
        const result = await response.json()
        // Update local state
        setRecipes(recipes.map(recipe => 
          ids.includes(recipe.id) 
            ? { ...recipe, canBeUsedAsIngredient: isBasic }
            : recipe
        ))
        setSelectedItems([])
        toast.success(result.message)
      } else {
        const error = await response.json()
        toast.error(`Gagal mengubah status basic recipe: ${error.error}`)
      }
    } catch (error) {
      console.error('Error bulk setting basic recipe:', error)
      toast.error('Gagal mengubah status basic recipe yang dipilih')
    }
  }

  const handleBulkSetFavorite = async (ids: string[], isFavorite: boolean) => {
    try {
      const response = await fetch('/api/recipes/bulk-favorite', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, isFavorite })
      })
      
      if (response.ok) {
        const result = await response.json()
        // Update local state
        setRecipes(recipes.map(recipe => 
          ids.includes(recipe.id) 
            ? { ...recipe, isFavorite: isFavorite }
            : recipe
        ))
        setSelectedItems([])
        toast.success(result.message)
      } else {
        const error = await response.json()
        toast.error(`Gagal mengubah status favorit: ${error.error}`)
      }
    } catch (error) {
      console.error('Error bulk setting favorite:', error)
      toast.error('Gagal mengubah status favorit yang dipilih')
    }
  }

  const handleLimitChange = (limit: number) => {
    setPagination(prev => ({ ...prev, limit, page: 1 }))
  }

  const handleQuickEditSave = async (recipeData: any) => {
    try {
      const response = await fetch(`/api/recipes/${editingRecipe?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recipeData),
      })

      if (!response.ok) {
        let serverMessage = 'Failed to save recipe'
        try {
          const data = await response.json()
          serverMessage = data?.error || data?.message || serverMessage
        } catch (_) {
          try {
            const text = await response.text()
            if (text) serverMessage = text
          } catch (_) {}
        }
        throw new Error(serverMessage)
      }

      await fetchRecipes()
    } catch (error) {
      console.error('Error saving recipe:', error)
      throw error
    }
  }

  const handleToggleFavorite = async (recipeId: string) => {
    try {
      const recipe = recipes.find(r => r.id === recipeId)
      if (!recipe) return

      const response = await fetch(`/api/recipes/${recipeId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isFavorite: !recipe.isFavorite }),
      })

      if (response.ok) {
        setRecipes(prev => prev.map(r => 
          r.id === recipeId ? { ...r, isFavorite: !r.isFavorite } : r
        ))
        toast.success(recipe.isFavorite ? 'Resep dihapus dari favorit' : 'Resep ditambahkan ke favorit')
      } else {
        toast.error('Gagal mengubah status favorit')
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
      toast.error('Gagal mengubah status favorit')
    }
  }

  const handleSetBasicRecipe = async (recipeId: string, isBasic: boolean) => {
    try {
      const response = await fetch(`/api/recipes/${recipeId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ canBeUsedAsIngredient: isBasic }),
      })

      if (response.ok) {
        setRecipes(prev => prev.map(r => 
          r.id === recipeId ? { ...r, canBeUsedAsIngredient: isBasic } : r
        ))
        toast.success(isBasic ? 'Resep dijadikan Basic Recipe' : 'Resep diubah menjadi Regular Recipe')
      } else {
        toast.error('Gagal mengubah status Basic Recipe')
      }
    } catch (error) {
      console.error('Error setting basic recipe:', error)
      toast.error('Gagal mengubah status Basic Recipe')
    }
  }

  const toggleRowExpansion = (recipeId: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev)
      if (newSet.has(recipeId)) {
        newSet.delete(recipeId)
      } else {
        newSet.add(recipeId)
      }
      return newSet
    })
  }

  // Filter out variant recipes from main list and group them with their parents
  const processedRecipes = recipes.filter(recipe => !recipe.isVariant)

  // Create a flattened list that includes parent recipes and their variants
  const flattenedRecipes = processedRecipes.flatMap(recipe => {
    const variants = recipe.variants || []
    const result = [recipe] // Always include the parent recipe
    
    // Add variants if the parent is expanded
    if (variants.length > 0 && expandedRows.has(recipe.id)) {
      result.push(...variants.map(variant => ({
        ...variant,
        isVariant: true,
        parentRecipe: recipe,
        // Ensure variants have the same structure as parent recipes
        ingredients: variant.ingredients || [],
        subRecipes: variant.subRecipes || [],
        yield: variant.yield || recipe.yield,
        yieldUnit: variant.yieldUnit || recipe.yieldUnit,
        cogsPerServing: variant.cogsPerServing || 0,
        totalCOGS: variant.totalCOGS || 0,
        sellingPrice: variant.sellingPrice || 0,
        category: variant.category || recipe.category,
        canBeUsedAsIngredient: variant.canBeUsedAsIngredient || false,
        isFavorite: variant.isFavorite || false,
        imageUrl: variant.imageUrl || recipe.imageUrl,
        sku: variant.sku || '',
        variantName: variant.variantName || ''
      })))
    }
    
    return result
  })

  const columns: Column<Recipe>[] = [
    {
      key: 'name',
      header: 'Nama Resep',
      sortable: true,
      render: (recipe) => {
        const variants = recipe.variants || []
        const hasVariants = variants.length > 0
        const isExpanded = expandedRows.has(recipe.id)
        const isVariant = recipe.isVariant

        console.log(isExpanded)
        
        return (
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              {/* Expand/Collapse button for recipes with variants */}
              {hasVariants && !isVariant && (
                <button
                  onClick={() => toggleRowExpansion(recipe.id)}
                  className="p-1 hover:bg-gray-100 rounded transition-colors"
                  aria-label={isExpanded ? 'Collapse variants' : 'Expand variants'}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-500" />
                  )}
                </button>
              )}
              
              {/* Indentation for variants */}
              {isVariant ? (
                <div className="w-8 flex justify-center">
                  <div className="w-4 h-4 border-l-2 border-b-2 border-gray-300 rounded-bl"></div>
                </div>
              ) : (
                <>
                  {recipe.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewUrl(recipe.imageUrl!)}
                      aria-label={`Lihat gambar ${recipe.name}`}
                      className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border cursor-zoom-in"
                      style={{ borderColor: '#E5E7EB', backgroundColor: '#F3F4F6' }}
                    >
                      <img src={recipe.imageUrl} alt={recipe.name} className="w-full h-full object-cover" />
                    </button>
                  ) : (
                    <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border" style={{ borderColor: '#E5E7EB', backgroundColor: '#F3F4F6' }}>
                      <span className="text-xs font-semibold text-gray-700">
                        {recipe.name
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map(w => w[0]?.toUpperCase())
                          .join('')}
                      </span>
                    </div>
                  )}
                </>
              )}
              <div className="flex-1">
                <div className="font-medium text-gray-900">
                  {isVariant ? (
                    <span className="text-gray-600">
                      {recipe.name}
                    </span>
                  ) : (
                    recipe.name
                  )}
                </div>
                {isVariant && (
                  <div className="text-xs text-gray-600 mt-1">
                    {recipe.variantType} : {recipe.variantName}
                  </div>
                )}
                {recipe.sku && (
                  <div className="text-xs text-gray-600 mt-1">
                    SKU: <span className="font-mono">{recipe.sku}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-1">
                  {/* Basic Recipe Icon - Hidden for variants and recipes with variants */}
                  {!recipe.isVariant && !hasVariants && (
                    <HoverCard>
                      <HoverCardTrigger asChild>
                        <button 
                          type="button"
                          className="p-1 rounded-full transition-colors duration-200 hover:bg-gray-100"
                          onClick={() => handleSetBasicRecipe(recipe.id, !recipe.canBeUsedAsIngredient)}
                          aria-label={recipe.canBeUsedAsIngredient ? 'Basic Recipe - Dapat digunakan sebagai bahan' : 'Regular Recipe - Tidak dapat digunakan sebagai bahan'}
                        >
                          <ChefHat 
                            className={`h-4 w-4 ${
                              recipe.canBeUsedAsIngredient 
                                ? 'text-purple-600' 
                                : 'text-gray-400'
                            }`} 
                          />
                        </button>
                      </HoverCardTrigger>
                      <HoverCardContent className="w-80">
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold text-gray-900">
                            {recipe.canBeUsedAsIngredient ? 'Basic Recipe' : 'Regular Recipe'}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {recipe.canBeUsedAsIngredient 
                              ? 'Resep ini dapat digunakan sebagai bahan dalam resep lain. Berguna untuk resep dasar seperti saus, bumbu, atau komponen yang sering digunakan.'
                              : 'Resep ini adalah resep standar yang tidak dapat digunakan sebagai bahan dalam resep lain.'
                            }
                          </p>
                          {recipe.canBeUsedAsIngredient && (
                            <p className="text-xs text-gray-500">
                              Contoh: Saus tomat, bumbu dasar, atau kaldu dapat dijadikan Basic Recipe.
                            </p>
                          )}
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  )}

                  {/* Favorite Icon */}
                  {!isVariant && (
                  <button
                    onClick={() => handleToggleFavorite(recipe.id)}
                    className={`p-1 rounded-full transition-colors duration-200 ${
                      recipe.isFavorite 
                        ? 'text-yellow-500 hover:text-yellow-600' 
                        : 'text-gray-400 hover:text-yellow-500'
                    }`}
                    aria-label={recipe.isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                  >
                    <Heart className={`h-4 w-4 ${recipe.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      }
    },
    {
      key: 'yield',
      header: 'Hasil',
      sortable: true,
      render: (recipe) => (
        <div className="text-sm">
          <div className="font-medium text-gray-900">
            {recipe.yield} {recipe.yieldUnit?.symbol || 'porsi'}
          </div>
          <div className="text-gray-500">
            {(recipe.ingredients?.length || 0) + (recipe.subRecipes?.length || 0)} bahan
          </div>
        </div>
      )
    },
    {
      key: 'category',
      header: 'Kategori',
      render: (recipe) => (
        <div className="text-sm">
          {recipe.category ? (
            <span 
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: recipe.category.color }}
            >
              {recipe.category.name}
            </span>
          ) : (
            <span className="text-gray-400 text-xs">Tidak ada kategori</span>
          )}
        </div>
      )
    },
    {
      key: 'cogsPerServing',
      header: 'COGS per Unit',
      sortable: true,
      render: (recipe) => (
        <div className="text-sm">
          <div className="font-medium text-blue-900">
            {decimalSettings ? formatCurrency(recipe.cogsPerServing, decimalSettings) : `Rp ${recipe.cogsPerServing.toLocaleString('id-ID')}`} / {recipe.yieldUnit?.symbol || 'porsi'}
          </div>
          <div className="text-blue-600 text-xs">
            Total: {decimalSettings ? formatCurrency(recipe.totalCOGS, decimalSettings) : `Rp ${recipe.totalCOGS.toLocaleString('id-ID')}`}
          </div>
        </div>
      )
    },
    {
      key: 'sellingPrice',
      header: 'Selling Price',
      sortable: false,
      render: (recipe) => (
        <div className="text-sm">
          <div className="font-medium text-green-900">
            {decimalSettings ? formatCurrency(recipe.sellingPrice/recipe.yield, decimalSettings) : `Rp ${(recipe.sellingPrice/recipe.yield).toLocaleString('id-ID')}`} / {recipe.yieldUnit?.symbol || 'porsi'}
          </div>
           <div className="text-blue-600 text-xs">
            Total: {decimalSettings ? formatCurrency(recipe.sellingPrice, decimalSettings) : `Rp ${recipe.sellingPrice.toLocaleString('id-ID')}`}
          </div>
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Aksi',
      render: (recipe) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEdit(recipe)}
            className="h-10 w-10 sm:h-8 sm:w-8 p-0"
            title="Edit Lengkap"
          >
            <Edit className="h-4 w-4" />
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleQuickEdit(recipe)}
            className="h-10 w-10 sm:h-8 sm:w-8 p-0 text-blue-600 hover:text-blue-700"
            title="Quick Edit"
          >
            ⚡
          </Button>  
          {recipe.isVariant ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDelete(recipe.id)}
              className="h-10 w-10 sm:h-8 sm:w-8 p-0 text-red-600 focus:text-red-700 focus:bg-red-50 hover:text-red-700 hover:bg-red-50"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-10 w-10 sm:h-8 sm:w-8 p-0"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {/* Quick Edit */}
              <DropdownMenuItem
                onClick={() => handleQuickEdit(recipe)}
                className="text-blue-600 focus:text-blue-700 focus:bg-blue-50"
              >
                ⚡ Quick Edit
              </DropdownMenuItem>

              {/* Duplicate */}
              {!recipe.variants?.length && (
              <DropdownMenuItem
                onClick={() => handleDuplicate(recipe)}
                className="text-green-600 focus:text-green-700 focus:bg-green-50"
              >
                <Copy className="h-4 w-4 mr-2" />
                Duplicate Recipe
              </DropdownMenuItem>
              )}


              <DropdownMenuSeparator />

              {/* Set Basic Recipe */}
              {!recipe.variants?.length && (
              <DropdownMenuItem
                onClick={() => handleSetBasicRecipe(recipe.id, !recipe.canBeUsedAsIngredient)}
                className="text-purple-600 focus:text-purple-700 focus:bg-purple-50"
              >
                <ChefHat className="h-4 w-4 mr-2" />
                {recipe.canBeUsedAsIngredient ? 'Unset Basic Recipe' : 'Set Basic Recipe'}
              </DropdownMenuItem>
              )}

              {/* Set Favorite */}
              <DropdownMenuItem
                onClick={() => handleToggleFavorite(recipe.id)}
                className="text-yellow-600 focus:text-yellow-700 focus:bg-yellow-50"
              >
                <Heart className="h-4 w-4 mr-2" />
                {recipe.isFavorite ? 'Unset Favorite' : 'Set Favorite'}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Delete */}
              <DropdownMenuItem
                onClick={() => handleDelete(recipe.id)}
                className="text-red-600 focus:text-red-700 focus:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Hapus
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          )}
        </div>
      )
    }
  ]

  const emptyState = (
    <div className="text-center py-12">
      <ChefHat className="mx-auto h-12 w-12 text-gray-400" />
      <h3 className="mt-2 text-sm font-medium text-gray-900">
        {searchTerm ? 'Tidak ada hasil' : 'Belum ada resep'}
      </h3>
      <p className="mt-1 text-sm text-gray-500">
        {searchTerm 
          ? 'Coba ubah kata kunci pencarian Anda'
          : 'Mulai dengan menambahkan resep pertama Anda'
        }
      </p>
      {!searchTerm && (
        <div className="mt-6">
          <Button onClick={() => window.location.href = '/recipes/new'} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Tambah Resep Pertama
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Resep</h1>
            <p className="text-gray-600">Kelola resep dan hitung COGS secara otomatis</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <Button onClick={() => window.location.href = '/recipes/new'} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Tambah Resep
          </Button>
            <Button variant="outline" onClick={() => window.location.href = '/price/price-manager'} className="flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              Price Manager
            </Button>
          </div>
        </div>



        <DataTable
          data={flattenedRecipes}
          mobileData={processedRecipes}
          columns={columns}
          pagination={pagination}
          loading={loading}
          searchTerm={searchTerm}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSearchChange={handleSearchChange}
          onSortChange={handleSortChange}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          searchPlaceholder="Cari resep..."
          emptyState={emptyState}
          selectedItems={selectedItems}
          onSelectionChange={setSelectedItems}
          minSearchLength={3}
          filterControls={
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Filter:</span>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                {/* Favorite Filter */}
                <button
                  onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    showFavoritesOnly
                      ? 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                      : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${showFavoritesOnly ? 'fill-current text-yellow-600' : ''}`} />
                  Favorit
                </button>

                {/* Category Filter */}
                <Select value={selectedCategory || 'all'} onValueChange={(value) => setSelectedCategory(value === 'all' ? '' : value)}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Semua Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Kategori</SelectItem>
                    {categories?.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Clear Filters */}
                {(showFavoritesOnly || selectedCategory) && (
                  <button
                    onClick={() => {
                      setShowFavoritesOnly(false)
                      setSelectedCategory('')
                    }}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-colors duration-200"
                  >
                    Hapus Filter
                  </button>
                )}
              </div>
            </div>
          }
          bulkActions={
            <BulkActions
              data={processedRecipes}
              selectedItems={selectedItems}
              onSelectionChange={setSelectedItems}
              onBulkDelete={handleBulkResepDelete}
              onBulkExport={handleBulkExport}
              onBulkCategoryChange={handleBulkCategoryChange}
              onBulkSetBasicRecipe={handleBulkSetBasicRecipe}
              onBulkSetFavorite={handleBulkSetFavorite}
              categories={categories || []}
              loading={loading}
            />
          }
          renderItemCard={(recipe) => {
            const variants = recipe.variants || []
            const hasVariants = variants.length > 0
            const isExpanded = expandedRows.has(recipe.id)
            
            return (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {recipe.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewUrl(recipe.imageUrl!)}
                        aria-label={`Lihat gambar ${recipe.name}`}
                        className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border cursor-zoom-in"
                        style={{ borderColor: '#E5E7EB', backgroundColor: '#F3F4F6' }}
                      >
                        <img src={recipe.imageUrl} alt={recipe.name} className="w-full h-full object-cover" />
                      </button>
                    ) : (
                      <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border" style={{ borderColor: '#E5E7EB', backgroundColor: '#F3F4F6' }}>
                        <span className="text-xs font-semibold text-gray-700">
                          {recipe.name
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map(w => w[0]?.toUpperCase())
                            .join('')}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">{recipe.name}</div>
                      {recipe.sku && (
                        <div className="text-xs text-gray-600 mt-1">
                          SKU: <span className="font-mono">{recipe.sku}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        {recipe.category && (
                          <span 
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white"
                            style={{ backgroundColor: recipe.category.color }}
                          >
                            {recipe.category.name}
                          </span>
                        )}

                        {/* Basic Recipe Icon */}
                        {!hasVariants && (
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <button 
                              type="button"
                              className="p-1 rounded-full transition-colors duration-200 hover:bg-gray-100"
                              onClick={() => handleSetBasicRecipe(recipe.id, !recipe.canBeUsedAsIngredient)}
                              aria-label={recipe.canBeUsedAsIngredient ? 'Basic Recipe - Dapat digunakan sebagai bahan' : 'Regular Recipe - Tidak dapat digunakan sebagai bahan'}
                            >
                              <ChefHat 
                                className={`h-4 w-4 ${
                                  recipe.canBeUsedAsIngredient 
                                    ? 'text-purple-600' 
                                    : 'text-gray-400'
                                }`} 
                              />
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-900">
                                {recipe.canBeUsedAsIngredient ? 'Basic Recipe' : 'Regular Recipe'}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {recipe.canBeUsedAsIngredient 
                                  ? 'Resep ini dapat digunakan sebagai bahan dalam resep lain. Berguna untuk resep dasar seperti saus, bumbu, atau komponen yang sering digunakan.'
                                  : 'Resep ini adalah resep standar yang tidak dapat digunakan sebagai bahan dalam resep lain.'
                                }
                              </p>
                              {recipe.canBeUsedAsIngredient && (
                                <p className="text-xs text-gray-500">
                                  Contoh: Saus tomat, bumbu dasar, atau kaldu dapat dijadikan Basic Recipe.
                                </p>
                              )}
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                        )}
                        
                        {/* Favorite Icon */}
                        <button
                          onClick={() => handleToggleFavorite(recipe.id)}
                          className={`p-1 rounded-full transition-colors duration-200 ${
                            recipe.isFavorite 
                              ? 'text-yellow-500 hover:text-yellow-600' 
                              : 'text-gray-400 hover:text-yellow-500'
                          }`}
                          aria-label={recipe.isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                        >
                          <Heart className={`h-4 w-4 ${recipe.isFavorite ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm text-gray-500">COGS/Unit</div>
                      <div className="font-medium text-blue-900">
                        {decimalSettings ? formatCurrency(recipe.cogsPerServing, decimalSettings) : `Rp ${recipe.cogsPerServing.toLocaleString('id-ID')}`}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">Selling Price</div>
                      <div className="font-medium text-green-900">
                        {decimalSettings ? formatCurrency(recipe.sellingPrice, decimalSettings) : `Rp ${recipe.sellingPrice.toLocaleString('id-ID')}`}
                      </div>
                    </div>
                </div>

                <div className="text-sm">
                  <div>
                    <div className="text-gray-500">Hasil</div>
                    <div className="font-medium text-gray-900">{recipe.yield} {recipe.yieldUnit?.symbol || 'porsi'}</div>
                  </div>
                </div>

                {/* Variants Section */}
                {hasVariants && (
                  <div className="border-t pt-3">
                    <button
                      onClick={() => toggleRowExpansion(recipe.id)}
                      className="flex items-center justify-between w-full text-left p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-700">
                        Variants ({variants.length})
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-500" />
                      )}
                    </button>
                    
                    {isExpanded && (
                      <div className="mt-2 space-y-2">
                        {variants.map((variant) => (
                          <div key={variant.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  {variant.sku && (
                                    <span className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                      {variant.sku}
                                    </span>
                                  )}
                                  <span className="text-sm font-medium text-gray-900 truncate">
                                    {variant.name}
                                  </span>
                                </div>
                                {variant.variantType && variant.variantName && (
                                  <div className="text-xs text-blue-600 mb-2">
                                    {variant.variantType}: {variant.variantName}
                                  </div>
                                )}
                                <div className="flex items-center gap-4 text-xs">
                                  <div>
                                    <span className="text-gray-500">COGS:</span>
                                    <span className="ml-1 font-medium text-blue-900">
                                      {decimalSettings ? formatCurrency(variant.cogsPerServing || 0, decimalSettings) : `Rp ${(variant.cogsPerServing || 0).toLocaleString('id-ID')}`}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Price:</span>
                                    <span className="ml-1 font-medium text-green-900">
                                      {decimalSettings ? formatCurrency(variant.sellingPrice || 0, decimalSettings) : `Rp ${(variant.sellingPrice || 0).toLocaleString('id-ID')}`}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEdit(variant)}
                                  className="h-8 w-8 p-0"
                                  title="Edit variant"
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDelete(variant.id)}
                                  className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  title="Delete variant"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(recipe)}
                    className="flex-1"
                  >
                    <Edit className="h-4 w-4 mr-2" /> Edit
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickEdit(recipe)}
                    className="flex-1 text-blue-600 hover:text-blue-700"
                  >
                    ⚡ Quick Edit
                  </Button>
                  
                  {/* Hide duplicate button for recipes with variants */}
                  {!hasVariants && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDuplicate(recipe)}
                      className="flex-1 text-green-600 hover:text-green-700"
                      title="Duplicate recipe"
                    >
                      <Copy className="h-4 w-4 mr-2" /> Duplicate
                    </Button>
                  )}
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="px-3"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {/* Set Basic Recipe - Hidden for recipes with variants */}
                      {!hasVariants && (
                        <DropdownMenuItem
                          onClick={() => handleSetBasicRecipe(recipe.id, !recipe.canBeUsedAsIngredient)}
                          className="text-purple-600 focus:text-purple-700 focus:bg-purple-50"
                        >
                          <ChefHat className="h-4 w-4 mr-2" />
                          {recipe.canBeUsedAsIngredient ? 'Unset Basic Recipe' : 'Set Basic Recipe'}
                        </DropdownMenuItem>
                      )}

                      {/* Set Favorite */}
                      <DropdownMenuItem
                        onClick={() => handleToggleFavorite(recipe.id)}
                        className="text-yellow-600 focus:text-yellow-700 focus:bg-yellow-50"
                      >
                        <Heart className="h-4 w-4 mr-2" />
                        {recipe.isFavorite ? 'Unset Favorite' : 'Set Favorite'}
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      {/* Delete */}
                      <DropdownMenuItem
                        onClick={() => handleDelete(recipe.id)}
                        className="text-red-600 focus:text-red-700 focus:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Hapus
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            )
          }}
        />

        <QuickEditDialog
          isOpen={isQuickEditOpen}
          onClose={handleQuickEditClose}
          recipe={editingRecipe}
          onSave={handleQuickEditSave}
        />
      </div>
      <ImagePreview
        isOpen={!!previewUrl}
        onClose={() => setPreviewUrl(null)}
        src={previewUrl || ''}
        alt="Preview gambar resep"
        title="Preview Gambar Resep"
      />

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, open }))}
        title={confirmDialog.title}
        description={confirmDialog.description}
        onConfirm={confirmDialog.onConfirm}
      />
    </DashboardLayout>
  )
}
