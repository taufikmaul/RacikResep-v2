const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function fixSellingPrices() {
  try {
    console.log('Starting to fix selling prices for existing recipes...')
    
    // Get all recipes with sellingPrice = 0
    const recipes = await prisma.recipe.findMany({
      where: {
        sellingPrice: 0
      }
    })

    console.log(`Found ${recipes.length} recipes with missing selling prices`)

    let updatedCount = 0

    for (const recipe of recipes) {
      // Use existing profit margin or default to 30%
      const profitMargin = recipe.profitMargin || 30
      const marginType = recipe.marginType || 'percentage'
      
      let sellingPrice = 0
      if (recipe.cogsPerServing > 0) {
        if (marginType === 'percentage') {
          // For percentage margin: sellingPrice = cogsPerServing / (1 - margin/100)
          sellingPrice = recipe.cogsPerServing / (1 - profitMargin / 100)
        } else {
          // For fixed margin: sellingPrice = cogsPerServing + margin
          sellingPrice = recipe.cogsPerServing + profitMargin
        }
      }

      // Update the recipe
      await prisma.recipe.update({
        where: { id: recipe.id },
        data: {
          sellingPrice,
          profitMargin,
          marginType
        }
      })

      console.log(`Updated "${recipe.name}": COGS ${recipe.cogsPerServing} -> Selling Price ${sellingPrice.toFixed(2)}`)
      updatedCount++
    }

    console.log(`Successfully updated ${updatedCount} recipes`)
  } catch (error) {
    console.error('Error fixing selling prices:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixSellingPrices()
