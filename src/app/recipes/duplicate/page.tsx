'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import CompactIngredientsSection from '@/components/recipes/compact-ingredients-section'
import { RecipeFormTips } from '@/components/recipes/recipe-form-tips'
import { SimpleMarginSetter } from '@/components/recipes/simple-margin-setter'
import { RecipeExtraCosts } from '@/components/recipes/recipe-extra-costs'
import { RecipeReview } from '@/components/recipes/recipe-review'
import { Info, X, Plus, Trash2, Loader2, Calculator, ChefHat, ArrowLeft, Copy, Edit } from 'lucide-react'
import toast from 'react-hot-toast'
import { Step, StepWizard } from '@/components/ui/step-wizard'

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
  conversionFactor: number
}

interface Recipe {
  id: string
  name: string
  description: string
  instructions: string
  imageUrl: string
  yield: number
  yieldUnitId: string
  laborCost: number
  operationalCost: number
  packagingCost: number
  canBeUsedAsIngredient: boolean
  isFavorite: boolean
  categoryId: string
  totalCOGS: number
  basePrice: number
  profitMargin: number
  sellingPrice: number
  category?: Category
  yieldUnit?: Unit
  recipeIngredients: {
    id: string
    quantity: number
    ingredient: Ingredient
    unit: Unit
  }[]
  subRecipes: {
    id: string
    quantity: number
    subRecipe: Recipe
    unit: Unit
  }[]
}

interface RecipeIngredient {
  ingredientId: string
  quantity: number
  unitId: string
}

interface SubRecipe {
  subRecipeId: string
  quantity: number
}

function DuplicateRecipeForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')
  const [imageUploading, setImageUploading] = useState(false)
  const [imageUploadedFromFile, setImageUploadedFromFile] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  // Variant state
  const [hasVariants, setHasVariants] = useState(false)
  const [variants, setVariants] = useState<Array<{id: string, name: string, options: string[]}>>([])  
  const [newVariantType, setNewVariantType] = useState('')
  const [newVariantOptions, setNewVariantOptions] = useState('')
  const [variantRecipes, setVariantRecipes] = useState<Recipe[]>([])

  const originalRecipeId = searchParams.get('id')

  const [originalRecipe, setOriginalRecipe] = useState<Recipe | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [availableRecipes, setAvailableRecipes] = useState<Recipe[]>([])
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredient[]>([])
  const [subRecipes, setSubRecipes] = useState<SubRecipe[]>([])

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    description: '',
    instructions: '',
    imageUrl: '',
    yield: '1',
    yieldUnitId: '',
    laborCost: '0',
    operationalCost: '0',
    packagingCost: '0',
    canBeUsedAsIngredient: false,
    isFavorite: false,
    categoryId: '',
    marginType: '',
    taxRate: ''
  })
  
  const [sellingPrice, setSellingPrice] = useState(0)
  const [showExtraCosts, setShowExtraCosts] = useState(false)

  useEffect(() => {
    if (showExtraCosts) return

    const labor = parseFloat(String(formData.laborCost)) || 0
    const operational = parseFloat(String(formData.operationalCost)) || 0
    const packaging = parseFloat(String(formData.packagingCost)) || 0

    if (labor > 0 || operational > 0 || packaging > 0) {
      setShowExtraCosts(true)
    }
  }, [formData.laborCost, formData.operationalCost, formData.packagingCost, showExtraCosts])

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

  // Handle creating variant recipes
  const handleCreateVariantRecipe = async (variantType: string, variantOptions: string) => {
    if (!variantType.trim() || !variantOptions.trim()) {
      toast.error('Tipe varian dan opsi tidak boleh kosong')
      return
    }

    const options = variantOptions.split(',').map(opt => opt.trim()).filter(opt => opt.length > 0)
    if (options.length === 0) {
      toast.error('Minimal satu opsi varian harus diisi')
      return
    }

    // Add to variants state
    const newVariant = {
      id: Date.now().toString(),
      name: variantType,
      options: options
    }

    setVariants(prev => [...prev, newVariant])
    setNewVariantType('')
    setNewVariantOptions('')
    
    toast.success(`Varian ${variantType} berhasil ditambahkan dengan ${options.length} opsi`)
  }

  // Handle deleting variant
  const handleDeleteVariant = async (variantId: string, variantName: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus varian "${variantName}"?`)) {
      setVariantRecipes(prev => prev.filter(v => v.id !== variantId))
      toast.success('Varian berhasil dihapus')
    }
  }

  const steps: Step[] = [
    {
      id: 'recipe-info',
      title: 'Informasi Resep',
      description: 'Nama, deskripsi, kategori, dan gambar'
    },
    {
      id: 'ingredients-yield',
      title: 'Bahan & Sub Resep & Yield',
      description: 'Bahan-bahan, sub resep, dan pengaturan hasil'
    },
    {
      id: 'pricing',
      title: 'Pengaturan Harga',
      description: 'Biaya tambahan dan skenario margin'
    },
    {
      id: 'review',
      title: 'Review Resep',
      description: 'Ringkasan akhir sebelum simpan'
    }
  ]

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 0:
        return !!(formData.name && formData.categoryId)
      case 1:
        return recipeIngredients.length > 0 || subRecipes.length > 0
      case 2:
        return true
      case 3:
        return true
      default:
        return false
    }
  }

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1))
    } else {
      toast.error('Mohon lengkapi semua field yang diperlukan')
    }
  }

  const handlePreviousStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0))
  }

  const handleStepChange = (step: number) => {
    setCurrentStep(step)
  }

  useEffect(() => {
    if (!originalRecipeId) {
      router.push('/recipes')
      return
    }

    const fetchData = async () => {
      try {
        const [recipeRes, categoriesRes, unitsRes, ingredientsRes, recipesRes] = await Promise.all([
          fetch(`/api/recipes/${originalRecipeId}`),
          fetch('/api/categories'),
          fetch('/api/units'),
          fetch('/api/ingredients?limit=1000'),
          fetch('/api/recipes?limit=1000')
        ])

        if (!recipeRes.ok) throw new Error('Recipe not found')

        const recipe = await recipeRes.json()
        const categoriesData = await categoriesRes.json()
        const unitsData = await unitsRes.json()
        const ingredientsResponse = await ingredientsRes.json()
        const recipesResponse = await recipesRes.json()

        setOriginalRecipe(recipe)
        setCategories(categoriesData)
        setUnits(unitsData)
        setIngredients(ingredientsResponse.data || [])
        setAvailableRecipes((recipesResponse.data || []).filter((r: Recipe) => r.id !== originalRecipeId))

        // Pre-fill form with original recipe data
        setFormData({
          name: `Copy of ${recipe.name}`,
          sku: recipe.sku ? `${recipe.sku}-COPY` : '',
          description: recipe.description || '',
          instructions: recipe.instructions || '',
          imageUrl: recipe.imageUrl || '',
          yield: recipe.yield?.toString() || '1',
          yieldUnitId: recipe.yieldUnitId || '',
          laborCost: recipe.laborCost?.toString() || '0',
          operationalCost: recipe.operationalCost?.toString() || '0',
          packagingCost: recipe.packagingCost?.toString() || '0',
          canBeUsedAsIngredient: recipe.canBeUsedAsIngredient || false,
          isFavorite: false,
          categoryId: recipe.categoryId || '',
          marginType: recipe.marginType || '',
          taxRate: recipe.taxRate?.toString() || ''
        })

        // Copy ingredients and sub-recipes
        setRecipeIngredients(recipe.ingredients?.map((ri: any) => ({
          ingredientId: ri.ingredient.id,
          quantity: ri.quantity,
          unitId: ri.unit.id
        })) || [])

        setSubRecipes(recipe.subRecipes?.map((sr: any) => ({
          subRecipeId: sr.subRecipe.id,
          quantity: sr.quantity
        })) || [])

      } catch (error) {
        console.error('Error fetching data:', error)
        toast.error('Gagal memuat data resep')
        router.push('/recipes')
      } finally {
        setInitialLoading(false)
      }
    }

    fetchData()
  }, [originalRecipeId, router])

  const handleImageUpload = async (file: File) => {
    setImageUploading(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) throw new Error('Upload failed')

      const { url } = await response.json()
      setFormData(prev => ({ ...prev, imageUrl: url }))
      setImageUploadedFromFile(true)
      toast.success('Image uploaded successfully')
    } catch (error) {
      console.error('Error uploading image:', error)
      toast.error('Failed to upload image')
    } finally {
      setImageUploading(false)
    }
  }

  const calculateTotalCOGS = () => {
    let total = 0

    // Calculate ingredient costs
    recipeIngredients.forEach(ri => {
      const ingredient = ingredients.find(i => i.id === ri.ingredientId)
      if (ingredient) {
        total += ingredient.costPerUnit * ri.quantity
      }
    })

    // Calculate sub-recipe costs
    subRecipes.forEach(sr => {
      const recipe = availableRecipes.find(r => r.id === sr.subRecipeId)
      if (recipe) {
        total += (recipe.totalCOGS || 0) * sr.quantity
      }
    })

    // Add operational costs
    total += parseFloat(formData.laborCost) || 0
    total += parseFloat(formData.operationalCost) || 0
    total += parseFloat(formData.packagingCost) || 0

    return total
  }

  const totalCOGS = calculateTotalCOGS()
  const cogsPerServing = totalCOGS / (parseFloat(formData.yield) || 1)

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

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Kategori *</label>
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

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Gambar</label>
                  <div className="space-y-2">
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
                      maxFileSize={5 * 1024 * 1024}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleImageUpload(file)
                      }}
                      onFileSelect={(files) => {
                        if (files && files.length > 0) {
                          handleImageUpload(files[0])
                        }
                      }}
                      onFileRemove={() => setImageUploadedFromFile(false)}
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
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="col-span-2">
                  <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Deskripsi singkat resep"
                  />
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <label className="text-sm font-medium text-gray-700">Instruksi</label>
                <Textarea
                  value={formData.instructions}
                  onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                  placeholder="Langkah-langkah pembuatan resep"
                  rows={4}
                />
              </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={0} formType="duplicate" className="sticky top-5 z-10" />
            </div>
          </div>
        )
      case 1:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="space-y-6 w-full md:w-2/3">
              <CompactIngredientsSection
                ingredients={ingredients}
                availableRecipes={availableRecipes}
                units={units}
                recipeIngredients={recipeIngredients}
                subRecipes={subRecipes}
                onUpdateIngredients={setRecipeIngredients}
                onUpdateSubRecipes={setSubRecipes}
                totalCOGS={totalCOGS}
                cogsPerServing={cogsPerServing}
                currentRecipeId={undefined}
              />
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={1} formType="duplicate" />
            </div>
          </div>
        )
      case 2:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="space-y-6 w-full md:w-2/3">
              {originalRecipe && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <h3 className="text-sm font-semibold text-amber-900 mb-3 flex items-center gap-2">
                    <Copy className="h-4 w-4" />
                    Snapshot Harga Resep Asli
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-amber-700">Base Price:</span>
                      <div className="font-semibold text-amber-900">Rp {formatNumber(originalRecipe.basePrice || 0)}</div>
                    </div>
                    <div>
                      <span className="text-amber-700">Selling Price:</span>
                      <div className="font-semibold text-amber-900">Rp {formatNumber(originalRecipe.sellingPrice || 0)}</div>
                    </div>
                    <div>
                      <span className="text-amber-700">Profit Margin:</span>
                      <div className="font-semibold text-amber-900">
                        {originalRecipe.profitMargin || 0}%
                      </div>
                    </div>
                    <div>
                      <span className="text-amber-700">Total COGS:</span>
                      <div className="font-semibold text-amber-900">Rp {formatNumber(originalRecipe.totalCOGS || 0)}</div>
                    </div>
                  </div>
                </div>
              )}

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

              <SimpleMarginSetter
                totalCOGS={totalCOGS}
                cogsPerServing={cogsPerServing}
                onPriceChange={(priceData) => {
                  setSellingPrice(priceData.sellingPrice)
                }}
              />
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={2} formType="duplicate" />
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
                availableRecipes={availableRecipes.map(r => ({ ...r, cogsPerServing: (r.totalCOGS || 0) / (r.yield || 1) }))}
                showExtraCosts={showExtraCosts}
                totalCOGS={totalCOGS}
                cogsPerServing={cogsPerServing}
                pricing={{
                  sellingPrice: sellingPrice || undefined,
                  marginType: formData.marginType || undefined,
                  taxRate: formData.taxRate ? parseFloat(formData.taxRate) : undefined
                }}
                variants={variants}
                hasVariants={hasVariants}
                onEditStep={setCurrentStep}
              />

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user?.id) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          yield: parseFloat(formData.yield),
          laborCost: parseFloat(formData.laborCost),
          operationalCost: parseFloat(formData.operationalCost),
          packagingCost: parseFloat(formData.packagingCost),
          ingredients: recipeIngredients.map(ing => ({
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
            unitId: ing.unitId
          })),
          subRecipes: subRecipes.map(sub => ({
            subRecipeId: sub.subRecipeId,
            quantity: sub.quantity
          })),
          hasVariants: hasVariants,
          variants: variants,
          createVariantRecipes: hasVariants && variants.length > 0
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create recipe')
      }

      const newRecipe = await response.json()
      toast.success('Recipe duplicated successfully!')
      router.push(`/recipes/${newRecipe.id}/edit`)
    } catch (error) {
      console.error('Error creating recipe:', error)
      setError(error instanceof Error ? error.message : 'Failed to create recipe')
    } finally {
      setLoading(false)
    }
  }

  const getUnitSymbol = (unitId: string, units: Unit[]) => {
    const unit = units.find(u => u.id === unitId)
    return unit?.symbol || ''
  }

  // Skeleton component for loading state
  const FormSkeleton = () => (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-9 w-20 bg-gray-200 rounded-md"></div>
          <div className="space-y-2">
            <div className="h-8 w-48 bg-gray-200 rounded-md"></div>
            <div className="h-5 w-64 bg-gray-200 rounded-md"></div>
          </div>
        </div>
        <div className="h-10 w-32 bg-gray-200 rounded-md"></div>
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
      {initialLoading ? (
        <FormSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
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
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <Copy className="h-6 w-6" />
                  Duplikasi Resep: {originalRecipe?.name}
                </h1>
                <p className="text-gray-600">Buat salinan resep dengan modifikasi sesuai kebutuhan</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Copy className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Duplikasi Resep</p>
                <p>Resep ini adalah salinan dari &quot;{originalRecipe?.name}&quot;. Anda dapat mengubah data sebelum menyimpan. Nama resep dan SKU telah disesuaikan secara otomatis.</p>
              </div>
            </div>
          </div>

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
              completeLabel="Simpan Duplikasi"
              isCompleteDisabled={loading}
              cancelAction={() => router.push('/recipes')}
              cancelLabel="Batal"
            >
              {renderStepContent()}
            </StepWizard>
          </form>
        </div>
      )}
    </DashboardLayout>
  )
}

export default function DuplicateRecipePage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    }>
      <DuplicateRecipeForm />
    </Suspense>
  )
}
