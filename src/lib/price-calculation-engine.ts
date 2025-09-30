export interface PriceCalculationResult {
  hpp: number
  sellingPrice: number
  netSales: number
  grossProfit: number
  profitPercentage: number
  taxAmount: number
  channelCommission: number
  customerPayment: number
  hppPercentageOfNetSales: number
  grossProfitPercentageOfNetSales: number
  method: string
  isValid: boolean
  warnings: string[]
}

export interface PriceConstraints {
  minProfitMargin?: number
  maxHppPercentage?: number
  minSellingPrice?: number
  maxSellingPrice?: number
}

export interface PriceCalculationInput {
  hpp: number
  method: 'profit-from-net-sales' | 'profit-from-hpp' | 'hpp-constraint' | 'net-sales-target' | 'manual-selling-price' | 'manual-customer-payment'
  value: number
  valueType: 'amount' | 'percentage' | 'multiplier'
  taxRate: number
  commissionRate: number
  constraints?: PriceConstraints
}

export class PriceCalculationEngine {
  static calculate(input: PriceCalculationInput): PriceCalculationResult {
    const { hpp, method, value, valueType, taxRate, commissionRate, constraints } = input
    
    let result: PriceCalculationResult = {
      hpp: 0,
      sellingPrice: 0,
      netSales: 0,
      grossProfit: 0,
      profitPercentage: 0,
      taxAmount: 0,
      channelCommission: 0,
      customerPayment: 0,
      hppPercentageOfNetSales: 0,
      grossProfitPercentageOfNetSales: 0,
      method,
      isValid: true,
      warnings: []
    }

    try {
      switch (method) {
        case 'profit-from-net-sales':
          result = this.calculateFromProfitTargetNetSales(hpp, value, valueType, taxRate, commissionRate)
          break
        case 'profit-from-hpp':
          result = this.calculateFromProfitTargetHpp(hpp, value, valueType, taxRate, commissionRate)
          break
        case 'hpp-constraint':
          result = this.calculateFromHppConstraint(hpp, value, taxRate, commissionRate)
          break
        case 'net-sales-target':
          result = this.calculateFromNetSalesTarget(hpp, value, valueType, taxRate, commissionRate)
          break
        case 'manual-selling-price':
          result = this.calculateFromSellingPrice(hpp, value, taxRate, commissionRate)
          break
        case 'manual-customer-payment':
          result = this.calculateFromCustomerPayment(hpp, value, taxRate, commissionRate)
          break
        default:
          throw new Error(`Unknown calculation method: ${method}`)
      }

      result.method = method
      result = this.validateResult(result, constraints)
      
    } catch (error) {
      result.isValid = false
      result.warnings.push(error instanceof Error ? error.message : 'Calculation error')
    }

    return result
  }

  private static calculateFromProfitTargetNetSales(
    hpp: number, 
    profitTarget: number, 
    valueType: 'amount' | 'percentage' | 'multiplier',
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    let targetProfit: number
    
    if (valueType === 'amount') {
      targetProfit = profitTarget
    } else if (valueType === 'percentage') {
      // Validate percentage is not 100% or higher (impossible)
      if (profitTarget >= 100) {
        throw new Error('Profit margin cannot be 100% or higher')
      }
      // For percentage, we need to solve: profit = netSales * (profitTarget/100)
      // profit = netSales - hpp
      // So: netSales * (profitTarget/100) = netSales - hpp
      // netSales * (1 - profitTarget/100) = hpp
      // netSales = hpp / (1 - profitTarget/100)
      const netSales = hpp / (1 - profitTarget / 100)
      targetProfit = netSales - hpp
    } else { // multiplier
      targetProfit = hpp * profitTarget
    }

    const netSales = hpp + targetProfit
    // Selling price calculation: netSales = sellingPrice * (1 - commissionRate/100)
    // So: sellingPrice = netSales / (1 - commissionRate/100)
    const sellingPrice = netSales / (1 - commissionRate / 100)
    
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static calculateFromProfitTargetHpp(
    hpp: number, 
    profitTarget: number, 
    valueType: 'amount' | 'percentage' | 'multiplier',
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    let targetProfit: number
    
    if (valueType === 'amount') {
      targetProfit = profitTarget
    } else if (valueType === 'percentage') {
      targetProfit = hpp * (profitTarget / 100)
    } else { // multiplier
      targetProfit = hpp * profitTarget
    }

    const netSales = hpp + targetProfit
    // Selling price calculation: netSales = sellingPrice * (1 - commissionRate/100)
    // So: sellingPrice = netSales / (1 - commissionRate/100)
    const sellingPrice = netSales / (1 - commissionRate / 100)
    
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static calculateFromHppConstraint(
    hpp: number, 
    maxHppPercentage: number,
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    // maxHppPercentage is the maximum percentage of HPP vs Net Sales
    // hpp / netSales <= maxHppPercentage / 100
    // netSales >= hpp / (maxHppPercentage / 100)
    const minNetSales = hpp / (maxHppPercentage / 100)
    // Selling price calculation: netSales = sellingPrice * (1 - commissionRate/100)
    // So: sellingPrice = netSales / (1 - commissionRate/100)
    const sellingPrice = minNetSales / (1 - commissionRate / 100)
    
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static calculateFromNetSalesTarget(
    hpp: number, 
    netSalesTarget: number, 
    valueType: 'amount' | 'percentage' | 'multiplier',
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    let targetNetSales: number
    
    if (valueType === 'amount') {
      targetNetSales = netSalesTarget
    } else if (valueType === 'multiplier') {
      targetNetSales = hpp * netSalesTarget
    } else { // percentage - not typically used for net sales target
      targetNetSales = hpp * (netSalesTarget / 100)
    }

    // Selling price calculation: netSales = sellingPrice * (1 - commissionRate/100)
    // So: sellingPrice = netSales / (1 - commissionRate/100)
    const sellingPrice = targetNetSales / (1 - commissionRate / 100)
    
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static calculateFromSellingPrice(
    hpp: number, 
    sellingPrice: number,
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static calculateFromCustomerPayment(
    hpp: number, 
    customerPayment: number,
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    // Customer payment is the final amount including tax
    // customerPayment = sellingPrice + tax
    // tax = sellingPrice * taxRate / 100
    // customerPayment = sellingPrice * (1 + taxRate / 100)
    // sellingPrice = customerPayment / (1 + taxRate / 100)
    const sellingPrice = customerPayment / (1 + taxRate / 100)
    
    return this.buildResult(hpp, sellingPrice, taxRate, commissionRate)
  }

  private static buildResult(
    hpp: number, 
    sellingPrice: number, 
    taxRate: number, 
    commissionRate: number
  ): PriceCalculationResult {
    // Validate inputs
    if (hpp < 0 || sellingPrice < 0 || taxRate < 0 || commissionRate < 0) {
      throw new Error('Invalid input: negative values not allowed')
    }

    const taxAmount = sellingPrice * (taxRate / 100)
    const channelCommission = sellingPrice * (commissionRate / 100)
    const customerPayment = sellingPrice + taxAmount
    const netSales = sellingPrice - channelCommission
    const grossProfit = netSales - hpp
    const profitPercentage = netSales > 0 ? (grossProfit / netSales) * 100 : 0
    const hppPercentageOfNetSales = netSales > 0 ? (hpp / netSales) * 100 : 0
    const grossProfitPercentageOfNetSales = netSales > 0 ? (grossProfit / netSales) * 100 : 0

    return {
      hpp: Math.round(hpp),
      sellingPrice: Math.round(sellingPrice),
      netSales: Math.round(netSales),
      grossProfit: Math.round(grossProfit),
      profitPercentage: Math.round(profitPercentage * 100) / 100,
      taxAmount: Math.round(taxAmount),
      channelCommission: Math.round(channelCommission),
      customerPayment: Math.round(customerPayment),
      hppPercentageOfNetSales: Math.round(hppPercentageOfNetSales * 100) / 100,
      grossProfitPercentageOfNetSales: Math.round(grossProfitPercentageOfNetSales * 100) / 100,
      method: '',
      isValid: true,
      warnings: []
    }
  }

  private static validateResult(
    result: PriceCalculationResult, 
    constraints?: PriceConstraints
  ): PriceCalculationResult {
    if (!constraints) return result

    const warnings: string[] = [...result.warnings]

    if (constraints.minProfitMargin && result.profitPercentage < constraints.minProfitMargin) {
      warnings.push(`Profit margin (${result.profitPercentage}%) is below minimum (${constraints.minProfitMargin}%)`)
    }

    if (constraints.maxHppPercentage && result.hppPercentageOfNetSales > constraints.maxHppPercentage) {
      warnings.push(`HPP percentage (${result.hppPercentageOfNetSales}%) exceeds maximum (${constraints.maxHppPercentage}%)`)
    }

    if (constraints.minSellingPrice && result.sellingPrice < constraints.minSellingPrice) {
      warnings.push(`Selling price (${result.sellingPrice}) is below minimum (${constraints.minSellingPrice})`)
    }

    if (constraints.maxSellingPrice && result.sellingPrice > constraints.maxSellingPrice) {
      warnings.push(`Selling price (${result.sellingPrice}) exceeds maximum (${constraints.maxSellingPrice})`)
    }

    if (result.grossProfit < 0) {
      warnings.push('Negative profit - selling price is below cost')
      result.isValid = false
    }

    return { ...result, warnings }
  }

  static formatCurrency(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  static formatPercentage(percentage: number): string {
    return `${percentage.toFixed(2)}%`
  }
}
