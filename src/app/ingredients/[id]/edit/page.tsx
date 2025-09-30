'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button, SaveButton } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Info, Loader2, ArrowLeft, Package, DollarSign, TrendingUp, TrendingDown, ArrowUp, ArrowDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { getUnitSymbol } from '@/lib/units'
import { Textarea } from '@/components/ui/textarea'
import { IngredientFormTips } from '@/components/ingredients/ingredient-form-tips'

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

interface Supplier {
  id: string
  name: string
  contactName?: string
  email?: string
  phone?: string
  address?: string
  notes?: string
}

interface Ingredient {
  id: string
  sku?: string
  name: string
  description?: string
  purchasePrice: number
  packageSize: number
  costPerUnit: number
  categoryId?: string
  purchaseUnitId: string
  usageUnitId: string
  conversionFactor: number
  usageCount?: number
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

interface AffectedRecipe {
  id: string
  name: string
  sku?: string
  cogsPerServing: number
  yield: number
  yieldUnit?: {
    id: string
    name: string
    symbol: string
  }
}

export default function EditIngredientPage() {
  const router = useRouter()
  const params = useParams()
  const { data: session } = useSession()
  const formRef = useRef<HTMLFormElement>(null)
  const [ingredient, setIngredient] = useState<Ingredient | null>(null)
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    categoryId: '',
    purchasePrice: 0,
    purchaseQuantity: 1,
    purchaseUnitId: '',
    usageUnitId: '',
    conversionFactor: 1,
    supplierId: ''
  })
  const [categories, setCategories] = useState<Category[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [usageLoading, setUsageLoading] = useState(false)
  const [usageCount, setUsageCount] = useState<number>(0)
  const [usageRecipes, setUsageRecipes] = useState<Array<{ id: string; name: string; imageUrl?: string | null }>>([])
  const [affectedRecipes, setAffectedRecipes] = useState<AffectedRecipe[]>([])
  const [loadingRecipes, setLoadingRecipes] = useState(false)
  const [priceChangeData, setPriceChangeData] = useState({
    newPrice: 0,
    newPackageSize: 1
  })
  const [showPriceChange, setShowPriceChange] = useState(false)

  useEffect(() => {
    if (session && params.id) {
      fetchIngredient()
      fetchCategories()
      fetchUnits()
      fetchSuppliers()
    }
  }, [session, params.id])

  useEffect(() => {
    if (ingredient) {
      setPriceChangeData({
        newPrice: ingredient.purchasePrice,
        newPackageSize: ingredient.packageSize
      })
      fetchAffectedRecipes()
    }
  }, [ingredient])


  const fetchIngredient = async () => {
    try {
      const response = await fetch(`/api/ingredients/${params.id}`)
      if (response.ok) {
        const result = await response.json()
        setIngredient(result)
        
        setFormData({
          sku: result.sku || '',
          name: result.name,
          description: result.description || '',
          categoryId: result.categoryId || '',
          purchasePrice: result.purchasePrice,
          purchaseQuantity: result.packageSize,
          purchaseUnitId: result.purchaseUnitId,
          usageUnitId: result.usageUnitId,
          conversionFactor: result.conversionFactor,
          supplierId: result.supplierId || ''
        })
        
        setUsageCount(result.usageCount || 0)
      } else {
        toast.error('Bahan baku tidak ditemukan')
        router.push('/ingredients')
      }
    } catch (error) {
      console.error('Error fetching ingredient:', error)
      toast.error('Gagal memuat bahan baku')
      router.push('/ingredients')
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories?type=ingredient')
      if (response.ok) {
        const result = await response.json()
        setCategories(result || [])
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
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

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (response.ok) {
        const data = await response.json()
        setSuppliers(data.data || [])
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    }
  }

  const fetchAffectedRecipes = async () => {
    if (!ingredient?.id) return
    
    setLoadingRecipes(true)
    try {
      const response = await fetch(`/api/ingredients/${ingredient.id}/affected-recipes`)
      if (response.ok) {
        const data = await response.json()
        setAffectedRecipes(data.recipes || [])
      }
    } catch (error) {
      console.error('Error fetching affected recipes:', error)
    } finally {
      setLoadingRecipes(false)
    }
  }


  const handlePriceChange = async () => {
    if (!ingredient?.id) return

    setLoading(true)
    try {
      const response = await fetch(`/api/ingredients/${ingredient.id}/price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPrice: priceChangeData.newPrice,
          newPackageSize: priceChangeData.newPackageSize
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update price')
      }

      const result = await response.json()
      toast.success('Harga berhasil diperbarui!')
      
      if (result.priceChange.changeType !== 'no_change') {
        const changeIcon = result.priceChange.changeType === 'increase' ? '📈' : '📉'
        const changeText = result.priceChange.changeType === 'increase' ? 'Naik' : 'Turun'
        toast.success(`${changeIcon} Harga ${changeText} ${result.priceChange.percentageChange.toFixed(2)}%`)
      }

      // Refresh ingredient data
      await fetchIngredient()
      await fetchAffectedRecipes()
      setShowPriceChange(false)
    } catch (error) {
      console.error('Error updating price:', error)
      toast.error(error instanceof Error ? error.message : 'Gagal memperbarui harga')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Check if price has changed
      const priceChanged = ingredient && (
        formData.purchasePrice !== ingredient.purchasePrice ||
        formData.purchaseQuantity !== ingredient.packageSize
      )

      // If price changed, use the price update API first
      if (priceChanged) {
        try {
          const priceResponse = await fetch(`/api/ingredients/${params.id}/price`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              newPrice: formData.purchasePrice,
              newPackageSize: formData.purchaseQuantity
            }),
          })

          if (!priceResponse.ok) {
            const error = await priceResponse.json()
            throw new Error(error.error || 'Failed to update price')
          }

          const priceResult = await priceResponse.json()
          toast.success('Harga berhasil diperbarui!')
          
          if (priceResult.priceChange.changeType !== 'no_change') {
            const changeIcon = priceResult.priceChange.changeType === 'increase' ? '📈' : '📉'
            const changeText = priceResult.priceChange.changeType === 'increase' ? 'Naik' : 'Turun'
            toast.success(`${changeIcon} Harga ${changeText} ${priceResult.priceChange.percentageChange.toFixed(2)}%`)
          }

          // Refresh ingredient data after price update
          await fetchIngredient()
          await fetchAffectedRecipes()
        } catch (priceError) {
          console.error('Error updating price:', priceError)
          toast.error(priceError instanceof Error ? priceError.message : 'Gagal memperbarui harga')
          // Continue with regular update even if price update fails
        }
      }

      // Update other ingredient data
      const ingredientData = {
        sku: formData.sku || undefined,
        name: formData.name,
        description: formData.description,
        categoryId: formData.categoryId,
        purchasePrice: formData.purchasePrice,
        packageSize: formData.purchaseQuantity,
        purchaseUnitId: formData.purchaseUnitId,
        usageUnitId: formData.usageUnitId,
        conversionFactor: formData.conversionFactor,
        supplierId: formData.supplierId || undefined
      }

      const response = await fetch(`/api/ingredients/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(ingredientData),
      })

      if (!response.ok) {
        let serverMessage = 'Failed to save ingredient'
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

      if (!priceChanged) {
        toast.success('Bahan baku berhasil diperbarui')
      } else {
        toast.success('Bahan baku dan harga berhasil diperbarui')
      }
      
      router.push('/ingredients')
    } catch (error) {
      console.error('Error saving ingredient:', error)
      setError(error instanceof Error ? error.message : 'Gagal menyimpan bahan baku')
    } finally {
      setLoading(false)
    }
  }

  const pricePerUnit = formData.purchasePrice / (formData.purchaseQuantity * formData.conversionFactor)

  // Skeleton component for loading state
  const FormSkeleton = () => (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-center gap-4">
        <div className="h-9 w-20 bg-gray-200 rounded-md"></div>
        <div className="h-8 w-48 bg-gray-200 rounded-md"></div>
      </div>

      {/* Form skeleton */}
      <div className="bg-white rounded-lg border p-4 space-y-6">
        {/* SKU and Name row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="h-4 w-16 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <div className="h-4 w-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded-md"></div>
        </div>

        {/* Category and Supplier row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
        </div>

        {/* Price and quantity row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="h-4 w-24 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
        </div>

        {/* Units row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="h-4 w-28 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-24 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded-md"></div>
          </div>
        </div>

        {/* Save button skeleton */}
        <div className="flex justify-end">
          <div className="h-10 w-40 bg-gray-200 rounded-md"></div>
        </div>
      </div>

      {/* Usage info skeleton */}
      <div className="bg-white rounded-lg border p-4 space-y-4">
        <div className="h-6 w-32 bg-gray-200 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-16 bg-gray-200 rounded-lg"></div>
          <div className="h-16 bg-gray-200 rounded-lg"></div>
          <div className="h-16 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    </div>
  )

  return (
    <DashboardLayout>
      {!ingredient ? (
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
            <h1 className="text-2xl font-bold">Edit Bahan Baku: {ingredient.name}</h1>
          </div>

          <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-row gap-4">
              <div className="space-y-6 flex flex-col gap-4 w-3/4">
                <div className="bg-white rounded-lg border p-4 space-y-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Informasi Dasar</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Nama Bahan *</label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Masukkan nama bahan"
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

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Supplier</label>
                      <Select value={formData.supplierId} onValueChange={(value) => setFormData(prev => ({ ...prev, supplierId: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih supplier" />
                        </SelectTrigger>
                        <SelectContent>
                          {suppliers.map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Deskripsi singkat bahan"
                      rows={4}
                    />
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Harga dan Unit</h2>

                  <div className="space-y-2 mb-4">
                    <label className="text-sm font-medium text-gray-700">Harga Beli *</label>
                    <Input
                      currency
                      type="number"
                      value={formData.purchasePrice}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))
                        setPriceChangeData(prev => ({ ...prev, newPrice: parseFloat(e.target.value) || 0 }))
                      }}
                      placeholder="0"
                      min="0"
                      step="1"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Jumlah Pembelian *</label>
                      <Input
                        type="number"
                        value={formData.purchaseQuantity}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, purchaseQuantity: parseFloat(e.target.value) || 1 }))
                          setPriceChangeData(prev => ({ ...prev, newPackageSize: parseFloat(e.target.value) || 1 }))
                        }}
                        placeholder="1"
                        min="0.1"
                        step="0.1"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Unit Pembelian *</label>
                      <Select value={formData.purchaseUnitId} onValueChange={(value) => setFormData(prev => ({ ...prev, purchaseUnitId: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih unit pembelian" />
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
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Faktor Konversi *</label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={formData.conversionFactor}
                          onChange={(e) => setFormData(prev => ({ ...prev, conversionFactor: parseFloat(e.target.value) || 1 }))}
                          placeholder="1"
                          min="0.01"
                          step="0.01"
                          required
                        />
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <button type="button" className="p-1">
                              <Info className="h-4 w-4 text-gray-400" />
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-900">Faktor Konversi</h4>
                              <p className="text-sm text-gray-600">
                                Berapa banyak unit penggunaan yang setara dengan 1 unit pembelian. 
                                Contoh: 1 kg = 1000 gram, maka faktor konversi = 1000.
                              </p>
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Unit Penggunaan *</label>
                      <Select value={formData.usageUnitId} onValueChange={(value) => setFormData(prev => ({ ...prev, usageUnitId: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih unit penggunaan" />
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

                  

                  {/* Price Change Preview - Integrated with Harga dan Unit Card */}
                  {priceChangeData.newPrice !== ingredient?.purchasePrice && (
                    <div className="mt-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <h3 className="text-md font-semibold text-orange-700 mb-3 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Preview Perubahan Harga
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="text-center p-3 rounded-lg border bg-white">
                          <div className="text-sm text-gray-600 mb-1">Perubahan Harga</div>
                          <div className={`text-lg font-bold ${priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? 'text-red-600' : 'text-green-600'}`}>
                            {priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? '+' : ''}Rp {Math.abs(priceChangeData.newPrice - (ingredient?.purchasePrice || 0)).toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div className="text-center p-3 rounded-lg border bg-white">
                          <div className="text-sm text-gray-600 mb-1">Persentase</div>
                          <div className={`text-lg font-bold ${priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? 'text-red-600' : 'text-green-600'}`}>
                            {priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? '+' : ''}{((priceChangeData.newPrice - (ingredient?.purchasePrice || 0)) / (ingredient?.purchasePrice || 1) * 100).toFixed(2)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-6 w-1/4">
                <div className="space-y-4 md:sticky md:top-6">
                  <IngredientFormTips section="basic" formType="edit" />
                  <IngredientFormTips section="pricing" formType="edit" />
                </div>
                {usageCount && (
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-amber-800 mb-2">
                      Dampak pada Perhitungan COGS
                    </h3>
                    <p className="text-sm text-amber-700 leading-relaxed mb-4">
                      Perubahan harga bahan baku ini akan mempengaruhi perhitungan COGS (Cost of Goods Sold) 
                      pada semua resep yang menggunakan bahan baku ini. Pastikan untuk memeriksa dan 
                      memperbarui harga jual resep jika diperlukan setelah perubahan ini.
                    </p>

                    {/* Affected Recipes List */}
                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-amber-800 mb-2">
                        Resep yang Terpengaruh ({affectedRecipes.length})
                      </h4>
                      {loadingRecipes ? (
                        <div className="flex items-center space-x-2 text-amber-600">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">Memuat resep...</span>
                        </div>
                      ) : affectedRecipes.length > 0 ? (
                        <div className="space-y-1">
                          {affectedRecipes.map((recipe) => (
                            <div key={recipe.id} className="flex items-center justify-between p-2 bg-amber-100 rounded-lg">
                              <div className="flex-1">
                                <div className="text-sm font-medium text-amber-800">{recipe.name}</div>
                                {recipe.sku && (
                                  <div className="text-xs text-amber-600">SKU: {recipe.sku}</div>
                                )}
                              </div>
                              <div className="text-xs text-amber-700 font-medium">
                              COGS: Rp {recipe.cogsPerServing.toLocaleString('id-ID')}/{recipe.yield} {recipe.yieldUnit?.symbol || 'porsi'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-amber-600 italic">
                          Tidak ada resep yang menggunakan bahan baku ini.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

        

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <div className="flex space-between lg:flex-row flex-col justify-between sticky bottom-0 p-4 lg:px-0 py-4" style={{ backgroundColor: "var(--color-background)" }}>
            <div className="mt-4 lg:m-0 p-4 bg-blue-50 rounded-lg w-full lg:w-auto flex flex-row gap-2">
              <div className="text-sm flex items-center gap-2">
                <span className="text-blue-700 flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Biaya per Unit Penggunaan:</span>
                <span className="ml-2 font-semibold text-blue-900">Rp {pricePerUnit.toLocaleString('id-ID')} / {getUnitSymbol(formData.usageUnitId, units)}</span>
              </div>
              <div className="text-sm ml-2">
                {priceChangeData.newPrice !== ingredient?.purchasePrice && (
                  <div className={`font-bold flex items-center gap-1 ${priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? 'text-red-600' : 'text-green-600'}`}>
                    {priceChangeData.newPrice > (ingredient?.purchasePrice || 0) ? (<><ArrowUp className="h-4 w-5"/> +</>) : (<><ArrowDown className="h-4 w-5"/></>)}{((priceChangeData.newPrice - (ingredient?.purchasePrice || 0)) / (ingredient?.purchasePrice || 1) * 100).toFixed(2)}%
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end items-center gap-3 w-full lg:w-auto">
              <SaveButton
                type="submit"
                saving={loading}
                className="flex items-center gap-2"
              >
                Simpan Perubahan
              </SaveButton>
            </div>
          </div>
        </form>
        </div>
      )}
    </DashboardLayout>
  )
}
