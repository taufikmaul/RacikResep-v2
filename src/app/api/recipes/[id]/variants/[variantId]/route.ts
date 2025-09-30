import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import path from 'path'
import { promises as fs } from 'fs'

async function deleteImageIfLocal(imageUrl?: string | null) {
  try {
    if (!imageUrl) return
    if (!imageUrl.startsWith('/uploads/')) return
    const uploadsPath = path.join(process.cwd(), 'public', imageUrl.replace(/^\//, ''))
    await fs.unlink(uploadsPath).catch(() => {})
  } catch {}
}

const updateVariantSchema = z.object({
  variantName: z.string().min(1, 'Variant name is required').optional(),
  name: z.string().min(1, 'Recipe name is required').optional(),
  description: z.string().optional(),
  instructions: z.string().optional(),
  imageUrl: z.string().optional(),
  yield: z.number().positive().optional(),
  yieldUnitId: z.string().optional(),
  laborCost: z.number().min(0).optional(),
  operationalCost: z.number().min(0).optional(),
  packagingCost: z.number().min(0).optional(),
  profitMargin: z.number().min(0).optional(),
  marginType: z.enum(['percentage', 'fixed']).optional(),
  taxRate: z.number().min(0).optional(),
  canBeUsedAsIngredient: z.boolean().optional(),
  categoryId: z.string().optional()
})

// GET /api/recipes/[id]/variants/[variantId] - Get a specific variant
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: recipeId, variantId } = await params

    // Verify variant exists and belongs to user's business
    const variant = await prisma.recipe.findFirst({
      where: {
        id: variantId,
        parentRecipeId: recipeId,
        isVariant: true,
        business: {
          userId: session.user.id
        }
      },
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

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 })
    }

    return NextResponse.json({ variant })
  } catch (error) {
    console.error('Error fetching recipe variant:', error)
    return NextResponse.json(
      { error: 'Failed to fetch recipe variant' },
      { status: 500 }
    )
  }
}

// PUT /api/recipes/[id]/variants/[variantId] - Update specific variant
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: recipeId, variantId } = await params
    const body = await request.json()
    
    // Validate input
    const validatedData = updateVariantSchema.parse(body)

    // Verify variant exists and belongs to user's business
    const existingVariant = await prisma.recipe.findFirst({
      where: {
        id: variantId,
        parentRecipeId: recipeId,
        isVariant: true,
        business: {
          userId: session.user.id
        }
      }
    })

    if (!existingVariant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 })
    }

    // Check if variant name already exists for this parent recipe (excluding current variant)
    if (validatedData.variantName) {
      const duplicateVariant = await prisma.recipe.findFirst({
        where: {
          parentRecipeId: recipeId,
          variantName: validatedData.variantName,
          id: { not: variantId }
        }
      })

      if (duplicateVariant) {
        return NextResponse.json(
          { error: 'A variant with this name already exists' },
          { status: 400 }
        )
      }
    }

    // Update the variant
    const updatedVariant = await prisma.recipe.update({
      where: { id: variantId },
      data: validatedData,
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
      variant: updatedVariant,
      message: 'Recipe variant updated successfully'
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating recipe variant:', error)
    return NextResponse.json(
      { error: 'Failed to update recipe variant' },
      { status: 500 }
    )
  }
}

// DELETE /api/recipes/[id]/variants/[variantId] - Delete specific variant
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: recipeId, variantId } = await params

    // Verify variant exists and belongs to user's business
    const variant = await prisma.recipe.findFirst({
      where: {
        id: variantId,
        parentRecipeId: recipeId,
        isVariant: true,
        business: {
          userId: session.user.id
        }
      }
    })

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 })
    }

    // Check if variant is being used as a sub-recipe in other recipes
    const usageAsSubRecipe = await prisma.recipeSubRecipe.findFirst({
      where: {
        subRecipeId: variantId
      }
    })

    if (usageAsSubRecipe) {
      return NextResponse.json(
        { 
          error: 'Cannot delete variant that is being used as a sub-recipe in other recipes',
          details: 'Please remove this variant from other recipes before deleting'
        },
        { status: 400 }
      )
    }

    // Delete the variant (cascade will handle related records)
    await prisma.recipe.delete({
      where: { id: variantId }
    })

    // Attempt to remove the image from disk if it was uploaded locally
    await deleteImageIfLocal(variant.imageUrl as string | undefined)

    return NextResponse.json({ 
      message: 'Recipe variant deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting recipe variant:', error)
    return NextResponse.json(
      { error: 'Failed to delete recipe variant' },
      { status: 500 }
    )
  }
}
