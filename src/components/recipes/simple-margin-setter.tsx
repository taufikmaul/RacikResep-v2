'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Calculator, Percent, DollarSign, ChevronUp, ChevronDown, TrendingUp, TrendingDown } from 'lucide-react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'

interface SimpleMarginSetterProps {
  totalCOGS: number
  cogsPerServing: number
  onPriceChange?: (priceData: {
    basePrice: number
    sellingPrice: number
    sellingPriceWithTax: number
    profitMargin: number
    marginType: 'percentage' | 'fixed'
    includeTax: boolean
    taxRate: number
    includeTaxInSellingPrice: boolean
  }) => void
  initialProfitMargin?: number
  initialMarginType?: 'percentage' | 'fixed'
  headerAction?: ReactNode
  resetTo?: {
    basePrice: number
    sellingPrice: number
    profitMargin: number
    marginType: 'percentage' | 'fixed'
    includeTax?: boolean
    taxRate?: number
  }
  resetSignal?: number | string
  initialBasePrice?: number
  initialSellingPrice?: number
  initialIncludeTax?: boolean
  initialTaxRate?: number
}

type PriceInputMode = 'margin' | 'final'
type TaxMode = 'include' | 'exclude' | 'off'

export function SimpleMarginSetter({
  totalCOGS,
  cogsPerServing,
  onPriceChange,
  initialProfitMargin = 30,
  initialMarginType = 'percentage',
  headerAction,
  resetTo,
  resetSignal,
  initialBasePrice = 0,
  initialSellingPrice = 0,
  initialIncludeTax = false,
  initialTaxRate = 11
}: SimpleMarginSetterProps) {
  const [profitMargin, setProfitMargin] = useState(initialProfitMargin)
  const [marginType, setMarginType] = useState<'percentage' | 'fixed'>(initialMarginType)
  const [priceInputMode, setPriceInputMode] = useState<PriceInputMode>('margin')
  const normalizedInitialTaxRate = typeof initialTaxRate === 'number' ? initialTaxRate : 0
  const initialFinalPrice = Math.round(initialSellingPrice ?? initialBasePrice ?? 0)
  const initialBaseComputed = (() => {
    if (typeof initialBasePrice === 'number') {
      return Math.round(initialBasePrice)
    }
    if (initialIncludeTax && normalizedInitialTaxRate > 0) {
      const divisor = 1 + normalizedInitialTaxRate / 100
      return divisor === 0 ? 0 : Math.round(initialFinalPrice / divisor)
    }
    return Math.round(initialFinalPrice)
  })()
  const initialFinalComputed = (() => {
    if (initialIncludeTax) {
      return Math.max(0, initialFinalPrice)
    }
    if (normalizedInitialTaxRate > 0 && initialFinalPrice > 0) {
      const base = typeof initialBasePrice === 'number' ? Math.round(initialBasePrice) : Math.round(initialFinalPrice)
      const tax = Math.round(base * normalizedInitialTaxRate / 100)
      return base + tax
    }
    return Math.max(0, initialFinalPrice)
  })()
  const [sellingPrice, setSellingPrice] = useState(initialFinalComputed)
  // basePrice: always the price before tax
  const [basePrice, setBasePrice] = useState(initialBaseComputed)
  const ignoreNextCalcRef = useRef(false)
  const [baselineSellingPrice, setBaselineSellingPrice] = useState(() => 
    Math.round(resetTo?.sellingPrice ?? initialFinalComputed)
  )
  const [baselineBasePrice, setBaselineBasePrice] = useState(() =>
    Math.round(resetTo?.basePrice ?? initialBaseComputed)
  )
  // Tax toggle and value from settings
  // Tax mode: 'include' | 'exclude'
  const initialTaxMode: TaxMode = initialIncludeTax
    ? 'include'
    : normalizedInitialTaxRate > 0
      ? 'exclude'
      : 'off'
  const [taxMode, setTaxMode] = useState<TaxMode>(initialTaxMode)
  const [includeTax, setIncludeTax] = useState(initialTaxMode === 'include')
  // Load taxRate from settings context if available, fallback to initialTaxRate
  const [taxRate, setTaxRate] = useState(normalizedInitialTaxRate)
  const [taxValue, setTaxValue] = useState(0)
  const previousTaxRateRef = useRef<number>(normalizedInitialTaxRate > 0 ? normalizedInitialTaxRate : 0)
  const [finalPriceInputValue, setFinalPriceInputValue] = useState(() =>
    String(initialIncludeTax ? initialFinalComputed : initialBaseComputed)
  )

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  // Calculate price based on margin and tax mode
  const effectiveTaxRate = taxMode === 'off' ? 0 : taxRate

  const derivePriceFromBase = (base: number, mode: TaxMode, rate: number) => {
    const normalizedBase = Math.max(0, Math.round(base))
    const effectiveRate = mode === 'off' ? 0 : rate
    if (normalizedBase <= 0) {
      return { base: 0, final: 0, tax: 0 }
    }
    if (mode === 'include') {
      const final = Math.round(normalizedBase * (1 + effectiveRate / 100))
      return { base: normalizedBase, final, tax: Math.max(0, final - normalizedBase) }
    }
    if (mode === 'exclude') {
      const tax = Math.round(normalizedBase * effectiveRate / 100)
      return { base: normalizedBase, final: normalizedBase + tax, tax: Math.max(0, tax) }
    }
    return { base: normalizedBase, final: normalizedBase, tax: 0 }
  }

  const calculateTaxAmount = (mode: TaxMode, base: number, rate: number, selling?: number) => {
    const effectiveRate = mode === 'off' ? 0 : rate
    if (effectiveRate <= 0 || base <= 0) return 0
    if (mode === 'include') {
      const finalWithTax = typeof selling === 'number' ? selling : Math.round(base * (1 + effectiveRate / 100))
      return Math.max(0, finalWithTax - base)
    }
    const finalWithTax = Math.round(base * (1 + effectiveRate / 100))
    return Math.max(0, finalWithTax - base)
  }

  const calculatePrice = () => {
    const cost = cogsPerServing > 0 ? cogsPerServing : Math.max(0, totalCOGS)

    let baseFromMargin = cost
    if (marginType === 'percentage') {
      const marginFraction = profitMargin / 100
      if (marginFraction >= 1) {
        baseFromMargin = cost
      } else {
        baseFromMargin = cost / (1 - marginFraction)
      }
    } else {
      baseFromMargin = cost + profitMargin
    }

    const roundedBase = Math.max(0, Math.round(baseFromMargin))
    const derived = derivePriceFromBase(roundedBase, taxMode, effectiveTaxRate)

    setBasePrice(derived.base)
    setSellingPrice(derived.final)
    setTaxValue(derived.tax)
  }

  useEffect(() => {
    if (priceInputMode === 'final') {
      return
    }
    if (ignoreNextCalcRef.current) {
      ignoreNextCalcRef.current = false
      return
    }
    calculatePrice()
  }, [profitMargin, marginType, totalCOGS, cogsPerServing, taxRate, taxMode, priceInputMode])

  useEffect(() => {
    setBaselineSellingPrice(Math.round(resetTo?.sellingPrice ?? initialFinalComputed))
    setBaselineBasePrice(Math.round(resetTo?.basePrice ?? initialBaseComputed))
  }, [resetTo, initialFinalComputed, initialBaseComputed])

  useEffect(() => {
    if (taxMode !== 'off' && taxRate > 0) {
      previousTaxRateRef.current = taxRate
    }
  }, [taxMode, taxRate])

  useEffect(() => {
    const effectiveRate = taxMode === 'off' ? 0 : taxRate
    const base = Math.max(0, Math.round(basePrice))
    const final = Math.max(0, Math.round(sellingPrice))
    onPriceChange?.({
      basePrice: base,
      sellingPrice: final,
      sellingPriceWithTax: final,
      profitMargin,
      marginType,
      includeTax,
      taxRate: effectiveRate,
      includeTaxInSellingPrice: taxMode === 'include',
    })
    setTaxValue(calculateTaxAmount(taxMode, base, effectiveRate, final))
  }, [basePrice, sellingPrice, profitMargin, marginType, includeTax, taxRate, taxMode, onPriceChange])

  // Handle external reset to current price
  useEffect(() => {
    if (resetTo && (resetSignal !== undefined)) {
      ignoreNextCalcRef.current = true
      setProfitMargin(resetTo.profitMargin)
      setMarginType(resetTo.marginType)
      setPriceInputMode('margin')
      const normalizedSelling = Math.round(resetTo.sellingPrice)
      const normalizedBase = Math.round(resetTo.basePrice)
      setBaselineSellingPrice(normalizedSelling)
      setBaselineBasePrice(normalizedBase)
      const resetTaxRate = typeof resetTo.taxRate === 'number' ? resetTo.taxRate : 0
      const resetTaxMode: TaxMode = resetTo.includeTax
        ? 'include'
        : resetTaxRate > 0
          ? 'exclude'
          : 'off'
      setTaxMode(resetTaxMode)
      setIncludeTax(resetTaxMode === 'include')
      if (typeof resetTo.taxRate === 'number') setTaxRate(resetTo.taxRate)
      const derived = resetTaxMode === 'include'
        ? { base: normalizedBase, final: normalizedSelling, tax: Math.max(0, normalizedSelling - normalizedBase) }
        : derivePriceFromBase(normalizedBase, resetTaxMode, resetTaxRate)
      setBasePrice(derived.base)
      setSellingPrice(derived.final)
      setTaxValue(derived.tax)
    }
  }, [resetSignal, resetTo])

  const handleMarginChange = (value: string) => {
    const numValue = parseFloat(value) || 0
    setProfitMargin(numValue)
  }

  const handleMarginTypeChange = (type: 'percentage' | 'fixed') => {
    const currentMarginType = marginType
    setMarginType(type)
    
    // Convert margin value when switching types
    if (currentMarginType !== type) {
      const cost = cogsPerServing > 0 ? cogsPerServing : totalCOGS
      if (type === 'fixed') {
        // Converting from percentage to fixed amount (Rupiah)
        const currentMarginInRupiah = basePrice - cost
        setProfitMargin(Math.round(currentMarginInRupiah))
      } else {
        // Converting from fixed amount to percentage
        if (profitMargin > 100) {
          setProfitMargin(30)
        } else {
          // Calculate percentage from current fixed amount
          const currentPercentage = basePrice > 0 ? ((basePrice - cost) / basePrice) * 100 : 30
          setProfitMargin(Math.round(currentPercentage * 100) / 100)
        }
      }
    }
  }

  const handlePriceInputModeChange = (mode: PriceInputMode) => {
    if (mode === priceInputMode) return

    if (mode === 'margin') {
      ignoreNextCalcRef.current = true
      setPriceInputMode('margin')
      calculatePrice()
      return
    }

    const currentInputValue = taxMode === 'include'
      ? sellingPrice
      : basePrice

    setFinalPriceInputValue(String(currentInputValue))
    setPriceInputMode('final')
  }

  const applyFinalPrice = (finalPriceRaw: number, options?: { mode?: TaxMode; rate?: number }) => {
    const targetMode = options?.mode ?? taxMode
    const targetRateRaw = options?.rate ?? taxRate
    const effectiveTargetRate = targetMode === 'off' ? 0 : targetRateRaw
    const safeFinalPrice = Math.max(0, Math.round(finalPriceRaw))

    let resolvedBase = 0
    let resolvedFinal = safeFinalPrice
    let resolvedTax = 0

    if (targetMode === 'include') {
      const divisor = 1 + effectiveTargetRate / 100
      resolvedBase = divisor === 0 ? 0 : Math.round(safeFinalPrice / divisor)
      resolvedFinal = safeFinalPrice
      resolvedTax = Math.max(0, resolvedFinal - resolvedBase)
    } else {
      resolvedBase = safeFinalPrice
      const derived = derivePriceFromBase(resolvedBase, targetMode, effectiveTargetRate)
      resolvedBase = derived.base
      resolvedFinal = derived.final
      resolvedTax = derived.tax
    }

    setBasePrice(resolvedBase)
    setSellingPrice(resolvedFinal)
    setTaxValue(resolvedTax)

    const cost = cogsPerServing > 0 ? cogsPerServing : totalCOGS
    const marginPercentage = resolvedBase > 0
      ? ((resolvedBase - cost) / resolvedBase) * 100
      : 0
    const marginFixed = resolvedBase - cost

    if (marginType === 'percentage') {
      setProfitMargin(Math.round(marginPercentage * 100) / 100)
    } else {
      setProfitMargin(Math.round(marginFixed))
    }
  }

  const handleFinalPriceChange = (value: string) => {
    setPriceInputMode('final')
    setFinalPriceInputValue(value)

    const trimmed = value.trim()
    if (trimmed === '') {
      setSellingPrice(0)
      setBasePrice(0)
      setProfitMargin(0)
      setTaxValue(0)
      return
    }

    const parsed = Number(trimmed)
    if (Number.isNaN(parsed)) {
      return
    }

    applyFinalPrice(parsed)
  }

  const handleTaxModeChange = (mode: TaxMode) => {
    if (mode === taxMode) return

    const currentFinalPrice = sellingPrice
    const currentBasePrice = basePrice
    const parsedInput = Number(finalPriceInputValue.trim())
    const hasValidInput = !Number.isNaN(parsedInput)

    let nextTaxRate = taxRate
    if (mode === 'off') {
      if (taxRate > 0) {
        previousTaxRateRef.current = taxRate
      }
      nextTaxRate = 0
      if (taxRate !== 0) {
        setTaxRate(0)
      }
    } else if (taxMode === 'off' && taxRate === 0) {
      nextTaxRate = previousTaxRateRef.current > 0 ? previousTaxRateRef.current : taxRate
      if (nextTaxRate !== taxRate) {
        setTaxRate(nextTaxRate)
      }
    }

    setIncludeTax(mode === 'include')
    setTaxMode(mode)

    if (priceInputMode === 'final') {
      if (mode === 'include') {
        const valueToUse = hasValidInput ? parsedInput : currentFinalPrice
        applyFinalPrice(valueToUse, { mode, rate: nextTaxRate })
      } else {
        const valueToUse = hasValidInput ? parsedInput : currentBasePrice
        applyFinalPrice(valueToUse, { mode, rate: nextTaxRate })
        if (!hasValidInput) {
          setFinalPriceInputValue(String(Math.max(0, Math.round(valueToUse))))
        }
      }
      return
    }

    const derived = derivePriceFromBase(currentBasePrice, mode, nextTaxRate)
    setBasePrice(derived.base)
    setSellingPrice(derived.final)
    setTaxValue(derived.tax)
  }

  const handlePriceRounding = (roundingType: string) => {
    let newFinal: number
    let currentFinal = displayFinal
    switch (roundingType) {
      case '+500':
        newFinal = currentFinal % 500 === 0 ? currentFinal + 500 : Math.ceil(currentFinal / 500) * 500
        break
      case '-500':
        newFinal = currentFinal % 500 === 0 ? currentFinal - 500 : Math.floor(currentFinal / 500) * 500
        break
      case '+1000':
        newFinal = currentFinal % 1000 === 0 ? currentFinal + 1000 : Math.ceil(currentFinal / 1000) * 1000
        break
      case '-1000':
        newFinal = currentFinal % 1000 === 0 ? currentFinal - 1000 : Math.floor(currentFinal / 1000) * 1000
        break
      default:
        newFinal = currentFinal
    }
    if (newFinal > 0) {
      if (taxMode === 'include') {
        applyFinalPrice(newFinal, { mode: 'include', rate: taxRate })
        if (priceInputMode === 'final') {
          setFinalPriceInputValue(String(newFinal))
        }
      } else if (taxMode === 'exclude') {
        const divisor = 1 + (taxRate / 100)
        const baseCandidate = divisor === 0 ? 0 : Math.round(newFinal / divisor)
        applyFinalPrice(baseCandidate, { mode: 'exclude', rate: taxRate })
        if (priceInputMode === 'final') {
          setFinalPriceInputValue(String(baseCandidate))
        }
      } else {
        applyFinalPrice(newFinal, { mode: 'off', rate: 0 })
        if (priceInputMode === 'final') {
          setFinalPriceInputValue(String(newFinal))
        }
      }
    }
  }

  const handleRevertToBaseline = () => {
    if (resetTo) {
      ignoreNextCalcRef.current = true
      setProfitMargin(resetTo.profitMargin)
      setMarginType(resetTo.marginType)
      const normalizedSelling = Math.round(resetTo.sellingPrice)
      setSellingPrice(normalizedSelling)
      setBasePrice(Math.round(resetTo.basePrice))
      setBaselineSellingPrice(normalizedSelling)
      const effectiveResetRate = taxMode === 'off' ? 0 : taxRate
      setTaxValue(calculateTaxAmount(taxMode, Math.round(resetTo.basePrice), effectiveResetRate, normalizedSelling))
      return
    }

    if (baselineSellingPrice > 0) {
      ignoreNextCalcRef.current = true
      setSellingPrice(baselineSellingPrice)
      setBasePrice(baselineBasePrice)

      if (marginType === 'percentage') {
        const cost = cogsPerServing > 0 ? cogsPerServing : totalCOGS
        const calculatedMargin = baselineBasePrice > 0 ? ((baselineBasePrice - cost) / baselineBasePrice) * 100 : 0
        setProfitMargin(Math.round(calculatedMargin * 100) / 100)
      } else {
        const cost = cogsPerServing > 0 ? cogsPerServing : totalCOGS
        const calculatedMargin = baselineBasePrice - cost
        setProfitMargin(Math.round(calculatedMargin))
      }
      const effectiveRate = taxMode === 'off' ? 0 : taxRate
      const baselineFinal = taxMode === 'include'
        ? baselineSellingPrice
        : taxMode === 'exclude'
          ? baselineBasePrice + Math.round(baselineBasePrice * effectiveRate / 100)
          : baselineBasePrice
      setTaxValue(calculateTaxAmount(taxMode, baselineBasePrice, effectiveRate, baselineFinal))
    }
  }

  // For display: always show both base and final price
  const displayBase = basePrice
  const displayFinal = taxMode === 'exclude'
    ? Math.max(0, Math.round(basePrice * (1 + effectiveTaxRate / 100)))
    : sellingPrice
  const cost = cogsPerServing > 0 ? cogsPerServing : totalCOGS
  const actualMarginPercentage = displayBase > 0 ? ((displayBase - cost) / displayBase) * 100 : 0
  const actualMarginFixed = displayBase - cost
  const isLoss = displayBase < cost
  const priceDifference = displayBase - baselineBasePrice
  const hasPriceChanged = baselineBasePrice > 0 && Math.abs(priceDifference) >= 1
  const priceChangePercentage = baselineBasePrice > 0
    ? (priceDifference / baselineBasePrice) * 100
    : 0
  const normalizedChangePercentage = Math.min(Math.abs(priceChangePercentage), 100)

  useEffect(() => {
    if (priceInputMode !== 'final') return
    if (taxMode === 'include') return
    const inputValue = taxMode === 'exclude' ? displayBase : displayFinal
    setFinalPriceInputValue(String(inputValue))
  }, [displayFinal, displayBase, taxMode, priceInputMode])

  useEffect(() => {
    if (priceInputMode !== 'final') return
    const trimmed = finalPriceInputValue.trim()
    if (trimmed === '') return

    const parsed = Number(trimmed)
    if (Number.isNaN(parsed)) return

    applyFinalPrice(parsed)
  }, [taxRate, taxMode, priceInputMode, finalPriceInputValue])

  return (
    <div className="space-y-6">
      {/* Margin Setting */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="flex items-center justify-between w-full gap-2">
            <div className='flex justify-between items-center w-full gap-2'>
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Harga Jual
              </div>
              {headerAction}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Price Method Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-700">Metode Penetapan Harga</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div
                className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                  priceInputMode === 'margin'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
                onClick={() => handlePriceInputModeChange('margin')}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-1 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                    priceInputMode === 'margin' ? 'border-blue-500' : 'border-gray-300'
                  }`}>
                    {priceInputMode === 'margin' && (
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Percent className="h-4 w-4 text-blue-600" />
                      <h4 className="font-medium text-gray-900">Target Margin</h4>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Atur harga berdasarkan target margin persen atau nominal.
                    </p>
                  </div>
                </div>
              </div>

              <div
                className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                  priceInputMode === 'final'
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
                onClick={() => handlePriceInputModeChange('final')}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-1 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                    priceInputMode === 'final' ? 'border-purple-500' : 'border-gray-300'
                  }`}>
                    {priceInputMode === 'final' && (
                      <div className="h-2 w-2 rounded-full bg-purple-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-purple-600" />
                      <h4 className="font-medium text-gray-900">Harga Jual Akhir</h4>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Masukkan harga jual final dan margin dihitung otomatis.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {priceInputMode === 'margin' && (
            <>
              {/* Margin Type Selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700">Margin Type</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div 
                    className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                      marginType === 'percentage' 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                    onClick={() => handleMarginTypeChange('percentage')}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        marginType === 'percentage' ? 'border-blue-500' : 'border-gray-300'
                      }`}>
                        {marginType === 'percentage' && (
                          <div className="h-2 w-2 rounded-full bg-blue-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Percent className="h-4 w-4 text-blue-600" />
                          <h4 className="font-medium text-gray-900">Percentage Target</h4>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          Set margin as percentage of selling price (e.g., 30% margin)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div 
                    className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                      marginType === 'fixed' 
                        ? 'border-green-500 bg-green-50' 
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                    onClick={() => handleMarginTypeChange('fixed')}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        marginType === 'fixed' ? 'border-green-500' : 'border-gray-300'
                      }`}>
                        {marginType === 'fixed' && (
                          <div className="h-2 w-2 rounded-full bg-green-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-green-600" />
                          <h4 className="font-medium text-gray-900">Fixed Amount</h4>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          Set margin as fixed Rupiah amount (e.g., Rp 5,000 profit)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Margin Buttons for Percentage */}
              {marginType === 'percentage' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Quick Margins</label>
                  <div className="flex gap-2 flex-wrap">
                    {[20, 25, 30, 35, 40, 50].map((margin) => (
                      <Button
                        key={margin}
                        type="button"
                        variant={profitMargin === margin ? "default" : "outline"}
                        size="sm"
                        onClick={() => setProfitMargin(margin)}
                      >
                        {margin}%
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Manual Input */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Target Margin {marginType === 'percentage' ? '(%)' : '(Rp)'}
                </label>
                <Input
                  type="number"
                  value={profitMargin}
                  onChange={(e) => handleMarginChange(e.target.value)}
                  startIcon={marginType === 'percentage' ? <Percent className="h-4 w-4" /> : "Rp"}
                  placeholder={marginType === 'percentage' ? '30.42' : '10000'}
                  min="0"
                  max={marginType === 'percentage' ? '100' : undefined}
                  step="any"
                />
              </div>
            </>
          )}

          {priceInputMode === 'final' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                {taxMode === 'include'
                  ? `Harga Jual Akhir (Termasuk Pajak ${effectiveTaxRate}%)`
                  : taxMode === 'exclude'
                    ? `Harga Jual Sebelum Pajak (PPN ${effectiveTaxRate}% akan ditambahkan)`
                    : 'Harga Jual (Tanpa Pajak)'
                }
              </label>
              <Input
                id='final-price-input'
                type="number"
                value={finalPriceInputValue}
                onChange={(e) => handleFinalPriceChange(e.target.value)}
                startIcon="Rp"
                placeholder="50000"
                min="0"
                step="1"
              />
              <p className="text-xs text-gray-500">
                Margin, pajak, dan komponen biaya lain akan disesuaikan otomatis berdasarkan harga ini.
              </p>
            </div>
          )}

          {/* Result Display */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            {/* Tax Mode Selection */}
            <div className="mb-2 col-span-3">
              <div className="flex items-center gap-2 mb-1">
                <Percent className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-semibold text-gray-700">Pajak</span>
                <span className="text-xs text-gray-500">(Pilih cara menghitung pajak)</span>
              </div>
              <div className="flex gap-2 flex-wrap mb-2">
                <Button
                  type="button"
                  variant={taxMode === 'include' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleTaxModeChange('include')}
                  className="rounded-full px-3"
                >
                  Termasuk Pajak
                </Button>
                <Button
                  type="button"
                  variant={taxMode === 'exclude' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleTaxModeChange('exclude')}
                  className="rounded-full px-3"
                >
                  Belum Termasuk Pajak
                </Button>
                <Button
                  type="button"
                  variant={taxMode === 'off' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleTaxModeChange('off')}
                  className="rounded-full px-3"
                >
                  Tanpa Pajak
                </Button>
              </div>
              <div className="flex items-center gap-2 bg-gray-50 rounded-md px-3 py-2">
                <span className="text-sm text-gray-700">PPN</span>
                <Input
                  type="number"
                  value={taxRate}
                  onChange={e => setTaxRate(Number(e.target.value))}
                  className="w-16 text-center"
                  min={0}
                  max={100}
                  step={0.1}
                  aria-label="PPN (%)"
                  disabled={taxMode === 'off'}
                />
                <span className="text-sm text-gray-500">%</span>
                <span className="text-xs text-gray-400 ml-2">
                  {taxMode === 'include'
                    ? 'Harga sudah termasuk pajak.'
                    : taxMode === 'exclude'
                      ? 'Pajak akan ditambahkan.'
                      : 'Pajak dimatikan untuk perhitungan ini.'}
                </span>
              </div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-xl font-bold text-green-600">{formatCurrency(cost)}</div>
              <div className="text-xs text-gray-600">
                COGS per Unit
              </div>
            </div>
            
            <div className={`text-center p-4 rounded-lg ${isLoss ? 'bg-red-50' : 'bg-blue-50'}`}>
              <div className={`text-xl font-bold ${isLoss ? 'text-red-600' : 'text-blue-600'}`}>
                {formatCurrency(actualMarginFixed)}
              </div>
              <div className="text-xs text-gray-600">
                Profit ({actualMarginPercentage.toFixed(1)}%)
              </div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-xl font-bold text-purple-600">{formatCurrency(taxValue)}</div>
              <div className="text-xs text-gray-600">
                {taxMode === 'off' ? 'Non Pajak' : `(PPN ${effectiveTaxRate}%)`}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 mt-1 w-full col-span-3 bg-blue-50 rounded-md px-3 py-2">
              <div className="flex items-center flex-col gap-2">
                <span className="font-semibold text-gray-700 text-sm">
                  {taxMode === 'include'
                    ? `Harga Jual Final (Termasuk Pajak ${effectiveTaxRate}%)`
                    : taxMode === 'exclude'
                      ? `Harga Jual Final + PPN (${effectiveTaxRate}%)`
                      : 'Harga Jual Final (Tanpa Pajak)'}
                </span>
                <span className="text-xl font-extrabold text-blue-700">{formatCurrency(displayFinal)}</span>
              </div>
              {/* Quick Price Adjustments for final price only */}
              <div className="mt-2 space-y-2">
                <div className="text-xs text-gray-500 mb-2 text-center">Pembulatan</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePriceRounding('+1000')}
                      className="w-full text-xs h-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                    >
                      <ChevronUp className="h-3 w-3 mr-1" />
                      +1000
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePriceRounding('+500')}
                      className="w-full text-xs h-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                    >
                      <ChevronUp className="h-3 w-3 mr-1" />
                      +500
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePriceRounding('-1000')}
                      disabled={Math.floor(displayFinal / 1000) * 1000 <= 0}
                      className="w-full text-xs h-7 text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <ChevronDown className="h-3 w-3 mr-1" />
                      -1000
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePriceRounding('-500')}
                      disabled={Math.floor(displayFinal / 500) * 500 <= 0}
                      className="w-full text-xs h-7 text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <ChevronDown className="h-3 w-3 mr-1" />
                      -500
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {hasPriceChanged && (
              <div className="md:col-span-3">
                <HoverCard>
                  <HoverCardTrigger asChild>
                    <div
                      className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 transition-all hover:shadow-sm ${
                        priceDifference > 0
                          ? 'border-green-200 bg-green-50 hover:border-green-300'
                          : 'border-red-200 bg-red-50 hover:border-red-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-full ${
                            priceDifference > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {priceDifference > 0 ? (
                            <TrendingUp className="h-4 w-4" />
                          ) : (
                            <TrendingDown className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {priceDifference > 0 ? 'Harga dasar naik' : 'Harga dasar turun'} {formatCurrency(Math.abs(priceDifference))}
                          </p>
                          <p className="text-xs text-gray-600">
                            Dibanding harga dasar awal {formatCurrency(baselineBasePrice)} · {Math.abs(priceChangePercentage).toFixed(1)}%
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-blue-600">Lihat detail</span>
                    </div>
                  </HoverCardTrigger>
                  <HoverCardContent align="start" className="w-72 space-y-3">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between text-gray-600">
                        <span>Harga dasar awal</span>
                        <span className="font-semibold text-gray-900">{formatCurrency(baselineBasePrice)}</span>
                      </div>
                      <div className="flex items-center justify-between text-gray-600">
                        <span>Harga dasar baru</span>
                        <span className="font-semibold text-gray-900">{formatCurrency(displayBase)}</span>
                      </div>
                      <div className="flex items-center justify-between text-gray-500 text-xs">
                        <span>Harga final awal</span>
                        <span className="font-semibold text-gray-900">{formatCurrency(baselineSellingPrice)}</span>
                      </div>
                      <div className="flex items-center justify-between text-gray-500 text-xs">
                        <span>Harga final baru</span>
                        <span className="font-semibold text-gray-900">{formatCurrency(displayFinal)}</span>
                      </div>
                      <div className={`flex items-center justify-between ${
                        priceDifference > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        <span>Perubahan</span>
                        <span className="font-semibold">
                          {priceDifference > 0 ? '+' : '-'}{formatCurrency(Math.abs(priceDifference))}
                          <span className="ml-1 text-xs font-medium">({Math.abs(priceChangePercentage).toFixed(1)}%)</span>
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${priceDifference > 0 ? 'bg-green-500' : 'bg-red-500'}`}
                        style={{ width: `${normalizedChangePercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Pergeseran harga relatif</span>
                      <span>{Math.abs(priceChangePercentage).toFixed(2)}%</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRevertToBaseline}
                      className="w-full text-xs"
                    >
                      Gunakan harga awal
                    </Button>
                  </HoverCardContent>
                </HoverCard>
              </div>
            )}
          </div>

          {/* Loss Warning */}
          {isLoss && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="text-sm text-red-800">
                <p className="font-medium mb-1">⚠️ Warning: Price Below COGS</p>
                <p>Current pricing will result in losses. Consider increasing the margin to ensure profitability.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
