'use client'

import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Calculator, 
  TrendingUp, 
  History, 
  Save,
  Settings,
  DollarSign,
  Percent,
  Target,
  Clock,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react'
import { EnhancedPriceCalculator } from './enhanced-price-calculator'
import { EnhancedPriceResult } from '@/lib/enhanced-price-manager'
import toast from 'react-hot-toast'

interface Recipe {
  id: string
  name: string
  sku?: string
  description?: string
  cogsPerServing: number
  basePrice: number
  sellingPrice: number
  profitMargin: number
  marginType: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface EnhancedPriceUpdateDialogProps {
  isOpen: boolean
  onClose: () => void
  recipe: Recipe
  onPriceUpdated: () => void
}

interface PriceCalculationHistory {
  id: string
  method: string
  inputValue: number
  valueType: string
  calculatedPrice: number
  netSales: number
  grossProfit: number
  isValid: boolean
  warnings: string | null
  createdAt: string
}

export function EnhancedPriceUpdateDialog({
  isOpen,
  onClose,
  recipe,
  onPriceUpdated
}: EnhancedPriceUpdateDialogProps) {
  const [activeTab, setActiveTab] = useState('calculator')
  const [calculationResult, setCalculationResult] = useState<EnhancedPriceResult | null>(null)
  const [calculationHistory, setCalculationHistory] = useState<PriceCalculationHistory[]>([])
  const [saving, setSaving] = useState(false)
  const [reviewRoundingEnabled, setReviewRoundingEnabled] = useState<boolean>(false)
  const [reviewRoundingStep, setReviewRoundingStep] = useState<'500-up' | '500-down' | '1000-up' | '1000-down'>('1000-up')
  const [roundedResult, setRoundedResult] = useState<EnhancedPriceResult | null>(null)

  useEffect(() => {
    if (isOpen && recipe.id) {
      fetchCalculationHistory()
    }
  }, [isOpen, recipe.id])

  // Recalculate rounding when rounding step changes and rounding is enabled
  useEffect(() => {
    if (reviewRoundingEnabled && calculationResult) {
      const roundedPrice = applyReviewRounding(calculationResult.sellingPrice)
      const taxRate = (calculationResult.taxAmount / calculationResult.customerPayment) * 100
      const commissionRate = (calculationResult.channelCommission / calculationResult.customerPayment) * 100
      
      // Recalculate all values with rounded price
      const netSales = roundedPrice * (1 - taxRate/100) * (1 - commissionRate/100)
      const grossProfit = netSales - calculationResult.hpp
      const profitPercentage = (grossProfit / netSales) * 100
      
      setRoundedResult({
        ...calculationResult,
        sellingPrice: roundedPrice,
        customerPayment: roundedPrice,
        taxAmount: roundedPrice * (taxRate/100),
        channelCommission: roundedPrice * (commissionRate/100),
        netSales,
        grossProfit,
        profitPercentage,
        hppPercentageOfNetSales: (calculationResult.hpp / netSales) * 100,
        grossProfitPercentageOfNetSales: profitPercentage
      })
    }
  }, [reviewRoundingStep, reviewRoundingEnabled, calculationResult])

  const fetchCalculationHistory = async () => {
    try {
      const response = await fetch(`/api/recipes/${recipe.id}/calculate-price`)
      if (response.ok) {
        const data = await response.json()
        setCalculationHistory(data.calculations || [])
      }
    } catch (error) {
      console.error('Error fetching calculation history:', error)
    }
  }

  const handlePriceCalculated = (result: EnhancedPriceResult) => {
    setCalculationResult(result)
    setRoundedResult(null) // Reset rounded result when new calculation comes in
    setReviewRoundingEnabled(false) // Reset rounding state
    // Auto-switch to review tab when calculation is complete
    setActiveTab('review')
  }

  const applyReviewRounding = (price: number): number => {
    const [stepStr, direction] = reviewRoundingStep.split('-')
    const step = parseInt(stepStr)
    
    if (direction === 'up') {
      // Round up to the next multiple
      return Math.ceil(price / step) * step
    } else {
      // Round down to the previous multiple
      return Math.floor(price / step) * step
    }
  }

  const handleReviewRoundingToggle = (enabled: boolean) => {
    setReviewRoundingEnabled(enabled)
    
    if (enabled && calculationResult) {
      const roundedPrice = applyReviewRounding(calculationResult.sellingPrice)
      const taxRate = (calculationResult.taxAmount / calculationResult.customerPayment) * 100
      const commissionRate = (calculationResult.channelCommission / calculationResult.customerPayment) * 100
      
      // Recalculate all values with rounded price
      const netSales = roundedPrice * (1 - taxRate/100) * (1 - commissionRate/100)
      const grossProfit = netSales - calculationResult.hpp
      const profitPercentage = (grossProfit / netSales) * 100
      
      setRoundedResult({
        ...calculationResult,
        sellingPrice: roundedPrice,
        customerPayment: roundedPrice,
        taxAmount: roundedPrice * (taxRate/100),
        channelCommission: roundedPrice * (commissionRate/100),
        netSales,
        grossProfit,
        profitPercentage,
        hppPercentageOfNetSales: (calculationResult.hpp / netSales) * 100,
        grossProfitPercentageOfNetSales: profitPercentage
      })
    } else {
      setRoundedResult(null)
    }
  }

  const handleSavePrice = async () => {
    if (!calculationResult) return

    // Use rounded result if rounding is enabled, otherwise use original result
    const resultToSave = reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult

    setSaving(true)
    try {
      const response = await fetch(`/api/recipes/${recipe.id}/price`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sellingPrice: resultToSave.sellingPrice,
          basePrice: resultToSave.netSales,
          profitMargin: resultToSave.profitPercentage,
          marginType: 'percentage',
          reason: `Enhanced calculation: ${resultToSave.strategy?.name || 'Custom'}${reviewRoundingEnabled ? ` (rounded to ${reviewRoundingStep})` : ''}`
        })
      })

      if (response.ok) {
        toast.success('Harga berhasil diperbarui')
        onPriceUpdated()
        onClose()
      } else {
        toast.error('Gagal memperbarui harga')
      }
    } catch (error) {
      console.error('Error saving price:', error)
      toast.error('Gagal memperbarui harga')
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getMethodDisplayName = (method: string) => {
    const methodNames: Record<string, string> = {
      'profit-from-net-sales': 'Keuntungan dari Penjualan Bersih',
      'profit-from-hpp': 'Keuntungan dari HPP',
      'hpp-constraint': 'Batasan HPP Maksimal',
      'net-sales-target': 'Target Penjualan Bersih',
      'manual-selling-price': 'Input Harga Jual Manual',
      'manual-customer-payment': 'Input Pembayaran Konsumen Manual',
      'profit-from-net-sales-amount': 'Keuntungan dari Jumlah Penjualan Bersih',
      'profit-from-net-sales-percentage': 'Keuntungan dari Persentase Penjualan Bersih',
      'profit-from-hpp-amount': 'Keuntungan dari Jumlah HPP',
      'profit-from-hpp-percentage': 'Keuntungan dari Persentase HPP',
      'hpp-constraint-amount': 'Batasan Jumlah HPP Maksimal',
      'hpp-constraint-percentage': 'Batasan Persentase HPP Maksimal',
      'net-sales-target-amount': 'Target Jumlah Penjualan Bersih',
      'net-sales-target-percentage': 'Target Persentase Penjualan Bersih'
    }
    return methodNames[method] || method
  }

  const getProfitabilityColor = (profitability: string) => {
    switch (profitability) {
      case 'excellent': return 'text-green-600 bg-green-50'
      case 'good': return 'text-blue-600 bg-blue-50'
      case 'acceptable': return 'text-yellow-600 bg-yellow-50'
      case 'poor': return 'text-orange-600 bg-orange-50'
      case 'loss': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const getProfitabilityLabel = (profitability: string) => {
    switch (profitability) {
      case 'excellent': return 'Sangat Baik'
      case 'good': return 'Baik'
      case 'acceptable': return 'Dapat Diterima'
      case 'poor': return 'Kurang Baik'
      case 'loss': return 'Rugi'
      default: return profitability
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      size="2xl"
    >
      <div className="p-0">
        {/* Enhanced Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <Calculator className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Kalkulator Harga Lanjutan</h2>
                <p className="text-blue-100">Optimalkan strategi penetapan harga untuk profitabilitas maksimal</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-blue-100">Resep</div>
              <div className="text-lg font-semibold">{recipe.name}</div>
              {recipe.sku && (
                <div className="text-sm text-blue-200">SKU: {recipe.sku}</div>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Recipe Info */}
        <div className="bg-white border-b border-gray-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Target className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Kategori</div>
                <div className="font-semibold text-gray-900">{recipe.category?.name || 'Belum Dikategorikan'}</div>
                <div className="text-xs text-gray-500">Klasifikasi produk</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Harga Jual Saat Ini</div>
                <div className="font-semibold text-gray-900">{formatCurrency(recipe.sellingPrice)}</div>
                <div className="text-xs text-gray-500">Harga yang sedang berlaku</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Percent className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Margin Keuntungan</div>
                <div className="font-semibold text-gray-900">{recipe.profitMargin.toFixed(1)}%</div>
                <div className="text-xs text-gray-500">Persentase keuntungan</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">HPP per Unit</div>
                <div className="font-semibold text-gray-900">{formatCurrency(recipe.cogsPerServing)}</div>
                <div className="text-xs text-gray-500">Harga Pokok Penjualan</div>
              </div>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="bg-gray-50 px-6 py-4">
            <TabsList className="grid w-full grid-cols-3 bg-white shadow-sm">
              <TabsTrigger 
                value="calculator" 
                className="flex items-center gap-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-all duration-200"
              >
                <Calculator className="h-5 w-5" />
                <span className="font-medium">Kalkulator</span>
              </TabsTrigger>
              <TabsTrigger 
                value="review" 
                className="flex items-center gap-3 data-[state=active]:bg-green-600 data-[state=active]:text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed" 
                disabled={!calculationResult}
              >
                <TrendingUp className="h-5 w-5" />
                <span className="font-medium">Tinjauan</span>
                {calculationResult && (
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                )}
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className="flex items-center gap-3 data-[state=active]:bg-purple-600 data-[state=active]:text-white transition-all duration-200"
              >
                <History className="h-5 w-5" />
                <span className="font-medium">Riwayat</span>
                {calculationHistory.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {calculationHistory.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="calculator" className="p-6">
            <EnhancedPriceCalculator
              recipe={recipe}
              onPriceCalculated={handlePriceCalculated}
            />
          </TabsContent>

          <TabsContent value="review" className="p-6">
            {calculationResult ? (
              <div className="space-y-6">
                {/* Enhanced Profitability Status */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-green-100 rounded-xl">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-green-900">
                          {reviewRoundingEnabled && roundedResult ? 'Hasil Harga yang Dibulatkan' : 'Hasil Perhitungan'}
                        </h4>
                        <p className="text-sm text-green-700">Strategi penetapan harga yang dioptimalkan siap untuk ditinjau</p>
                      </div>
                    </div>
                    <Badge 
                      className={`${getProfitabilityColor((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).profitability)} px-3 py-1 text-sm font-semibold`}
                    >
                      {getProfitabilityLabel((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).profitability)}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="text-sm text-green-700 font-medium">Harga Jual yang Direkomendasikan</div>
                      <div className="text-3xl font-bold text-green-900">
                        {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).sellingPrice)}
                      </div>
                      <div className="text-sm text-green-600">
                        Margin keuntungan {(reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).profitPercentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-green-500">
                        Harga optimal berdasarkan analisis profitabilitas
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-white/50 rounded-lg">
                        <span className="text-sm text-green-700">Pembayaran Konsumen</span>
                        <span className="font-semibold text-green-900">
                          {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).customerPayment)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-white/50 rounded-lg">
                        <span className="text-sm text-green-700">Penjualan Bersih</span>
                        <span className="font-semibold text-green-900">
                          {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).netSales)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-white/50 rounded-lg">
                        <span className="text-sm text-green-700">Keuntungan Kotor</span>
                        <span className="font-semibold text-green-900">
                          {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).grossProfit)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {reviewRoundingEnabled && roundedResult && (
                    <div className="mt-4 p-3 bg-white/30 rounded-lg border border-green-300">
                      <div className="flex items-center gap-2 text-sm text-green-800">
                        <Info className="h-4 w-4" />
                        <span className="font-medium">Penyesuaian Harga:</span>
                        <span>Asli: {formatCurrency(calculationResult.sellingPrice)}</span>
                        <span className="text-green-600">→</span>
                        <span className="font-semibold">Dibulatkan: {formatCurrency(roundedResult.sellingPrice)}</span>
                        <span className="text-green-600">(Selisih: {formatCurrency(roundedResult.sellingPrice - calculationResult.sellingPrice)})</span>
                      </div>
                      <div className="text-xs text-green-700 mt-2">
                        <span className="font-medium">Metode Pembulatan:</span> {
                          reviewRoundingStep === '500-up' ? 'Bulatkan 500 ke atas' :
                          reviewRoundingStep === '500-down' ? 'Bulatkan 500 ke bawah' :
                          reviewRoundingStep === '1000-up' ? 'Bulatkan 1.000 ke atas' :
                          'Bulatkan 1.000 ke bawah'
                        }
                      </div>
                    </div>
                  )}
                </div>

                 {/* Price Rounding Controls */}
                 <Card className="border-2 border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-3 text-lg">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Settings className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <div className="text-gray-900">Pembulatan Harga (Tinjauan)</div>
                        <div className="text-sm font-normal text-gray-600">Sesuaikan harga yang dihitung untuk daya tarik pasar yang lebih baik</div>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-purple-200">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <Target className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <Label htmlFor="review-rounding-enabled" className="text-base font-medium">Terapkan Pembulatan Harga</Label>
                          <p className="text-sm text-gray-600">Bulatkan ke titik harga yang ramah pasar</p>
                        </div>
                      </div>
                      <Switch 
                        id="review-rounding-enabled"
                        checked={Boolean(reviewRoundingEnabled)} 
                        onCheckedChange={(checked) => handleReviewRoundingToggle(Boolean(checked))}
                        className="data-[state=checked]:bg-purple-600"
                      />
                    </div>
                    {reviewRoundingEnabled && (
                      <div className="space-y-4 p-4 bg-white rounded-lg border border-purple-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                          <span className="font-medium text-gray-900">Konfigurasi Pembulatan</span>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <Label className="text-sm font-medium text-gray-700">Langkah Pembulatan</Label>
                            <Select 
                              value={reviewRoundingStep} 
                              onValueChange={(value) => {
                                setReviewRoundingStep(value as '500-up' | '500-down' | '1000-up' | '1000-down')
                              }}
                            >
                              <SelectTrigger className="mt-2">
                                <SelectValue placeholder="Pilih langkah pembulatan" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="500-up">Bulatkan 500 ke atas</SelectItem>
                                <SelectItem value="500-down">Bulatkan 500 ke bawah</SelectItem>
                                <SelectItem value="1000-up">Bulatkan 1.000 ke atas</SelectItem>
                                <SelectItem value="1000-down">Bulatkan 1.000 ke bawah</SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">
                              Pembulatan membantu harga terlihat lebih menarik di mata konsumen. 
                              <br />
                              <strong>Ke atas:</strong> Harga dibulatkan ke kelipatan terdekat yang lebih tinggi
                              <br />
                              <strong>Ke bawah:</strong> Harga dibulatkan ke kelipatan terdekat yang lebih rendah
                            </p>
                          </div>
                          <div className="p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">Perbandingan Harga:</span>
                              <div className="flex items-center gap-2">
                                <span className="text-gray-900 font-medium">
                                  {formatCurrency(calculationResult.sellingPrice)}
                                </span>
                                <span className="text-gray-400">→</span>
                                <span className="text-purple-600 font-semibold">
                                  {roundedResult ? formatCurrency(roundedResult.sellingPrice) : 'Belum Dihitung'}
                                </span>
                              </div>
                            </div>
                            {roundedResult && (
                              <div className="text-xs text-gray-500 mt-1">
                                <div>Selisih: {formatCurrency(roundedResult.sellingPrice - calculationResult.sellingPrice)}</div>
                                <div className="mt-1">
                                  <span className="font-medium">Metode:</span> {
                                    reviewRoundingStep === '500-up' ? 'Bulatkan 500 ke atas' :
                                    reviewRoundingStep === '500-down' ? 'Bulatkan 500 ke bawah' :
                                    reviewRoundingStep === '1000-up' ? 'Bulatkan 1.000 ke atas' :
                                    'Bulatkan 1.000 ke bawah'
                                  }
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enhanced Price Comparison */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Current Pricing */}
                  <Card className="border-2 border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center gap-3 text-lg">
                        <div className="p-2 bg-gray-200 rounded-lg">
                          <Clock className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <div className="text-gray-900">Harga Saat Ini</div>
                          <div className="text-sm font-normal text-gray-600">Konfigurasi harga yang sedang berlaku</div>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-white rounded-lg border border-gray-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Harga Jual</span>
                          <span className="text-lg font-semibold text-gray-900">{formatCurrency(recipe.sellingPrice)}</span>
                        </div>
                      </div>
                      <div className="p-4 bg-white rounded-lg border border-gray-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Margin Keuntungan</span>
                          <Badge variant="outline" className="text-gray-700 border-gray-300">
                            {recipe.profitMargin.toFixed(1)}%
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* New Pricing */}
                  <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center gap-3 text-lg">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <TrendingUp className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-gray-900">
                            Harga Baru
                          </div>
                          <div className="text-sm font-normal text-gray-600">Rekomendasi harga yang dioptimalkan</div>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-white rounded-lg border border-blue-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-blue-600">Harga Jual Baru</span>
                          <span className="text-lg font-semibold text-blue-700">
                            {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).sellingPrice)}
                          </span>
                        </div>
                      </div>
                      <div className="p-4 bg-white rounded-lg border border-blue-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-blue-600">Margin Keuntungan Baru</span>
                          <Badge className="bg-green-100 text-green-800 border-green-200">
                            {(reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).profitPercentage.toFixed(1)}%
                          </Badge>
                        </div>
                      </div>
                      
                      {/* Price Change Indicator */}
                      <div className="p-3 bg-white/50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-blue-700">Perubahan Harga:</span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-600">{formatCurrency(recipe.sellingPrice)}</span>
                            <span className="text-blue-500">→</span>
                            <span className="font-semibold text-blue-700">
                              {formatCurrency((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).sellingPrice)}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-blue-600 mt-1">
                          Selisih: {formatCurrency(((reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult).sellingPrice) - recipe.sellingPrice)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Enhanced Detailed Results */}
                <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-3 text-lg">
                      <div className="p-2 bg-indigo-100 rounded-lg">
                        <Info className="h-5 w-5 text-indigo-600" />
                      </div>
                      <div>
                        <div className="text-gray-900">Detail Perhitungan</div>
                        <div className="text-sm font-normal text-gray-600">Rincian lengkap komponen penetapan harga</div>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(() => {
                        const displayResult = reviewRoundingEnabled && roundedResult ? roundedResult : calculationResult
                        return (
                          <>
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Pembayaran Konsumen</span>
                              </div>
                              <div className="text-lg font-semibold text-gray-900">{formatCurrency(displayResult.customerPayment)}</div>
                              <div className="text-xs text-gray-500">Total yang dibayar konsumen</div>
                            </div>
                            
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Jumlah Pajak</span>
                              </div>
                              <div className="text-lg font-semibold text-gray-900">{formatCurrency(displayResult.taxAmount)}</div>
                              <div className="text-xs text-gray-500">Pajak yang dikenakan</div>
                            </div>
                            
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Komisi Channel</span>
                              </div>
                              <div className="text-lg font-semibold text-gray-900">{formatCurrency(displayResult.channelCommission)}</div>
                              <div className="text-xs text-gray-500">Komisi platform penjualan</div>
                            </div>
                            
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Penjualan Bersih</span>
                              </div>
                              <div className="text-lg font-semibold text-gray-900">{formatCurrency(displayResult.netSales)}</div>
                              <div className="text-xs text-gray-500">Pendapatan setelah pajak & komisi</div>
                            </div>
                            
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Keuntungan Kotor</span>
                              </div>
                              <div className="text-lg font-semibold text-gray-900">{formatCurrency(displayResult.grossProfit)}</div>
                              <div className="text-xs text-gray-500">Keuntungan sebelum biaya operasional</div>
                            </div>
                            
                            <div className="p-4 bg-white rounded-lg border border-indigo-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">HPP % dari Penjualan Bersih</span>
                              </div>
                              <Badge variant="outline" className="text-yellow-700 border-yellow-300 bg-yellow-50">
                                {displayResult.hppPercentageOfNetSales.toFixed(1)}%
                              </Badge>
                              <div className="text-xs text-gray-500 mt-1">Rasio biaya produksi</div>
                            </div>
                          </>
                        )
                      })()}
                    </div>
                  </CardContent>
                </Card>

                {/* Enhanced Action Buttons */}
                <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                  <Button 
                    variant="outline" 
                    onClick={() => setActiveTab('calculator')}
                    className="flex items-center gap-2 px-6 py-3"
                  >
                    <Calculator className="h-4 w-4" />
                    Kembali ke Kalkulator
                  </Button>
                  
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="outline" 
                      onClick={() => setActiveTab('history')}
                      className="flex items-center gap-2 px-6 py-3"
                    >
                      <History className="h-4 w-4" />
                      Lihat Riwayat
                    </Button>
                    <Button 
                      onClick={handleSavePrice} 
                      disabled={saving}
                      className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? 'Menyimpan...' : 'Simpan Harga Baru'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Tidak Ada Perhitungan untuk Ditinjau</h3>
                <p className="text-gray-600 mb-4">Silakan gunakan kalkulator untuk menghasilkan rekomendasi harga terlebih dahulu</p>
                <Button 
                  onClick={() => setActiveTab('calculator')}
                  className="flex items-center gap-2 mx-auto"
                >
                  <Calculator className="h-4 w-4" />
                  Buka Kalkulator
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="p-6">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <History className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Riwayat Perhitungan</h3>
                  <p className="text-sm text-gray-600">Lacak semua perhitungan harga dan hasilnya</p>
                </div>
              </div>
              
              {calculationHistory.length > 0 ? (
                <div className="space-y-4">
                  {calculationHistory.map((calculation, index) => (
                    <Card key={calculation.id} className="border-2 border-gray-200 hover:border-purple-300 transition-all duration-200">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-semibold text-purple-600">#{calculationHistory.length - index}</span>
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900 text-lg">
                                {getMethodDisplayName(calculation.method)}
                              </h4>
                              <p className="text-sm text-gray-600">
                                Input: <span className="font-medium">{calculation.inputValue}</span> ({calculation.valueType})
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-gray-900">
                              {formatCurrency(calculation.calculatedPrice)}
                            </div>
                            <div className="text-sm text-gray-600 flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {formatDate(calculation.createdAt)}
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span className="text-sm font-medium text-blue-700">Penjualan Bersih</span>
                            </div>
                            <div className="text-lg font-semibold text-blue-900">{formatCurrency(calculation.netSales)}</div>
                            <div className="text-xs text-blue-600">Pendapatan setelah pajak</div>
                          </div>
                          
                          <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-sm font-medium text-green-700">Keuntungan Kotor</span>
                            </div>
                            <div className="text-lg font-semibold text-green-900">{formatCurrency(calculation.grossProfit)}</div>
                            <div className="text-xs text-green-600">Keuntungan sebelum operasional</div>
                          </div>
                          
                          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                              <span className="text-sm font-medium text-gray-700">Status</span>
                            </div>
                            <Badge 
                              variant={calculation.isValid ? "default" : "destructive"}
                              className={`${calculation.isValid ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}
                            >
                              {calculation.isValid ? 'Valid' : 'Tidak Valid'}
                            </Badge>
                            <div className="text-xs text-gray-500 mt-1">
                              {calculation.isValid ? 'Perhitungan berhasil' : 'Ada kesalahan dalam perhitungan'}
                            </div>
                          </div>
                        </div>
                        
                        {calculation.warnings && (
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-800">Peringatan</span>
                            </div>
                            <p className="text-sm text-yellow-700 mt-1">{calculation.warnings}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <History className="h-10 w-10 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum Ada Riwayat Perhitungan</h3>
                  <p className="text-gray-600 mb-4">Mulai gunakan kalkulator untuk membangun riwayat penetapan harga Anda</p>
                  <Button 
                    onClick={() => setActiveTab('calculator')}
                    className="flex items-center gap-2 mx-auto"
                  >
                    <Calculator className="h-4 w-4" />
                    Mulai Menghitung
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Modal>
  )
}
