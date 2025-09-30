'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StepWizard, Step } from "@/components/ui/step-wizard"
import { Trash2, Plus, Loader2, Info, X, Calculator, ChefHat, ArrowLeft } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { toast } from "react-hot-toast"
import { useDecimalSettings } from "@/hooks/useDecimalSettings"
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import CompactIngredientsSection from '@/components/recipes/compact-ingredients-section'
import { RecipeFormTips } from '@/components/recipes/recipe-form-tips'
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

export default function NewRecipePage() {
  const router = useRouter()
  const { data: session } = useSession()
  const formRef = useRef<HTMLFormElement>(null)
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    instructions: '',
    imageUrl: '',
    yield: '1',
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
    categoryId: ''
  })
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredient[]>([])
  const [subRecipes, setSubRecipes] = useState<Array<{subRecipeId: string, quantity: number}>>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [availableRecipes, setAvailableRecipes] = useState<RecipeAsIngredient[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [sellingPrice, setSellingPrice] = useState(0)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')
  const [totalCOGS, setTotalCOGS] = useState(0)
  const [cogsPerServing, setCogsPerServing] = useState(0)
  const [imageUploading, setImageUploading] = useState(false)
  const [imageUploadedFromFile, setImageUploadedFromFile] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [showExtraCosts, setShowExtraCosts] = useState(false)
  
  // Variant state
  const [hasVariants, setHasVariants] = useState(false)
  const [variants, setVariants] = useState<Array<{id: string, name: string, options: string[]}>>([])  
  const [newVariantType, setNewVariantType] = useState('')
  const [newVariantOptions, setNewVariantOptions] = useState('')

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
        return (recipeIngredients.length > 0 || subRecipes.length > 0) && 
               !!formData.yieldUnitId && 
               parseFloat(formData.yield) > 0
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

  // Step wizard navigation handlers
  const handleStepChange = (step: number) => {
    setCurrentStep(step)
  }

  useEffect(() => {
    if (session) {
      Promise.all([
        fetchCategories(),
        fetchIngredients(),
        fetchAvailableRecipes(),
        fetchUnits()
      ]).finally(() => {
        setInitialLoading(false)
      })
    }
  }, [session])

  useEffect(() => {
    calculateCOGS()
  }, [recipeIngredients, subRecipes, formData.laborCost, formData.operationalCost, formData.packagingCost, formData.yield, ingredients, availableRecipes])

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

  const calculateCOGS = () => {
    let total = 0

    // Calculate ingredient costs
    recipeIngredients.forEach(ing => {
      const ingredient = ingredients.find(i => i.id === ing.ingredientId)
      if (ingredient) {
        total += ing.quantity * ingredient.costPerUnit
      }
    })

    // Calculate sub-recipe costs
    subRecipes.forEach(sub => {
      const subRecipe = availableRecipes.find(r => r.id === sub.subRecipeId)
      if (subRecipe) {
        const costPerUnit = subRecipe.cogsPerServing
        total += sub.quantity * costPerUnit
      }
    })

    // Add operational costs
    const laborCost = parseFloat(formData.laborCost) || 0
    const operationalCost = parseFloat(formData.operationalCost) || 0
    const packagingCost = parseFloat(formData.packagingCost) || 0
    const recipeYield = parseFloat(formData.yield) || 1

    total += laborCost + operationalCost + packagingCost
    setTotalCOGS(total)
    setCogsPerServing(recipeYield > 0 ? total / recipeYield : 0)
  }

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


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const recipeData = {
        name: formData.name,
        description: formData.description,
        instructions: formData.instructions,
        imageUrl: formData.imageUrl,
        yield: formData.yield,
        yieldUnitId: formData.yieldUnitId,
        laborCost: formData.laborCost,
        operationalCost: formData.operationalCost,
        packagingCost: formData.packagingCost,
        profitMargin: formData.profitMargin,
        marginType: formData.marginType,
        taxRate: formData.taxRate,
        canBeUsedAsIngredient: formData.canBeUsedAsIngredient,
        isFavorite: formData.isFavorite,
        categoryId: formData.categoryId,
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
      }

      const response = await fetch('/api/recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recipeData),
      })

      if (!response.ok) {
        let serverMessage = 'Failed to save recipe'
        try {
          const data = await response.json()
          console.error('Server validation error:', data)
          
          if (data?.details && Array.isArray(data.details)) {
            serverMessage = `Validation failed:\n${data.details.join('\n')}`
            
            // Log received data for debugging
            if (data?.receivedData) {
              console.error('Data received by server:', data.receivedData)
            }
          } else {
            serverMessage = data?.error || data?.message || serverMessage
          }
        } catch (_) {
          try {
            const text = await response.text()
            if (text) serverMessage = text
          } catch (_) {}
        }
        throw new Error(serverMessage)
      }

      toast.success('Resep berhasil dibuat')
      router.push('/recipes')
    } catch (error) {
      console.error('Error saving recipe:', error)
      setError(error instanceof Error ? error.message : 'Gagal menyimpan resep')
    } finally {
      setLoading(false)
    }
  }


  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-2/3 rounded-lg border p-6" style={{ backgroundColor: 'var(--color-panel-solid)'}}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Informasi Resep</h2>
              <div className="space-y-4">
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
                <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Masukkan deskripsi resep"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Instruksi</label>
                <Textarea
                  value={formData.instructions}
                  onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                  placeholder="Masukkan langkah-langkah pembuatan"
                  rows={4}
                />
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
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={0} formType="new" />
            </div>
          </div>
        )
      case 1:
        return (
           <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-2/3 rounded-lg border p-6">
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
              />

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Pengaturan Yield & Opsi</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Hasil (Yield)</label>
                      <Input
                        type="number"
                        value={formData.yield}
                        onChange={(e) => setFormData(prev => ({ ...prev, yield: e.target.value }))}
                        placeholder="Masukkan jumlah hasil"
                        step="0.01"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Satuan Hasil</label>
                      <Select value={formData.yieldUnitId} onValueChange={(value) => setFormData(prev => ({ ...prev, yieldUnitId: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih satuan" />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map((unit) => (
                            <SelectItem key={unit.id} value={unit.id}>
                              <div className="flex items-center gap-2">
                                <span>{unit.name}</span>
                                <span className="text-gray-500">({unit.symbol})</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4">
                  {!hasVariants && (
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

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium text-gray-700">Resep Favorit</label>
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <button type="button" className="p-1">
                              <Info className="h-4 w-4 text-gray-400" />
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-900">Resep Favorit</h4>
                              <p className="text-sm text-gray-600">
                                Tandai resep ini sebagai favorit untuk akses cepat dan prioritas tinggi.
                              </p>
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                      </div>
                      <Switch
                        checked={formData.isFavorite}
                        onCheckedChange={(checked: boolean) => setFormData(prev => ({ ...prev, isFavorite: checked }))}
                      />
                    </div>

                    {!formData.canBeUsedAsIngredient && (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <label className="text-sm font-medium text-gray-700">Produk ini memiliki varian</label>
                          <HoverCard>
                            <HoverCardTrigger asChild>
                              <button type="button" className="p-1">
                                <Info className="h-4 w-4 text-gray-400" />
                              </button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-80">
                              <div className="space-y-2">
                                <h4 className="text-sm font-semibold text-gray-900">Produk Varian</h4>
                                <p className="text-sm text-gray-600">
                                  Aktifkan untuk membuat varian produk dengan opsi berbeda seperti ukuran, rasa, atau jenis lainnya.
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
                          <div className="flex items-center justify-between gap-2">
                            <Input
                              placeholder="Tipe varian (contoh: Ukuran, Rasa, Warna, dll)"
                              value={newVariantType}
                              onChange={(e) => setNewVariantType(e.target.value)}
                              className="flex-1"
                            />
                            <Input
                              placeholder="Nilai (contoh: Small, Medium, Large)"
                              value={newVariantOptions}
                              onChange={(e) => setNewVariantOptions(e.target.value)}
                              className="flex-1"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleCreateVariant()}
                              className="whitespace-nowrap"
                            >
                              <Plus className="h-4 w-4" /> Tambah Varian
                            </Button>
                          </div>
                          <p className="text-xs text-gray-500">
                            Masukkan tipe varian yang Anda inginkan (bebas), lalu pisahkan nilai dengan koma (contoh: Small, Medium, Large)
                          </p>
                        </div>

                        {/* Display existing variants */}
                        {variants.length > 0 && (
                          <div className="space-y-3">
                            {variants.map((variant) => (
                              <div key={variant.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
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
              <RecipeFormTips step={1} formType="new" />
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
              <SimpleMarginSetter
                totalCOGS={totalCOGS}
                cogsPerServing={cogsPerServing}
                onPriceChange={(priceData) => {
                  setSellingPrice(priceData.sellingPrice)
                }}
              />
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <RecipeFormTips step={2} formType="edit" className='sticky top-0 z-10' />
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
                  sellingPrice: sellingPrice || undefined,
                  marginType: formData.marginType || undefined,
                  taxRate: formData.taxRate ? parseFloat(formData.taxRate) : undefined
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

  // Skeleton component for loading state
  const FormSkeleton = () => (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-center gap-4">
        <div className="h-9 w-20 bg-gray-200 rounded-md"></div>
        <div className="space-y-2">
          <div className="h-8 w-48 bg-gray-200 rounded-md"></div>
          <div className="h-5 w-64 bg-gray-200 rounded-md"></div>
        </div>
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
            <h1 className="text-2xl font-bold text-gray-900">Tambah Resep Baru</h1>
            <p className="text-gray-600">Buat resep baru dengan perhitungan COGS otomatis</p>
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
            completeLabel="Simpan Resep"
            isCompleteDisabled={loading}
          >
            {renderStepContent()}
          </StepWizard>
        </form>
        </div>
      )}
    </DashboardLayout>
  )
}
