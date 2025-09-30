'use client'

import Image from 'next/image'
import {
  Camera,
  ChefHat,
  Edit3,
  FileText,
  InfoIcon,
  ListChecks,
  Package,
  PieChart,
  Percent,
  Sparkles,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts'
import { cn } from '@/lib/utils'

type MaybeString = string | null | undefined

type Category = {
  id: string | number
  name: string
  color?: string | null
}

type Unit = {
  id: string | number
  name: string
  symbol: string
}

type IngredientLink = {
  id: string
  name: string
  costPerUnit?: number
  usageUnit?: {
    id?: string | number
    name?: string
    symbol?: string
  }
}

type AvailableRecipe = {
  id: string
  name: string
  cogsPerServing: number
  yield?: number
  yieldUnit?: {
    id?: string | number
    name?: string
    symbol?: string
  }
}

type RecipeIngredient = {
  ingredientId: string
  quantity: number
  unitId: string
}

type SubRecipe = {
  subRecipeId: string
  quantity: number
}

type Variant = {
  id: string
  name: string
  options: string[]
}

type PricingSnapshot = {
  basePrice?: number
  sellingPrice?: number
  profitMargin?: number
  marginType?: 'percentage' | 'fixed' | 'amount' | string
  taxRate?: number
  includeTaxInSellingPrice?: boolean
}

type RecipeReviewProps = {
  formData: {
    name: string
    sku?: MaybeString
    description?: MaybeString
    instructions?: MaybeString
    imageUrl?: MaybeString
    yield?: MaybeString
    yieldUnitId?: MaybeString
    laborCost?: MaybeString
    operationalCost?: MaybeString
    packagingCost?: MaybeString
    sellingPrice?: MaybeString
    basePrice?: MaybeString
    profitMargin?: MaybeString
    marginType?: MaybeString
    taxRate?: MaybeString
    includeTax?: boolean
    canBeUsedAsIngredient?: boolean
    isFavorite?: boolean
    categoryId?: MaybeString
  }
  categories: Category[]
  units: Unit[]
  ingredients: IngredientLink[]
  recipeIngredients: RecipeIngredient[]
  subRecipes: SubRecipe[]
  availableRecipes: AvailableRecipe[]
  showExtraCosts: boolean
  totalCOGS: number
  cogsPerServing: number
  pricing?: PricingSnapshot
  variants?: Variant[]
  hasVariants?: boolean
  onEditStep?: (step: number) => void
}

const formatNumber = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value || 0)

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(value || 0))

export function RecipeReview({
  formData,
  categories,
  units,
  ingredients,
  recipeIngredients,
  subRecipes,
  availableRecipes,
  showExtraCosts,
  totalCOGS,
  cogsPerServing,
  pricing,
  variants,
  hasVariants,
  onEditStep,
}: RecipeReviewProps) {
  const category = categories.find(
    (item) => String(item.id) === String(formData.categoryId ?? '')
  )
  const yieldUnit = units.find(
    (unit) => String(unit.id) === String(formData.yieldUnitId ?? '')
  )

  const ingredientDetails = recipeIngredients
    .map((item) => {
      const ingredient = ingredients.find(
        (candidate) => candidate.id === item.ingredientId
      )

      if (!ingredient) return null

      const unit = units.find((candidate) => candidate.id === item.unitId)

      return {
        id: item.ingredientId,
        name: ingredient.name,
        quantity: item.quantity,
        unitSymbol: unit?.symbol ?? ingredient.usageUnit?.symbol ?? '',
        costPerUnit: ingredient.costPerUnit,
      }
    })
    .filter(Boolean) as Array<{
      id: string
      name: string
      quantity: number
      unitSymbol: string
      costPerUnit?: number
    }>

  const subRecipeDetails = subRecipes
    .map((item) => {
      const recipe = availableRecipes.find(
        (candidate) => candidate.id === item.subRecipeId
      )

      if (!recipe) return null

      return {
        id: item.subRecipeId,
        name: recipe.name,
        quantity: item.quantity,
        unitSymbol: recipe.yieldUnit?.symbol ?? '',
        cogsPerServing: recipe.cogsPerServing,
      }
    })
    .filter(Boolean) as Array<{
      id: string
      name: string
      quantity: number
      unitSymbol: string
      cogsPerServing: number
    }>

  const sellingPriceFromPricing = pricing?.sellingPrice ?? pricing?.basePrice ?? 0
  const sellingPriceFromForm = parseFloat(formData.sellingPrice ?? '') || 0
  const fallbackFormBase = parseFloat(formData.basePrice ?? '') || 0
  const sellingPrice =
    sellingPriceFromPricing || sellingPriceFromForm || fallbackFormBase
  const marginTypeRaw = pricing?.marginType ?? formData.marginType ?? 'percentage'
  const normalizedMarginType =
    marginTypeRaw === 'amount' ? 'fixed' : (marginTypeRaw as string)

  const parsedFormProfitMargin = parseFloat(formData.profitMargin ?? '')
  const formProfitMargin = Number.isFinite(parsedFormProfitMargin)
    ? parsedFormProfitMargin
    : undefined
  const explicitProfitMargin =
    typeof pricing?.profitMargin === 'number'
      ? pricing.profitMargin
      : sellingPrice === 0
      ? formProfitMargin
      : undefined
  const includeTaxInSellingPrice = pricing?.includeTaxInSellingPrice ?? formData.includeTax ?? false
  const taxRate = pricing?.taxRate ?? (parseFloat(formData.taxRate ?? '') || 0)

  const basePriceFromPricing = pricing?.basePrice ?? (parseFloat(formData.basePrice ?? '') || 0)
  const derivedBasePrice = (() => {
    if (basePriceFromPricing > 0) return basePriceFromPricing
    if (taxRate > 0 && sellingPrice > 0) {
      return sellingPrice / (1 + taxRate / 100)
    }
    return sellingPrice
  })()

  const finalPrice = sellingPrice
  const taxAmount = taxRate > 0
    ? Math.max(0, finalPrice - derivedBasePrice)
    : 0
  const marginAmount = derivedBasePrice - cogsPerServing
  const computedMarginPercentage = derivedBasePrice > 0 ? (marginAmount / derivedBasePrice) * 100 : 0
  const marginPercentage =
    normalizedMarginType === 'percentage' && typeof explicitProfitMargin === 'number'
      ? explicitProfitMargin
      : computedMarginPercentage

  const taxMethodLabel = taxRate <= 0
    ? 'Tanpa Pajak'
    : includeTaxInSellingPrice
      ? 'Termasuk Pajak'
      : 'Belum Termasuk Pajak'

  const laborCost = parseFloat(formData.laborCost ?? '') || 0
  const operationalCost = parseFloat(formData.operationalCost ?? '') || 0
  const packagingCost = parseFloat(formData.packagingCost ?? '') || 0
  const totalAdditionalCost = laborCost + operationalCost + packagingCost

  const priceBreakdownData = (
    [
      {
        name: 'COGS',
        value: Math.max(0, cogsPerServing),
        color: '#1f2937',
      },
      {
        name: 'Margin',
        value: Math.max(0, marginAmount),
        color: '#3b82f6',
      },
      {
        name: 'Pajak',
        value: Math.max(0, taxAmount),
        color: '#f59e0b',
      },
      {
        name: 'Biaya Tambahan',
        value: Math.max(0, totalAdditionalCost),
        color: '#10b981',
      },
    ] as const
  ).filter((item) => item.value > 0)

  const recipeYield = parseFloat(formData.yield ?? '') || 0
  const pricePerYield = finalPrice > 0 && recipeYield > 0 ? finalPrice / recipeYield : undefined
  const yieldUnitLabel = yieldUnit?.symbol || yieldUnit?.name || 'unit'
  const instructions = (formData.instructions ?? '').trim()
  const description = (formData.description ?? '').trim()
  const hasImage = Boolean(formData.imageUrl)

  const variantList = variants ?? []

  return (
    <div
      className="rounded-lg border p-6"
      style={{ backgroundColor: 'var(--color-panel-solid)' }}
    >
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Review Resep</h2>
          <p className="text-sm text-gray-600">
            Cek kembali informasi penting sebelum menyimpan. Gunakan tombol di
            bawah untuk melakukan penyesuaian cepat.
          </p>
        </div>
        {onEditStep && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditStep(0)}
              className="flex items-center gap-2"
            >
              <Edit3 className="h-4 w-4" />
              Informasi Resep
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditStep(1)}
              className="flex items-center gap-2"
            >
              <ListChecks className="h-4 w-4" />
              Bahan & Sub Resep
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditStep(2)}
              className="flex items-center gap-2"
            >
              <Percent className="h-4 w-4" />
              Pengaturan Harga
            </Button>
          </div>
        )}
      </div>

      <Tabs defaultValue="overview" className="mt-6">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="overview" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Ringkasan
          </TabsTrigger>
          <TabsTrigger value="ingredients" className="gap-2">
            <ChefHat className="h-4 w-4" />
            Bahan
          </TabsTrigger>
          <TabsTrigger value="pricing" className="gap-2">
            <Percent className="h-4 w-4" />
            Harga
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="focus-visible:outline-none">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-1">
              <div className="relative aspect-square overflow-hidden rounded-lg border bg-gray-100">
                {hasImage && formData.imageUrl ? (
                  <Image
                    src={formData.imageUrl}
                    alt={formData.name || 'Preview Resep'}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-500">
                    <Camera className="h-8 w-8" />
                    <span className="text-sm">Belum ada gambar</span>
                  </div>
                )}
                {category && (
                  <div className="absolute left-3 top-3">
                    <Badge
                      variant="secondary"
                      className={cn(
                        'border border-white/50 bg-white/80 text-sm text-gray-800 backdrop-blur-sm'
                      )}
                      style={category.color ? { borderColor: category.color } : undefined}
                    >
                      {category.name}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2 space-between justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  {formData.name || 'Nama belum diisi'}
                </h3>
                {formData.isFavorite && (
                  <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                    Favorit
                  </Badge>
                )}
                {formData.canBeUsedAsIngredient && (
                  <Badge variant="outline" className="border-blue-200 text-blue-600">
                    Basic Recipe
                  </Badge>
                )}
                {hasVariants && variantList.length > 0 && (
                  <Badge variant="outline" className="border-purple-200 text-purple-600">
                    {variantList.length} Tipe Varian
                  </Badge>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-md border border-gray-200 bg-white p-3">
                  <div className="text-xs text-gray-500">SKU</div>
                  <div className="font-medium text-gray-900">
                    {formData.sku?.trim() || 'Otomatis'}
                  </div>
                </div>
                <div className="rounded-md border border-gray-200 bg-white p-3">
                  <div className="text-xs text-gray-500">Yield</div>
                  <div className="font-medium text-gray-900">
                    {recipeYield > 0 ? formatNumber(recipeYield) : '-'}{' '}
                    {yieldUnit?.symbol || ''}
                  </div>
                </div>
                <div className="rounded-md border border-gray-200 bg-white p-3">
                  <div className="text-xs text-gray-500">Jumlah Bahan</div>
                  <div className="font-medium text-gray-900">
                    {ingredientDetails.length}
                  </div>
                </div>
                <div className="rounded-md border border-gray-200 bg-white p-3">
                  <div className="text-xs text-gray-500">Sub Resep</div>
                  <div className="font-medium text-gray-900">
                    {subRecipeDetails.length}
                  </div>
                </div>
              </div>

              {variantList.length > 0 && (
                <div className="rounded-md border border-purple-100 bg-purple-50 p-3 text-xs text-purple-700">
                  Varian aktif: {variantList.map((variant) => variant.name).join(', ')}
                </div>
              )}
              <div className="rounded-lg border bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <FileText className="h-4 w-4 text-gray-500" />
                  Deskripsi
                </div>
                <div className="mt-3 text-sm text-gray-700">
                  {description ? (
                    <p className="whitespace-pre-line leading-relaxed">{description}</p>
                  ) : (
                    <p className="text-gray-400">Belum ada deskripsi.</p>
                  )}
                </div>
              </div>

              <div className="rounded-lg border bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <ListChecks className="h-4 w-4 text-gray-500" />
                  Instruksi
                </div>
                <div className="mt-3 text-sm text-gray-700">
                  {instructions ? (
                    <ol className="space-y-2">
                      {instructions
                        .split('\n')
                        .map((step) => step.trim())
                        .filter(Boolean)
                        .map((step, index) => (
                          <li key={`${index}-${step}`} className="flex gap-3">
                            <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                              {index + 1}
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                    </ol>
                  ) : (
                    <p className="text-gray-400">Belum ada instruksi.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ingredients" className="focus-visible:outline-none">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border bg-white">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <ChefHat className="h-4 w-4 text-gray-500" />
                <h3 className="text-sm font-semibold text-gray-800">
                  Bahan ({ingredientDetails.length})
                </h3>
              </div>
              <ScrollArea className="h-56">
                <ul className="divide-y text-sm">
                  {ingredientDetails.length === 0 && (
                    <li className="px-4 py-6 text-center text-gray-500">
                      Belum ada bahan ditambahkan.
                    </li>
                  )}
                  {ingredientDetails.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-4 px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">{item.name}</div>
                        <div className="text-xs text-gray-500">
                          {formatNumber(item.quantity)} {item.unitSymbol}
                        </div>
                      </div>
                      {typeof item.costPerUnit === 'number' && item.costPerUnit > 0 && (
                        <div className="text-right text-xs text-gray-500">
                          <div>Per unit</div>
                          <div className="font-semibold text-gray-900">
                            {formatCurrency(item.costPerUnit)}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>

            <div className="rounded-lg border bg-white">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <Package className="h-4 w-4 text-gray-500" />
                <h3 className="text-sm font-semibold text-gray-800">
                  Sub Resep ({subRecipeDetails.length})
                </h3>
              </div>
              <ScrollArea className="h-56">
                <ul className="divide-y text-sm">
                  {subRecipeDetails.length === 0 && (
                    <li className="px-4 py-6 text-center text-gray-500">
                      Belum ada sub resep ditambahkan.
                    </li>
                  )}
                  {subRecipeDetails.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-4 px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">{item.name}</div>
                        <div className="text-xs text-gray-500">
                          {formatNumber(item.quantity)} {item.unitSymbol || 'porsi'}
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        <div>COGS per porsi</div>
                        <div className="font-semibold text-gray-900">
                          {formatCurrency(item.cogsPerServing)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="pricing" className="focus-visible:outline-none">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="rounded-lg border bg-white p-4 w-full md:w-1/4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <PieChart className="h-4 w-4 text-gray-500" />
                Komposisi Harga
              </div>
              <div className="mt-3 h-56">
                {priceBreakdownData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={priceBreakdownData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {priceBreakdownData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value: number, name: string) => [
                          formatCurrency(value),
                          name,
                        ]}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-gray-500">
                    <Sparkles className="h-5 w-5" />
                    <span>Masukkan data harga untuk melihat grafik.</span>
                  </div>
                )}
              </div>
              {priceBreakdownData.length > 0 && (
                <div className="mt-3 grid gap-1 text-xs">
                  {priceBreakdownData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between rounded-md bg-gray-50 px-2 py-1">
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-2 w-2 rounded"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-semibold text-gray-700">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border bg-white p-4 w-full md:w-2/4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Percent className="h-4 w-4 text-gray-500" />
                Ringkasan Harga
              </div>
              <div className="mt-3 space-y-4 text-sm">
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total COGS</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(totalCOGS)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Margin ({marginPercentage > 0 ? `${marginPercentage.toFixed(1)}%` : '-'})</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(marginAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Total Biaya Tambahan</span>
                    <span>{formatCurrency(totalAdditionalCost)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2 text-sm font-semibold">
                    <span className="font-medium">Harga Dasar</span>
                    <span className="font-semibold">{formatCurrency(derivedBasePrice)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Pajak{taxRate > 0 ? ` (${taxRate}%)` : ''} - {taxMethodLabel}</span>
                    <span>{taxAmount > 0 ? formatCurrency(taxAmount) : '-'}</span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2 text-sm font-semibold">
                    <span>Harga Jual</span>
                    <span>{finalPrice > 0 ? `${formatCurrency(finalPrice)} / ${recipeYield} ${yieldUnitLabel}` : '-'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Harga Jual / {yieldUnitLabel}</span>
                    <span>
                      {pricePerYield !== undefined
                        ? `${formatCurrency(pricePerYield)} / ${yieldUnitLabel}`
                        : '-'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border bg-white p-4 w-full md:w-1/4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Package className="h-4 w-4 text-gray-500" />
                Biaya Tambahan
              </div>
              <div className="mt-3 space-y-3 text-sm">
                <div className="grid gap-2">
                  <span className="text-xs uppercase tracking-wide text-gray-400">Rincian</span>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Tenaga Kerja</span>
                    <span className="font-medium text-gray-900">{formatCurrency(laborCost)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Operasional</span>
                    <span className="font-medium text-gray-900">{formatCurrency(operationalCost)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Kemasan</span>
                    <span className="font-medium text-gray-900">{formatCurrency(packagingCost)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t pt-2 text-sm font-semibold text-gray-900">
                  <span>Total Biaya Tambahan</span>
                  <span>{formatCurrency(totalAdditionalCost)}</span>
                </div>
                {!showExtraCosts && totalAdditionalCost === 0 && (
                  <p className="rounded-md bg-gray-50 p-2 text-xs text-gray-500">
                    Tidak ada biaya tambahan aktif. Nyalakan opsi biaya tambahan jika
                    diperlukan di langkah sebelumnya.
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
