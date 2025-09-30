import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
    const { id: unitId } = await params

    // Check if unit belongs to user's business
    const existingUnit = await prisma.unit.findFirst({
      where: {
        id: unitId,
        businessId
      }
    })

    if (!existingUnit) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    // Get ingredients using this unit for purchase
    const ingredientsPurchase = await prisma.ingredient.findMany({
      where: { 
        purchaseUnitId: unitId,
        businessId 
      },
      select: {
        id: true,
        name: true,
        sku: true
      }
    })
    
    // Get ingredients using this unit for usage
    const ingredientsUsage = await prisma.ingredient.findMany({
      where: { 
        usageUnitId: unitId,
        businessId 
      },
      select: {
        id: true,
        name: true,
        sku: true
      }
    })

    // Get recipe ingredients using this unit
    const recipeIngredients = await prisma.recipeIngredient.findMany({
      where: { 
        unitId,
        recipe: {
          businessId
        }
      },
      select: {
        recipe: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        }
      }
    })

    const recipes = recipeIngredients.map(ri => ri.recipe)

    const usage = {
      ingredientsPurchase: ingredientsPurchase.length,
      ingredientsUsage: ingredientsUsage.length,
      recipes: recipes.length,
      total: ingredientsPurchase.length + ingredientsUsage.length + recipes.length,
      details: {
        ingredientsPurchase,
        ingredientsUsage,
        recipes
      }
    }

    return NextResponse.json(usage)
  } catch (error) {
    console.error('Error checking unit usage:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
