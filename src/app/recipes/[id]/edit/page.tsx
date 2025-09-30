'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { ConfirmationDialog } from '@/components/ui/alert-dialog'
import CompactIngredientsSection from '@/components/recipes/compact-ingredients-section'
import { RecipeFormTips } from '@/components/recipes/recipe-form-tips'
import { StepWizard, Step } from '@/components/ui/step-wizard'
import { Info, X, Plus, Trash2, Loader2, Calculator, ChefHat, ArrowLeft, Edit } from 'lucide-react'
import toast from 'react-hot-toast'
import { SimpleMarginSetter } from '@/components/recipes/simple-margin-setter'
import { RecipeExtraCosts } from '@/components/recipes/recipe-extra-costs'
import { RecipeReview } from '@/components/recipes/recipe-review'

const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('id-ID').format(num)
}

interface Category {
  id: string
  name: string
  color: string
}

interface Unit {
  id: string
  name: string
  symbol: string
  type: string
}

interface Ingredient {
  id: string
  name: string
  costPerUnit: number
  category?: {
    id: string
    name: string
    color: string
  }
  purchaseUnit: {
    id: string
    name: string
    symbol: string
  }
  usageUnit: {
    id: string
    name: string
    symbol: string
  }
}

interface RecipeAsIngredient {
  id: string
  name: string
  cogsPerServing: number
  yield: number
  yieldUnit?: {
    id: string
    name: string
    symbol: string
  }
}

interface RecipeIngredient {
  ingredientId: string
  quantity: number
  unitId: string
}

interface RecipeSubRecipe {
  subRecipeId: string
  quantity: number
}

interface FullRecipeIngredient {
  id: string
  ingredientId: string
  quantity: number
  unitId: string
  ingredient: Ingredient
  unit: Unit
}

interface FullRecipeSubRecipe {
  id: string
  parentRecipeId: string
  subRecipeId: string
  quantity: number
  subRecipe: {
    id: string
    name: string
    sku?: string
    cogsPerServing: number
  }
}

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
  basePrice: number
  profitMargin: number
  marginType: 'percentage' | 'fixed'
  sellingPrice: number
  taxRate: number
  canBeUsedAsIngredient: boolean
  isFavorite: boolean
  categoryId?: string
  category?: Category
  isVariant: boolean
  variantName?: string
  variantType?: string
  parentRecipe?: {
    id: string
    name: string
    sku?: string
    description?: string
    imageUrl?: string
    category?: {
      id: string
      name: string
      color: string
    }
  }
  ingredients: FullRecipeIngredient[]
  subRecipes: FullRecipeSubRecipe[]
  variants?: Array<{id: string, name: string, options: string[]}>
  hasVariants?: boolean
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

export default function EditRecipePage() {
  const router = useRouter()
  const params = useParams()
  const { data: session } = useSession()
  const formRef = useRef<HTMLFormElement>(null)
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  interface FormData {
    sku: string
    name: string
    description: string
    instructions: string
    imageUrl: string
    yield: string
    yieldUnitId: string
    laborCost: string
    operationalCost: string
    packagingCost: string
    basePrice: string
    profitMargin: string
    marginType: 'percentage' | 'fixed'
    sellingPrice: string
    taxRate: string
    canBeUsedAsIngredient: boolean
    isFavorite: boolean
    categoryId: string
    isVariant: boolean
    variantName: string
    variantType: string
    includeTax: boolean
    parentRecipe?: {
      id: string
      name: string
      sku?: string
      description?: string
      imageUrl?: string
      totalCOGS?: number
      cogsPerServing?: number
      costPerUnit?: number
      category?: {
        id: string
        name: string
        color: string
      }
    }
    parentRecipeId?: string
  }

  const [formData, setFormData] = useState<FormData>({
  sku: '',
  name: '',
  description: '',
  instructions: '',
  imageUrl: '',
  yield: '1',
  includeTax: false,
    yieldUnitId: '',
    laborCost: '0',
    operationalCost: '0',
    packagingCost: '0',
    basePrice: '0',
    profitMargin: '30',
    marginType: 'percentage',
    sellingPrice: '0',
    taxRate: '0',
    canBeUsedAsIngredient: false,
    isFavorite: false,
    categoryId: '',
    isVariant: false,
    variantName: '',
    variantType: '',
    parentRecipe: undefined,
    parentRecipeId: ''
  })
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredient[]>([])
  const [subRecipes, setSubRecipes] = useState<Array<{subRecipeId: string, quantity: number}>>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [availableRecipes, setAvailableRecipes] = useState<RecipeAsIngredient[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [sellingPrice, setSellingPrice] = useState(0)
  const [priceData, setPriceData] = useState({
    basePrice: 0,
    sellingPrice: 0,
    profitMargin: 30,
    marginType: 'percentage' as 'percentage' | 'fixed',
    includeTaxInSellingPrice: false,
    taxRate: 0,
  })
  const [originalPriceData, setOriginalPriceData] = useState<{
    basePrice: number
    sellingPrice: number
    profitMargin: number
    marginType: 'percentage' | 'fixed'
    includeTaxInSellingPrice?: boolean
    taxRate?: number
  } | null>(null)
  const [priceResetSignal, setPriceResetSignal] = useState(0)
  const [showExtraCosts, setShowExtraCosts] = useState(false)
  
  const hasPriceChanged = useCallback(() => {
    if (!originalPriceData) return false
    return (
      originalPriceData.basePrice !== priceData.basePrice ||
      originalPriceData.sellingPrice !== priceData.sellingPrice ||
      originalPriceData.profitMargin !== priceData.profitMargin ||
      originalPriceData.marginType !== priceData.marginType ||
      (typeof originalPriceData.taxRate === 'number' && originalPriceData.taxRate !== priceData.taxRate) ||
      (typeof originalPriceData.includeTaxInSellingPrice === 'boolean' && originalPriceData.includeTaxInSellingPrice !== priceData.includeTaxInSellingPrice)
    )
  }, [originalPriceData, priceData])

  const handleToggleEditHarga = useCallback((checked: boolean) => {
    if (checked) {
      setCanEditPrice(true)
      return
    }
    // Turning OFF – ask confirmation when there are unsaved changes in price panel
    if (hasPriceChanged()) {
      setConfirmDialog({
        open: true,
        title: 'Batalkan Edit Harga?',
        description: 'Perubahan pada pengaturan harga (margin/tipe/harga) akan dikembalikan ke harga saat ini. Lanjutkan?',
        onConfirm: () => {
          setCanEditPrice(false)
          // Close dialog will be handled by component caller
        }
      })
    } else {
      setCanEditPrice(false)
    }
  }, [hasPriceChanged])

  // Toggle for enabling price editing in Step 3
  const [canEditPrice, setCanEditPrice] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalCOGS, setTotalCOGS] = useState(0)
  const [cogsPerServing, setCogsPerServing] = useState(0)
  const [costPerUnit, setCostPerUnit] = useState(0)
  const [imageUploading, setImageUploading] = useState(false)
  const [imageUploadedFromFile, setImageUploadedFromFile] = useState(true)

  useEffect(() => {
    if (showExtraCosts) return

    const labor = parseFloat(String(formData.laborCost)) || 0
    const operational = parseFloat(String(formData.operationalCost)) || 0
    const packaging = parseFloat(String(formData.packagingCost)) || 0

    if (labor > 0 || operational > 0 || packaging > 0) {
      setShowExtraCosts(true)
    }
  }, [formData.laborCost, formData.operationalCost, formData.packagingCost, showExtraCosts])
  
  // Price change handler
  const handlePriceChange = useCallback(async (newPriceData: {
    basePrice: number
    sellingPrice: number
    sellingPriceWithTax: number
    profitMargin: number
    marginType: 'percentage' | 'fixed'
    includeTax: boolean
    taxRate: number
    includeTaxInSellingPrice: boolean
  }) => {
    // Check if selling price has changed
    const oldSellingPrice = priceData.sellingPrice
    const newSellingPrice = newPriceData.sellingPrice
    
    setPriceData({
      basePrice: newPriceData.basePrice,
      sellingPrice: newPriceData.sellingPrice,
      profitMargin: newPriceData.profitMargin,
      marginType: newPriceData.marginType,
      includeTaxInSellingPrice: newPriceData.includeTaxInSellingPrice,
      taxRate: newPriceData.taxRate,
    })

    setFormData(prev => ({
      ...prev,
      basePrice: String(newPriceData.basePrice ?? 0),
      sellingPrice: String(newPriceData.sellingPrice ?? 0),
      profitMargin: String(newPriceData.profitMargin ?? 0),
      marginType: newPriceData.marginType,
      includeTax: newPriceData.includeTaxInSellingPrice,
      taxRate: String(newPriceData.taxRate ?? 0),
    }))
    
    // Record price history if selling price changed
    if (oldSellingPrice !== newSellingPrice && recipe?.id) {
      try {
        await fetch(`/api/recipes/${recipe.id}/price-history`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            oldPrice: oldSellingPrice,
            newPrice: newSellingPrice,
            changeType: 'selling_price',
            reason: 'Manual price adjustment during recipe edit'
          })
        })
      } catch (error) {
        console.error('Failed to record price history:', error)
      }
    }
  }, [priceData.sellingPrice, recipe?.id])
  
  // Step wizard state
  const [currentStep, setCurrentStep] = useState(0)
  
  // Revert price to original when toggling OFF
  useEffect(() => {
    if (!canEditPrice && originalPriceData) {
      setPriceData(prev => ({
        ...prev,
        basePrice: originalPriceData.basePrice,
        sellingPrice: originalPriceData.sellingPrice,
        profitMargin: originalPriceData.profitMargin,
        marginType: originalPriceData.marginType,
        includeTaxInSellingPrice: originalPriceData.includeTaxInSellingPrice ?? prev.includeTaxInSellingPrice,
        taxRate: typeof originalPriceData.taxRate === 'number' ? originalPriceData.taxRate : prev.taxRate,
      }))
      setPriceResetSignal((s) => s + 1)
    }
  }, [canEditPrice, originalPriceData])
  
  // Variant state
  const [hasVariants, setHasVariants] = useState(false)
  const [variants, setVariants] = useState<Array<{id: string, name: string, options: string[]}>>([])  
  const [variantRecipes, setVariantRecipes] = useState<Array<{
    id: string
    name: string
    variantName: string
    variantType: string
    sku?: string
    sellingPrice: number
    basePrice: number
    cogsPerServing: number
    category?: { name: string, color: string }
    yield: number
    yieldUnit?: { name: string, symbol: string }
    createdAt: string
  }>>([])
  const [newVariantType, setNewVariantType] = useState('')
  const [newVariantOptions, setNewVariantOptions] = useState('')
  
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
  
  const steps: Step[] = [
    {
      id: "recipe-info",
      title: "Informasi Resep",
      description: "Nama, kategori, dan gambar resep"
    },
    {
      id: "ingredients-yield",
      title: "Bahan & Sub Resep & Yield",
      description: "Bahan-bahan, sub resep, dan pengaturan hasil"
    },
    {
      id: "pricing",
      title: "Pengaturan Harga",
      description: "Biaya tambahan & penyesuaian margin"
    },
    {
      id: "review",
      title: "Review Resep",
      description: "Ringkasan akhir sebelum simpan"
    }
  ]

  useEffect(() => {
    if (session && params.id) {
      fetchRecipe()
      fetchCategories()
      fetchIngredients()
      fetchAvailableRecipes()
      fetchUnits()
      fetchVariantRecipes()
    }
  }, [session, params.id])

  useEffect(() => {
    if (formData) {
      calculateCOGS()
    }
  }, [recipeIngredients, subRecipes, formData?.laborCost, formData?.operationalCost, 
      formData?.packagingCost, formData?.yield, ingredients, availableRecipes, 
      formData?.isVariant, formData?.parentRecipe])


  const fetchVariantRecipes = async () => {
    try {
      const response = await fetch(`/api/recipes/${params.id}/variants`)
      if (response.ok) {
        const result = await response.json()
        setVariantRecipes(result.variants || [])
      }
    } catch (error) {
      console.error('Error fetching variant recipes:', error)
    }
  }

  // Handle creating variant from comma-separated options
  const handleCreateVariant = (variantTypeName?: string, variantOptions?: string) => {
    // Use provided parameters or state values
    const typeName = variantTypeName || newVariantType.trim()
    const options = variantOptions || newVariantOptions.trim()
    
    if (!typeName) {
      toast.error('Nama tipe varian tidak boleh kosong')
      return
    }
    
    if (!options) {
      toast.error('Opsi varian tidak boleh kosong')
      return
    }

    // Split options by comma and clean up
    const parsedOptions = options.split(',').map(opt => opt.trim()).filter(opt => opt.length > 0)
    
    if (parsedOptions.length === 0) {
      toast.error('Minimal satu opsi varian harus diisi')
      return
    }

    // Add to variants state
    const newVariant = {
      id: Date.now().toString(),
      name: typeName,
      options: parsedOptions
    }

    setVariants(prev => [...prev, newVariant])
    
    // Clear input fields
    setNewVariantType('')
    setNewVariantOptions('')
    
    toast.success(`Varian ${typeName} berhasil ditambahkan dengan ${parsedOptions.length} opsi`)
  }

  // Handle creating actual variant recipe (for existing recipes)
  const handleCreateVariantRecipe = async (variantType: string, variantName: string) => {
    if (!variantName.trim()) {
      toast.error('Nama varian tidak boleh kosong')
      return
    }

    // Split variant names by comma and clean up
    const variantNames = variantName.split(',').map(name => name.trim()).filter(name => name.length > 0)
    
    if (variantNames.length === 0) {
      toast.error('Minimal satu nama varian harus diisi')
      return
    }

    try {
      let successCount = 0
      let errorCount = 0
      const errors: string[] = []

      // Create each variant recipe
      for (const singleVariantName of variantNames) {
        try {
          const response = await fetch(`/api/recipes/${params.id}/variants`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              variantName: singleVariantName,
              variantType: variantType,
              name: `${recipe?.name} - ${singleVariantName}`,
              description: recipe?.description,
              yield: recipe?.yield || 1,
              yieldUnitId: recipe?.yieldUnitId,
              laborCost: recipe?.laborCost || 0,
              operationalCost: recipe?.operationalCost || 0,
              packagingCost: recipe?.packagingCost || 0,
              profitMargin: recipe?.profitMargin || 30,
              marginType: recipe?.marginType || 'percentage',
              taxRate: recipe?.taxRate || 0,
              categoryId: recipe?.categoryId,
              ingredients: recipeIngredients,
              subRecipes: subRecipes
            })
          })

          if (response.ok) {
            successCount++
          } else {
            const error = await response.json()
            errors.push(`${singleVariantName}: ${error.error || 'Gagal membuat varian'}`)
            errorCount++
          }
        } catch (error) {
          console.error(`Error creating variant ${singleVariantName}:`, error)
          errors.push(`${singleVariantName}: ${error instanceof Error ? error.message : 'Gagal membuat varian'}`)
          errorCount++
        }
      }

      // Show results
      if (successCount > 0) {
        if (variantNames.length === 1) {
          toast.success(`Varian ${variantNames[0]} berhasil dibuat`)
        } else {
          toast.success(`${successCount} varian berhasil dibuat${errorCount > 0 ? ` (${errorCount} gagal)` : ''}`)
        }
        fetchVariantRecipes() // Refresh variant list
      }

      if (errorCount > 0) {
        if (successCount === 0) {
          // All failed
          if (variantNames.length === 1) {
            toast.error(errors[0].split(': ')[1] || 'Gagal membuat varian')
          } else {
            toast.error(`Gagal membuat semua varian. Kesalahan: ${errors.slice(0, 2).map(e => e.split(': ')[1]).join(', ')}${errors.length > 2 ? '...' : ''}`)
          }
        } else {
          // Some failed
          toast.error(`Beberapa varian gagal dibuat: ${errors.slice(0, 2).map(e => e.split(': ')[0]).join(', ')}${errors.length > 2 ? '...' : ''}`)
        }
      }
    } catch (error) {
      console.error('Error creating variants:', error)
      toast.error('Gagal membuat varian')
    }
  }

  const handleDeleteVariant = (variantId: string, variantName: string) => {
    setConfirmDialog({
      open: true,
      title: 'Hapus Varian',
      description: `Apakah Anda yakin ingin menghapus varian "${variantName}"? Tindakan ini tidak dapat dibatalkan.`,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/recipes/${variantId}`, {
            method: 'DELETE'
          })

          if (response.ok) {
            toast.success(`Varian ${variantName} berhasil dihapus`)
            fetchVariantRecipes() // Refresh variant list
          } else {
            const error = await response.json()
            toast.error(error.error || 'Gagal menghapus varian')
          }
        } catch (error) {
          console.error('Error deleting variant:', error)
          toast.error('Gagal menghapus varian')
        }
      }
    })
  }

  const fetchRecipe = async () => {
    try {
      const response = await fetch(`/api/recipes/${params.id}`)
      if (response.ok) {
        const result = await response.json()
        setRecipe(result)

        console.log(result)
        
        setFormData({
          sku: result.sku || '',
          name: result.name || '',
          description: result.description || '',
          instructions: result.instructions || '',
          imageUrl: result.imageUrl || '',
          yield: result.yield?.toString() || '1',
          yieldUnitId: result.yieldUnitId || '',
          laborCost: result.laborCost?.toString() || '0',
          operationalCost: result.operationalCost?.toString() || '0',
          packagingCost: result.packagingCost?.toString() || '0',
          basePrice: result.basePrice?.toString() || '0',
          profitMargin: result.profitMargin?.toString() || '30',
          marginType: result.marginType || 'percentage',
          sellingPrice: result.sellingPrice?.toString() || '0',
          taxRate: result.taxRate?.toString() || '0',
          canBeUsedAsIngredient: result.canBeUsedAsIngredient || false,
          isFavorite: result.isFavorite || false,
          categoryId: result.categoryId || '',
          isVariant: result.isVariant || false,
          variantName: result.variantName || '',
          variantType: result.variantType || '',
          includeTax: result.includeTaxInSellingPrice ?? false,
          parentRecipe: result.parentRecipe ? {
            id: result.parentRecipe.id,
            name: result.parentRecipe.name,
            sku: result.parentRecipe.sku,
            description: result.parentRecipe.description,
            imageUrl: result.parentRecipe.imageUrl,
            totalCOGS: result.parentRecipe.totalCOGS,
            cogsPerServing: result.parentRecipe.cogsPerServing,
            costPerUnit: result.parentRecipe.costPerUnit,
            category: result.parentRecipe.category
          } : undefined,
          parentRecipeId: result.parentRecipeId || ''
        })
        
        setRecipeIngredients(result.ingredients.map((ing: any) => ({
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unitId: ing.unitId
        })))
        
        setSubRecipes(result.subRecipes || [])
        
        // Load variant data
        setHasVariants(result.hasVariants || false)
        setVariants(result.variants || [])
        
        // Update price data with loaded recipe values
        const loadedPrice = {
          basePrice: result.basePrice || 0,
          sellingPrice: result.sellingPrice || 0,
          profitMargin: result.profitMargin || 30,
          marginType: result.marginType || 'percentage',
          includeTaxInSellingPrice: result.includeTaxInSellingPrice ?? false,
          taxRate: result.taxRate ?? 0,
        }
        setPriceData(prev => ({
          ...prev,
          ...loadedPrice,
        }))
        setOriginalPriceData(loadedPrice)
      } else {
        toast.error('Resep tidak ditemukan')
        router.push('/recipes')
      }
    } catch (error) {
      console.error('Error fetching recipe:', error)
      toast.error('Gagal memuat resep')
      router.push('/recipes')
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
    }
  }

  const fetchIngredients = async () => {
    try {
      const response = await fetch('/api/ingredients?limit=1000')
      if (response.ok) {
        const result = await response.json()
        setIngredients(result.data || [])
      }
    } catch (error) {
      console.error('Error fetching ingredients:', error)
    }
  }

  const fetchAvailableRecipes = async () => {
    try {
      const response = await fetch('/api/recipes?canBeUsedAsIngredient=true&limit=1000')
      if (response.ok) {
        const result = await response.json()
        setAvailableRecipes(result.data || [])
      }
    } catch (error) {
      console.error('Error fetching available recipes:', error)
    }
  }

  const fetchUnits = async () => {
    try {
      const response = await fetch('/api/units')
      if (response.ok) {
        const result = await response.json()
        setUnits(result || [])
      }
    } catch (error) {
      console.error('Error fetching units:', error)
    }
  }

  const calculateCOGS = useCallback(() => {

    // For non-variant recipes, calculate COGS from ingredients and sub-recipes
    let total = 0

    // Calculate ingredient costs
    if (recipeIngredients && recipeIngredients.length > 0 && ingredients) {
      recipeIngredients.forEach(ing => {
        const ingredient = ingredients.find(i => i.id === ing.ingredientId)
        if (ingredient && ingredient.costPerUnit) {
          total += ing.quantity * (ingredient.costPerUnit || 0)
        }
      })
    }

    // Calculate sub-recipe costs
    if (subRecipes && subRecipes.length > 0 && availableRecipes) {
      subRecipes.forEach(sub => {
        const subRecipe = availableRecipes.find(r => r.id === sub.subRecipeId)
        if (subRecipe && subRecipe.cogsPerServing) {
          total += sub.quantity * (subRecipe.cogsPerServing || 0)
        }
      })
    }

    // Add operational costs
    const laborCost = typeof formData.laborCost === 'number' ? formData.laborCost : parseFloat(formData.laborCost as string) || 0
    const operationalCost = typeof formData.operationalCost === 'number' ? formData.operationalCost : parseFloat(formData.operationalCost as string) || 0
    const packagingCost = typeof formData.packagingCost === 'number' ? formData.packagingCost : parseFloat(formData.packagingCost as string) || 0
    const recipeYield = typeof formData.yield === 'number' ? formData.yield : parseFloat(formData.yield as string) || 1

    // Calculate total COGS and per-serving cost
    total += laborCost + operationalCost + packagingCost

    // If includeTax is enabled, add tax to total
    let totalWithTax = total
    if (formData.includeTax) {
      const taxRate = parseFloat(formData.taxRate as string) || 0
      if (taxRate > 0) {
        totalWithTax += total * (taxRate / 100)
      }
    }
    const cogsPerServing = recipeYield > 0 ? totalWithTax / recipeYield : 0

    setTotalCOGS(parseFloat(totalWithTax.toFixed(2)))
    setCogsPerServing(parseFloat(cogsPerServing.toFixed(2)))
    setCostPerUnit(parseFloat(cogsPerServing.toFixed(2))) // Cost per unit is the same as COGS per serving for recipes

  }, [
    recipeIngredients,
    subRecipes,
    formData.laborCost,
    formData.operationalCost,
    formData.packagingCost,
    formData.yield,
    formData.isVariant,
    formData.parentRecipe,
    formData.parentRecipeId,
    ingredients,
    availableRecipes
  ])

  const handleImageUpload = async (file: File) => {
    setImageUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/uploads', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const result = await response.json()
        setFormData(prev => ({ ...prev, imageUrl: result.url }))
        setImageUploadedFromFile(true)
        toast.success('Gambar berhasil diupload')
      } else {
        toast.error('Gagal mengupload gambar')
      }
    } catch (error) {
      console.error('Error uploading image:', error)
      toast.error('Gagal mengupload gambar')
    } finally {
      setImageUploading(false)
    }
  }

  // Step wizard navigation handlers
  const handleStepChange = (step: number) => {
    setCurrentStep(step)
  }

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePreviousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 0: // Recipe Information
        return !!(formData.name.trim())
      case 1: // Ingredients & Yield
        return !!(formData.yield && parseFloat(formData.yield) > 0 && formData.yieldUnitId)
      case 2: // Pricing
        return true
      case 3: // Review
        return true
      default:
        return false
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-2/3 rounded-lg border p-6" style={{ backgroundColor: 'var(--color-panel-solid)'}}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Informasi Dasar</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Nama Resep *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Masukkan nama resep"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">SKU</label>
                  <Input
                    value={formData.sku}
                    onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                    placeholder="Masukkan SKU (opsional)"
                  />
                </div>
                {!formData.isVariant && (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Kategori</label>
                    <Select value={formData.categoryId} onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih kategori" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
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
                  </div>

                  <div className="col-span-2">
                    <label className="text-sm font-medium text-gray-700">Gambar</label>
                    <div className="">
                      {!imageUploadedFromFile && (
                        <Input
                          value={formData.imageUrl}
                          onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                          placeholder="URL gambar (opsional)"
                        />
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        dropArea={true}
                        showPreview={true}
                        dropAreaText="Drag & drop gambar resep atau klik untuk pilih"
                        acceptedFileTypes="image/*"
                        maxFileSize={5 * 1024 * 1024} // 5MB
                        existingImageUrl={formData.imageUrl}
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) handleImageUpload(file)
                        }}
                        onFileSelect={(files) => {
                          if (files && files.length > 0) {
                            handleImageUpload(files[0])
                          }
                        }}
                        onFileRemove={() => {
                          setImageUploadedFromFile(true)
                          setFormData(prev => ({ ...prev, imageUrl: '' }))
                        }}
                        disabled={imageUploading}
                      />
                      {imageUploading && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Mengunggah gambar...
                        </div>
                      )}
                    </div>
                  </div>
                </>
                )}

                <div className="col-span-2">
                  <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Deskripsi singkat resep"
                    rows={6}
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-sm font-medium text-gray-700">Instruksi</label>
                  <Textarea
                    value={formData.instructions}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                    placeholder="Langkah-langkah pembuatan resep"
                    rows={6}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3"> 
              <RecipeFormTips step={0} formType="edit" className='sticky top-5 z-10' />
            </div>
          </div>
        )
      case 1:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="space-y-6 w-full md:w-2/3">
            <CompactIngredientsSection
              recipeIngredients={recipeIngredients}
              subRecipes={subRecipes}
              ingredients={ingredients}
              availableRecipes={availableRecipes}
              units={units}
              onUpdateIngredients={setRecipeIngredients}
              onUpdateSubRecipes={setSubRecipes}
              totalCOGS={totalCOGS}
              cogsPerServing={cogsPerServing}
              currentRecipeId={params.id as string}
            />
            <div className="rounded-lg border p-6" style={{ backgroundColor: 'var(--color-panel-solid)'}}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Pengaturan Yield & Opsi</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Hasil (Yield)</label>
                    <Input
                      type="number"
                      value={formData.yield}
                      onChange={(e) => setFormData(prev => ({ ...prev, yield: e.target.value }))}
                      placeholder="Jumlah hasil"
                      min="0.1"
                      step="0.1"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Satuan Yield</label>
                    <Select value={formData.yieldUnitId} onValueChange={(value) => setFormData(prev => ({ ...prev, yieldUnitId: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih satuan" />
                      </SelectTrigger>
                      <SelectContent>
                        {units.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.name} ({unit.symbol})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                {!hasVariants && !formData.isVariant && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium text-gray-700">Basic Recipe</label>
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <button type="button" className="p-1">
                              <Info className="h-4 w-4 text-gray-400" />
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-900">Basic Recipe</h4>
                              <p className="text-sm text-gray-600">
                                Resep ini dapat digunakan sebagai bahan dalam resep lain. Berguna untuk resep dasar seperti saus, bumbu, atau komponen yang sering digunakan.
                              </p>
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                      </div>
                      <Switch
                        checked={formData.canBeUsedAsIngredient}
                        onCheckedChange={(checked: boolean) => {
                          setFormData(prev => ({ ...prev, canBeUsedAsIngredient: checked }))
                          // Reset variants when switching to ingredient mode
                          if (checked) {
                            setHasVariants(false)
                            setVariants([])
                          }
                        }}
                      />
                    </div>
                  )}

                  {/* Show variant info for variants */}
                  {formData.isVariant && (
                    <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-medium text-blue-600">V</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-blue-900">Variant Recipe</h4>
                          <p className="text-xs text-blue-600">This is a variant of a parent recipe</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-700">Variant Name</label>
                          <Input
                            value={formData.variantName}
                            onChange={(e) => setFormData(prev => ({ ...prev, variantName: e.target.value }))}
                            placeholder="e.g., Small, Large, Chocolate"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-700">Variant Type</label>
                          <Input
                            value={formData.variantType}
                            onChange={(e) => setFormData(prev => ({ ...prev, variantType: e.target.value }))}
                            placeholder="e.g., Size, Flavor, Color, Material, etc."
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  {!hasVariants || !formData.isVariant && (
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Favorit</label>
                        <p className="text-xs text-gray-500">Tandai resep ini sebagai favorit</p>
                      </div>
                      <Switch
                        checked={formData.isFavorite}
                        onCheckedChange={(checked: boolean) => setFormData(prev => ({ ...prev, isFavorite: checked }))}
                      />
                    </div>
                  )}
                  {!formData.canBeUsedAsIngredient && !formData.isVariant && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium text-gray-700">Resep ini memiliki varian</label>
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <button type="button" className="p-1">
                              <Info className="h-4 w-4 text-gray-400" />
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-900">Varian Resep</h4>
                              <p className="text-sm text-gray-600">
                                Aktifkan untuk membuat varian Resep dengan opsi berbeda seperti ukuran, rasa, atau jenis lainnya.
                              </p>
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                      </div>
                      <Switch
                        checked={hasVariants}
                        onCheckedChange={(checked: boolean) => {
                          setHasVariants(checked)
                          if (!checked) {
                            setVariants([])
                          }
                        }}
                      />
                    </div>
                  )}

                  {hasVariants && (
                    <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                      <h3 className="text-sm font-semibold text-gray-900">Produk Varian</h3>
                      
                      {/* Add new variant type */}
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Tipe varian (contoh: Ukuran, Rasa, Warna, dll)"
                            value={newVariantType}
                            onChange={(e) => setNewVariantType(e.target.value)}
                            className="flex-1"
                          />
                          <Input
                            placeholder="Nilai varian (contoh: Small, Medium, Large)"
                            value={newVariantOptions}
                            onChange={(e) => setNewVariantOptions(e.target.value)}
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleCreateVariantRecipe(newVariantType, newVariantOptions)}
                            className="whitespace-nowrap"
                          >
                            <Plus className="h-4 w-4" /> Tambah
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500">
                          Masukkan tipe varian yang Anda inginkan (bebas), lalu pisahkan nilai dengan koma (contoh: Small, Medium, Large)
                        </p>
                      </div>


                      {/* Display existing variant recipes categorized by type */}
                      {variantRecipes.length > 0 && (
                        <div className="space-y-4">
                          
                          {/* Group variants by type */}
                          {Object.entries(
                            variantRecipes.reduce((groups, variant) => {
                              const type = variant.variantType;
                              if (!groups[type]) groups[type] = [];
                              groups[type].push(variant);
                              return groups;
                            }, {} as Record<string, typeof variantRecipes>)
                          ).map(([variantType, variants]) => (
                            <div key={variantType} className="space-y-2">
                              {/* Variant Type Header */}
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-medium text-gray-800 capitalize">
                                  {variantType.charAt(0).toUpperCase() + variantType.slice(1)} ({variants.length})
                                </h4>
                              </div>
                              
                              {/* Variants in this category */}
                              <div className="space-y-2">
                                {variants.map((variantRecipe) => (
                                  <div key={variantRecipe.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
                                    <div className="flex-1 space-y-1">
                                      {/* Variant Name */}
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-gray-900">{variantRecipe.name}</span>
                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                          {variantRecipe.variantName}
                                        </span>
                                      </div>
                                      
                                      {/* SKU and Basic Info */}
                                      <div className="flex items-center gap-4 text-xs text-gray-600">
                                        {variantRecipe.sku && (
                                          <span>SKU: <span className="font-mono">{variantRecipe.sku}</span></span>
                                        )}
                                        <span>Hasil: {variantRecipe.yield} {variantRecipe.yieldUnit?.symbol || 'unit'}</span>
                                      </div>
                                      
                                      {/* Pricing Information */}
                                      <div className="flex items-center gap-4 text-xs">
                                        <div className="text-gray-600">
                                          COGS: <span className="font-medium text-red-600">Rp {variantRecipe.cogsPerServing.toLocaleString('id-ID')}</span>
                                        </div>
                                        <div className="text-gray-600">
                                          Harga Jual: <span className="font-medium text-green-600">Rp {variantRecipe.sellingPrice.toLocaleString('id-ID')}</span>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Action Buttons */}
                                    <div className="flex items-center gap-2 ml-4">
                                      {/* Only show edit button for variants that have been saved (have SKU) */}
                                      {variantRecipe.sku && (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => router.push(`/recipes/${variantRecipe.id}/edit`)}
                                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                                        >
                                          <Edit className="h-3 w-3 mr-1" />
                                          Edit
                                        </Button>
                                      )}
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDeleteVariant(variantRecipe.id, variantRecipe.name)}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                      >
                                        <Trash2 className="h-3 w-3 mr-1" />
                                        Hapus
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {/* Display variant types for creation (existing functionality) */}
                      {!variants.length && (
                        <div className="space-y-3 mt-4">
                          <div className="text-sm font-medium text-gray-700 mb-2">
                            Tipe Varian untuk Dibuat
                          </div>
                          {variants.map((variant) => (
                            <div key={variant.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-sm font-medium text-gray-900">{variant.name}</span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {variant.options.map((option, index) => (
                                    <span
                                      key={index}
                                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800"
                                    >
                                      {option}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setVariants(prev => prev.map(v => 
                                            v.id === variant.id 
                                              ? { ...v, options: v.options.filter((_, i) => i !== index) }
                                              : v
                                          ).filter(v => v.options.length > 0))
                                        }}
                                        className="ml-1 hover:bg-red-200 rounded-full p-0.5"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setVariants(prev => prev.filter(v => v.id !== variant.id))
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}

                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={1} formType="edit" className='sticky top-0 z-10' />
            </div>
          </div>
        )
      case 2:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="space-y-6 w-full md:w-2/3">
              <RecipeExtraCosts
                enabled={showExtraCosts}
                laborCost={formData.laborCost}
                operationalCost={formData.operationalCost}
                packagingCost={formData.packagingCost}
                onToggle={(enabled) => {
                  setShowExtraCosts(enabled)
                  if (!enabled) {
                    setFormData(prev => ({
                      ...prev,
                      laborCost: '0',
                      operationalCost: '0',
                      packagingCost: '0'
                    }))
                  }
                }}
                onChange={(field, value) => {
                  setFormData(prev => ({
                    ...prev,
                    [field]: value
                  }))
                }}
              />
              {/* Total COGS & COGS per Unit */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-xs text-gray-500 mb-1">Total COGS</span>
                  <span className="text-base font-semibold text-gray-800">{formatCurrency(totalCOGS)}</span>
                </div>
                <div className="flex flex-col items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-xs text-gray-500 mb-1">COGS per Unit</span>
                  <span className="text-base font-semibold text-gray-800">{formatCurrency(cogsPerServing)}</span>
                </div>
              </div>
              <div className={`${canEditPrice ? '' : 'grayscale pointer-events-none select-none opacity-70'}`} aria-disabled={!canEditPrice}>
                <SimpleMarginSetter
                  totalCOGS={totalCOGS}
                  cogsPerServing={cogsPerServing}
                  initialProfitMargin={priceData.profitMargin}
                  initialMarginType={priceData.marginType}
                  initialBasePrice={priceData.basePrice}
                  initialSellingPrice={priceData.sellingPrice}
                  onPriceChange={canEditPrice ? handlePriceChange : undefined}
                  initialIncludeTax={formData.includeTax}
                  initialTaxRate={formData.taxRate ? parseFloat(formData.taxRate) : undefined}
                  resetTo={originalPriceData || undefined}
                  resetSignal={priceResetSignal}
                  headerAction={
                    <div className="flex items-center gap-2 pointer-events-auto grayscale-0 opacity-100">
                      <span className={`text-xs ${canEditPrice ? 'text-green-600' : 'text-gray-500'}`}>{canEditPrice ? 'Batal Edit Harga' : 'Edit Harga'}</span>
                      <Switch checked={canEditPrice} onCheckedChange={handleToggleEditHarga} />
                    </div>
                  }
                />
              </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3">
            <div className="flex flex-col gap-4">
              {/* Latest Price Information */}
              <div className="rounded-lg border p-4 bg-blue-50">
                <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <Calculator className="h-4 w-4" />
                  Current Pricing Information
                </h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-blue-700">Selling Price:</span>
                    <div className="font-semibold text-blue-900">Rp {formatNumber(originalPriceData?.sellingPrice ?? 0)}</div>
                  </div>
                  <div>
                    <span className="text-blue-700">Profit Margin:</span>
                    <div className="font-semibold text-blue-900">
                      {originalPriceData?.marginType === 'percentage' 
                        ? `${originalPriceData?.profitMargin}%` 
                        : `Rp ${formatNumber(originalPriceData?.profitMargin ?? 0)}`
                      }
                    </div>
                  </div>
                  <div>
                    <span className="text-blue-700">Margin Type:</span>
                    <div className="font-semibold text-blue-900 capitalize">
                      {originalPriceData?.marginType === 'percentage' ? 'Percentage' : 'Fixed Amount'}
                    </div>
                  </div>
                </div>
              </div>
              <RecipeFormTips step={2} formType="edit" />
            </div>
            </div>
            
          </div>
        )
      case 3:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="space-y-6 w-full">
              <RecipeReview
                formData={formData}
                categories={categories}
                units={units}
                ingredients={ingredients}
                recipeIngredients={recipeIngredients}
                subRecipes={subRecipes}
                availableRecipes={availableRecipes}
                showExtraCosts={showExtraCosts}
                totalCOGS={totalCOGS}
                cogsPerServing={cogsPerServing}
                pricing={{
                  basePrice: priceData.basePrice,
                  sellingPrice: priceData.sellingPrice,
                  profitMargin: priceData.profitMargin,
                  marginType: priceData.marginType,
                  taxRate: priceData.taxRate || (formData.taxRate ? parseFloat(formData.taxRate) : undefined),
                  includeTaxInSellingPrice: priceData.includeTaxInSellingPrice,
                }}
                variants={variants}
                hasVariants={hasVariants}
                onEditStep={setCurrentStep}
              />
            </div>
          </div>
        )
      default:
        return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        throw new Error('Nama resep harus diisi')
      }
      if (!formData.yieldUnitId) {
        throw new Error('Satuan hasil harus dipilih')
      }
      if (parseFloat(formData.yield) <= 0) {
        throw new Error('Jumlah hasil harus lebih dari 0')
      }

      const recipeData = {
        ...formData,
        yield: parseFloat(formData.yield) || 1,
        laborCost: parseFloat(formData.laborCost) || 0,
        operationalCost: parseFloat(formData.operationalCost) || 0,
        packagingCost: parseFloat(formData.packagingCost) || 0,
        basePrice: priceData.basePrice || 0,
        profitMargin: priceData.profitMargin || 30,
        marginType: priceData.marginType || 'percentage',
        sellingPrice: priceData.sellingPrice || 0,
        includeTax: formData.includeTax,
        taxRate: parseFloat(formData.taxRate as string) || 0,
        ingredients: recipeIngredients || [],
        subRecipes: subRecipes || [],
        hasVariants: hasVariants || false,
        variants: hasVariants ? (variants || []) : [],
        createVariantRecipes: hasVariants && variants && variants.length > 0
      }

      console.log('Submitting recipe data:', recipeData)

      const response = await fetch(`/api/recipes/${params.id}`, {
        method: 'PUT',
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
          console.error('Server error response:', data)
        } catch (_) {
          try {
            const text = await response.text()
            if (text) serverMessage = text
            console.error('Server error text:', text)
          } catch (_) {}
        }
        throw new Error(serverMessage)
      }

      toast.success('Resep berhasil diperbarui')
      // router.push('/recipes')
    } catch (error) {
      console.error('Error saving recipe:', error)
      setError(error instanceof Error ? error.message : 'Gagal menyimpan resep')
    } finally {
      setLoading(false)
    }
  }


  // Skeleton component for loading state
  const FormSkeleton = () => (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-center gap-4">
        <div className="h-9 w-20 bg-gray-200 rounded-md"></div>
        <div className="h-8 w-48 bg-gray-200 rounded-md"></div>
      </div>

      {/* Step wizard skeleton */}
      <div className="bg-white rounded-lg border p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex space-x-8">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                <div className="space-y-1">
                  <div className="h-4 w-24 bg-gray-200 rounded"></div>
                  <div className="h-3 w-32 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form content skeleton */}
      <div className="space-y-6 flex flex-col md:flex-row gap-4">
        <div className="w-full md:w-2/3 rounded-lg border p-6 bg-white">
          <div className="h-6 w-32 bg-gray-200 rounded mb-4"></div>
          
          {/* Form fields */}
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded-md"></div>
              </div>
              <div className="space-y-2">
                <div className="h-4 w-16 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded-md"></div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
              <div className="h-20 bg-gray-200 rounded-md"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded-md"></div>
              </div>
              <div className="space-y-2">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded-md"></div>
              </div>
            </div>

            {/* Ingredients section skeleton */}
            <div className="space-y-4">
              <div className="h-6 w-32 bg-gray-200 rounded"></div>
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="h-10 w-10 bg-gray-200 rounded"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-32 bg-gray-200 rounded"></div>
                      <div className="h-3 w-24 bg-gray-200 rounded"></div>
                    </div>
                    <div className="h-8 w-16 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar skeleton */}
        <div className="w-full md:w-1/3 space-y-4">
          <div className="rounded-lg border p-4 bg-white">
            <div className="h-6 w-24 bg-gray-200 rounded mb-4"></div>
            <div className="space-y-3">
              <div className="h-16 bg-gray-200 rounded-lg"></div>
              <div className="h-16 bg-gray-200 rounded-lg"></div>
              <div className="h-16 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <DashboardLayout>
      {!recipe ? (
        <FormSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Edit Resep</h1>
              <p className="text-gray-600">Edit resep: {recipe.name}</p>
            </div>
          </div>

          {/* Parent Recipe Information for Variants */}
          {recipe?.isVariant && recipe?.parentRecipe && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-4">
                {/* Parent Recipe Image */}
                {recipe.parentRecipe.imageUrl && (
                  <div className="flex-shrink-0">
                    <img
                      src={recipe.parentRecipe.imageUrl}
                      alt={recipe.parentRecipe.name}
                      className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                    />
                  </div>
                )}
                
                {/* Parent Recipe Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-sm font-medium text-blue-900">
                      Varian dari: {recipe.parentRecipe.name}
                    </h3>
                    {recipe.parentRecipe.category && (
                      <span 
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: recipe.parentRecipe.category.color }}
                      >
                        {recipe.parentRecipe.category.name}
                      </span>
                    )}
                  </div>
                  
                  {recipe.parentRecipe.sku && (
                    <div className="text-xs text-blue-700 mb-1">
                      SKU: <span className="font-mono">{recipe.parentRecipe.sku}</span>
                    </div>
                  )}
                  
                  {recipe.parentRecipe.description && (
                    <p className="text-xs text-blue-600 line-clamp-2">
                      {recipe.parentRecipe.description}
                    </p>
                  )}
                </div>
                
                {/* Action Button */}
                <div className="flex-shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/recipes/${recipe.parentRecipe?.id}/edit`)}
                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-100 border-blue-300"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit Parent
                  </Button>
                </div>
              </div>
            </div>
          )}

          <form ref={formRef} onSubmit={handleSubmit}>
            <StepWizard
              steps={steps}
              currentStep={currentStep}
              onStepChange={handleStepChange}
              onNext={handleNextStep}
              onPrevious={handlePreviousStep}
              onComplete={() => {
                const form = document.querySelector('form') as HTMLFormElement
                form.requestSubmit()
              }}
              isNextDisabled={!validateStep(currentStep)}
              completeLabel="Update Resep"
              isCompleteDisabled={loading}
            >
              {renderStepContent()}
            </StepWizard>
          </form>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, open }))}
        title={confirmDialog.title}
        description={confirmDialog.description}
        onConfirm={confirmDialog.onConfirm}
        confirmText="Ya, Hapus"
        cancelText="Batal"
        variant="destructive"
      />
    </DashboardLayout>
  )
}
