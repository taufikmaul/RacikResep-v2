'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Loader2, DollarSign, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import { PriceHistoryDisplay } from './price-history-display'

interface Ingredient {
  id: string
  name: string
  purchasePrice: number
  packageSize: number
  costPerUnit: number
  purchaseUnit: {
    id: string
    name: string
    symbol: string
  }
}

interface PriceUpdateDialogProps {
  ingredient: Ingredient
  isOpen: boolean
  onClose: () => void
  onUpdate: () => void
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
  totalCOGS: number
}

export function PriceUpdateDialog({ ingredient, isOpen, onClose, onUpdate }: PriceUpdateDialogProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [formData, setFormData] = useState({
    newPrice: ingredient.purchasePrice,
    newPackageSize: ingredient.packageSize
  })
  const [loading, setLoading] = useState(false)
  const [affectedRecipes, setAffectedRecipes] = useState<AffectedRecipe[]>([])
  const [loadingRecipes, setLoadingRecipes] = useState(false)

  // Fetch affected recipes when dialog opens
  useEffect(() => {
    if (isOpen) {
      fetchAffectedRecipes()
    }
  }, [isOpen, ingredient.id])

  const fetchAffectedRecipes = async () => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`/api/ingredients/${ingredient.id}/price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPrice: formData.newPrice,
          newPackageSize: formData.newPackageSize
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
      
      onUpdate()
      onClose()
    } catch (error) {
      console.error('Error updating price:', error)
      toast.error(error instanceof Error ? error.message : 'Gagal memperbarui harga')
    } finally {
      setLoading(false)
    }
  }

  const priceChange = formData.newPrice - ingredient.purchasePrice
  const percentageChange = ingredient.purchasePrice > 0 ? (priceChange / ingredient.purchasePrice) * 100 : 0
  const changeType = priceChange > 0 ? 'increase' : priceChange < 0 ? 'decrease' : 'no_change'

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Update Harga Bahan" 
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} className="flex-1 h-12" disabled={loading}>
            Batal
          </Button>
          <Button type="button" onClick={() => formRef.current?.requestSubmit()} disabled={loading} className="flex-1 h-12 bg-green-600 hover:bg-green-700">
            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Update Harga'}
          </Button>
        </>
      }
    >
      <div className="p-6 bg-gradient-to-br from-green-50 via-white to-emerald-50">
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {/* Current Price Display */}
          <div  style={{ 
        background: "var(--color-panel-solid)"
      }} className="rounded-xl p-6 shadow-sm border border-green-100">
            <h3 className="text-lg font-semibold text-green-700 mb-4">Harga Saat Ini</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Harga Beli</div>
                <div className="text-2xl font-bold text-gray-900">
                  Rp {ingredient.purchasePrice.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Jumlah Beli</div>
                <div className="text-2xl font-bold text-gray-900">
                  {ingredient.packageSize} {ingredient.purchaseUnit.symbol}
                </div>
              </div>
            </div>
          </div>

          {/* New Price Input */}
          <div  style={{ 
        background: "var(--color-panel-solid)"
      }} className="rounded-xl p-6 shadow-sm border border-blue-100">
            <h3 className="text-lg font-semibold text-blue-700 mb-4">Harga Baru</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Harga Beli Baru</label>
                <Input
                  currency
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.newPrice}
                  onChange={(e) => setFormData(prev => ({ ...prev, newPrice: parseFloat(e.target.value) || 0 }))}
                  className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Jumlah Beli Baru</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.newPackageSize}
                  onChange={(e) => setFormData(prev => ({ ...prev, newPackageSize: parseFloat(e.target.value) || 1 }))}
                  className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Price Change Preview */}
          {priceChange !== 0 && (
            <div  style={{ 
        background: "var(--color-panel-solid)"
      }} className="rounded-xl p-6 shadow-sm border border-orange-100">
              <h3 className="text-lg font-semibold text-orange-700 mb-4">Preview Perubahan</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="text-center p-4 rounded-lg border">
                  <div className="text-sm text-gray-600 mb-1">Perubahan Harga</div>
                  <div className={`text-xl font-bold ${changeType === 'increase' ? 'text-red-600' : 'text-green-600'}`}>
                    {changeType === 'increase' ? '+' : ''}Rp {Math.abs(priceChange).toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="text-center p-4 rounded-lg border">
                  <div className="text-sm text-gray-600 mb-1">Persentase</div>
                  <div className={`text-xl font-bold ${changeType === 'increase' ? 'text-red-600' : 'text-green-600'}`}>
                    <span className={changeType === 'increase' ? 'text-red-600' : 'text-green-600'}>
                      {changeType === 'increase' ? '+' : ''}{Math.abs(percentageChange).toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* COGS Impact Warning */}
          <div style={{ 
            background: "var(--color-panel-solid)"
          }} className="rounded-xl p-6 shadow-sm border border-amber-200 bg-amber-50">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <span className="text-amber-600 text-lg">⚠️</span>
                </div>
              </div>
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
                    <div className="max-h-32 overflow-y-auto space-y-1">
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

                <div className="p-3 bg-amber-100 rounded-lg">
                  <p className="text-xs text-amber-800 font-medium">
                    💡 <strong>Tips:</strong> Gunakan fitur &quot;Update Harga&quot; di halaman resep untuk 
                    memperbarui harga jual secara otomatis berdasarkan perubahan COGS.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Price History */}
          <div  style={{ 
        background: "var(--color-panel-solid)"
      }} className="rounded-xl p-6 shadow-sm border border-purple-100">
            <PriceHistoryDisplay ingredientId={ingredient.id} currentPrice={ingredient.purchasePrice} />
          </div>


        </form>
      </div>
    </Modal>
  )
}
