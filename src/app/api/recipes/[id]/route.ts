import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateSku } from '@/lib/sku'
import { recordRecipePriceChange, shouldUpdateBasePrice } from '@/lib/price-history'
import path from 'path'
import { promises as fs } from 'fs'

async function deleteImageIfLocal(imageUrl?: string | null) {
  try {
    if (!imageUrl) return
    // Only delete files that are in our local uploads directory
    if (!imageUrl.startsWith('/uploads/')) return
    const uploadsPath = path.join(process.cwd(), 'public', imageUrl.replace(/^\//, ''))
    await fs.unlink(uploadsPath).catch(() => {})
  } catch {
    // swallow errors – file may already be gone
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const { id: recipeId } = await params

    // Fetch recipe with all related data
    const recipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        businessId
      },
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
            symbol: true,
            type: true
          }
        },
        ingredients: {
          include: {
            ingredient: {
              select: {
                id: true,
                name: true,
                costPerUnit: true,
                usageUnit: {
                  select: {
                    id: true,
                    name: true,
                    symbol: true
                  }
                }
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
                name: true,
                sku: true,
                cogsPerServing: true
              }
            }
          }
        },
        parentRecipe: {
          select: {
            id: true,
            name: true,
            sku: true,
            description: true,
            imageUrl: true,
            category: {
              select: {
                id: true,
                name: true,
                color: true
              }
            }
          }
        }
      }
    })

    if (!recipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

    // Parse variants JSON if it exists
    const recipeWithVariants = {
      ...recipe,
      variants: (recipe as any).variantOptions ? JSON.parse((recipe as any).variantOptions) : []
    }

    return NextResponse.json(recipeWithVariants)
  } catch (error) {
    console.error('Error fetching recipe:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const { id: recipeId } = await params

    // Check if recipe belongs to user's business
    const existingRecipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        businessId
      }
    })

    if (!existingRecipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      name,
      description,
      sku,
      isFavorite,
      canBeUsedAsIngredient,
      yieldUnitId,
      categoryId,
      includeTaxInSellingPrice
    } = body
    const recipeYield = body?.yield

    const updateData: any = {}

    if (typeof name === 'string') {
      updateData.name = name
    }

    if (Object.prototype.hasOwnProperty.call(body, 'description')) {
      updateData.description = typeof description === 'string' ? description : description ?? null
    }

    if (Object.prototype.hasOwnProperty.call(body, 'sku')) {
      if (typeof sku === 'string' && sku.trim().length > 0) {
        updateData.sku = sku.trim()
      } else {
        updateData.sku = null
      }
    }

    if (typeof isFavorite === 'boolean') {
      updateData.isFavorite = isFavorite
    }

    if (typeof canBeUsedAsIngredient === 'boolean') {
      updateData.canBeUsedAsIngredient = canBeUsedAsIngredient
    }

    if (typeof includeTaxInSellingPrice === 'boolean') {
      updateData.includeTaxInSellingPrice = includeTaxInSellingPrice
    }

    let targetYield = existingRecipe.yield
    const hasYield = Object.prototype.hasOwnProperty.call(body, 'yield')
    if (hasYield) {
      if (typeof recipeYield !== 'number' || !Number.isFinite(recipeYield) || recipeYield <= 0) {
        return NextResponse.json({ error: 'Yield must be greater than 0' }, { status: 400 })
      }
      updateData.yield = recipeYield
      targetYield = recipeYield
    }

    if (Object.prototype.hasOwnProperty.call(body, 'yieldUnitId')) {
      updateData.yieldUnitId = typeof yieldUnitId === 'string' && yieldUnitId.length > 0 ? yieldUnitId : null
    }

    const hasCategory = Object.prototype.hasOwnProperty.call(body, 'categoryId')
    let normalizedCategoryId: string | null = null
    if (hasCategory) {
      normalizedCategoryId = typeof categoryId === 'string' && categoryId.length > 0 ? categoryId : null
      updateData.categoryId = normalizedCategoryId
    }

    const shouldRecalculateCogs = hasYield || typeof canBeUsedAsIngredient === 'boolean'
    if (shouldRecalculateCogs) {
      const totalCOGS = existingRecipe.totalCOGS ?? 0
      const recalculatedCogs = targetYield > 0 ? totalCOGS / targetYield : 0
      updateData.cogsPerServing = recalculatedCogs
      const exposeCost = typeof canBeUsedAsIngredient === 'boolean' ? canBeUsedAsIngredient : existingRecipe.canBeUsedAsIngredient
      updateData.costPerUnit = exposeCost ? recalculatedCogs : 0
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(existingRecipe)
    }

    const updatedRecipe = await prisma.recipe.update({
      where: { id: recipeId },
      data: updateData,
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
            subRecipe: true
          }
        }
      }
    })

    if (hasCategory && (existingRecipe.hasVariants || updatedRecipe.hasVariants)) {
      await prisma.recipe.updateMany({
        where: {
          parentRecipeId: recipeId,
          businessId
        },
        data: {
          categoryId: normalizedCategoryId
        }
      })
    }

    return NextResponse.json(updatedRecipe)
  } catch (error) {
    console.error('Error updating recipe favorite status:', error)
    return NextResponse.json(
      { error: 'Failed to update recipe' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const userId = session.user.id
    const { id: recipeId } = await params

    // Check if recipe belongs to user's business
    const existingRecipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        businessId
      }
    })

    if (!existingRecipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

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
      basePrice,
      profitMargin,
      marginType,
      sellingPrice,
      canBeUsedAsIngredient,
      isFavorite,
      categoryId,
      ingredients,
      subRecipes,
      hasVariants,
      variants,
      createVariantRecipes,
      syncVariantPrices = false,
      sku,
      includeTax,
      taxRate
    } = await request.json()

    // Calculate ingredient costs
    let ingredientsCost = 0
    let subRecipesCost = 0
    const recipeIngredients: {
      ingredientId: string
      quantity: number
      unitId: string
      cost: number
    }[] = []
    const recipeSubRecipes: {
      subRecipeId: string
      quantity: number
      cost: number
    }[] = []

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
            { error: `Recipe not found: ${subRec.subRecipeId}` },
            { status: 400 }
          )
        }

        // Use cogsPerServing to allow any recipe to be used as a sub-recipe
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
    const totalCOGS = ingredientsCost + subRecipesCost + laborCost + operationalCost + packagingCost
    const cogsPerServing = totalCOGS / recipeYield
    const costPerUnit = canBeUsedAsIngredient ? cogsPerServing : 0
    
    // Use provided pricing data or calculate from existing values
    const finalBasePrice = basePrice !== undefined ? basePrice : (existingRecipe.basePrice || 0)
    const finalProfitMargin = profitMargin !== undefined ? profitMargin : (existingRecipe.profitMargin || 30)
    const finalMarginType = marginType || existingRecipe.marginType || 'percentage'
    let finalSellingPrice = sellingPrice !== undefined ? sellingPrice : 0
    
    // If no selling price provided, calculate from margin
    if (finalSellingPrice === 0) {
      if (finalMarginType === 'percentage') {
        finalSellingPrice = cogsPerServing / (1 - finalProfitMargin / 100)
      } else {
        finalSellingPrice = cogsPerServing + finalProfitMargin
      }
    }

    // Handle SKU - if empty and recipe doesn't have one, generate it
    let finalSku = sku
    if ((!sku || sku.trim() === '') && !existingRecipe.sku) {
      try {
        finalSku = await generateSku('recipe', businessId)
        console.log('PUT /api/recipes/[id] - Generated SKU:', finalSku)
      } catch (skuError) {
        console.error('PUT /api/recipes/[id] - Error generating SKU:', skuError)
        // Continue without SKU if generation fails
        finalSku = null
      }
    } else if (sku && sku.trim() !== '') {
      // Use provided SKU
      finalSku = sku
    } else {
      // Keep existing SKU
      finalSku = existingRecipe.sku
    }

    // Check for COGS changes and handle price history
    const oldCOGS = existingRecipe.totalCOGS
    const oldBasePrice = existingRecipe.basePrice
    const cogsChanged = Math.abs(totalCOGS - oldCOGS) > Math.max(oldCOGS * 0.01, 1000) // 1% or 1000 currency units
    
    // Determine if base price should be updated
    let newBasePrice = oldBasePrice
    let basePriceUpdated = false
    
    if (cogsChanged && oldBasePrice > 0) {
      const basePriceAnalysis = shouldUpdateBasePrice(oldCOGS, totalCOGS, oldBasePrice)
      if (basePriceAnalysis.shouldUpdate) {
        newBasePrice = basePriceAnalysis.suggestedBasePrice
        basePriceUpdated = true
      }
    }

    // Update recipe in transaction with increased timeout
    const updatedRecipe = await prisma.$transaction(async (tx) => {
      // Delete existing ingredients and sub-recipes
      await tx.recipeIngredient.deleteMany({
        where: { recipeId }
      })

      await tx.recipeSubRecipe.deleteMany({
        where: { parentRecipeId: recipeId }
      })

      // Update recipe
      const recipe = await tx.recipe.update({
        where: { id: recipeId },
        data: {
          sku: finalSku,
          name,
          description,
          instructions,
          imageUrl,
          yield: recipeYield,
          yieldUnitId,
          laborCost,
          operationalCost,
          packagingCost,
          canBeUsedAsIngredient,
          costPerUnit,
          totalCOGS,
          cogsPerServing,
          profitMargin: finalProfitMargin,
          marginType: finalMarginType,
          sellingPrice: finalSellingPrice,
          basePrice: finalBasePrice,
          categoryId: categoryId || null,
          hasVariants: hasVariants || false,
          variantOptions: hasVariants ? JSON.stringify(variants || []) : null,
          ...(isFavorite !== undefined && { isFavorite }),
          ...(typeof includeTax === 'boolean' && { includeTaxInSellingPrice: includeTax }),
          ...(typeof taxRate !== 'undefined' && { taxRate }),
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
          },
          subRecipes: {
            include: {
              subRecipe: {
                select: {
                  id: true,
                  name: true,
                  costPerUnit: true
                }
              }
            }
          },
          yieldUnit: {
            select: {
              id: true,
              name: true,
              symbol: true
            }
          }
        }
      })

      // Create new ingredients
      if (recipeIngredients.length > 0) {
        await tx.recipeIngredient.createMany({
          data: recipeIngredients.map(ing => ({
            recipeId,
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
            unitId: ing.unitId,
            cost: ing.cost
          }))
        })
      }

      // Create new sub-recipes
      if (recipeSubRecipes.length > 0) {
        await tx.recipeSubRecipe.createMany({
          data: recipeSubRecipes.map(sub => ({
            parentRecipeId: recipeId,
            subRecipeId: sub.subRecipeId,
            quantity: sub.quantity,
            cost: sub.cost
          }))
        })
      }

      return recipe
    }, {
      timeout: 15000, // Increase timeout to 15 seconds
    })

    // Record price history after successful update
    if (cogsChanged) {
      try {
        await recordRecipePriceChange({
          recipeId,
          oldPrice: oldCOGS,
          newPrice: totalCOGS,
          changeType: 'cogs',
          reason: 'Recipe updated - ingredient or cost changes',
          businessId,
        })

        if (basePriceUpdated) {
          await recordRecipePriceChange({
            recipeId,
            oldPrice: oldBasePrice,
            newPrice: newBasePrice,
            changeType: 'base_price',
            reason: 'Automatic base price update due to COGS change',
            businessId,
          })
        }
      } catch (priceHistoryError) {
        console.error('Failed to record price history:', priceHistoryError)
        // Continue without failing the request
      }
    }

    if (categoryId !== undefined && updatedRecipe.hasVariants) {
      await prisma.recipe.updateMany({
        where: {
          parentRecipeId: recipeId,
          businessId
        },
        data: {
          categoryId: categoryId ? categoryId : null
        }
      })
    }

    if (syncVariantPrices) {
      try {
        const variantsToUpdate = await prisma.recipe.findMany({
          where: {
            parentRecipeId: recipeId,
            businessId
          },
          select: {
            id: true,
            sellingPrice: true,
            cogsPerServing: true
          }
        })

        if (variantsToUpdate.length > 0) {
          const newSellingPrice = updatedRecipe.sellingPrice
          const newBasePrice = updatedRecipe.basePrice
          const marginTypeForVariants = updatedRecipe.marginType

          await prisma.$transaction(
            variantsToUpdate.map((variant) => {
              const variantCogs = variant.cogsPerServing || 0
              let newProfitMargin: number

              if (marginTypeForVariants === 'percentage') {
                const marginPercentage = newSellingPrice > 0
                  ? ((newSellingPrice - variantCogs) / newSellingPrice) * 100
                  : 0
                newProfitMargin = Number(marginPercentage.toFixed(2))
              } else {
                newProfitMargin = Math.round(newSellingPrice - variantCogs)
              }

              if (!Number.isFinite(newProfitMargin)) {
                newProfitMargin = 0
              }

              return prisma.recipe.update({
                where: { id: variant.id },
                data: {
                  sellingPrice: newSellingPrice,
                  basePrice: newBasePrice,
                  marginType: marginTypeForVariants,
                  profitMargin: newProfitMargin
                }
              })
            })
          )

          await Promise.all(
            variantsToUpdate.map((variant) =>
              recordRecipePriceChange({
                recipeId: variant.id,
                oldPrice: variant.sellingPrice,
                newPrice: newSellingPrice,
                changeType: 'selling_price',
                reason: 'Disamakan dengan harga resep induk',
                businessId
              }).catch((error) => {
                console.error('Failed to record variant price change:', error)
              })
            )
          )
        }
      } catch (error) {
        console.error('Failed to sync variant prices:', error)
      }
    }

    // Create variant recipes if requested
    if (createVariantRecipes && variants && variants.length > 0) {
      try {
        for (const variantGroup of variants) {
          for (const option of variantGroup.options) {
            // Check if variant already exists
            const existingVariant = await prisma.recipe.findFirst({
              where: {
                parentRecipeId: recipeId,
                variantName: option,
                variantType: variantGroup.name.toLowerCase() === 'ukuran' ? 'size' : 
                            variantGroup.name.toLowerCase() === 'rasa' ? 'flavor' :
                            variantGroup.name.toLowerCase() === 'diet' ? 'dietary' : 'custom'
              }
            })

            if (!existingVariant) {
              const variantPayload = {
                variantName: option,
                variantType: variantGroup.name.toLowerCase() === 'ukuran' ? 'size' : 
                            variantGroup.name.toLowerCase() === 'rasa' ? 'flavor' :
                            variantGroup.name.toLowerCase() === 'diet' ? 'dietary' : 'custom',
                name: `${name} - ${option}`,
                description: description,
                instructions: instructions,
                imageUrl: imageUrl,
                yield: recipeYield,
                yieldUnitId: yieldUnitId,
                laborCost: laborCost || 0,
                operationalCost: operationalCost || 0,
                packagingCost: packagingCost || 0,
                profitMargin: profitMargin || 0,
                marginType: marginType || 'percentage',
                taxRate: updatedRecipe.taxRate || 0,
                canBeUsedAsIngredient: false,
                categoryId: categoryId,
                ingredients: ingredients || [],
                subRecipes: subRecipes || []
              }

              // Generate SKU for variant based on parent SKU
              let variantSku = null
              try {
                // Use parent SKU as base and append variant name
                const parentSku = updatedRecipe.sku || 'RCP'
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

              // Create variant using transaction
              const variantRecipe = await prisma.$transaction(async (tx) => {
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
                    parentRecipeId: recipeId,
                    variantName: variantPayload.variantName,
                    variantType: variantPayload.variantType,
                    isVariant: true,
                    
                    // Copy pricing calculations from parent
                    totalCOGS: updatedRecipe.totalCOGS,
                    cogsPerServing: updatedRecipe.cogsPerServing,
                    costPerUnit: updatedRecipe.costPerUnit,
                    sellingPrice: updatedRecipe.sellingPrice
                  }
                })

                // Copy ingredients from parent
                if (variantPayload.ingredients.length > 0) {
                  await tx.recipeIngredient.createMany({
                    data: variantPayload.ingredients.map((ing: any) => ({
                      recipeId: newVariant.id,
                      ingredientId: ing.ingredientId,
                      quantity: ing.quantity,
                      unitId: ing.unitId
                    }))
                  })
                }

                // Copy sub-recipes from parent
                if (variantPayload.subRecipes.length > 0) {
                  await tx.recipeSubRecipe.createMany({
                    data: variantPayload.subRecipes.map((sub: any) => ({
                      parentRecipeId: newVariant.id,
                      subRecipeId: sub.subRecipeId,
                      quantity: sub.quantity
                    }))
                  })
                }

                return newVariant
              })

              console.log(`Created variant recipe: ${variantRecipe.name}`)
            }
          }
        }
      } catch (error) {
        console.error('Error creating variant recipes:', error)
        // Don't fail the main recipe update if variants fail
      }
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'Update Resep',
        description: `Memperbarui resep "${name}"`,
        entityType: 'recipe',
        entityId: recipeId,
        userId
      }
    })

    return NextResponse.json(updatedRecipe)
  } catch (error) {
    console.error('Error updating recipe:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const businessId = session.user.business.id
    const userId = session.user.id
    const { id: recipeId } = await params

    // Check if recipe belongs to user's business
    const existingRecipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        businessId
      }
    })

    if (!existingRecipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

    // Delete recipe and related data
    await prisma.$transaction(async (tx) => {
      // Delete recipe ingredients
      await tx.recipeIngredient.deleteMany({
        where: { recipeId }
      })

      // Delete channel prices
      await tx.channelPrice.deleteMany({
        where: { recipeId }
      })

      // Delete sub-recipe relationships
      await tx.recipeSubRecipe.deleteMany({
        where: {
          OR: [
            { parentRecipeId: recipeId },
            { subRecipeId: recipeId }
          ]
        }
      })

      // Delete recipe
      await tx.recipe.delete({
        where: { id: recipeId }
      })
    })

    // Delete image file from disk if present
    await deleteImageIfLocal(existingRecipe.imageUrl)

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'Hapus Resep',
        description: `Menghapus resep "${existingRecipe.name}"`,
        entityType: 'recipe',
        entityId: recipeId,
        userId
      }
    })

    return NextResponse.json({ message: 'Recipe deleted successfully' })
  } catch (error) {
    console.error('Error deleting recipe:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
