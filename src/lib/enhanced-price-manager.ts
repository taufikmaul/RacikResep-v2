import { PriceCalculationEngine, PriceCalculationInput, PriceCalculationResult, PriceConstraints } from './price-calculation-engine'

export interface MarketAnalysis {
  competitorPrices: number[]
  marketAverage: number
  pricePosition: 'below' | 'at' | 'above'
  recommendedRange: {
    min: number
    max: number
  }
}

export interface PricingStrategy {
  name: string
  description: string
  multiplier: number
  targetMargin: number
  riskLevel: 'low' | 'medium' | 'high'
}

export interface EnhancedPriceResult extends PriceCalculationResult {
  strategy?: PricingStrategy
  marketAnalysis?: MarketAnalysis
  profitability: 'excellent' | 'good' | 'acceptable' | 'poor' | 'loss'
  recommendations: string[]
  breakEvenAnalysis: {
    breakEvenPrice: number
    safetyMargin: number
    minimumViablePrice: number
  }
}

export class EnhancedPriceManager {
  private static readonly PRICING_STRATEGIES: PricingStrategy[] = [
    {
      name: 'Conservative',
      description: 'Low risk, steady profit margins',
      multiplier: 1.3,
      targetMargin: 23,
      riskLevel: 'low'
    },
    {
      name: 'Balanced',
      description: 'Moderate risk, competitive pricing',
      multiplier: 1.5,
      targetMargin: 33,
      riskLevel: 'medium'
    },
    {
      name: 'Aggressive',
      description: 'Higher margins, premium positioning',
      multiplier: 2.0,
      targetMargin: 50,
      riskLevel: 'high'
    },
    {
      name: 'Market Penetration',
      description: 'Lower margins to gain market share',
      multiplier: 1.15,
      targetMargin: 13,
      riskLevel: 'medium'
    },
    {
      name: 'Premium',
      description: 'Luxury positioning with high margins',
      multiplier: 2.5,
      targetMargin: 60,
      riskLevel: 'high'
    }
  ]

  static calculateEnhancedPrice(
    hpp: number,
    strategy: string,
    taxRate: number = 11,
    commissionRate: number = 0,
    constraints?: PriceConstraints,
    marketData?: { competitorPrices: number[] }
  ): EnhancedPriceResult {
    const selectedStrategy = this.PRICING_STRATEGIES.find(s => s.name === strategy) || this.PRICING_STRATEGIES[1]
    
    // Calculate base price using the strategy - use net sales method for accurate margin targeting
    const input: PriceCalculationInput = {
      hpp,
      method: 'profit-from-net-sales',
      value: selectedStrategy.targetMargin,
      valueType: 'percentage',
      taxRate,
      commissionRate,
      constraints: {
        minProfitMargin: 5,
        maxHppPercentage: 85,
        ...constraints
      }
    }

    const baseResult = PriceCalculationEngine.calculate(input)
    
    // Enhance with additional analysis
    const breakEvenAnalysis = this.calculateBreakEvenAnalysis(hpp, taxRate, commissionRate)
    const marketAnalysis = marketData ? this.analyzeMarketPosition(baseResult.sellingPrice, marketData.competitorPrices) : undefined
    const profitability = this.assessProfitability(baseResult.profitPercentage)
    const recommendations = this.generateRecommendations(baseResult, selectedStrategy, marketAnalysis)

    return {
      ...baseResult,
      strategy: selectedStrategy,
      marketAnalysis,
      profitability,
      recommendations,
      breakEvenAnalysis
    }
  }

  static calculateOptimalPriceWithMarginType(
    hpp: number,
    targetProfitMargin: number,
    marginType: 'percentage' | 'amount',
    marketConstraints: {
      maxPrice?: number
      minPrice?: number
      competitorPrices?: number[]
    },
    taxRate: number = 11,
    commissionRate: number = 0
  ): EnhancedPriceResult {
    // Calculate base price using the appropriate method based on margin type
    const input: PriceCalculationInput = {
      hpp,
      method: 'profit-from-net-sales',
      value: targetProfitMargin,
      valueType: marginType === 'percentage' ? 'percentage' : 'amount',
      taxRate,
      commissionRate,
      constraints: {
        minProfitMargin: marginType === 'percentage' ? 5 : 1000,
        maxHppPercentage: 85,
        minSellingPrice: marketConstraints.minPrice,
        maxSellingPrice: marketConstraints.maxPrice
      }
    }

    const baseResult = PriceCalculationEngine.calculate(input)
    
    // Find the closest strategy for display purposes
    let closestStrategy = this.PRICING_STRATEGIES[1] // Default to Balanced
    
    if (marginType === 'percentage') {
      closestStrategy = this.PRICING_STRATEGIES.find(s => 
        Math.abs(s.targetMargin - targetProfitMargin) < 5
      ) || this.PRICING_STRATEGIES[1]
    } else {
      // For fixed amount, calculate equivalent percentage and find closest strategy
      const equivalentPercentage = (targetProfitMargin / (hpp + targetProfitMargin)) * 100
      closestStrategy = this.PRICING_STRATEGIES.reduce((best, current) => {
        const bestDiff = Math.abs(best.targetMargin - equivalentPercentage)
        const currentDiff = Math.abs(current.targetMargin - equivalentPercentage)
        return currentDiff < bestDiff ? current : best
      })
    }

    // Enhance with additional analysis
    const breakEvenAnalysis = this.calculateBreakEvenAnalysis(hpp, taxRate, commissionRate)
    const marketAnalysis = marketConstraints.competitorPrices ? this.analyzeMarketPosition(baseResult.sellingPrice, marketConstraints.competitorPrices) : undefined
    const profitability = this.assessProfitability(baseResult.profitPercentage)
    const recommendations = this.generateRecommendationsForMarginType(baseResult, closestStrategy, marginType, targetProfitMargin, marketAnalysis)

    return {
      ...baseResult,
      strategy: closestStrategy,
      marketAnalysis,
      profitability,
      recommendations,
      breakEvenAnalysis
    }
  }

  static calculateOptimalPrice(
    hpp: number,
    targetProfitMargin: number,
    marketConstraints: {
      maxPrice?: number
      minPrice?: number
      competitorPrices?: number[]
    },
    taxRate: number = 11,
    commissionRate: number = 0
  ): EnhancedPriceResult {
    // Start with target margin
    let optimalStrategy = this.PRICING_STRATEGIES.find(s => 
      Math.abs(s.targetMargin - targetProfitMargin) < 5
    ) || this.PRICING_STRATEGIES[1]

    // Adjust based on market constraints
    if (marketConstraints.competitorPrices && marketConstraints.competitorPrices.length > 0) {
      const marketAvg = marketConstraints.competitorPrices.reduce((a, b) => a + b, 0) / marketConstraints.competitorPrices.length
      const hppMultiplier = marketAvg / hpp
      
      // Find strategy closest to market positioning
      optimalStrategy = this.PRICING_STRATEGIES.reduce((best, current) => {
        const bestDiff = Math.abs(best.multiplier - hppMultiplier)
        const currentDiff = Math.abs(current.multiplier - hppMultiplier)
        return currentDiff < bestDiff ? current : best
      })
    }

    return this.calculateEnhancedPrice(
      hpp,
      optimalStrategy.name,
      taxRate,
      commissionRate,
      {
        minSellingPrice: marketConstraints.minPrice,
        maxSellingPrice: marketConstraints.maxPrice,
        minProfitMargin: 5
      },
      marketConstraints.competitorPrices ? { competitorPrices: marketConstraints.competitorPrices } : undefined
    )
  }

  static validatePricingDecision(
    hpp: number,
    proposedPrice: number,
    taxRate: number = 11,
    commissionRate: number = 0
  ): {
    isValid: boolean
    warnings: string[]
    suggestions: string[]
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
  } {
    const input: PriceCalculationInput = {
      hpp,
      method: 'manual-selling-price',
      value: proposedPrice,
      valueType: 'amount',
      taxRate,
      commissionRate
    }

    const result = PriceCalculationEngine.calculate(input)
    const warnings: string[] = []
    const suggestions: string[] = []
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'

    // Analyze profit margin
    if (result.profitPercentage < 0) {
      warnings.push('Selling price results in a loss')
      suggestions.push('Increase selling price above HPP + costs')
      riskLevel = 'critical'
    } else if (result.profitPercentage < 10) {
      warnings.push('Very low profit margin (below 10%)')
      suggestions.push('Consider increasing price for better profitability')
      riskLevel = 'high'
    } else if (result.profitPercentage < 20) {
      warnings.push('Low profit margin (below 20%)')
      suggestions.push('Review pricing strategy for improved margins')
      riskLevel = 'medium'
    }

    // Analyze HPP percentage
    if (result.hppPercentageOfNetSales > 80) {
      warnings.push('HPP represents more than 80% of net sales')
      suggestions.push('Consider cost reduction or price increase')
      if (riskLevel === 'low') riskLevel = 'medium'
    }

    // Check for unrealistic pricing
    const hppMultiplier = proposedPrice / hpp
    if (hppMultiplier > 5) {
      warnings.push('Price is more than 5x the HPP - may be too high for market')
      suggestions.push('Review market positioning and competitor prices')
      if (riskLevel === 'low') riskLevel = 'medium'
    }

    return {
      isValid: result.isValid && warnings.length === 0,
      warnings,
      suggestions,
      riskLevel
    }
  }

  private static calculateBreakEvenAnalysis(
    hpp: number,
    taxRate: number,
    commissionRate: number
  ) {
    // Break-even price (no profit)
    const breakEvenPrice = hpp / (1 - commissionRate / 100)
    
    // Minimum viable price (5% profit margin)
    const minViableNetSales = hpp / 0.95
    const minimumViablePrice = minViableNetSales / (1 - commissionRate / 100)
    
    // Safety margin
    const safetyMargin = ((minimumViablePrice - breakEvenPrice) / breakEvenPrice) * 100

    return {
      breakEvenPrice: Math.round(breakEvenPrice),
      safetyMargin: Math.round(safetyMargin * 100) / 100,
      minimumViablePrice: Math.round(minimumViablePrice)
    }
  }

  private static analyzeMarketPosition(
    sellingPrice: number,
    competitorPrices: number[]
  ): MarketAnalysis {
    const marketAverage = competitorPrices.reduce((a, b) => a + b, 0) / competitorPrices.length
    const sortedPrices = [...competitorPrices].sort((a, b) => a - b)
    
    let pricePosition: 'below' | 'at' | 'above'
    if (sellingPrice < marketAverage * 0.95) {
      pricePosition = 'below'
    } else if (sellingPrice > marketAverage * 1.05) {
      pricePosition = 'above'
    } else {
      pricePosition = 'at'
    }

    const recommendedRange = {
      min: sortedPrices[Math.floor(sortedPrices.length * 0.25)], // 25th percentile
      max: sortedPrices[Math.floor(sortedPrices.length * 0.75)]  // 75th percentile
    }

    return {
      competitorPrices,
      marketAverage: Math.round(marketAverage),
      pricePosition,
      recommendedRange: {
        min: Math.round(recommendedRange.min),
        max: Math.round(recommendedRange.max)
      }
    }
  }

  private static assessProfitability(profitPercentage: number): 'excellent' | 'good' | 'acceptable' | 'poor' | 'loss' {
    if (profitPercentage < 0) return 'loss'
    if (profitPercentage < 10) return 'poor'
    if (profitPercentage < 25) return 'acceptable'
    if (profitPercentage < 50) return 'good'
    return 'excellent'
  }

  private static generateRecommendations(
    result: PriceCalculationResult,
    strategy: PricingStrategy,
    marketAnalysis?: MarketAnalysis
  ): string[] {
    const recommendations: string[] = []

    // Profitability recommendations
    if (result.profitPercentage < 15) {
      recommendations.push('Consider increasing price or reducing costs to improve profitability')
    } else if (result.profitPercentage > 60) {
      recommendations.push('High margins achieved - monitor market acceptance')
    }

    // Market positioning recommendations
    if (marketAnalysis) {
      if (marketAnalysis.pricePosition === 'above' && strategy.riskLevel === 'low') {
        recommendations.push('Price is above market average - ensure value proposition justifies premium')
      } else if (marketAnalysis.pricePosition === 'below' && strategy.riskLevel === 'high') {
        recommendations.push('Price is below market average - opportunity to increase margins')
      }
      
      // Add market-specific recommendations
      recommendations.push(`Market analysis shows average competitor price at ${PriceCalculationEngine.formatCurrency(marketAnalysis.marketAverage)}`)
    }

    // Strategy-specific recommendations
    switch (strategy.name) {
      case 'Conservative':
        recommendations.push('Stable pricing strategy - monitor costs regularly')
        break
      case 'Aggressive':
        recommendations.push('High-margin strategy - ensure product quality supports premium pricing')
        break
      case 'Market Penetration':
        recommendations.push('Low-margin strategy - plan for volume increases to maintain profitability')
        break
    }

    return recommendations
  }

  private static generateRecommendationsForMarginType(
    result: PriceCalculationResult,
    strategy: PricingStrategy,
    marginType: 'percentage' | 'amount',
    targetValue: number,
    marketAnalysis?: MarketAnalysis
  ): string[] {
    const recommendations: string[] = []

    // Margin type specific recommendations
    if (marginType === 'percentage') {
      if (targetValue < 15) {
        recommendations.push('Low percentage margin target - consider if this meets your profitability goals')
      } else if (targetValue > 60) {
        recommendations.push('High percentage margin target - ensure market can support premium pricing')
      }
      recommendations.push(`Target margin of ${targetValue}% achieved with selling price of ${PriceCalculationEngine.formatCurrency(result.sellingPrice)}`)
    } else {
      const equivalentPercentage = Math.round(result.profitPercentage * 100) / 100
      recommendations.push(`Fixed profit of ${PriceCalculationEngine.formatCurrency(targetValue)} achieved (${equivalentPercentage}% margin)`)
      
      if (targetValue < result.hpp * 0.1) {
        recommendations.push('Low fixed profit amount - consider increasing for better business sustainability')
      } else if (targetValue > result.hpp * 1.0) {
        recommendations.push('High fixed profit amount - monitor market acceptance of premium pricing')
      }
    }

    // Profitability recommendations
    if (result.profitPercentage < 15) {
      recommendations.push('Consider increasing target to improve profitability')
    } else if (result.profitPercentage > 60) {
      recommendations.push('Excellent margins achieved - monitor market acceptance')
    }

    // Market positioning recommendations
    if (marketAnalysis) {
      if (marketAnalysis.pricePosition === 'above') {
        recommendations.push('Price is above market average - ensure value proposition justifies premium')
      } else if (marketAnalysis.pricePosition === 'below') {
        recommendations.push('Price is below market average - opportunity to increase margins')
      }
      
      recommendations.push(`Market analysis shows average competitor price at ${PriceCalculationEngine.formatCurrency(marketAnalysis.marketAverage)}`)
    }

    return recommendations
  }

  static getAllStrategies(): PricingStrategy[] {
    return [...this.PRICING_STRATEGIES]
  }

  static getStrategyByName(name: string): PricingStrategy | undefined {
    return this.PRICING_STRATEGIES.find(s => s.name === name)
  }
}
