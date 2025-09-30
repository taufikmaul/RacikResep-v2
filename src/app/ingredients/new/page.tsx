'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Info, Loader2, ArrowLeft, Package } from 'lucide-react'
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

export default function NewIngredientPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const formRef = useRef<HTMLFormElement>(null)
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
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')
  const [usageLoading, setUsageLoading] = useState(false)
  const [usageCount, setUsageCount] = useState<number>(0)
  const [usageRecipes, setUsageRecipes] = useState<Array<{ id: string; name: string; imageUrl?: string | null }>>([])

  useEffect(() => {
    if (session) {
      Promise.all([
        fetchCategories(),
        fetchUnits(),
        fetchSuppliers()
      ]).finally(() => {
        setInitialLoading(false)
      })
    }
  }, [session])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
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

      const response = await fetch('/api/ingredients', {
        method: 'POST',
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

      toast.success('Bahan baku berhasil dibuat')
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
        <div className="space-y-2">
          <div className="h-8 w-64 bg-gray-200 rounded-md"></div>
          <div className="h-5 w-48 bg-gray-200 rounded-md"></div>
        </div>
      </div>

      {/* Form skeleton */}
      <div className="space-y-6 flex flex-col md:flex-row gap-4">
        <div className="w-full md:w-2/3 rounded-lg border p-6 bg-white">
          <div className="h-6 w-32 bg-gray-200 rounded mb-4"></div>
          
          {/* Basic info fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded-md"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 w-16 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded-md"></div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2 mb-6">
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded-md"></div>
          </div>

          {/* Category and Supplier */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded-md"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded-md"></div>
            </div>
          </div>

          {/* Price and quantity */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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

          {/* Units */}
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
          <div className="h-10 w-full bg-gray-200 rounded-md"></div>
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
              <h1 className="text-2xl font-bold text-gray-900">Tambah Bahan Baku Baru</h1>
              <p className="text-gray-600">Tambah bahan baku baru ke inventori Anda</p>
            </div>
          </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-2/3 rounded-lg border p-6" style={{ backgroundColor: 'var(--color-panel-solid)'}}>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Deskripsi singkat bahan"
                  rows={6}
                />
              </div>
            </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <IngredientFormTips section="basic" formType="new" className="md:sticky md:top-6" />
            </div>
          </div>

          <div className="space-y-6 flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-2/3 rounded-lg border p-6" style={{ backgroundColor: 'var(--color-panel-solid)'}}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Harga dan Unit</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Harga Beli *</label>
                  <Input
                    currency
                    type="number"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                    min="0"
                    step="1"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Jumlah Pembelian *</label>
                  <Input
                    type="number"
                    value={formData.purchaseQuantity}
                    onChange={(e) => setFormData(prev => ({ ...prev, purchaseQuantity: parseFloat(e.target.value) || 1 }))}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="col-span-2">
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
              </div>
            </div>
            <div className="space-y-6 w-full md:w-1/3">
              <IngredientFormTips section="pricing" formType="new" className="md:sticky md:top-6" />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <div className="flex space-between lg:flex-row flex-col justify-between sticky bottom-0 p-5 border-t border-gray-200" style={{ background: 'var(--color-panel-solid)' }}>
          <div className="mt-4 lg:m-0 p-4 bg-blue-50 rounded-lg w-full lg:w-auto">
            <div className="text-sm flex items-center gap-2">
              <span className="text-blue-700 flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Biaya per Unit Penggunaan:</span>
              <span className="ml-2 font-semibold text-blue-900">Rp {pricePerUnit.toLocaleString('id-ID')} / {getUnitSymbol(formData.usageUnitId, units)}</span>
            </div>
          </div>
          <div className="flex justify-end items-center gap-3 w-full lg:w-auto">
            <Button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan Bahan Baku'
              )}
            </Button>
          </div>
          </div>
        </form>
        </div>
      )}
    </DashboardLayout>
  )
}
