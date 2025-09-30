import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PriceCalculationEngine, PriceCalculationInput } from '@/lib/price-calculation-engine'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || !session.user.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: recipeId } = await params
    const body = await request.json()

    // Validate recipe exists and belongs to user's business
    const recipe = await prisma.recipe.findFirst({
      where: {
        id: recipeId,
        businessId: session.user.business.id
      },
      select: {
        id: true,
        name: true,
        cogsPerServing: true,
        totalCOGS: true
      }
    })

    if (!recipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 })
    }

    // Validate input
    const { method, value, valueType, taxRate, commissionRate, constraints } = body

    if (!method || value === undefined || !valueType) {
      return NextResponse.json({ 
        error: 'Missing required fields: method, value, valueType' 
      }, { status: 400 })
    }

    // Prepare calculation input
    const calculationInput: PriceCalculationInput = {
      hpp: recipe.cogsPerServing || 0,
      method,
      value: parseFloat(value),
      valueType,
      taxRate: parseFloat(taxRate) || 11,
      commissionRate: parseFloat(commissionRate) || 0,
      constraints: constraints || {
        minProfitMargin: 5,
        maxHppPercentage: 80
      }
    }

    // Calculate price
    const result = PriceCalculationEngine.calculate(calculationInput)

    // Save calculation history
    await prisma.priceCalculation.create({
      data: {
        recipeId: recipe.id,
        method: method,
        inputValue: parseFloat(value),
        valueType: valueType,
        calculatedPrice: result.sellingPrice,
        netSales: result.netSales,
        grossProfit: result.grossProfit,
        taxRate: parseFloat(taxRate) || 11,
        commissionRate: parseFloat(commissionRate) || 0,
        isValid: result.isValid,
        warnings: result.warnings.join('; ') || null
      }
    })

    return NextResponse.json({
      success: true,
      recipe: {
        id: recipe.id,
        name: recipe.name,
        hpp: recipe.cogsPerServing
      },
      calculation: result
    })

  } catch (error) {
    console.error('Price calculation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || !session.user.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: recipeId } = await params

    // Get calculation history for this recipe
    const calculations = await prisma.priceCalculation.findMany({
      where: {
        recipe: {
          id: recipeId,
          businessId: session.user.business.id
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10
    })

    return NextResponse.json({
      success: true,
      calculations
    })

  } catch (error) {
    console.error('Get calculation history error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
