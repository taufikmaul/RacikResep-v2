import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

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
    const { id: ingredientId } = await params

    // Find all recipes that use this ingredient
    const recipesWithIngredient = await prisma.recipe.findMany({
      where: {
        businessId: businessId,
        ingredients: {
          some: {
            ingredientId: ingredientId
          }
        }
      },
      select: {
        id: true,
        name: true,
        sku: true,
        yield: true,
        cogsPerServing: true,
        yieldUnit: {
          select: {
            symbol: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      recipes: recipesWithIngredient
    })

  } catch (error) {
    console.error('Error fetching affected recipes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch affected recipes' },
      { status: 500 }
    )
  }
}
