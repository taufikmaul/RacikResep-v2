'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Calculator, 
  Settings,
  Lightbulb,
  Percent,
  CheckCircle,
  DollarSign
} from 'lucide-react'
import { EnhancedPriceManager, EnhancedPriceResult } from '@/lib/enhanced-price-manager'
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

interface SalesChannel {
  id: string
  name: string
  commission: number
  icon?: string
}

interface EnhancedPriceCalculatorProps {
  recipe: Recipe
  onPriceCalculated: (result: EnhancedPriceResult) => void
}

export function EnhancedPriceCalculator({
  recipe,
  onPriceCalculated
}: EnhancedPriceCalculatorProps) {
  // Calculator state variables
  const [calculationMethod, setCalculationMethod] = useState<'strategy' | 'margin' | 'validate'>('strategy')
  const [selectedStrategy, setSelectedStrategy] = useState<string>('Balanced')
  const [inputValue, setInputValue] = useState<string>('30')
  const [marginType, setMarginType] = useState<'percentage' | 'amount'>('percentage')
  const [taxEnabled, setTaxEnabled] = useState<boolean>(true)
  const [customTaxRate, setCustomTaxRate] = useState<string>('11')
  const [salesChannelEnabled, setSalesChannelEnabled] = useState<boolean>(false)
  const [selectedChannel, setSelectedChannel] = useState<string>('no-channel')
  const [customCommissionRate, setCustomCommissionRate] = useState<string>('0')
  const [salesChannels, setSalesChannels] = useState<SalesChannel[]>([])
  const [loading, setLoading] = useState(false)
  const [roundingEnabled, setRoundingEnabled] = useState<boolean>(false)
  const [roundingStep, setRoundingStep] = useState<'500' | '1000'>('1000')

  const strategies = EnhancedPriceManager.getAllStrategies()

  // Fetch sales channels on component mount
  useEffect(() => {
    const fetchSalesChannels = async () => {
      try {
        const response = await fetch('/api/sales-channels')
        if (response.ok) {
          const channels = await response.json()
          setSalesChannels(channels)
        }
      } catch (error) {
        console.error('Error fetching sales channels:', error)
      }
    }

    fetchSalesChannels()
  }, [])

  // Update commission rate when channel is selected or sales channel is toggled
  useEffect(() => {
    if (salesChannelEnabled) {
      if (selectedChannel && selectedChannel !== 'no-channel') {
        const channel = salesChannels.find(c => c.id === selectedChannel)
        if (channel) {
          setCustomCommissionRate(channel.commission.toString())
        }
      } else {
        setCustomCommissionRate('0')
      }
    } else {
      // When sales channel is disabled, reset to 0
      setCustomCommissionRate('0')
      setSelectedChannel('no-channel')
    }
  }, [selectedChannel, salesChannels, salesChannelEnabled])

  const applyRounding = (price: number): number => {
    if (!roundingEnabled) return price
    
    const step = parseInt(roundingStep)
    return Math.round(price / step) * step
  }

  const handleCalculatePrice = async () => {
    setLoading(true)
    try {
      let result: EnhancedPriceResult

      const marketConstraints = {
        minPrice: recipe.cogsPerServing * 1.1,
        maxPrice: recipe.cogsPerServing * 5,
        competitorPrices: []
      }

      const taxRateValue = taxEnabled ? parseFloat(customTaxRate) : 0
      const commissionRateValue = salesChannelEnabled ? parseFloat(customCommissionRate) : 0

      if (calculationMethod === 'strategy') {
        result = EnhancedPriceManager.calculateEnhancedPrice(
          recipe.cogsPerServing,
          selectedStrategy,
          taxRateValue,
          commissionRateValue,
          {
            minSellingPrice: marketConstraints.minPrice,
            maxSellingPrice: marketConstraints.maxPrice,
            minProfitMargin: 10,
            maxHppPercentage: 70
          },
          { competitorPrices: [] }
        )
      } else if (calculationMethod === 'margin') {
        result = EnhancedPriceManager.calculateOptimalPriceWithMarginType(
          recipe.cogsPerServing,
          parseFloat(inputValue),
          marginType,
          marketConstraints,
          taxRateValue,
          commissionRateValue
        )
      } else {
        // validatePricingDecision returns a different type, need to handle this
        const validation = EnhancedPriceManager.validatePricingDecision(
          recipe.cogsPerServing,
          recipe.sellingPrice,
          taxRateValue,
          commissionRateValue
        )
        
        // Create a mock EnhancedPriceResult for validation mode
        result = {
          hpp: recipe.cogsPerServing,
          sellingPrice: recipe.sellingPrice,
          netSales: recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100),
          grossProfit: recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100) - recipe.cogsPerServing,
          profitPercentage: ((recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100) - recipe.cogsPerServing) / (recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100))) * 100,
          taxAmount: recipe.sellingPrice * (taxRateValue/100),
          channelCommission: recipe.sellingPrice * (commissionRateValue/100),
          customerPayment: recipe.sellingPrice,
          hppPercentageOfNetSales: (recipe.cogsPerServing / (recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100))) * 100,
          grossProfitPercentageOfNetSales: ((recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100) - recipe.cogsPerServing) / (recipe.sellingPrice * (1 - taxRateValue/100) * (1 - commissionRateValue/100))) * 100,
          method: 'validation',
          isValid: validation.isValid,
          warnings: validation.warnings,
          profitability: validation.riskLevel === 'low' ? 'excellent' : validation.riskLevel === 'medium' ? 'good' : validation.riskLevel === 'high' ? 'acceptable' : 'loss',
          recommendations: validation.suggestions,
          breakEvenAnalysis: {
            breakEvenPrice: recipe.cogsPerServing * 1.1,
            safetyMargin: 10,
            minimumViablePrice: recipe.cogsPerServing * 1.05
          }
        } as EnhancedPriceResult
      }

      // Apply rounding to the selling price if enabled
      if (roundingEnabled) {
        const roundedPrice = applyRounding(result.sellingPrice)
        const priceDifference = roundedPrice - result.sellingPrice
        
        // Update all price-related fields with the rounded price
        result = {
          ...result,
          sellingPrice: roundedPrice,
          customerPayment: roundedPrice,
          netSales: roundedPrice * (1 - result.taxAmount/roundedPrice) * (1 - result.channelCommission/roundedPrice),
          grossProfit: (roundedPrice * (1 - result.taxAmount/roundedPrice) * (1 - result.channelCommission/roundedPrice)) - result.hpp,
          profitPercentage: (((roundedPrice * (1 - result.taxAmount/roundedPrice) * (1 - result.channelCommission/roundedPrice)) - result.hpp) / (roundedPrice * (1 - result.taxAmount/roundedPrice) * (1 - result.channelCommission/roundedPrice))) * 100
        }
      }

      onPriceCalculated(result)
    } catch (error) {
      console.error('Error calculating price:', error)
      toast.error('Error calculating price')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Calculation Method</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                calculationMethod === 'strategy' 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setCalculationMethod('strategy')}
            >
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-5 w-5 text-blue-600" />
                <span className="font-medium">Strategy-Based</span>
              </div>
              <p className="text-sm text-gray-600">Use predefined pricing strategies</p>
            </div>
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                calculationMethod === 'margin' 
                  ? 'border-green-500 bg-green-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setCalculationMethod('margin')}
            >
              <div className="flex items-center gap-2 mb-2">
                <Percent className="h-5 w-5 text-green-600" />
                <span className="font-medium">Target Margin</span>
              </div>
              <p className="text-sm text-gray-600">Set specific profit margin</p>
            </div>
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                calculationMethod === 'validate' 
                  ? 'border-purple-500 bg-purple-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setCalculationMethod('validate')}
            >
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-purple-600" />
                <span className="font-medium">Price Validation</span>
              </div>
              <p className="text-sm text-gray-600">Validate existing price</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {calculationMethod === 'strategy' && (
        <Card>
          <CardHeader>
            <CardTitle>Strategy</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedStrategy} onValueChange={setSelectedStrategy}>
              <SelectTrigger>
                <SelectValue placeholder="Select a pricing strategy" />
              </SelectTrigger>
              <SelectContent>
                {strategies.map((strategy) => (
                  <SelectItem key={strategy.name} value={strategy.name}>
                    {strategy.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {calculationMethod === 'margin' && (
        <Card>
          <CardHeader>
            <CardTitle>Margin</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Margin Type</Label>
                <Select value={marginType} onValueChange={(value) => setMarginType(value as 'percentage' | 'amount')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select margin type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="amount">Fixed Amount (Rp)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Input Value</Label>
                <Input type="number" value={inputValue} onChange={(e) => setInputValue(e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Tax Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="tax-enabled">Enable Tax Calculation</Label>
            <Switch 
              id="tax-enabled"
              checked={Boolean(taxEnabled)} 
              onCheckedChange={(checked) => setTaxEnabled(Boolean(checked))}
            />
          </div>
          {taxEnabled && (
            <div className="space-y-3 pl-4 border-l-2 border-blue-200">
              <div>
                <Label>Custom Tax Rate (%)</Label>
                <Input 
                  type="number" 
                  value={customTaxRate} 
                  onChange={(e) => setCustomTaxRate(e.target.value)}
                  placeholder="11"
                  className="mt-1"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Sales Channel & Commission
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="channel-enabled">Enable Sales Channel Commission</Label>
            <Switch 
              id="channel-enabled"
              checked={Boolean(salesChannelEnabled)} 
              onCheckedChange={(checked) => setSalesChannelEnabled(Boolean(checked))}
            />
          </div>
          {salesChannelEnabled && (
            <div className="space-y-3 pl-4 border-l-2 border-green-200">
              <div>
                <Label>Sales Channel</Label>
                <Select value={selectedChannel} onValueChange={setSelectedChannel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sales channel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no-channel">No Channel</SelectItem>
                    {salesChannels.map((channel) => (
                      <SelectItem key={channel.id} value={channel.id}>
                        {channel.name} ({channel.commission}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Commission Rate (%)</Label>
                <Input 
                  type="number" 
                  value={customCommissionRate} 
                  onChange={(e) => setCustomCommissionRate(e.target.value)}
                  disabled={selectedChannel !== 'no-channel'}
                  className="mt-1"
                />
                {selectedChannel !== 'no-channel' && (
                  <p className="text-xs text-gray-500 mt-1">
                    Commission rate is automatically set by selected channel
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Price Rounding
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="rounding-enabled">Enable Price Rounding</Label>
            <Switch 
              id="rounding-enabled"
              checked={Boolean(roundingEnabled)} 
              onCheckedChange={(checked) => setRoundingEnabled(Boolean(checked))}
            />
          </div>
          {roundingEnabled && (
            <div className="space-y-3 pl-4 border-l-2 border-purple-200">
              <div>
                <Label>Rounding Step</Label>
                <Select value={roundingStep} onValueChange={(value) => setRoundingStep(value as '500' | '1000')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select rounding step" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="500">Round to nearest 500</SelectItem>
                    <SelectItem value="1000">Round to nearest 1,000</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">
                  Prices will be rounded to the nearest {roundingStep === '500' ? '500' : '1,000'} rupiah
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button 
          onClick={handleCalculatePrice}
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          <Calculator className="h-4 w-4 mr-2" />
          {loading ? 'Calculating...' : 'Calculate Price'}
        </Button>
      </div>
    </div>
  )
}
