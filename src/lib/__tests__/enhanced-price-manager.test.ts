import { EnhancedPriceManager } from '../enhanced-price-manager'

describe('EnhancedPriceManager', () => {
  const baseHpp = 10000
  const defaultTaxRate = 11
  const defaultCommissionRate = 5

  describe('Pricing Strategies', () => {
    test('should calculate conservative pricing correctly', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Conservative',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.strategy?.name).toBe('Conservative')
      expect(result.strategy?.targetMargin).toBe(23)
      expect(result.profitPercentage).toBeCloseTo(23, 1)
      expect(result.profitability).toBe('acceptable')
    })

    test('should calculate balanced pricing correctly', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Balanced',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.strategy?.name).toBe('Balanced')
      expect(result.strategy?.targetMargin).toBe(33)
      expect(result.profitPercentage).toBeCloseTo(33, 1)
      expect(result.profitability).toBe('good')
    })

    test('should calculate aggressive pricing correctly', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Aggressive',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.strategy?.name).toBe('Aggressive')
      expect(result.strategy?.targetMargin).toBe(50)
      expect(result.profitPercentage).toBeCloseTo(50, 1)
      expect(result.profitability).toBe('excellent')
    })

    test('should default to balanced strategy for unknown strategy', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'NonExistentStrategy',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.strategy?.name).toBe('Balanced')
    })
  })

  describe('Market Analysis', () => {
    test('should analyze market position correctly', () => {
      const competitorPrices = [15000, 16000, 17000, 18000, 19000]
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Balanced',
        defaultTaxRate,
        defaultCommissionRate,
        undefined,
        { competitorPrices }
      )

      expect(result.marketAnalysis).toBeDefined()
      expect(result.marketAnalysis?.competitorPrices).toEqual(competitorPrices)
      expect(result.marketAnalysis?.marketAverage).toBe(17000)
      expect(result.marketAnalysis?.pricePosition).toMatch(/below|at|above/)
      expect(result.marketAnalysis?.recommendedRange.min).toBeLessThan(
        result.marketAnalysis?.recommendedRange.max!
      )
    })

    test('should handle market analysis without competitor data', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Conservative',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.marketAnalysis).toBeUndefined()
    })
  })

  describe('Break-even Analysis', () => {
    test('should calculate break-even analysis correctly', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Conservative',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.breakEvenAnalysis).toBeDefined()
      expect(result.breakEvenAnalysis.breakEvenPrice).toBeGreaterThan(baseHpp)
      expect(result.breakEvenAnalysis.minimumViablePrice).toBeGreaterThan(
        result.breakEvenAnalysis.breakEvenPrice
      )
      expect(result.breakEvenAnalysis.safetyMargin).toBeGreaterThan(0)
    })
  })

  describe('Optimal Price Calculation', () => {
    test('should calculate optimal price based on target margin', () => {
      const result = EnhancedPriceManager.calculateOptimalPrice(
        baseHpp,
        30, // target 30% margin
        {},
        defaultTaxRate,
        defaultCommissionRate
      )

      // Should find a strategy close to the target margin (within 5%)
      expect(Math.abs(result.profitPercentage - 30)).toBeLessThan(5)
      expect(result.strategy).toBeDefined()
    })

    test('should consider market constraints in optimal pricing', () => {
      const competitorPrices = [15000, 16000, 17000, 18000, 19000]
      const result = EnhancedPriceManager.calculateOptimalPrice(
        baseHpp,
        25,
        {
          competitorPrices,
          maxPrice: 18000,
          minPrice: 14000
        },
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.sellingPrice).toBeGreaterThanOrEqual(14000)
      expect(result.sellingPrice).toBeLessThanOrEqual(18000)
      expect(result.marketAnalysis).toBeDefined()
    })
  })

  describe('Pricing Validation', () => {
    test('should validate profitable pricing decisions', () => {
      const validation = EnhancedPriceManager.validatePricingDecision(
        baseHpp,
        15000, // profitable price
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(validation.isValid).toBe(true)
      expect(validation.riskLevel).toMatch(/low|medium/)
      expect(validation.warnings.length).toBe(0)
    })

    test('should warn about low profit margins', () => {
      const validation = EnhancedPriceManager.validatePricingDecision(
        baseHpp,
        11000, // very low margin
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(validation.isValid).toBe(false)
      expect(validation.riskLevel).toMatch(/medium|high/)
      expect(validation.warnings.length).toBeGreaterThan(0)
      expect(validation.suggestions.length).toBeGreaterThan(0)
    })

    test('should flag loss-making prices as critical', () => {
      const validation = EnhancedPriceManager.validatePricingDecision(
        baseHpp,
        9000, // below HPP
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(validation.isValid).toBe(false)
      expect(validation.riskLevel).toBe('critical')
      expect(validation.warnings.some(w => w.includes('loss'))).toBe(true)
    })

    test('should warn about unrealistic high pricing', () => {
      const validation = EnhancedPriceManager.validatePricingDecision(
        baseHpp,
        60000, // 6x HPP
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(validation.riskLevel).toMatch(/medium|high/)
      expect(validation.warnings.some(w => w.includes('5x'))).toBe(true)
    })
  })

  describe('Strategy Management', () => {
    test('should return all available strategies', () => {
      const strategies = EnhancedPriceManager.getAllStrategies()
      
      expect(strategies.length).toBeGreaterThan(0)
      expect(strategies.every(s => s.name && s.description && s.multiplier && s.targetMargin)).toBe(true)
    })

    test('should find strategy by name', () => {
      const strategy = EnhancedPriceManager.getStrategyByName('Conservative')
      
      expect(strategy).toBeDefined()
      expect(strategy?.name).toBe('Conservative')
      expect(strategy?.riskLevel).toBe('low')
    })

    test('should return undefined for non-existent strategy', () => {
      const strategy = EnhancedPriceManager.getStrategyByName('NonExistent')
      
      expect(strategy).toBeUndefined()
    })
  })

  describe('Profitability Assessment', () => {
    test('should assess profitability levels correctly', () => {
      const lossResult = EnhancedPriceManager.calculateEnhancedPrice(baseHpp, 'Conservative')
      // Manually set a loss scenario for testing
      const testResult = { ...lossResult, profitPercentage: -5 }
      
      // Test different profitability levels through different strategies
      const conservativeResult = EnhancedPriceManager.calculateEnhancedPrice(baseHpp, 'Conservative')
      const aggressiveResult = EnhancedPriceManager.calculateEnhancedPrice(baseHpp, 'Aggressive')
      const premiumResult = EnhancedPriceManager.calculateEnhancedPrice(baseHpp, 'Premium')
      
      expect(conservativeResult.profitability).toMatch(/acceptable|good/)
      expect(aggressiveResult.profitability).toMatch(/good|excellent/)
      expect(premiumResult.profitability).toBe('excellent')
    })
  })

  describe('Recommendations', () => {
    test('should provide relevant recommendations', () => {
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Aggressive',
        defaultTaxRate,
        defaultCommissionRate
      )

      expect(result.recommendations).toBeDefined()
      expect(result.recommendations.length).toBeGreaterThan(0)
      expect(result.recommendations.every(r => typeof r === 'string')).toBe(true)
    })

    test('should include market-specific recommendations when market data is available', () => {
      const competitorPrices = [20000, 25000, 30000] // Higher than our aggressive pricing
      const result = EnhancedPriceManager.calculateEnhancedPrice(
        baseHpp,
        'Conservative',
        defaultTaxRate,
        defaultCommissionRate,
        undefined,
        { competitorPrices }
      )

      expect(result.recommendations.length).toBeGreaterThan(0)
      // Should have market-related recommendations
      expect(result.recommendations.some(r => r.includes('market') || r.includes('average'))).toBe(true)
    })
  })
})
