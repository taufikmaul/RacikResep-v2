'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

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

interface Recipe {
  id: string
  sku?: string
  name: string
  description?: string
  yield: number
  yieldUnitId?: string
  canBeUsedAsIngredient: boolean
  isFavorite?: boolean
  isVariant?: boolean
  categoryId?: string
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
}

interface QuickEditDialogProps {
  isOpen: boolean
  onClose: () => void
  recipe: Recipe | null
  onSave: (data: {
    sku?: string
    name: string
    description?: string
    yield: number
    yieldUnitId?: string
    canBeUsedAsIngredient: boolean
    isFavorite: boolean
    categoryId?: string
  }) => Promise<void>
}

export function QuickEditDialog({ isOpen, onClose, recipe, onSave }: QuickEditDialogProps) {
  const formId = 'quick-edit-form'
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    yield: '1',
    yieldUnitId: '',
    canBeUsedAsIngredient: false,
    isVariant: false,
    isFavorite: false,
    categoryId: ''
  })
  const [categories, setCategories] = useState<Category[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      fetchCategories()
      fetchUnits()
      
      if (recipe) {
        setFormData({
          sku: recipe.sku || '',
          name: recipe.name,
          description: recipe.description || '',
          yield: recipe.yield.toString(),
          yieldUnitId: recipe.yieldUnitId || '',
          canBeUsedAsIngredient: Boolean(recipe.canBeUsedAsIngredient),
          isVariant: Boolean(recipe.isVariant),
          isFavorite: Boolean(recipe.isFavorite),
          categoryId: recipe.categoryId || ''
        })
      }
    }
  }, [isOpen, recipe])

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (loading) return

    const parsedYield = parseFloat(formData.yield)
    if (!Number.isFinite(parsedYield) || parsedYield <= 0) {
      toast.error('Yield harus lebih dari 0')
      return
    }

    setLoading(true)

    try {
      await onSave({
        sku: formData.sku || undefined,
        name: formData.name,
        description: formData.description,
        yield: parsedYield,
        yieldUnitId: formData.yieldUnitId || undefined,
        canBeUsedAsIngredient: formData.canBeUsedAsIngredient,
        isFavorite: formData.isFavorite,
        categoryId: formData.categoryId || undefined
      })
      
      onClose()
      toast.success('Resep berhasil diperbarui')
    } catch (error) {
      console.error('Error saving recipe:', error)
      toast.error('Gagal memperbarui resep')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Quick Edit Resep" 
      size="md"
      footer={
        <>
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose} 
            className="flex-1 h-12 border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 rounded-lg font-medium" 
            disabled={loading}
          >
            Batal
          </Button>
          <Button 
            type="submit"
            form={formId}
            disabled={loading} 
            className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                Simpan
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="p-6 bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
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
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Hasil (Yield) *</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  value={formData.yield}
                  onChange={(e) => setFormData(prev => ({ ...prev, yield: e.target.value }))}
                  placeholder="1"
                  min="0.1"
                  step="0.1"
                  required
                />
                <Select value={formData.yieldUnitId} onValueChange={(value) => setFormData(prev => ({ ...prev, yieldUnitId: value }))}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.symbol}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Deskripsi</label>
            <Input
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Deskripsi singkat resep"
            />
          </div>
        </form>
      </div>
    </Modal>
  )
}
