'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'
import { StepWizard } from '@/components/ui/step-wizard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SalesChannelSelector } from '@/components/ui/sales-channel-icon-selector'
import { Progress } from '@/components/ui/progress'
import {
  BUSINESS_PRESETS,
  BusinessPresetKey,
  StarterCategory,
  StarterIngredient,
  StarterRecipe,
  StarterUnit
} from '@/lib/onboarding-presets'
import { cn } from '@/lib/utils'
import { Trash2 } from 'lucide-react'

interface EditableSalesChannel {
  id: string
  name: string
  commission: number
  icon: string
}

type SelectableCategory = StarterCategory & { id: string; selected: boolean }
type SelectableUnit = StarterUnit & { id: string; selected: boolean }
type SelectableIngredient = StarterIngredient & { id: string; selected: boolean }
type SelectableRecipe = StarterRecipe & { id: string; selected: boolean }

const createId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)

export default function OnboardingPage() {
  const router = useRouter()
  const { data: session, update } = useSession()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [businessType, setBusinessType] = useState<BusinessPresetKey>('general')
  const [channelsTouched, setChannelsTouched] = useState(false)

  const [businessForm, setBusinessForm] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    currency: 'IDR',
    language: 'id'
  })

  const [skuSettings, setSkuSettings] = useState({
    ingredientPrefix: 'ING',
    recipePrefix: 'RCP',
    numberPadding: 3,
    separator: '-',
    nextIngredientNumber: 1,
    nextRecipeNumber: 1
  })

  const [decimalSettings, setDecimalSettings] = useState({
    decimalPlaces: 2,
    roundingMethod: 'round' as 'round' | 'floor' | 'ceil',
    thousandSeparator: '.',
    decimalSeparator: ',',
    currencySymbol: 'Rp',
    currencyPosition: 'before' as 'before' | 'after',
    showTrailingZeros: true
  })

  const [salesChannels, setSalesChannels] = useState<EditableSalesChannel[]>([])
  const [categories, setCategories] = useState<SelectableCategory[]>([])
  const [units, setUnits] = useState<SelectableUnit[]>([])
  const [sampleIngredients, setSampleIngredients] = useState<SelectableIngredient[]>([])
  const [sampleRecipes, setSampleRecipes] = useState<SelectableRecipe[]>([])
  const [includeCategories, setIncludeCategories] = useState(true)
  const [includeUnits, setIncludeUnits] = useState(true)
  const [includeSampleIngredients, setIncludeSampleIngredients] = useState(false)
  const [includeSampleRecipes, setIncludeSampleRecipes] = useState(false)

  const ingredientSkuPreview = useMemo(() => {
    const prefix = skuSettings.ingredientPrefix?.trim() ?? 'ING'
    const separator = skuSettings.separator ?? '-'
    const padding = Math.max(1, Number.isFinite(skuSettings.numberPadding) ? skuSettings.numberPadding : 3)
    const nextNumber = Math.max(1, Number.isFinite(skuSettings.nextIngredientNumber) ? skuSettings.nextIngredientNumber : 1)
    const numberPart = String(nextNumber).padStart(padding, '0')
    return separator ? `${prefix}${separator}${numberPart}` : `${prefix}${numberPart}`
  }, [skuSettings])

  const steps = useMemo(() => [
    { id: 'type', title: 'Tipe Bisnis', description: 'Pilih preset F&B yang sesuai' },
    { id: 'profile', title: 'Profil Bisnis', description: 'Lengkapi informasi dasar' },
    { id: 'sku', title: 'Pengaturan SKU', description: 'Tetapkan pola SKU otomatis' },
    { id: 'decimal', title: 'Format Angka', description: 'Atur format angka & mata uang' },
    { id: 'channels', title: 'Sales Channel', description: 'Definisikan kanal penjualan' },
    { id: 'starter', title: 'Starter Data', description: 'Pilih data awal yang ingin dibuat' }
  ], [])

  const recipeSkuPreview = useMemo(() => {
    const prefix = skuSettings.recipePrefix?.trim() ?? 'RCP'
    const separator = skuSettings.separator ?? '-'
    const padding = Math.max(1, Number.isFinite(skuSettings.numberPadding) ? skuSettings.numberPadding : 3)
    const nextNumber = Math.max(1, Number.isFinite(skuSettings.nextRecipeNumber) ? skuSettings.nextRecipeNumber : 1)
    const numberPart = String(nextNumber).padStart(padding, '0')
    return separator ? `${prefix}${separator}${numberPart}` : `${prefix}${numberPart}`
  }, [skuSettings])

  const formattedCurrencyExample = useMemo(() => {
    const decimals = Math.max(0, Math.min(6, Number.isFinite(decimalSettings.decimalPlaces) ? decimalSettings.decimalPlaces : 2))
    const sampleValue = 12500.5
    const multiplier = Math.pow(10, decimals)

    const applyRounding = (value: number) => {
      if (decimals === 0) {
        if (decimalSettings.roundingMethod === 'floor') return Math.floor(value)
        if (decimalSettings.roundingMethod === 'ceil') return Math.ceil(value)
        return Math.round(value)
      }

      const scaled = value * multiplier
      if (decimalSettings.roundingMethod === 'floor') return Math.floor(scaled) / multiplier
      if (decimalSettings.roundingMethod === 'ceil') return Math.ceil(scaled) / multiplier
      return Math.round(scaled) / multiplier
    }

    const rounded = applyRounding(sampleValue)
    let numberString = decimals > 0 ? rounded.toFixed(decimals) : Math.trunc(rounded).toString()

    if (!decimalSettings.showTrailingZeros && decimals > 0) {
      numberString = parseFloat(numberString).toString()
    }

    const [integerPartRaw, fractionRaw] = numberString.split('.')
    const thousandSeparator = decimalSettings.thousandSeparator || '.'
    const decimalSeparator = decimalSettings.decimalSeparator || ','
    const integerPartWithSeparator = integerPartRaw.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSeparator)
    const fractionPart = fractionRaw ? `${decimalSeparator}${fractionRaw}` : ''

    const symbol = decimalSettings.currencySymbol?.trim() || businessForm.currency || 'Rp'
    const combinedNumber = `${integerPartWithSeparator}${fractionPart}`

    return decimalSettings.currencyPosition === 'after'
      ? `${combinedNumber} ${symbol}`.trim()
      : `${symbol} ${combinedNumber}`.trim()
  }, [decimalSettings, businessForm.currency])

  const selectedCategoryCount = useMemo(() => categories.filter((category) => category.selected).length, [categories])
  const selectedUnitCount = useMemo(() => units.filter((unit) => unit.selected).length, [units])
  const selectedSampleIngredientCount = useMemo(() => sampleIngredients.filter((item) => item.selected).length, [sampleIngredients])
  const selectedSampleRecipeCount = useMemo(() => sampleRecipes.filter((item) => item.selected).length, [sampleRecipes])
  const activeSalesChannels = useMemo(() => salesChannels.filter((channel) => channel.name.trim() !== ''), [salesChannels])
  const completionPercent = useMemo(() => Math.round(((currentStep + 1) / steps.length) * 100), [currentStep, steps.length])

  useEffect(() => {
    if (!session) {
      return
    }

    const loadInitialData = async () => {
      try {
        const response = await fetch('/api/onboarding')
        if (!response.ok) {
          throw new Error('Gagal memuat data onboarding')
        }
        const data = await response.json()

        if (data.business?.onboardingCompleted) {
          toast('Onboarding sudah selesai, Anda dialihkan ke dashboard.', { icon: 'ℹ️' })
          router.push('/dashboard')
          return
        }

        const detectedType = (data.business?.businessType ?? 'general') as BusinessPresetKey
        setBusinessType(detectedType)

        setBusinessForm({
          name: data.business?.name ?? '',
          address: data.business?.address ?? '',
          phone: data.business?.phone ?? '',
          email: data.business?.email ?? '',
          currency: data.business?.currency ?? 'IDR',
          language: data.business?.language ?? 'id'
        })

        setSkuSettings({
          ingredientPrefix: data.skuSettings?.ingredientPrefix ?? 'ING',
          recipePrefix: data.skuSettings?.recipePrefix ?? 'RCP',
          numberPadding: data.skuSettings?.numberPadding ?? 3,
          separator: data.skuSettings?.separator ?? '-',
          nextIngredientNumber: data.skuSettings?.nextIngredientNumber ?? 1,
          nextRecipeNumber: data.skuSettings?.nextRecipeNumber ?? 1
        })

        setDecimalSettings({
          decimalPlaces: data.decimalSettings?.decimalPlaces ?? 2,
          roundingMethod: (data.decimalSettings?.roundingMethod ?? 'round') as 'round' | 'floor' | 'ceil',
          thousandSeparator: data.decimalSettings?.thousandSeparator ?? '.',
          decimalSeparator: data.decimalSettings?.decimalSeparator ?? ',',
          currencySymbol: data.decimalSettings?.currencySymbol ?? 'Rp',
          currencyPosition: (data.decimalSettings?.currencyPosition ?? 'before') as 'before' | 'after',
          showTrailingZeros: data.decimalSettings?.showTrailingZeros ?? true
        })

        if (Array.isArray(data.salesChannels) && data.salesChannels.length > 0) {
          setSalesChannels(
            data.salesChannels.map((channel: any) => ({
              id: createId(),
              name: channel.name,
              commission: Number(channel.commission) || 0,
              icon: channel.icon ?? 'other'
            }))
          )
          setChannelsTouched(true)
        }
      } catch (error) {
        console.error(error)
        toast.error(error instanceof Error ? error.message : 'Tidak dapat memuat data onboarding')
      } finally {
        setIsLoading(false)
      }
    }

    loadInitialData()
  }, [session, router])

  useEffect(() => {
    const preset = BUSINESS_PRESETS[businessType]

    setCategories(preset.categories.map((category) => ({ ...category, id: createId(), selected: true })))
    setUnits(preset.units.map((unit) => ({ ...unit, id: createId(), selected: true })))
    setSampleIngredients(preset.sampleIngredients.map((item) => ({ ...item, id: createId(), selected: true })))
    setSampleRecipes(preset.sampleRecipes.map((item) => ({ ...item, id: createId(), selected: true })))

    if (!channelsTouched) {
      setSalesChannels(preset.salesChannels.map((channel) => ({
        id: createId(),
        name: channel.name,
        commission: channel.commission,
        icon: channel.icon
      })))
    }
  }, [businessType, channelsTouched])

  const handleNext = () => setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))
  const handlePrevious = () => setCurrentStep((prev) => Math.max(prev - 1, 0))
  const handleStepChange = (stepIndex: number) => setCurrentStep(stepIndex)

  const requiredFieldsValid = useMemo(() => {
    if (currentStep === 0) {
      return Boolean(businessType)
    }
    if (currentStep === 1) {
      return businessForm.name.trim() !== ''
    }
    if (currentStep === 2) {
      return skuSettings.ingredientPrefix.trim() !== '' && skuSettings.recipePrefix.trim() !== ''
    }
    if (currentStep === 4) {
      return salesChannels.every((channel) => channel.name.trim() !== '' || channel.commission === 0)
    }
    return true
  }, [currentStep, businessType, businessForm, skuSettings, salesChannels])

  const handleAddSalesChannel = () => {
    setChannelsTouched(true)
    setSalesChannels((prev) => ([
      ...prev,
      { id: createId(), name: '', commission: 0, icon: 'other' }
    ]))
  }

  const handleUpdateSalesChannel = (id: string, field: keyof EditableSalesChannel, value: string | number) => {
    setChannelsTouched(true)
    setSalesChannels((prev) => prev.map((channel) => channel.id === id ? { ...channel, [field]: value } : channel))
  }

  const handleRemoveSalesChannel = (id: string) => {
    setChannelsTouched(true)
    setSalesChannels((prev) => prev.filter((channel) => channel.id !== id))
  }

  const setAllCategoriesSelected = (value: boolean) => {
    setCategories((prev) => prev.map((item) => ({ ...item, selected: value })))
  }

  const setAllUnitsSelected = (value: boolean) => {
    setUnits((prev) => prev.map((item) => ({ ...item, selected: value })))
  }

  const setAllSampleIngredientsSelected = (value: boolean) => {
    setSampleIngredients((prev) => prev.map((item) => ({ ...item, selected: value })))
  }

  const setAllSampleRecipesSelected = (value: boolean) => {
    setSampleRecipes((prev) => prev.map((item) => ({ ...item, selected: value })))
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const payload = {
        business: {
          ...businessForm,
          businessType
        },
        skuSettings: {
          ...skuSettings,
          numberPadding: Number(skuSettings.numberPadding),
          nextIngredientNumber: Number(skuSettings.nextIngredientNumber),
          nextRecipeNumber: Number(skuSettings.nextRecipeNumber)
        },
        decimalSettings: {
          ...decimalSettings,
          decimalPlaces: Number(decimalSettings.decimalPlaces)
        },
        salesChannels: salesChannels
          .filter((channel) => channel.name.trim() !== '')
          .map((channel) => ({
            name: channel.name,
            commission: Number(channel.commission) || 0,
            icon: channel.icon
          })),
        starterData: {
          createCategories: includeCategories,
          categories: includeCategories ? categories.filter((category) => category.selected).map(({ id, selected, ...item }) => item) : [],
          createUnits: includeUnits,
          units: includeUnits ? units.filter((unit) => unit.selected).map(({ id, selected, ...item }) => item) : [],
          createSampleIngredients: includeSampleIngredients,
          sampleIngredients: includeSampleIngredients ? sampleIngredients.filter((item) => item.selected).map(({ id, selected, ...rest }) => rest) : [],
          createSampleRecipes: includeSampleRecipes,
          sampleRecipes: includeSampleRecipes ? sampleRecipes.filter((item) => item.selected).map(({ id, selected, ...rest }) => rest) : []
        }
      }

      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        throw new Error('Gagal menyelesaikan onboarding')
      }

      await update()
      toast.success('Onboarding selesai!')
      router.push('/dashboard')
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : 'Onboarding gagal')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSkip = async () => {
    setIsSubmitting(true)
    try {
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ skip: true })
      })

      if (!response.ok) {
        throw new Error('Gagal melewati onboarding')
      }

      await update()
      toast.success('Onboarding dilewati')
      router.push('/dashboard')
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : 'Tidak dapat melewati onboarding')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!session) {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-background)' }}>
        <div>Memuat onboarding...</div>
      </div>
    )
  }

  const preset = BUSINESS_PRESETS[businessType]

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-background)' }}>
      <div className="max-w-6xl mx-auto px-4 py-10 flex flex-wrap">
        <div className="mb-10 text-center w-full">
          <h1 className="text-3xl font-bold mb-2">Selamat datang, {session.user?.name}</h1>
          <p className="text-gray-600">Mari siapkan data awal agar RacikResep sesuai dengan kebutuhan bisnis {preset.label} Anda.</p>
        </div>

        <Card className="shadow-xl border-0 w-full lg:w-3/4 mx-auto">
          <CardHeader>
            <CardTitle>Setup Awal RacikResep</CardTitle>
            <CardDescription>
              Ikuti langkah-langkah berikut untuk menyesuaikan aplikasi dengan bisnis Anda. Anda bisa melewati sementara dan mengaturnya nanti di menu pengaturan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6 lg:flex-row">
              <div className="flex-1 min-w-0">
                <StepWizard
                  steps={steps}
                  currentStep={currentStep}
                  onStepChange={handleStepChange}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  onComplete={handleSubmit}
                  isNextDisabled={isSubmitting || !requiredFieldsValid}
                  isPreviousDisabled={isSubmitting}
                  isCompleteDisabled={isSubmitting}
                  cancelAction={handleSkip}
                  cancelLabel="Lewati sementara"
                  completeLabel={isSubmitting ? 'Menyimpan...' : 'Selesai'}
                >
                  {currentStep === 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {Object.entries(BUSINESS_PRESETS).map(([key, value]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setBusinessType(key as BusinessPresetKey)}
                          className={cn(
                            'text-left p-4 rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-blue-200',
                            businessType === key ? 'border-blue-500 shadow-md bg-blue-50' : 'border-gray-200 hover:border-blue-200'
                          )}
                        >
                          <h3 className="text-lg font-semibold mb-1">{value.label}</h3>
                          <p className="text-sm text-gray-600">{value.description}</p>
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Nama Bisnis</label>
                        <Input
                          value={businessForm.name}
                          onChange={(e) => setBusinessForm((prev) => ({ ...prev, name: e.target.value }))}
                          placeholder="Nama usaha Anda"
                        />
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-sm font-medium mb-1">Email Bisnis</label>
                          <Input
                            type="email"
                            value={businessForm.email}
                            onChange={(e) => setBusinessForm((prev) => ({ ...prev, email: e.target.value }))}
                            placeholder="email@bisnis.com"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Nomor Telepon</label>
                          <Input
                            value={businessForm.phone}
                            onChange={(e) => setBusinessForm((prev) => ({ ...prev, phone: e.target.value }))}
                            placeholder="08xxxxxxxxxx"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Alamat</label>
                        <Textarea
                          value={businessForm.address}
                          onChange={(e) => setBusinessForm((prev) => ({ ...prev, address: e.target.value }))}
                          placeholder="Alamat lengkap dapur / store"
                          rows={3}
                        />
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-sm font-medium mb-1">Mata Uang</label>
                          <Select
                            value={businessForm.currency}
                            onValueChange={(value) => setBusinessForm((prev) => ({ ...prev, currency: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih mata uang" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="IDR">IDR - Rupiah (Indonesia)</SelectItem>
                              <SelectItem value="USD">USD - US Dollar</SelectItem>
                              <SelectItem value="SGD">SGD - Singapore Dollar</SelectItem>
                              <SelectItem value="MYR">MYR - Malaysian Ringgit</SelectItem>
                              <SelectItem value="EUR">EUR - Euro</SelectItem>
                              <SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
                              <SelectItem value="GBP">GBP - Pound Sterling</SelectItem>
                              <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Bahasa</label>
                          <Select
                            value={businessForm.language}
                            onValueChange={(value) => setBusinessForm((prev) => ({ ...prev, language: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="id">Indonesia</SelectItem>
                              <SelectItem value="en">English</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium mb-1">Prefix SKU Bahan</label>
                        <Input
                          value={skuSettings.ingredientPrefix}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, ingredientPrefix: e.target.value.toUpperCase() }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Prefix SKU Resep</label>
                        <Input
                          value={skuSettings.recipePrefix}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, recipePrefix: e.target.value.toUpperCase() }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Panjang Nomor</label>
                        <Input
                          type="number"
                          min={1}
                          max={6}
                          value={skuSettings.numberPadding}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, numberPadding: Number(e.target.value) }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Separator</label>
                        <Input
                          value={skuSettings.separator}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, separator: e.target.value }))}
                          placeholder="-"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Nomor SKU Bahan Berikutnya</label>
                        <Input
                          type="number"
                          min={1}
                          value={skuSettings.nextIngredientNumber}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, nextIngredientNumber: Number(e.target.value) }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Nomor SKU Resep Berikutnya</label>
                        <Input
                          type="number"
                          min={1}
                          value={skuSettings.nextRecipeNumber}
                          onChange={(e) => setSkuSettings((prev) => ({ ...prev, nextRecipeNumber: Number(e.target.value) }))}
                        />
                      </div>
                      <div className="md:col-span-2 rounded-xl border p-4" style={{ borderColor: 'var(--gray-4)', background: 'var(--color-panel-translucent)' }}>
                        <p className="text-sm font-semibold" style={{ color: 'var(--gray-12)' }}>Pratinjau format SKU</p>
                        <p className="text-xs" style={{ color: 'var(--gray-10)' }}>
                          Pastikan prefix, separator, dan nomor berikutnya terlihat sesuai ekspektasi.
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border bg-white/70 p-3" style={{ borderColor: 'var(--gray-4)' }}>
                            <p className="text-xs uppercase font-medium" style={{ color: 'var(--gray-9)' }}>SKU bahan</p>
                            <p className="mt-1 font-mono text-base" style={{ color: 'var(--accent-11)' }}>{ingredientSkuPreview}</p>
                          </div>
                          <div className="rounded-lg border bg-white/70 p-3" style={{ borderColor: 'var(--gray-4)' }}>
                            <p className="text-xs uppercase font-medium" style={{ color: 'var(--gray-9)' }}>SKU resep</p>
                            <p className="mt-1 font-mono text-base" style={{ color: 'var(--accent-11)' }}>{recipeSkuPreview}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium mb-1">Jumlah Desimal</label>
                        <Input
                          type="number"
                          min={0}
                          max={4}
                          value={decimalSettings.decimalPlaces}
                          onChange={(e) => setDecimalSettings((prev) => ({ ...prev, decimalPlaces: Number(e.target.value) }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Metode Pembulatan</label>
                        <Select
                          value={decimalSettings.roundingMethod}
                          onValueChange={(value: 'round' | 'floor' | 'ceil') => setDecimalSettings((prev) => ({ ...prev, roundingMethod: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="round">Normal (Round)</SelectItem>
                            <SelectItem value="floor">Turunkan (Floor)</SelectItem>
                            <SelectItem value="ceil">Naikkan (Ceil)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Simbol Mata Uang</label>
                        <Input
                          value={decimalSettings.currencySymbol}
                          onChange={(e) => setDecimalSettings((prev) => ({ ...prev, currencySymbol: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Posisi Mata Uang</label>
                        <Select
                          value={decimalSettings.currencyPosition}
                          onValueChange={(value: 'before' | 'after') => setDecimalSettings((prev) => ({ ...prev, currencyPosition: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="before">Di depan angka (Rp10.000)</SelectItem>
                            <SelectItem value="after">Di belakang angka (10.000 Rp)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Pemisah Ribuan</label>
                        <Input
                          value={decimalSettings.thousandSeparator}
                          onChange={(e) => setDecimalSettings((prev) => ({ ...prev, thousandSeparator: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Pemisah Desimal</label>
                        <Input
                          value={decimalSettings.decimalSeparator}
                          onChange={(e) => setDecimalSettings((prev) => ({ ...prev, decimalSeparator: e.target.value }))}
                        />
                      </div>
                      <div className="md:col-span-2 flex items-center gap-2">
                        <Checkbox
                          id="trailingZeros"
                          checked={decimalSettings.showTrailingZeros}
                          onCheckedChange={(checked) => setDecimalSettings((prev) => ({ ...prev, showTrailingZeros: Boolean(checked) }))}
                        />
                        <label htmlFor="trailingZeros" className="text-sm">
                          Tampilkan angka nol di belakang koma (contoh: 10,00)
                        </label>
                      </div>
                      <div className="md:col-span-2 rounded-xl border p-4" style={{ borderColor: 'var(--gray-4)', background: 'var(--color-panel-translucent)' }}>
                        <p className="text-sm font-semibold" style={{ color: 'var(--gray-12)' }}>Pratinjau format angka</p>
                        <p className="text-xs" style={{ color: 'var(--gray-10)' }}>
                          Format ini akan digunakan untuk harga bahan dan resep Anda.
                        </p>
                        <div className="mt-3 rounded-lg border bg-white/70 p-3" style={{ borderColor: 'var(--gray-4)' }}>
                          <p className="text-xs uppercase font-medium" style={{ color: 'var(--gray-9)' }}>Contoh</p>
                          <p className="mt-1 text-lg font-semibold" style={{ color: 'var(--gray-12)' }}>{formattedCurrencyExample}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 4 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Daftar Sales Channel</h3>
                        <Button type="button" variant="outline" onClick={handleAddSalesChannel}>Tambah Channel</Button>
                      </div>
                      <p className="text-sm text-gray-500">
                        {activeSalesChannels.length} channel akan disiapkan untuk bisnis Anda. Sesuaikan komisi dan ikon sesuai kebutuhan.
                      </p>
                      <div className="space-y-4">
                        {salesChannels.map((channel) => (
                          <div key={channel.id} className="p-4 border rounded-lg space-y-3">
                            <div className="grid gap-2 grid-cols-2 md:grid-cols-4 relative">
                              <div className=''>
                                <label className="block text-sm font-medium mb-1">Nama Channel</label>
                                <Input
                                  value={channel.name}
                                  onChange={(e) => handleUpdateSalesChannel(channel.id, 'name', e.target.value)}
                                  placeholder="GoFood, GrabFood, Dine In"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Komisi (%)</label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={channel.commission}
                                  onChange={(e) => handleUpdateSalesChannel(channel.id, 'commission', Number(e.target.value))}
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Ikon</label>
                                <SalesChannelSelector
                                  value={channel.icon}
                                  onValueChange={(value) => handleUpdateSalesChannel(channel.id, 'icon', value)}
                                />
                              </div>
                              <div className="flex">
                                <Button type="button" variant="ghost" onClick={() => handleRemoveSalesChannel(channel.id)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            </div>
                          </div>
                        ))}
                        {salesChannels.length === 0 && (
                          <div className="text-sm text-gray-500 border border-dashed rounded-lg p-6 text-center">
                            Belum ada sales channel. Tambahkan atau gunakan rekomendasi sesuai tipe bisnis.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {currentStep === 5 && (
                    <div className="space-y-6">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h3 className="text-lg font-semibold">Kategori Starter</h3>
                            <p className="text-sm text-gray-500">Kategori akan membantu mengelompokkan bahan dan resep Anda.</p>
                          </div>
                          <Switch
                            id="includeCategories"
                            checked={includeCategories}
                            onCheckedChange={(checked) => setIncludeCategories(Boolean(checked))}
                          />
                        </div>
                        {includeCategories && (
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                            <span>{selectedCategoryCount}/{categories.length} kategori dipilih</span>
                            <div className="flex gap-1">
                              <Button type="button" size="sm" variant="ghost" onClick={() => setAllCategoriesSelected(true)}>
                                Pilih semua
                              </Button>
                              <Button type="button" size="sm" variant="ghost" onClick={() => setAllCategoriesSelected(false)}>
                                Kosongkan
                              </Button>
                            </div>
                          </div>
                        )}
                        {includeCategories && (
                          <div className="grid gap-3 md:grid-cols-2">
                            {categories.map((category) => (
                              <label key={category.id} className="flex items-start gap-2 p-3 border rounded-md">
                                <Checkbox
                                  checked={category.selected}
                                  onCheckedChange={(checked) => setCategories((prev) => prev.map((item) => item.id === category.id ? { ...item, selected: Boolean(checked) } : item))}
                                />
                                <div>
                                  <p className="text-sm font-medium">{category.name}</p>
                                  <p className="text-xs text-gray-500">{category.type === 'ingredient' ? 'Bahan baku' : 'Resep'}</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold">Satuan Starter</h3>
                          <p className="text-sm text-gray-500">Tambahkan satuan dasar untuk transaksi pembelian dan pemakaian.</p>
                        </div>
                        <Switch
                          id="includeUnits"
                          checked={includeUnits}
                          onCheckedChange={(checked) => setIncludeUnits(Boolean(checked))}
                        />
                      </div>
                      {includeUnits && (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                          <span>{selectedUnitCount}/{units.length} satuan dipilih</span>
                          <div className="flex gap-1">
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllUnitsSelected(true)}>
                              Pilih semua
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllUnitsSelected(false)}>
                              Kosongkan
                            </Button>
                          </div>
                        </div>
                      )}
                      {includeUnits && (
                        <div className="grid gap-3 md:grid-cols-2">
                          {units.map((unit) => (
                            <label key={unit.id} className="flex items-start gap-2 p-3 border rounded-md">
                              <Checkbox
                                  checked={unit.selected}
                                  onCheckedChange={(checked) => setUnits((prev) => prev.map((item) => item.id === unit.id ? { ...item, selected: Boolean(checked) } : item))}
                                />
                                <div>
                                  <p className="text-sm font-medium">{unit.name} ({unit.symbol})</p>
                                  <p className="text-xs text-gray-500">{unit.type === 'purchase' ? 'Satuan pembelian' : 'Satuan pemakaian'}</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold">Contoh Data Bahan</h3>
                          <p className="text-sm text-gray-500">Opsional, untuk membantu memulai struktur bahan.</p>
                        </div>
                        <Switch
                          id="includeSampleIngredients"
                          checked={includeSampleIngredients}
                          onCheckedChange={(checked) => setIncludeSampleIngredients(Boolean(checked))}
                        />
                      </div>
                      {includeSampleIngredients && (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                          <span>{selectedSampleIngredientCount}/{sampleIngredients.length} contoh bahan dipilih</span>
                          <div className="flex gap-1">
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllSampleIngredientsSelected(true)}>
                              Pilih semua
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllSampleIngredientsSelected(false)}>
                              Kosongkan
                            </Button>
                          </div>
                        </div>
                      )}
                      {includeSampleIngredients && (
                        <div className="grid gap-3 md:grid-cols-2">
                          {sampleIngredients.map((ingredient) => (
                            <label key={ingredient.id} className="flex items-start gap-2 p-3 border rounded-md">
                              <Checkbox
                                  checked={ingredient.selected}
                                  onCheckedChange={(checked) => setSampleIngredients((prev) => prev.map((item) => item.id === ingredient.id ? { ...item, selected: Boolean(checked) } : item))}
                                />
                                <div>
                                  <p className="text-sm font-medium">{ingredient.name}</p>
                                  <p className="text-xs text-gray-500">{ingredient.category}</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold">Contoh Data Resep</h3>
                          <p className="text-sm text-gray-500">Opsional untuk menampilkan contoh menu utama.</p>
                        </div>
                        <Switch
                          id="includeSampleRecipes"
                          checked={includeSampleRecipes}
                          onCheckedChange={(checked) => setIncludeSampleRecipes(Boolean(checked))}
                        />
                      </div>
                      {includeSampleRecipes && (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                          <span>{selectedSampleRecipeCount}/{sampleRecipes.length} contoh resep dipilih</span>
                          <div className="flex gap-1">
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllSampleRecipesSelected(true)}>
                              Pilih semua
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAllSampleRecipesSelected(false)}>
                              Kosongkan
                            </Button>
                          </div>
                        </div>
                      )}
                      {includeSampleRecipes && (
                        <div className="grid gap-3 md:grid-cols-2">
                          {sampleRecipes.map((recipe) => (
                            <label key={recipe.id} className="flex items-start gap-2 p-3 border rounded-md">
                              <Checkbox
                                  checked={recipe.selected}
                                  onCheckedChange={(checked) => setSampleRecipes((prev) => prev.map((item) => item.id === recipe.id ? { ...item, selected: Boolean(checked) } : item))}
                                />
                                <div>
                                  <p className="text-sm font-medium">{recipe.name}</p>
                                  <p className="text-xs text-gray-500">{recipe.category}</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </StepWizard>
              </div>
            </div>
          </CardContent>
        </Card>

        <aside className="space-y-4 w-full lg:w-1/4 mx-auto px-4">
          <div className="rounded-2xl border p-4 space-y-4 shadow-xl  sticky top-5" style={{ borderColor: 'var(--gray-4)' }}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--gray-9)' }}>
                Tipe Bisnis
              </p>
              <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--gray-12)' }}>
                {preset.label}
              </p>
              <p className="text-xs" style={{ color: 'var(--gray-9)' }}>
                {preset.description}
              </p>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--gray-4)', background: 'var(--color-panel-translucent)' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--gray-9)' }}>
                Ringkasan Bisnis
              </p>
              <dl className="mt-3 space-y-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                <div className="flex items-center justify-between gap-2">
                  <dt>Nama</dt>
                  <dd className="truncate font-medium" style={{ color: 'var(--gray-12)' }}>
                    {businessForm.name || 'Belum diisi'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt>Email</dt>
                  <dd className="truncate">{businessForm.email || 'Belum diisi'}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt>Mata uang</dt>
                  <dd className="font-medium">{businessForm.currency || 'IDR'}</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-xl border p-3 space-y-3" style={{ borderColor: 'var(--gray-4)', background: 'var(--color-panel-translucent)' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--gray-9)' }}>
                Pratinjau Otomatis
              </p>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span>SKU Bahan</span>
                  <span className="font-mono text-sm" style={{ color: 'var(--accent-11)' }}>{ingredientSkuPreview}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>SKU Resep</span>
                  <span className="font-mono text-sm" style={{ color: 'var(--accent-11)' }}>{recipeSkuPreview}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Format Harga</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>{formattedCurrencyExample}</span>
                </div>
              </div>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--gray-4)', background: 'var(--color-panel-translucent)' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--gray-9)' }}>
                Data yang akan dibuat
              </p>
              <ul className="mt-2 space-y-2 text-xs" style={{ color: 'var(--gray-10)' }}>
                <li className="flex items-center justify-between gap-2">
                  <span>Kanal penjualan</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>{activeSalesChannels.length}</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Kategori</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>
                    {includeCategories ? `${selectedCategoryCount}/${categories.length}` : 'Lewati'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Satuan</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>
                    {includeUnits ? `${selectedUnitCount}/${units.length}` : 'Lewati'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Contoh bahan</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>
                    {includeSampleIngredients ? `${selectedSampleIngredientCount}/${sampleIngredients.length}` : 'Lewati'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Contoh resep</span>
                  <span className="font-medium" style={{ color: 'var(--gray-12)' }}>
                    {includeSampleRecipes ? `${selectedSampleRecipeCount}/${sampleRecipes.length}` : 'Lewati'}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
