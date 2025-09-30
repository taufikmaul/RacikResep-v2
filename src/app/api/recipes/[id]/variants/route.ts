import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { generateSku } from '@/lib/sku'

const createVariantSchema = z.object({
  variantName: z.string().min(1, 'Variant name is required'),
  variantType: z.string().min(1, 'Variant type is required'),
  name: z.string().min(1, 'Recipe name is required'),
  description: z.string().optional(),
  instructions: z.string().optional(),
  imageUrl: z.string().optional(),
  yield: z.number().positive().default(1),
  yieldUnitId: z.string().optional(),
  basePrice: z.number().min(0).default(0),
  laborCost: z.number().min(0).default(0),
  operationalCost: z.number().min(0).default(0),
  packagingCost: z.number().min(0).default(0),
  profitMargin: z.number().min(0).default(0),
  marginType: z.enum(['percentage', 'fixed']).default('percentage'),
  taxRate: z.number().min(0).default(0),
  canBeUsedAsIngredient: z.boolean().default(false),
  categoryId: z.string().optional(),
  ingredients: z.array(z.object({
    ingredientId: z.string(),
    quantity: z.number().positive(),
    unitId: z.string()
  })).optional(),
  subRecipes: z.array(z.object({
    subRecipeId: z.string(),
    quantity: z.number().positive().default(1)
  })).optional()
})

// GET /api/recipes/[id]/variants - Get all variants for a recipe
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const resolvedParams = await params
    const { id: recipeId } = resolvedParams

    // Verify recipe exists and belongs to user's business
    const recipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        business: {
          userId: session.user.id
        }
      }
    })

    if (!recipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

    // Get all variants for this recipe
    const variants = await prisma.recipe.findMany({
      where: {
        parentRecipeId: recipeId,
        isVariant: true
      },
      include: {
        category: true,
        yieldUnit: true,
        ingredients: {
          include: {
            ingredient: true,
            unit: true
          }
        },
        subRecipes: {
          include: {
            subRecipe: {
              include: {
                category: true
              }
            }
          }
        }
      },
      orderBy: [
        { variantName: 'asc' },
        { createdAt: 'asc' }
      ]
    })

    return NextResponse.json({ variants })
  } catch (error) {
    console.error('Error fetching recipe variants:', error)
    return NextResponse.json(
      { error: 'Failed to fetch recipe variants' },
      { status: 500 }
    )
  }
}

// POST /api/recipes/[id]/variants - Create a new variant
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const resolvedParams = await params
    const { id: recipeId } = resolvedParams
    const body = await request.json()
    
    console.log('Received variant creation request:', body)
    
    // Validate input
    const validatedData = createVariantSchema.parse(body)

    // Verify parent recipe exists and belongs to user's business
    const parentRecipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        business: {
          userId: session.user.id
        }
      },
      include: {
        business: true,
        ingredients: {
          include: {
            ingredient: true,
            unit: true
          }
        },
        subRecipes: {
          include: {
            subRecipe: true
          }
        }
      }
    })

    if (!parentRecipe) {
      return NextResponse.json({ error: 'Parent recipe not found' }, { status: 404 })
    }

    console.log('Parent recipe validation:', {
      isVariant: parentRecipe.isVariant,
      canBeUsedAsIngredient: parentRecipe.canBeUsedAsIngredient
    })

    // Check if parent recipe is a variant or basic recipe (cannot create variants)
    if (parentRecipe.isVariant) {
      console.log('Error: Cannot create variants for variant recipes')
      return NextResponse.json(
        { error: 'Cannot create variants for variant recipes' },
        { status: 400 }
      )
    }

    if (parentRecipe.canBeUsedAsIngredient) {
      console.log('Error: Cannot create variants for basic recipes')
      return NextResponse.json(
        { error: 'Cannot create variants for basic recipes' },
        { status: 400 }
      )
    }

    // Check if variant name already exists for this parent recipe
    const existingVariant = await prisma.recipe.findFirst({
      where: {
        parentRecipeId: recipeId,
        variantName: validatedData.variantName
      }
    })

    if (existingVariant) {
      return NextResponse.json(
        { error: 'A variant with this name and type already exists' },
        { status: 400 }
      )
    }

    // Generate SKU for the variant based on parent SKU
    let sku = null
    try {
      // Use parent SKU as base and append variant name
      const parentSku = parentRecipe.sku || 'RCP'
      const variantName = validatedData.variantName.replace(/\s+/g, '_') // Replace spaces with underscores
      sku = `${parentSku}_${variantName}`
    } catch (skuError) {
      console.error('Error generating variant SKU:', skuError)
      // Fallback to random SKU if parent SKU is not available
      try {
        sku = await generateSku('recipe', parentRecipe.businessId)
      } catch (fallbackError) {
        console.error('Error generating fallback SKU:', fallbackError)
      }
    }
    
    // Calculate costs and pricing from parent if not provided
    const laborCost = validatedData.laborCost ?? parentRecipe.laborCost ?? 0
    const operationalCost = validatedData.operationalCost ?? parentRecipe.operationalCost ?? 0
    const packagingCost = validatedData.packagingCost ?? parentRecipe.packagingCost ?? 0
    const profitMargin = validatedData.profitMargin ?? parentRecipe.profitMargin ?? 0
    const marginType = validatedData.marginType ?? parentRecipe.marginType ?? 'percentage'
    const taxRate = validatedData.taxRate ?? parentRecipe.taxRate ?? 0
    
    // Create the variant recipe
    const variant = await prisma.$transaction(async (tx) => {
      // Calculate COGS based on ingredients (will be updated after ingredients are added)
      const initialCOGS = 0;
      const initialYield = validatedData.yield || parentRecipe.yield || 1;
      const initialCOGSPerServing = initialYield > 0 ? initialCOGS / initialYield : 0;

      // Create the variant recipe with initial values
      const newVariant = await tx.recipe.create({
        data: {
          sku,
          name: validatedData.name,
          description: validatedData.description || parentRecipe.description,
          instructions: validatedData.instructions || parentRecipe.instructions,
          imageUrl: validatedData.imageUrl || parentRecipe.imageUrl,
          yield: initialYield,
          yieldUnitId: validatedData.yieldUnitId || parentRecipe.yieldUnitId,
          laborCost,
          operationalCost,
          packagingCost,
          profitMargin,
          marginType,
          taxRate,
          canBeUsedAsIngredient: false, // Variants cannot be used as ingredients
          categoryId: validatedData.categoryId || parentRecipe.categoryId,
          businessId: parentRecipe.businessId,
          
          // Initialize pricing calculations (will be updated after ingredients are added)
          basePrice: 0,
          totalCOGS: initialCOGS,
          cogsPerServing: initialCOGSPerServing,
          costPerUnit: initialCOGSPerServing,
          sellingPrice: 0,
          
          // Variant-specific fields
          parentRecipeId: recipeId,
          variantName: validatedData.variantName,
          variantType: validatedData.variantType,
          isVariant: true
        }
      })

      // Copy ingredients from parent if not provided, or use provided ingredients
      const ingredientsToAdd = validatedData.ingredients || 
        parentRecipe.ingredients.map(ing => ({
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unitId: ing.unitId
        }))

      if (ingredientsToAdd.length > 0) {
        // First, add all ingredients
        await tx.recipeIngredient.createMany({
          data: ingredientsToAdd.map(ing => ({
            recipeId: newVariant.id,
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
            unitId: ing.unitId
          }))
        })
        
        // Calculate total COGS from ingredients
        const ingredients = await tx.recipeIngredient.findMany({
          where: { recipeId: newVariant.id },
          include: {
            ingredient: {
              include: {
                purchaseUnit: true
              }
            },
            unit: true
          }
        })

        // Calculate total ingredient cost
        let totalIngredientCost = 0
        for (const ing of ingredients) {
          if (!ing.ingredient) continue
          
          // Get the ingredient with its purchase unit
          const ingredient = await tx.ingredient.findUnique({
            where: { id: ing.ingredientId },
            include: { 
              purchaseUnit: true 
            }
          })
          
          if (!ingredient) continue
          
          // Get the unit
          const unit = await tx.unit.findUnique({
            where: { id: ing.unitId }
          })
          
          if (!unit) continue
          
          // Calculate cost with unit conversion
          const ingredientCostPerUnit = ingredient.costPerUnit || 0
          
          // For purchase unit, we use the ingredient's conversionFactor (stored on the ingredient)
          const purchaseUnitFactor = ingredient.conversionFactor || 1
          
          // For recipe unit, we need to check if it's the same as the purchase unit
          // If not, we need to calculate the conversion factor
          let recipeUnitFactor = 1
          if (ingredient.purchaseUnitId !== unit.id) {
            // If the unit is different from purchase unit, we need to find the conversion
            // This is a simplified approach - you might need to adjust based on your actual unit conversion logic
            recipeUnitFactor = 1 // Default to 1 if no conversion is found
          }
          
          const conversionRatio = purchaseUnitFactor / recipeUnitFactor
          totalIngredientCost += ing.quantity * ingredientCostPerUnit * conversionRatio
        }

        // Add other costs
        const totalCOGS = totalIngredientCost + laborCost + operationalCost + packagingCost
        const yieldValue = validatedData.yield || parentRecipe.yield || 1
        const cogsPerServing = yieldValue > 0 ? totalCOGS / yieldValue : 0

        // Calculate selling price based on margin
        let sellingPrice = 0
        if (marginType === 'percentage' && profitMargin > 0) {
          sellingPrice = cogsPerServing * (1 + profitMargin / 100)
        } else if (marginType === 'fixed') {
          sellingPrice = cogsPerServing + profitMargin
        }

        // Apply tax if applicable
        if (taxRate > 0) {
          sellingPrice *= (1 + taxRate / 100)
        }

        // Update the variant with calculated values
        await tx.recipe.update({
          where: { id: newVariant.id },
          data: {
            totalCOGS,
            cogsPerServing,
            costPerUnit: cogsPerServing,
            sellingPrice,
            basePrice: sellingPrice
          }
        })
      }

      // Copy sub-recipes from parent if not provided, or use provided sub-recipes
      const subRecipesToAdd = (validatedData.subRecipes ||
        parentRecipe.subRecipes.map(sub => ({
          subRecipeId: sub.subRecipeId,
          quantity: sub.quantity
        }))).map(subRecipe => ({
          parentRecipeId: newVariant.id,
          subRecipeId: subRecipe.subRecipeId,
          quantity: subRecipe.quantity
        }))

      if (subRecipesToAdd.length > 0) {
        // Add all sub-recipes
        await tx.recipeSubRecipe.createMany({
          data: subRecipesToAdd
        })
        
        // If we haven't calculated COGS yet (no ingredients), calculate it now with sub-recipes
        const existingRecipe = await tx.recipe.findUnique({
          where: { id: newVariant.id },
          select: { totalCOGS: true, yield: true }
        })
        
        if (existingRecipe && existingRecipe.totalCOGS === 0) {
          // Get all sub-recipes with their costs
          const subRecipeIds = subRecipesToAdd.map(sub => sub.subRecipeId)
          const subRecipes = await tx.recipe.findMany({
            where: { id: { in: subRecipeIds } },
            select: {
              id: true,
              totalCOGS: true,
              yield: true
            }
          })
          
          // Calculate total sub-recipe cost
          let totalSubRecipeCost = 0
          for (const sub of subRecipesToAdd) {
            const subRecipe = subRecipes.find(sr => sr.id === sub.subRecipeId)
            if (subRecipe) {
              const subRecipeCostPerServing = subRecipe.yield > 0 
                ? (subRecipe.totalCOGS || 0) / subRecipe.yield 
                : 0
              totalSubRecipeCost += sub.quantity * subRecipeCostPerServing
            }
          }
          
          // Calculate total COGS with sub-recipes
          const totalCOGS = totalSubRecipeCost + laborCost + operationalCost + packagingCost
          const yieldValue = existingRecipe.yield || 1
          const cogsPerServing = yieldValue > 0 ? totalCOGS / yieldValue : 0
          
          // Calculate selling price based on margin
          let sellingPrice = 0
          if (marginType === 'percentage' && profitMargin > 0) {
            sellingPrice = cogsPerServing * (1 + profitMargin / 100)
          } else if (marginType === 'fixed') {
            sellingPrice = cogsPerServing + profitMargin
          }
          
          // Apply tax if applicable
          if (taxRate > 0) {
            sellingPrice *= (1 + taxRate / 100)
          }
          
          // Update the variant with calculated values
          await tx.recipe.update({
            where: { id: newVariant.id },
            data: {
              totalCOGS,
              cogsPerServing,
              costPerUnit: cogsPerServing,
              sellingPrice,
              basePrice: sellingPrice
            }
          })
        }
      }

      return newVariant
    })

    // Fetch the created variant with all relations
    const createdVariant = await prisma.recipe.findUnique({
      where: { id: variant.id },
      include: {
        category: true,
        yieldUnit: true,
        parentRecipe: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        },
        ingredients: {
          include: {
            ingredient: true,
            unit: true
          }
        },
        subRecipes: {
          include: {
            subRecipe: {
              include: {
                category: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json({ 
      variant: createdVariant,
      message: 'Recipe variant created successfully'
    }, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error details:', error.issues)
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating recipe variant:', error)
    return NextResponse.json(
      { error: 'Failed to create recipe variant' },
      { status: 500 }
    )
  }
}
