import { prisma } from './prisma'

export interface PriceChangeData {
  recipeId: string
  oldPrice: number
  newPrice: number
  changeType: 'cogs' | 'base_price' | 'selling_price' | 'margin'
  reason?: string
  businessId: string
}

export interface IngredientPriceChangeData {
  ingredientId: string
  oldPrice: number
  newPrice: number
  changeType: 'cost_per_unit' | 'purchase_price'
  reason?: string
  businessId: string
}

/**
 * Records a recipe price change in the price history
 */
export async function recordRecipePriceChange(data: PriceChangeData) {
  const priceChange = data.newPrice - data.oldPrice
  const percentageChange = data.oldPrice > 0 ? (priceChange / data.oldPrice) * 100 : 0

  try {
    const priceHistory = await prisma.recipePriceHistory.create({
      data: {
        recipeId: data.recipeId,
        oldPrice: data.oldPrice,
        newPrice: data.newPrice,
        priceChange,
        percentageChange,
        changeType: data.changeType,
        reason: data.reason,
        businessId: data.businessId,
      }
    })

    return priceHistory
  } catch (error) {
    console.error('Failed to record recipe price change:', error)
    throw error
  }
}

/**
 * Records an ingredient price change in the price history
 */
export async function recordIngredientPriceChange(data: IngredientPriceChangeData) {
  const priceChange = data.newPrice - data.oldPrice
  const percentageChange = data.oldPrice > 0 ? (priceChange / data.oldPrice) * 100 : 0

  try {
    const priceHistory = await prisma.ingredientPriceHistory.create({
      data: {
        ingredientId: data.ingredientId,
        oldPrice: data.oldPrice,
        newPrice: data.newPrice,
        priceChange,
        percentageChange,
        changeType: data.changeType,
        businessId: data.businessId,
      }
    })

    return priceHistory
  } catch (error) {
    console.error('Failed to record ingredient price change:', error)
    throw error
  }
}

/**
 * Gets the latest price history for a recipe
 */
export async function getRecipePriceHistory(recipeId: string, businessId: string, limit: number = 10) {
  try {
    const history = await prisma.recipePriceHistory.findMany({
      where: {
        recipeId,
        businessId,
      },
      orderBy: {
        changeDate: 'desc'
      },
      take: limit,
      include: {
        recipe: {
          select: {
            name: true,
            sku: true,
          }
        }
      }
    })

    return history
  } catch (error) {
    console.error('Failed to get recipe price history:', error)
    throw error
  }
}

/**
 * Gets the latest price history for an ingredient
 */
export async function getIngredientPriceHistory(ingredientId: string, businessId: string, limit: number = 10) {
  try {
    const history = await prisma.ingredientPriceHistory.findMany({
      where: {
        ingredientId,
        businessId,
      },
      orderBy: {
        changeDate: 'desc'
      },
      take: limit,
      include: {
        ingredient: {
          select: {
            name: true,
          }
        }
      }
    })

    return history
  } catch (error) {
    console.error('Failed to get ingredient price history:', error)
    throw error
  }
}

/**
 * Calculates if a recipe's base price should be updated based on COGS changes
 */
export function shouldUpdateBasePrice(
  oldCOGS: number, 
  newCOGS: number, 
  currentBasePrice: number,
  profitMarginPercent: number = 30
): { shouldUpdate: boolean; suggestedBasePrice: number; reason: string } {
  const cogsDifference = newCOGS - oldCOGS
  const cogsPercentageChange = oldCOGS > 0 ? Math.abs(cogsDifference / oldCOGS) * 100 : 0
  
  // Suggest update if COGS change is significant (>5%)
  const shouldUpdate = cogsPercentageChange >= 5
  
  // Calculate suggested base price with profit margin
  const suggestedBasePrice = newCOGS * (1 + profitMarginPercent / 100)
  
  let reason = ''
  if (shouldUpdate) {
    if (cogsDifference > 0) {
      reason = `COGS increased by ${cogsPercentageChange.toFixed(1)}% - consider updating base price to maintain profit margin`
    } else {
      reason = `COGS decreased by ${cogsPercentageChange.toFixed(1)}% - opportunity to improve competitiveness or maintain margins`
    }
  } else {
    reason = `COGS change (${cogsPercentageChange.toFixed(1)}%) is minimal - no immediate price update needed`
  }

  return {
    shouldUpdate,
    suggestedBasePrice,
    reason
  }
}

/**
 * Chain rule: Updates related recipes when an ingredient price changes
 */
export async function updateRelatedRecipePrices(ingredientId: string, businessId: string, reason: string) {
  try {
    // Find all recipes that use this ingredient
    const affectedRecipes = await prisma.recipe.findMany({
      where: {
        businessId,
        ingredients: {
          some: {
            ingredientId
          }
        }
      },
      include: {
        ingredients: {
          include: {
            ingredient: true,
            unit: true,
          }
        },
        subRecipes: {
          include: {
            subRecipe: true,
          }
        }
      }
    })

    const priceUpdates = []

    for (const recipe of affectedRecipes) {
      // Recalculate COGS for this recipe
      let newTotalCOGS = 0

      // Calculate ingredient costs
      for (const recipeIngredient of recipe.ingredients) {
        newTotalCOGS += recipeIngredient.quantity * recipeIngredient.ingredient.costPerUnit
      }

      // Calculate sub-recipe costs
      for (const subRecipe of recipe.subRecipes) {
        newTotalCOGS += subRecipe.quantity * subRecipe.subRecipe.cogsPerServing
      }

      // Add operational costs
      newTotalCOGS += recipe.laborCost + recipe.operationalCost + recipe.packagingCost

      const oldCOGS = recipe.totalCOGS
      const cogsDifference = newTotalCOGS - oldCOGS

      // Only update if there's a significant change (>1% or >1000 currency units)
      if (Math.abs(cogsDifference) > Math.max(oldCOGS * 0.01, 1000)) {
        // Calculate new margin (profit margin = (sellingPrice - cogsPerServing) / sellingPrice * 100)
        const newCogsPerServing = recipe.yield > 0 ? newTotalCOGS / recipe.yield : newTotalCOGS
        const oldMargin = recipe.sellingPrice > 0 ? ((recipe.sellingPrice - recipe.cogsPerServing) / recipe.sellingPrice) * 100 : 0
        const newMargin = recipe.sellingPrice > 0 ? ((recipe.sellingPrice - newCogsPerServing) / recipe.sellingPrice) * 100 : 0

        // Update the recipe's COGS and margin
        await prisma.recipe.update({
          where: { id: recipe.id },
          data: { 
            totalCOGS: newTotalCOGS,
            cogsPerServing: newCogsPerServing,
            profitMargin: newMargin,
          }
        })

        // Record the COGS change in price history
        await recordRecipePriceChange({
          recipeId: recipe.id,
          oldPrice: oldCOGS,
          newPrice: newTotalCOGS,
          changeType: 'cogs',
          reason: `Automatic update due to ingredient price change: ${reason}`,
          businessId,
        })

        // Record the margin change in price history
        if (Math.abs(newMargin - oldMargin) > 0.01) {
          await recordRecipePriceChange({
            recipeId: recipe.id,
            oldPrice: oldMargin,
            newPrice: newMargin,
            changeType: 'margin',
            reason: `Automatic margin recalculation due to ingredient price change: ${reason}`,
            businessId,
          })
        }

        // Check if base price should be updated
        const basePriceAnalysis = shouldUpdateBasePrice(oldCOGS, newTotalCOGS, recipe.basePrice)
        
        if (basePriceAnalysis.shouldUpdate && recipe.basePrice > 0) {
          // Update base price
          await prisma.recipe.update({
            where: { id: recipe.id },
            data: { basePrice: basePriceAnalysis.suggestedBasePrice }
          })

          // Record base price change
          await recordRecipePriceChange({
            recipeId: recipe.id,
            oldPrice: recipe.basePrice,
            newPrice: basePriceAnalysis.suggestedBasePrice,
            changeType: 'base_price',
            reason: basePriceAnalysis.reason,
            businessId,
          })
        }

        priceUpdates.push({
          recipeId: recipe.id,
          recipeName: recipe.name,
          oldCOGS,
          newCOGS: newTotalCOGS,
          cogsDifference,
          basePriceUpdated: basePriceAnalysis.shouldUpdate,
          newBasePrice: basePriceAnalysis.shouldUpdate ? basePriceAnalysis.suggestedBasePrice : recipe.basePrice
        })
      }
    }

    return priceUpdates
  } catch (error) {
    console.error('Failed to update related recipe prices:', error)
    throw error
  }
}
