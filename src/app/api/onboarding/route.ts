import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import {
  getBusinessPreset,
  StarterCategory,
  StarterIngredient,
  StarterRecipe,
  StarterSalesChannel,
  StarterUnit,
  BusinessPresetKey
} from '@/lib/onboarding-presets'
import { generateSku } from '@/lib/sku'

interface OnboardingBusinessInput {
  name: string
  address?: string
  phone?: string
  email?: string
  currency: string
  language: string
  businessType: BusinessPresetKey
}

interface OnboardingSkuSettingsInput {
  ingredientPrefix: string
  recipePrefix: string
  numberPadding: number
  separator: string
  nextIngredientNumber: number
  nextRecipeNumber: number
}

interface OnboardingDecimalSettingsInput {
  decimalPlaces: number
  roundingMethod: 'round' | 'floor' | 'ceil'
  thousandSeparator: string
  decimalSeparator: string
  currencySymbol: string
  currencyPosition: 'before' | 'after'
  showTrailingZeros: boolean
}

interface StarterDataInput {
  categories?: StarterCategory[]
  units?: StarterUnit[]
  sampleIngredients?: StarterIngredient[]
  sampleRecipes?: StarterRecipe[]
  createCategories?: boolean
  createUnits?: boolean
  createSampleIngredients?: boolean
  createSampleRecipes?: boolean
}

interface OnboardingPayload {
  skip?: boolean
  business?: OnboardingBusinessInput
  skuSettings?: OnboardingSkuSettingsInput
  decimalSettings?: OnboardingDecimalSettingsInput
  salesChannels?: StarterSalesChannel[]
  starterData?: StarterDataInput
}

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        business: true
      }
    })

    if (!user?.business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const [skuSettings, decimalSettings, salesChannels] = await Promise.all([
      prisma.skuSettings.findUnique({ where: { businessId: user.business.id } }),
      prisma.decimalSettings.findUnique({ where: { businessId: user.business.id } }),
      prisma.salesChannel.findMany({
        where: { businessId: user.business.id },
        select: {
          id: true,
          name: true,
          commission: true,
          icon: true
        },
        orderBy: { name: 'asc' }
      })
    ])

    return NextResponse.json({
      business: user.business,
      skuSettings,
      decimalSettings,
      salesChannels
    })
  } catch (error) {
    console.error('Error fetching onboarding data:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { business: true }
    })

    if (!user?.business?.id) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const businessId = user.business.id
    const userId = user.id
    const payload = (await request.json()) as OnboardingPayload

    if (payload.skip) {
      const updatedBusiness = await prisma.business.update({
        where: { id: businessId },
        data: {
          onboardingCompleted: true,
          onboardedAt: new Date()
        },
        select: {
          id: true,
          onboardingCompleted: true,
          onboardedAt: true
        }
      })

      await prisma.activityLog.create({
        data: {
          action: 'Onboarding',
          description: 'Mengakhiri onboarding tanpa konfigurasi awal',
          entityType: 'business',
          entityId: businessId,
          userId
        }
      })

      return NextResponse.json({
        message: 'Onboarding skipped',
        business: updatedBusiness
      })
    }

    if (!payload.business || !payload.skuSettings || !payload.decimalSettings) {
      return NextResponse.json({ error: 'Incomplete onboarding payload' }, { status: 400 })
    }

    const preset = getBusinessPreset(payload.business.businessType)

    // Update business profile
    const updatedBusiness = await prisma.business.update({
      where: { id: businessId },
      data: {
        name: payload.business.name,
        address: payload.business.address ?? null,
        phone: payload.business.phone ?? null,
        email: payload.business.email ?? null,
        currency: payload.business.currency,
        language: payload.business.language,
        businessType: payload.business.businessType,
        onboardingCompleted: true,
        onboardedAt: new Date()
      }
    })

    // Persist SKU settings
    await prisma.skuSettings.upsert({
      where: { businessId },
      create: {
        businessId,
        ingredientPrefix: payload.skuSettings.ingredientPrefix,
        recipePrefix: payload.skuSettings.recipePrefix,
        numberPadding: payload.skuSettings.numberPadding,
        separator: payload.skuSettings.separator,
        nextIngredientNumber: payload.skuSettings.nextIngredientNumber,
        nextRecipeNumber: payload.skuSettings.nextRecipeNumber
      },
      update: {
        ingredientPrefix: payload.skuSettings.ingredientPrefix,
        recipePrefix: payload.skuSettings.recipePrefix,
        numberPadding: payload.skuSettings.numberPadding,
        separator: payload.skuSettings.separator,
        nextIngredientNumber: payload.skuSettings.nextIngredientNumber,
        nextRecipeNumber: payload.skuSettings.nextRecipeNumber
      }
    })

    // Persist decimal settings
    await prisma.decimalSettings.upsert({
      where: { businessId },
      create: {
        businessId,
        decimalPlaces: payload.decimalSettings.decimalPlaces,
        roundingMethod: payload.decimalSettings.roundingMethod,
        thousandSeparator: payload.decimalSettings.thousandSeparator,
        decimalSeparator: payload.decimalSettings.decimalSeparator,
        currencySymbol: payload.decimalSettings.currencySymbol,
        currencyPosition: payload.decimalSettings.currencyPosition,
        showTrailingZeros: payload.decimalSettings.showTrailingZeros
      },
      update: {
        decimalPlaces: payload.decimalSettings.decimalPlaces,
        roundingMethod: payload.decimalSettings.roundingMethod,
        thousandSeparator: payload.decimalSettings.thousandSeparator,
        decimalSeparator: payload.decimalSettings.decimalSeparator,
        currencySymbol: payload.decimalSettings.currencySymbol,
        currencyPosition: payload.decimalSettings.currencyPosition,
        showTrailingZeros: payload.decimalSettings.showTrailingZeros
      }
    })

    // Replace sales channels with provided list or preset fallback
    const salesChannelsToPersist = payload.salesChannels?.length
      ? payload.salesChannels
      : preset.salesChannels

    await prisma.salesChannel.deleteMany({ where: { businessId } })

    if (salesChannelsToPersist.length) {
      await prisma.salesChannel.createMany({
        data: salesChannelsToPersist.map((channel) => ({
          name: channel.name,
          commission: channel.commission,
          icon: channel.icon || 'other',
          businessId
        }))
      })
    }

    // Starter data creation
    const starterData = payload.starterData ?? {}

    const createdCategoryMap: Record<string, string> = {}
    const createdUnitMap: Record<string, string> = {}

    if (starterData.createCategories && starterData.categories?.length) {
      for (const category of starterData.categories) {
        const existing = await prisma.category.findFirst({
          where: {
            businessId,
            name: category.name,
            type: category.type
          }
        })

        const record = existing ?? (await prisma.category.create({
          data: {
            businessId,
            name: category.name,
            type: category.type,
            color: category.color
          }
        }))

        createdCategoryMap[`${category.type}:${category.name}`] = record.id
      }
    }

    if (starterData.createUnits && starterData.units?.length) {
      for (const unit of starterData.units) {
        const existing = await prisma.unit.findFirst({
          where: {
            businessId,
            name: unit.name,
            symbol: unit.symbol,
            type: unit.type
          }
        })

        const record = existing ?? (await prisma.unit.create({
          data: {
            businessId,
            name: unit.name,
            symbol: unit.symbol,
            type: unit.type
          }
        }))

        createdUnitMap[unit.name] = record.id
      }
    }

    const ensureCategoryExists = async (type: 'ingredient' | 'recipe', name: string) => {
      const key = `${type}:${name}`
      if (createdCategoryMap[key]) return

      const existing = await prisma.category.findFirst({
        where: {
          businessId,
          type,
          name
        }
      })

      if (existing) {
        createdCategoryMap[key] = existing.id
        return
      }

      const presetCategory = preset.categories.find(
        (category) => category.type === type && category.name === name
      )

      const created = await prisma.category.create({
        data: {
          businessId,
          name,
          type,
          color: presetCategory?.color ?? '#6B7280'
        }
      })

      createdCategoryMap[key] = created.id
    }

    const ensureUnitExists = async (name: string) => {
      if (!name) return
      if (createdUnitMap[name]) return

      const existing = await prisma.unit.findFirst({
        where: {
          businessId,
          name
        }
      })

      if (existing) {
        createdUnitMap[name] = existing.id
        return
      }

      const presetUnit = (starterData.units ?? []).find((unit) => unit.name === name) ||
        preset.units.find((unit) => unit.name === name)

      if (!presetUnit) {
        console.warn('Starter onboarding: unit preset not found, skipping ensure', name)
        return
      }

      const created = await prisma.unit.create({
        data: {
          businessId,
          name: presetUnit.name,
          symbol: presetUnit.symbol,
          type: presetUnit.type
        }
      })

      createdUnitMap[name] = created.id
    }

    if (starterData.createSampleIngredients && starterData.sampleIngredients?.length) {
      for (const ingredient of starterData.sampleIngredients) {
        await ensureCategoryExists('ingredient', ingredient.category)
        await ensureUnitExists(ingredient.purchaseUnit)
        await ensureUnitExists(ingredient.usageUnit)
      }
    }

    if (starterData.createSampleRecipes && starterData.sampleRecipes?.length) {
      for (const recipe of starterData.sampleRecipes) {
        await ensureCategoryExists('recipe', recipe.category)
        if (recipe.yieldUnit) {
          await ensureUnitExists(recipe.yieldUnit)
        }
      }
    }

    // Refresh maps with any pre-existing data, to support ingredient sample creation
    const allCategories = await prisma.category.findMany({
      where: { businessId }
    })
    for (const category of allCategories) {
      createdCategoryMap[`${category.type}:${category.name}`] = category.id
    }

    const allUnits = await prisma.unit.findMany({
      where: { businessId }
    })
    for (const unit of allUnits) {
      createdUnitMap[unit.name] = unit.id
    }

    if (starterData.createSampleIngredients && starterData.sampleIngredients?.length) {
      for (const ingredient of starterData.sampleIngredients) {
        try {
          const purchaseUnitId = createdUnitMap[ingredient.purchaseUnit]
          const usageUnitId = createdUnitMap[ingredient.usageUnit]
          const categoryId = createdCategoryMap[`ingredient:${ingredient.category}`]

          if (!purchaseUnitId || !usageUnitId) {
            console.warn('Skipping ingredient starter due to missing unit', ingredient.name)
            continue
          }

          const existing = await prisma.ingredient.findFirst({
            where: {
              businessId,
              name: ingredient.name
            }
          })

          if (existing) {
            continue
          }

          const costPerUnit = ingredient.purchasePrice / (ingredient.packageSize * ingredient.conversionFactor)

          const sku = await generateSku('ingredient', businessId).catch(() => null)

          await prisma.ingredient.create({
            data: {
              businessId,
              sku,
              name: ingredient.name,
              description: ingredient.description ?? null,
              purchasePrice: ingredient.purchasePrice,
              packageSize: ingredient.packageSize,
              conversionFactor: ingredient.conversionFactor,
              costPerUnit,
              categoryId: categoryId ?? null,
              purchaseUnitId,
              usageUnitId
            }
          })
        } catch (error) {
          console.error('Failed to create sample ingredient', ingredient.name, error)
        }
      }
    }

    if (starterData.createSampleRecipes && starterData.sampleRecipes?.length) {
      for (const recipe of starterData.sampleRecipes) {
        try {
          const existing = await prisma.recipe.findFirst({
            where: {
              businessId,
              name: recipe.name
            }
          })

          if (existing) {
            continue
          }

          const categoryId = createdCategoryMap[`recipe:${recipe.category}`] ?? null
          const yieldUnitId = recipe.yieldUnit ? createdUnitMap[recipe.yieldUnit] ?? null : null

          const sku = await generateSku('recipe', businessId).catch(() => null)

          await prisma.recipe.create({
            data: {
              businessId,
              sku,
              name: recipe.name,
              description: recipe.description ?? null,
              categoryId,
              yield: recipe.yield,
              yieldUnitId,
              sellingPrice: recipe.sellingPrice ?? 0,
              profitMargin: recipe.profitMargin ?? 0,
              marginType: 'percentage',
              basePrice: recipe.basePrice ?? 0,
              totalCOGS: 0,
              cogsPerServing: 0,
              laborCost: 0,
              operationalCost: 0,
              packagingCost: 0
            }
          })
        } catch (error) {
          console.error('Failed to create sample recipe', recipe.name, error)
        }
      }
    }

    await prisma.activityLog.create({
      data: {
        action: 'Onboarding',
        description: 'Menyelesaikan onboarding awal bisnis',
        entityType: 'business',
        entityId: businessId,
        userId
      }
    })

    return NextResponse.json({
      message: 'Onboarding completed',
      business: updatedBusiness
    })
  } catch (error) {
    console.error('Error completing onboarding:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
