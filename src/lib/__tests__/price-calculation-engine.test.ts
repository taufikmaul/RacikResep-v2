import { PriceCalculationEngine, PriceCalculationInput } from '../price-calculation-engine'

describe('PriceCalculationEngine', () => {
  const baseInput = {
    hpp: 10000,
    taxRate: 11,
    commissionRate: 5,
    constraints: {
      minProfitMargin: 5,
      maxHppPercentage: 80
    }
  }

  describe('Profit from HPP calculations', () => {
    test('should calculate correct selling price with percentage profit from HPP', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-hpp',
        value: 50, // 50% profit
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Expected: HPP 10,000 + 50% profit = 15,000 net sales
      // Selling price = 15,000 / (1 - 0.05) = 15,789 (before tax)
      // Customer payment = 15,789 * 1.11 = 17,526
      expect(result.netSales).toBe(15000)
      expect(result.grossProfit).toBe(5000)
      expect(result.profitPercentage).toBe(33.33) // 5000/15000 * 100
      expect(result.isValid).toBe(true)
    })

    test('should calculate correct selling price with amount profit from HPP', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-hpp',
        value: 5000, // Rp 5,000 profit
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.netSales).toBe(15000)
      expect(result.grossProfit).toBe(5000)
      expect(result.profitPercentage).toBe(33.33)
    })

    test('should calculate correct selling price with multiplier profit from HPP', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-hpp',
        value: 1.5, // 1.5x multiplier
        valueType: 'multiplier'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Expected: HPP 10,000 * 1.5 = 15,000 profit
      // Net sales = 10,000 + 15,000 = 25,000
      expect(result.netSales).toBe(25000)
      expect(result.grossProfit).toBe(15000)
      expect(result.profitPercentage).toBe(60) // 15000/25000 * 100
    })
  })

  describe('Profit from Net Sales calculations', () => {
    test('should calculate correct selling price with percentage profit from net sales', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-net-sales',
        value: 30, // 30% profit margin
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Expected: net sales = hpp / (1 - 0.30) = 10,000 / 0.70 = 14,286
      // Profit = 14,286 - 10,000 = 4,286
      expect(Math.round(result.netSales)).toBe(14286)
      expect(Math.round(result.grossProfit)).toBe(4286)
      expect(result.profitPercentage).toBe(30)
    })

    test('should handle edge case with 100% profit margin', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-net-sales',
        value: 100, // 100% profit margin (impossible)
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // This should result in division by zero or infinite values
      expect(result.isValid).toBe(false)
      expect(result.warnings.length).toBeGreaterThan(0)
    })
  })

  describe('HPP Constraint calculations', () => {
    test('should calculate selling price based on maximum HPP percentage', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'hpp-constraint',
        value: 60, // Max 60% HPP of net sales
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Expected: net sales = hpp / (60/100) = 10,000 / 0.60 = 16,667
      expect(Math.round(result.netSales)).toBe(16667)
      expect(Math.round(result.hppPercentageOfNetSales)).toBe(60)
    })
  })

  describe('Manual calculations', () => {
    test('should calculate correctly from manual selling price', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'manual-selling-price',
        value: 20000,
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.sellingPrice).toBe(20000)
      // Net sales = 20,000 - (20,000 * 0.05) = 19,000
      expect(result.netSales).toBe(19000)
      // Profit = 19,000 - 10,000 = 9,000
      expect(result.grossProfit).toBe(9000)
    })

    test('should calculate correctly from customer payment', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'manual-customer-payment',
        value: 22200, // Customer pays this amount including tax
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Selling price = 22,200 / 1.11 = 20,000
      expect(result.sellingPrice).toBe(20000)
      expect(result.customerPayment).toBe(22200)
    })
  })

  describe('Validation and constraints', () => {
    test('should warn when profit margin is below minimum', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'manual-selling-price',
        value: 10500, // Very low selling price
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.warnings.some(w => w.includes('Profit margin'))).toBe(true)
    })

    test('should warn when HPP percentage exceeds maximum', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'manual-selling-price',
        value: 11000, // HPP will be > 80% of net sales
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.warnings.some(w => w.includes('HPP percentage'))).toBe(true)
    })

    test('should mark as invalid when profit is negative', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'manual-selling-price',
        value: 9000, // Below HPP
        valueType: 'amount'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.isValid).toBe(false)
      expect(result.warnings.some(w => w.includes('Negative profit'))).toBe(true)
    })
  })

  describe('Edge cases and error handling', () => {
    test('should handle zero HPP', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        hpp: 0,
        method: 'profit-from-hpp',
        value: 50,
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.isValid).toBe(true)
      expect(result.hpp).toBe(0)
    })

    test('should handle negative values gracefully', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'profit-from-hpp',
        value: -10,
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.isValid).toBe(false)
      expect(result.warnings.length).toBeGreaterThan(0)
    })

    test('should handle invalid calculation method', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        method: 'invalid-method' as any,
        value: 50,
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      expect(result.isValid).toBe(false)
      expect(result.warnings.some(w => w.includes('Unknown calculation method'))).toBe(true)
    })
  })

  describe('Precision and rounding', () => {
    test('should maintain precision in calculations', () => {
      const input: PriceCalculationInput = {
        ...baseInput,
        hpp: 12345.67,
        method: 'profit-from-hpp',
        value: 33.33,
        valueType: 'percentage'
      }

      const result = PriceCalculationEngine.calculate(input)
      
      // Check that calculations are precise and properly rounded
      expect(typeof result.sellingPrice).toBe('number')
      expect(typeof result.netSales).toBe('number')
      expect(typeof result.grossProfit).toBe('number')
      expect(result.profitPercentage).toBeCloseTo(25, 1) // Should be close to 25%
    })
  })
})
