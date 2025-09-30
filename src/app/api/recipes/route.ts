import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateSku } from '@/lib/sku'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'
    const favorites = searchParams.get('favorites') || 'false'
    const includeVariants = searchParams.get('includeVariants') === 'true'
    const canBeUsedAsIngredient = searchParams.get('canBeUsedAsIngredient')
    
    const skip = (page - 1) * limit

    // Build where clause
    const whereClause: any = { businessId }
    if (canBeUsedAsIngredient === 'true') {
      whereClause.canBeUsedAsIngredient = true
    }
    if (favorites === 'true') {
      whereClause.isFavorite = true
    }
    if (category) {
      whereClause.categoryId = category
    }
    if (includeVariants) {
      // Only fetch parent recipes (not variants) when including variants
      whereClause.isVariant = false
    }
    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { description: { contains: search } },
        {
          category: {
            is: {
              name: { contains: search }
            }
          }
        },
        {
          yieldUnit: {
            is: {
              name: { contains: search }
            }
          }
        }
      ]
    }
    
    // Build orderBy clause
    const orderByClause: any = {}
    if (sortBy === 'category') {
      orderByClause.category = { name: sortOrder }
    } else if (sortBy === 'yieldUnit') {
      orderByClause.yieldUnit = { name: sortOrder }
    } else if (sortBy === 'sku') {
      orderByClause.sku = sortOrder
    } else {
      orderByClause[sortBy] = sortOrder
    }

    // Get total count for pagination
    const totalCount = await prisma.recipe.count({
      where: whereClause
    })

    const recipes = await prisma.recipe.findMany({
      where: whereClause,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true
          }
        },
        yieldUnit: {
          select: {
            id: true,
            name: true,
            symbol: true
          }
        },
        ingredients: {
          include: {
            ingredient: {
              select: {
                id: true,
                name: true
              }
            },
            unit: {
              select: {
                id: true,
                name: true,
                symbol: true
              }
            }
          }
        },
        subRecipes: {
          include: {
            subRecipe: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        ...(includeVariants && {
          variants: {
            include: {
              category: {
                select: {
                  id: true,
                  name: true,
                  color: true
                }
              },
              yieldUnit: {
                select: {
                  id: true,
                  name: true,
                  symbol: true
                }
              },
              ingredients: {
                include: {
                  ingredient: {
                    select: {
                      id: true,
                      name: true
                    }
                  },
                  unit: {
                    select: {
                      id: true,
                      name: true,
                      symbol: true
                    }
                  }
                }
              },
              subRecipes: {
                include: {
                  subRecipe: {
                    select: {
                      id: true,
                      name: true
                    }
                  }
                }
              }
            }
          }
        })
      },
      orderBy: orderByClause,
      skip,
      take: limit
    })

    // Keep all necessary fields for proper display including selling price calculation
    const sanitized = recipes.map((r: any) => {
      // Process variants if they exist
      const processedVariants = r.variants?.map((variant: any) => {
        // Calculate ingredient count
        const ingredientCount = (variant.ingredients?.length || 0) + (variant.subRecipes?.length || 0)
        
        // Calculate COGS if not already calculated
        let totalCOGS = variant.totalCOGS || 0
        let cogsPerServing = variant.cogsPerServing || 0
        
        // If COGS is not calculated, calculate it from ingredients
        if (totalCOGS === 0 && variant.ingredients?.length > 0) {
          let ingredientsCost = 0
          let subRecipesCost = 0
          
          // Calculate ingredient costs
          if (variant.ingredients) {
            ingredientsCost = variant.ingredients.reduce((sum: number, ing: any) => {
              return sum + (ing.cost || 0)
            }, 0)
          }
          
          // Calculate sub-recipe costs
          if (variant.subRecipes) {
            subRecipesCost = variant.subRecipes.reduce((sum: number, sub: any) => {
              return sum + (sub.cost || 0)
            }, 0)
          }
          
          totalCOGS = ingredientsCost + subRecipesCost + (variant.laborCost || 0) + (variant.operationalCost || 0) + (variant.packagingCost || 0)
          const yieldValue = variant.yield || 1
          cogsPerServing = yieldValue > 0 ? totalCOGS / yieldValue : 0
        }
        
        return {
          ...variant,
          sellingPrice: variant.sellingPrice || 0,
          profitMargin: variant.profitMargin || 0,
          marginType: variant.marginType || 'percentage',
          totalCOGS,
          cogsPerServing,
          // Ensure these fields exist for display
          yield: variant.yield || 1,
          yieldUnit: variant.yieldUnit || null,
          category: variant.category || null,
          ingredients: variant.ingredients || [],
          subRecipes: variant.subRecipes || []
        }
      }) || []
      
      return {
        ...r,
        sellingPrice: r.sellingPrice || 0,
        profitMargin: r.profitMargin || 0,
        marginType: r.marginType || 'percentage',
        variants: processedVariants
      }
    })

    return NextResponse.json({
      data: sanitized,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1
      }
    })
  } catch (error) {
    console.error('Error fetching recipes:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const userId = session.user.id

    const {
      name,
      description,
      instructions,
      imageUrl,
      yield: recipeYield,
      yieldUnitId,
      laborCost,
      operationalCost,
      packagingCost,
      profitMargin,
      marginType,
      taxRate,
      canBeUsedAsIngredient,
      isFavorite,
      categoryId,
      ingredients,
      subRecipes,
      hasVariants,
      variants,
      createVariantRecipes,
      sku
    } = await request.json()

    // Convert numeric fields to proper types
    const parsedYield = parseFloat(recipeYield)
    const parsedLaborCost = parseFloat(laborCost) || 0
    const parsedOperationalCost = parseFloat(operationalCost) || 0
    const parsedPackagingCost = parseFloat(packagingCost) || 0
    const parsedProfitMargin = parseFloat(profitMargin) || 0
    const parsedTaxRate = parseFloat(taxRate) || 0

    // Validate required fields with detailed error messages
    const validationErrors = []
    
    if (!name || name.trim() === '') {
      validationErrors.push('Recipe name is required')
    }
    
    if (isNaN(parsedYield) || parsedYield <= 0) {
      validationErrors.push(`Invalid yield value: ${recipeYield}`)
    }
    
    if (!yieldUnitId || yieldUnitId.trim() === '') {
      validationErrors.push('Yield unit is required')
    }
    
    if ((!ingredients || ingredients.length === 0) && (!subRecipes || subRecipes.length === 0)) {
      validationErrors.push('At least one ingredient or sub-recipe is required')
    }
    
    if (validationErrors.length > 0) {
      console.error('Recipe validation errors:', validationErrors)
      console.error('Received data:', {
        name,
        yield: recipeYield,
        parsedYield,
        yieldUnitId,
        ingredientsLength: ingredients?.length || 0,
        subRecipesLength: subRecipes?.length || 0
      })
      
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationErrors,
          receivedData: {
            name: name || 'missing',
            yield: recipeYield || 'missing',
            yieldUnitId: yieldUnitId || 'missing',
            ingredientsCount: ingredients?.length || 0,
            subRecipesCount: subRecipes?.length || 0
          }
        },
        { status: 400 }
      )
    }

    // Generate SKU if not provided
    let finalSku = sku
    if (!sku || sku.trim() === '') {
      try {
        finalSku = await generateSku('recipe', businessId)
        console.log('POST /api/recipes - Generated SKU:', finalSku)
      } catch (skuError) {
        console.error('POST /api/recipes - Error generating SKU:', skuError)
        // Continue without SKU if generation fails
        finalSku = null
      }
    }

    // Calculate ingredient costs
    let ingredientsCost = 0
    let subRecipesCost = 0
    const recipeIngredients = []
    const recipeSubRecipes = []

    // Process ingredients
    if (ingredients?.length) {
      for (const ing of ingredients) {
        const ingredient = await prisma.ingredient.findUnique({
          where: { id: ing.ingredientId }
        })

        if (!ingredient) {
          return NextResponse.json(
            { error: `Ingredient not found: ${ing.ingredientId}` },
            { status: 400 }
          )
        }

        const cost = ingredient.costPerUnit * ing.quantity
        ingredientsCost += cost

        recipeIngredients.push({
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unitId: ing.unitId,
          cost
        })
      }
    }

    // Process sub-recipes
    if (subRecipes?.length) {
      for (const subRec of subRecipes) {
        const subRecipe = await prisma.recipe.findUnique({
          where: { id: subRec.subRecipeId }
        })

        if (!subRecipe) {
          return NextResponse.json(
            { error: `Sub-recipe with ID ${subRec.subRecipeId} not found` },
            { status: 400 }
          )
        }

        // Use cogsPerServing for sub-recipe costing to allow any recipe to be used as a sub-recipe
        const unitCost = subRecipe.cogsPerServing || 0
        const cost = unitCost * subRec.quantity
        subRecipesCost += cost

        recipeSubRecipes.push({
          subRecipeId: subRec.subRecipeId,
          quantity: subRec.quantity,
          cost
        })
      }
    }

    // Calculate total COGS and cost per unit
    const totalCOGS = ingredientsCost + subRecipesCost + parsedLaborCost + parsedOperationalCost + parsedPackagingCost
    const cogsPerServing = totalCOGS / parsedYield
    const costPerUnit = canBeUsedAsIngredient ? cogsPerServing : 0
    
    // Calculate selling price based on COGS and profit margin
    // Use provided margin or default to 30% if not specified
    const finalProfitMargin = parsedProfitMargin || 30
    const finalMarginType = marginType || 'percentage'
    
    let sellingPrice = 0
    if (finalMarginType === 'percentage') {
      // For percentage margin: sellingPrice = cogsPerServing / (1 - margin/100)
      sellingPrice = cogsPerServing / (1 - finalProfitMargin / 100)
    } else {
      // For fixed margin: sellingPrice = cogsPerServing + margin
      sellingPrice = cogsPerServing + finalProfitMargin
    }

    const recipe = await prisma.recipe.create({
      data: {
        sku: finalSku,
        name,
        description,
        instructions,
        imageUrl,
        yield: parsedYield,
        yieldUnitId,
        laborCost: parsedLaborCost,
        operationalCost: parsedOperationalCost,
        packagingCost: parsedPackagingCost,
        canBeUsedAsIngredient,
        ...(isFavorite !== undefined && { isFavorite }),
        costPerUnit,
        totalCOGS,
        cogsPerServing,
        profitMargin: finalProfitMargin,
        marginType: finalMarginType,
        sellingPrice,
        categoryId: categoryId || null,
        businessId,
        hasVariants: hasVariants || false,
        variantOptions: hasVariants ? JSON.stringify(variants || []) : null,
        ingredients: {
          create: recipeIngredients
        },
        subRecipes: {
          create: recipeSubRecipes
        }
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true
          }
        },
        ingredients: {
          include: {
            ingredient: {
              select: {
                id: true,
                name: true
              }
            },
            unit: {
              select: {
                id: true,
                name: true,
                symbol: true
              }
            }
          }
        }
      }
    })

    // Create variant recipes if requested
    if (createVariantRecipes && variants && variants.length > 0) {
      try {
        for (const variantGroup of variants) {
          for (const option of variantGroup.options) {
            // Generate SKU for variant based on parent SKU
            let variantSku = null
            try {
              // Use parent SKU as base and append variant name
              const parentSku = recipe.sku || 'RCP'
              const variantName = option.replace(/\s+/g, '_') // Replace spaces with underscores
              variantSku = `${parentSku}_${variantName}`
            } catch (skuError) {
              console.error('Error generating variant SKU:', skuError)
              // Fallback to random SKU if parent SKU is not available
              try {
                variantSku = await generateSku('recipe', businessId)
              } catch (fallbackError) {
                console.error('Error generating fallback SKU:', fallbackError)
              }
            }

            const variantPayload = {
              variantName: option,
              variantType: variantGroup.name.toLowerCase() === 'ukuran' ? 'size' : 
                          variantGroup.name.toLowerCase() === 'rasa' ? 'flavor' :
                          variantGroup.name.toLowerCase() === 'warna' ? 'color' :
                          variantGroup.name.toLowerCase() === 'bahan' ? 'material' :
                          variantGroup.name.toLowerCase() === 'diet' ? 'dietary' : 'custom',
              name: `${name} - ${option}`,
              description: description,
              instructions: instructions,
              imageUrl: imageUrl,
              yield: parsedYield,
              yieldUnitId: yieldUnitId,
              laborCost: parsedLaborCost,
              operationalCost: parsedOperationalCost,
              packagingCost: parsedPackagingCost,
              profitMargin: parsedProfitMargin,
              marginType: finalMarginType,
              taxRate: parsedTaxRate,
              canBeUsedAsIngredient: false,
              categoryId: categoryId,
              ingredients: ingredients || [],
              subRecipes: subRecipes || []
            }

            // Create variant using the existing variant API
            const variantRecipe = await prisma.$transaction(async (tx) => {
              // Create the variant recipe
              const newVariant = await tx.recipe.create({
                data: {
                  sku: variantSku,
                  name: variantPayload.name,
                  description: variantPayload.description,
                  instructions: variantPayload.instructions,
                  imageUrl: variantPayload.imageUrl,
                  yield: variantPayload.yield,
                  yieldUnitId: variantPayload.yieldUnitId,
                  laborCost: variantPayload.laborCost,
                  operationalCost: variantPayload.operationalCost,
                  packagingCost: variantPayload.packagingCost,
                  profitMargin: variantPayload.profitMargin,
                  marginType: variantPayload.marginType,
                  taxRate: variantPayload.taxRate,
                  canBeUsedAsIngredient: variantPayload.canBeUsedAsIngredient,
                  categoryId: variantPayload.categoryId,
                  businessId: businessId,
                  
                  // Variant-specific fields
                  parentRecipeId: recipe.id,
                  variantName: variantPayload.variantName,
                  variantType: variantPayload.variantType,
                  isVariant: true,
                  
                  // Copy pricing calculations from parent
                  totalCOGS: recipe.totalCOGS,
                  cogsPerServing: recipe.cogsPerServing,
                  costPerUnit: recipe.costPerUnit,
                  sellingPrice: recipe.sellingPrice
                }
              })

              // Copy ingredients from parent
              if (variantPayload.ingredients.length > 0) {
                await tx.recipeIngredient.createMany({
                  data: variantPayload.ingredients.map((ing: any) => ({
                    recipeId: newVariant.id,
                    ingredientId: ing.ingredientId,
                    quantity: ing.quantity,
                    unitId: ing.unitId,
                    cost: 0 // Will be calculated later if needed
                  }))
                })
              }

              // Copy sub-recipes from parent
              if (variantPayload.subRecipes.length > 0) {
                await tx.recipeSubRecipe.createMany({
                  data: variantPayload.subRecipes.map((sub: any) => ({
                    parentRecipeId: newVariant.id,
                    subRecipeId: sub.subRecipeId,
                    quantity: sub.quantity,
                    cost: 0 // Will be calculated later if needed
                  }))
                })
              }

              return newVariant
            })

            console.log(`Created variant recipe: ${variantRecipe.name}`)
          }
        }
      } catch (error) {
        console.error('Error creating variant recipes:', error)
        // Don't fail the main recipe creation if variants fail
      }
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'Tambah Resep',
        description: `Menambahkan resep "${name}"`,
        entityType: 'recipe',
        entityId: recipe.id,
        userId
      }
    })

    return NextResponse.json(recipe, { status: 201 })
  } catch (error) {
    console.error('Error creating recipe:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
