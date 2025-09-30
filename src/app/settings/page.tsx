'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button, SaveButton, DeleteButton } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { 
  PersonIcon, 
  GearIcon, 
  CheckIcon, 
  UpdateIcon, 
  TrashIcon, 
  DashIcon, 
  MixerVerticalIcon, 
  RulerHorizontalIcon, 
  GlobeIcon, 
  AvatarIcon, 
  ActivityLogIcon,
  EyeOpenIcon,
  EyeNoneIcon,
  Cross1Icon,
  Pencil1Icon,
  PlusIcon as Plus,
  Cross2Icon as X,
  CheckIcon as Check
} from '@radix-ui/react-icons'
import { Em, Heading, Strong, Text } from '@radix-ui/themes'
import { SalesChannelSelector, SALES_CHANNEL } from '@/components/ui/sales-channel-icon-selector'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'
import { FormField } from '@/components/forms/FormField'
import { FormActions } from '@/components/forms/FormActions'
import { TextareaField } from '@/components/forms/TextareaField'
import { ConfirmationDialog } from '@/components/ui/alert-dialog'
import { ImageIcon, SaveIcon } from 'lucide-react'


interface BusinessProfile {
  name: string
  address?: string
  phone?: string
  email: string
  currency: string
  language: string
  logo?: string
  taxRate: number
}

const mapBusinessProfile = (data: Partial<BusinessProfile> & Record<string, unknown> = {}): BusinessProfile => {
  const parseTaxRate = (value: unknown, fallback: number) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return Math.min(Math.max(value, 0), 100)
    }
    if (typeof value === 'string') {
      const parsed = parseFloat(value)
      if (!Number.isNaN(parsed)) {
        return Math.min(Math.max(parsed, 0), 100)
      }
    }
    return fallback
  }

  return {
    name: typeof data.name === 'string' ? data.name : '',
    address: typeof data.address === 'string' ? data.address : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    email: typeof data.email === 'string' ? data.email : '',
    currency: typeof data.currency === 'string' ? data.currency : 'IDR',
    language: typeof data.language === 'string' ? data.language : 'id',
    logo: typeof data.logo === 'string' ? data.logo : '',
    taxRate: parseTaxRate(data.taxRate, 11)
  }
}

interface Category {
  id: string
  name: string
  type: string
  color: string
}

interface Unit {
  id: string
  name: string
  symbol: string
  type: string
}

interface SalesChannel {
  id: string
  name: string
  commission: number
  icon: string
}

interface SkuSettings {
  id: string
  ingredientPrefix: string
  recipePrefix: string
  numberPadding: number
  separator: string
  nextIngredientNumber: number
  nextRecipeNumber: number
}

interface DecimalSettings {
  id: string
  decimalPlaces: number
  roundingMethod: 'round' | 'floor' | 'ceil'
  thousandSeparator: string
  decimalSeparator: string
  currencySymbol: string
  currencyPosition: 'before' | 'after'
  showTrailingZeros: boolean
}

export default function SettingsPage() {
  const { data: session, update } = useSession()
  const [business, setBusiness] = useState<BusinessProfile | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [salesChannels, setSalesChannels] = useState<SalesChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  
  // SKU Settings
  const [skuSettings, setSkuSettings] = useState({
    ingredientPrefix: 'ING',
    recipePrefix: 'RCP',
    numberPadding: 3,
    separator: '-',
    nextIngredientNumber: 1,
    nextRecipeNumber: 1
  })
  const [savingSku, setSavingSku] = useState(false)
  
  const saveSkuSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingSku(true)
    
    try {
      console.log('Saving SKU settings:', skuSettings)
      
      const response = await fetch('/api/settings/sku', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(skuSettings),
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('SKU settings API error:', response.status, errorText)
        throw new Error(`Gagal menyimpan pengaturan SKU: ${response.status} ${errorText}`)
      }
      
      const result = await response.json()
      console.log('SKU settings saved successfully:', result)
      toast.success('Pengaturan SKU berhasil disimpan')
    } catch (error) {
      console.error('Error saving SKU settings:', error)
      const errorMessage = error instanceof Error ? error.message : 'Gagal menyimpan pengaturan SKU'
      toast.error(errorMessage)
    } finally {
      setSavingSku(false)
    }
  }

  const saveDecimalSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingDecimal(true)
    
    try {
      console.log('Saving decimal settings:', decimalSettings)
      
      const response = await fetch('/api/settings/decimal', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(decimalSettings),
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Decimal settings API error:', response.status, errorText)
        throw new Error(`Gagal menyimpan pengaturan format angka: ${response.status} ${errorText}`)
      }
      
      const result = await response.json()
      console.log('Decimal settings saved successfully:', result)
      toast.success('Pengaturan format angka berhasil disimpan')
    } catch (error) {
      console.error('Error saving decimal settings:', error)
      const errorMessage = error instanceof Error ? error.message : 'Gagal menyimpan pengaturan format angka'
      toast.error(errorMessage)
    } finally {
      setSavingDecimal(false)
    }
  }
  
  // account settings
  const [accountSaving, setAccountSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [accountForm, setAccountForm] = useState({ name: '', email: '' })
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  
  // Form states
  const [businessForm, setBusinessForm] = useState<BusinessProfile>(mapBusinessProfile())
  const [taxRateInput, setTaxRateInput] = useState<string>(mapBusinessProfile().taxRate.toString())
  
  // Loading states for various operations
  const [addingCategory, setAddingCategory] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null)
  const [addingUnit, setAddingUnit] = useState(false)
  const [deletingUnit, setDeletingUnit] = useState<string | null>(null)
  const [addingChannel, setAddingChannel] = useState(false)
  const [deletingChannel, setDeletingChannel] = useState<string | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  
  // Decimal Settings
  const [decimalSettings, setDecimalSettings] = useState<DecimalSettings>({
    id: '',
    decimalPlaces: 2,
    roundingMethod: 'round',
    thousandSeparator: ',',
    decimalSeparator: '.',
    currencySymbol: 'Rp',
    currencyPosition: 'before',
    showTrailingZeros: true
  })
  const [savingDecimal, setSavingDecimal] = useState(false)
  
  const [newCategory, setNewCategory] = useState({
    name: '',
    type: 'ingredient',
    color: '#6B7280'
  })
  
  const [newUnit, setNewUnit] = useState({
    name: '',
    symbol: '',
    type: 'general'
  })
  
  const [newChannel, setNewChannel] = useState({
    name: '',
    commission: 0,
    icon: 'other'
  })

  // Edit states
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null)
  const [editingChannel, setEditingChannel] = useState<SalesChannel | null>(null)
  const [updatingCategory, setUpdatingCategory] = useState(false)
  const [updatingUnit, setUpdatingUnit] = useState(false)
  const [updatingChannel, setUpdatingChannel] = useState(false)

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {}
  })

  useEffect(() => {
    if (session) {
      fetchData()
      setAccountForm({ name: session.user?.name || '', email: session.user?.email || '' })
    }
  }, [session])

  // Ensure business form is populated when business data changes
  useEffect(() => {
    if (business) {
      console.log('Business data changed, updating form:', business)
      setBusinessForm({ ...business })
      setTaxRateInput((business.taxRate ?? 0).toString())
    }
  }, [business])

  // Reset helpers for inline add forms
  const resetNewCategory = () => setNewCategory({ name: '', type: 'ingredient', color: '#6B7280' })
  const resetNewUnit = () => setNewUnit({ name: '', symbol: '', type: 'general' })
  const resetNewChannel = () => setNewChannel({ name: '', commission: 0, icon: 'other' })

  const fetchData = async () => {
    try {
      const [businessRes, categoriesRes, unitsRes, channelsRes, skuSettingsRes, decimalSettingsRes] = await Promise.all([
        fetch('/api/business/profile'),
        fetch('/api/categories'),
        fetch('/api/units'),
        fetch('/api/sales-channels'),
        fetch('/api/settings/sku'),
        fetch('/api/settings/decimal')
      ])

      if (businessRes.ok) {
        const businessData = await businessRes.json()
        console.log('Fetched business data:', businessData)
        const normalizedBusiness = mapBusinessProfile(businessData)
        setBusiness(normalizedBusiness)
        setBusinessForm({ ...normalizedBusiness })
        setTaxRateInput(normalizedBusiness.taxRate.toString())
      }

      if (categoriesRes.ok) {
        const categoriesData = await categoriesRes.json()
        setCategories(categoriesData)
      }

      if (unitsRes.ok) {
        const unitsData = await unitsRes.json()
        setUnits(unitsData)
      }

      if (channelsRes.ok) {
        const channelsData = await channelsRes.json()
        setSalesChannels(channelsData)
      }

      if (skuSettingsRes.ok) {
        const skuSettingsData = await skuSettingsRes.json()
        setSkuSettings(skuSettingsData)
      }

      if (decimalSettingsRes.ok) {
        const decimalSettingsData = await decimalSettingsRes.json()
        setDecimalSettings(decimalSettingsData)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const resetAccountForm = () => {
    setAccountForm({ name: session?.user?.name || '', email: session?.user?.email || '' })
  }

  const resetPasswordForm = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
  }

  const resetBusinessForm = () => {
    if (!business) return
    setBusinessForm({ ...business })
    setTaxRateInput((business.taxRate ?? 0).toString())
  }

  // Upload business logo
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/business/logo', { method: 'POST', body: form })
      if (!res.ok) throw new Error('Gagal mengunggah logo')
      const data = await res.json()
      setBusiness((prev) => (prev ? { ...prev, logo: data.logo } : prev))
      setBusinessForm(prev => ({ ...prev, logo: data.logo }))
      toast.success('Logo berhasil diperbarui')
    } catch (error: any) {
      toast.error(error?.message || 'Gagal mengunggah logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  // Update account profile (name/email)
  const handleAccountUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setAccountSaving(true)
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountForm),
      })
      if (!res.ok) throw new Error('Gagal menyimpan profil')
      const data = await res.json()
      await update({ name: data.name, email: data.email })
      toast.success('Profil diperbarui')
    } catch (error: any) {
      toast.error(error?.message || 'Gagal menyimpan profil')
    } finally {
      setAccountSaving(false)
    }
  }


  // Change password
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Konfirmasi password tidak cocok')
      return
    }
    setPasswordSaving(true)
    try {
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d?.error || 'Gagal mengganti password')
      }
      toast.success('Password berhasil diubah')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (error: any) {
      toast.error(error?.message || 'Gagal mengganti password')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleBusinessUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      setSaving(true)
      const response = await fetch('/api/business/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(businessForm)
      })

      if (response.ok) {
        const updatedBusiness = await response.json()
        const normalizedBusiness = mapBusinessProfile(updatedBusiness)
        setBusiness(normalizedBusiness)
        setBusinessForm({ ...normalizedBusiness })
        setTaxRateInput(normalizedBusiness.taxRate.toString())
        
        toast.success('Profil bisnis berhasil diperbarui')
      } else {
        const error = await response.text()
        toast.error(`Gagal memperbarui profil: ${error}`)
      }
    } catch (error) {
      console.error('Error updating business profile:', error)
      toast.error('Terjadi kesalahan saat memperbarui profil')
    } finally {
      setSaving(false)
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddingCategory(true)
    
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCategory),
      })

      if (response.ok) {
        const category = await response.json()
        setCategories([...categories, category])
        setNewCategory({ name: '', type: 'ingredient', color: '#6B7280' })
        toast.success('Kategori berhasil ditambahkan')
      } else {
        toast.error('Gagal menambahkan kategori')
      }
    } catch (error) {
      console.error('Error adding category:', error)
      toast.error('Gagal menambahkan kategori')
    } finally {
      setAddingCategory(false)
    }
  }

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddingUnit(true)
    
    try {
      const response = await fetch('/api/units', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newUnit),
      })

      if (response.ok) {
        const unit = await response.json()
        setUnits([...units, unit])
        setNewUnit({ name: '', symbol: '', type: 'general' })
        toast.success('Satuan berhasil ditambahkan')
      } else {
        toast.error('Gagal menambahkan satuan')
      }
    } catch (error) {
      console.error('Error adding unit:', error)
      toast.error('Gagal menambahkan satuan')
    } finally {
      setAddingUnit(false)
    }
  }

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddingChannel(true)
    
    try {
      const response = await fetch('/api/sales-channels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newChannel)
      })

      if (response.ok) {
        const channel = await response.json()
        setSalesChannels(prev => [...prev, channel])
        setNewChannel({ name: '', commission: 0, icon: 'other' })
        toast.success('Channel berhasil ditambahkan')
      } else {
        toast.error('Gagal menambahkan channel')
      }
    } catch (error) {
      console.error('Error adding channel:', error)
      toast.error('Gagal menambahkan channel')
    } finally {
      setAddingChannel(false)
    }
  }

  const handleDeleteCategory = async (id: string) => {
    setDeletingCategory(id)
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus kategori')
      setCategories(prev => prev.filter(cat => cat.id !== id))
      toast.success('Kategori berhasil dihapus')
    } catch (error: any) {
      toast.error(error?.message || 'Gagal menghapus kategori')
    } finally {
      setDeletingCategory(null)
    }
  }

  // Edit handlers
  const handleEditCategory = (category: Category) => {
    setEditingCategory(category)
  }

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory) return
    
    setUpdatingCategory(true)
    try {
      const response = await fetch(`/api/categories/${editingCategory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editingCategory.name,
          type: editingCategory.type,
          color: editingCategory.color
        }),
      })

      if (response.ok) {
        const updatedCategory = await response.json()
        setCategories(prev => prev.map(cat => 
          cat.id === editingCategory.id ? updatedCategory : cat
        ))
        setEditingCategory(null)
        toast.success('Kategori berhasil diperbarui')
      } else {
        toast.error('Gagal memperbarui kategori')
      }
    } catch (error) {
      console.error('Error updating category:', error)
      toast.error('Gagal memperbarui kategori')
    } finally {
      setUpdatingCategory(false)
    }
  }

  const handleEditUnit = (unit: Unit) => {
    setEditingUnit(unit)
  }

  const handleUpdateUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUnit) return
    
    setUpdatingUnit(true)
    try {
      const response = await fetch(`/api/units/${editingUnit.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editingUnit.name,
          symbol: editingUnit.symbol,
          type: editingUnit.type
        }),
      })

      if (response.ok) {
        const updatedUnit = await response.json()
        setUnits(prev => prev.map(unit => 
          unit.id === editingUnit.id ? updatedUnit : unit
        ))
        setEditingUnit(null)
        toast.success('Satuan berhasil diperbarui')
      } else {
        toast.error('Gagal memperbarui satuan')
      }
    } catch (error) {
      console.error('Error updating unit:', error)
      toast.error('Gagal memperbarui satuan')
    } finally {
      setUpdatingUnit(false)
    }
  }

  const handleEditChannel = (channel: SalesChannel) => {
    setEditingChannel(channel)
  }

  const handleUpdateChannel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingChannel) return
    
    setUpdatingChannel(true)
    try {
      const response = await fetch(`/api/sales-channels/${editingChannel.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editingChannel.name,
          commission: editingChannel.commission,
          icon: editingChannel.icon
        }),
      })

      if (response.ok) {
        const updatedChannel = await response.json()
        setSalesChannels(prev => prev.map(channel => 
          channel.id === editingChannel.id ? updatedChannel : channel
        ))
        setEditingChannel(null)
        toast.success('Channel berhasil diperbarui')
      } else {
        toast.error('Gagal memperbarui channel')
      }
    } catch (error) {
      console.error('Error updating channel:', error)
      toast.error('Gagal memperbarui channel')
    } finally {
      setUpdatingChannel(false)
    }
  }

  const handleDeleteUnit = async (unitId: string) => {
    const unit = units.find(u => u.id === unitId)
    if (!unit) return

    try {
      // First check if unit is in use
      const usageResponse = await fetch(`/api/units/${unitId}/usage`)
      if (usageResponse.ok) {
        const usage = await usageResponse.json()
        
        if (usage.total > 0) {
          // Show detailed usage information
          const usageDetails = []
          if (usage.ingredientsPurchase > 0) {
            usageDetails.push(`${usage.ingredientsPurchase} bahan (pembelian)`)
          }
          if (usage.ingredientsUsage > 0) {
            usageDetails.push(`${usage.ingredientsUsage} bahan (penggunaan)`)
          }
          if (usage.recipes > 0) {
            usageDetails.push(`${usage.recipes} resep`)
          }
          
          setConfirmDialog({
            open: true,
            title: 'Tidak Dapat Menghapus Satuan',
            description: `Satuan "${unit.name}" sedang digunakan oleh ${usageDetails.join(', ')}. Hapus penggunaan satuan ini terlebih dahulu sebelum menghapus satuan.`,
            onConfirm: () => {
              setConfirmDialog({ open: false, title: '', description: '', onConfirm: () => {} })
            }
          })
          return
        }
      }

      // If not in use, show confirmation dialog
      setConfirmDialog({
        open: true,
        title: 'Hapus Satuan',
        description: `Apakah Anda yakin ingin menghapus satuan "${unit.name}"? Tindakan ini tidak dapat dibatalkan.`,
        onConfirm: async () => {
          try {
            setDeletingUnit(unitId)
            const response = await fetch(`/api/units/${unitId}`, {
              method: 'DELETE',
            })

            if (response.ok) {
              setUnits(units.filter(unit => unit.id !== unitId))
              toast.success('Satuan berhasil dihapus')
            } else {
              const errorData = await response.json().catch(() => ({}))
              if (response.status === 400 && errorData.error?.includes('in use')) {
                toast.error('Tidak dapat menghapus satuan yang sedang digunakan oleh bahan atau resep', {
                  duration: 5000,
                })
              } else {
                toast.error('Gagal menghapus satuan')
              }
            }
          } catch (error) {
            console.error('Error deleting unit:', error)
            toast.error('Gagal menghapus satuan')
          } finally {
            setDeletingUnit(null)
            setConfirmDialog({ open: false, title: '', description: '', onConfirm: () => {} })
          }
        }
      })
    } catch (error) {
      console.error('Error checking unit usage:', error)
      toast.error('Gagal memeriksa penggunaan satuan')
    }
  }

  const handleDeleteChannel = (id: string) => {
    setConfirmDialog({
      open: true,
      title: 'Hapus Channel',
      description: 'Apakah Anda yakin ingin menghapus channel ini? Semua harga channel terkait juga akan dihapus. Tindakan ini tidak dapat dibatalkan.',
      onConfirm: async () => {
        setDeletingChannel(id)
        try {
          const response = await fetch(`/api/sales-channels/${id}`, {
            method: 'DELETE'
          })

          if (response.ok) {
            setSalesChannels(prev => prev.filter(ch => ch.id !== id))
            toast.success('Channel berhasil dihapus')
          } else {
            toast.error('Gagal menghapus channel')
          }
        } catch (error) {
          console.error('Error deleting channel:', error)
          toast.error('Gagal menghapus channel')
        } finally {
          setDeletingChannel(null)
        }
      }
    })
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6 px-4 sm:px-6 lg:px-8 max-w-full overflow-hidden">
          <div className="animate-pulse">
            <div className="h-6 sm:h-8 bg-gray-200 rounded w-1/2 sm:w-1/4 mb-6"></div>
            <div className="grid gap-4 sm:gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 sm:h-40 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen">
        <div className="overflow-hidden w-full">
          <div className="space-y-2 mb-5 max-w-full w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">Pengaturan</h1>
            <p className="text-base sm:text-lg text-gray-600">
              Kelola pengaturan akun dan preferensi bisnis Anda
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden w-full max-w-full mx-auto px-4 pb-4">
            <Tabs defaultValue="profile" className="w-full max-w-full">
              <div className="">
                <TabsList className="w-full justify-start overflow-x-auto py-2 bg-transparent rounded-none px-2 sm:px-6 h-auto sm:h-14 scrollbar-hide tabs-scroll-container mobile-tabs-container">
                  <TabsTrigger 
                    value="profile" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <PersonIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Profil Bisnis</span>
                    <span className="sm:hidden">Profil</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="sku" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <DashIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Pengaturan SKU</span>
                    <span className="sm:hidden">SKU</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="decimal" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <CheckIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Format Angka</span>
                    <span className="sm:hidden">Angka</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="categories" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <MixerVerticalIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Kategori</span>
                    <span className="sm:hidden">Kategori</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="units" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <RulerHorizontalIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Satuan</span>
                    <span className="sm:hidden">Satuan</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="channels" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <GlobeIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Saluran Penjualan</span>
                    <span className="sm:hidden">Channel</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="account" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <AvatarIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Akun</span>
                    <span className="sm:hidden">Akun</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="activity" 
                    className="px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium transition-all duration-200 data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:shadow-none hover:text-blue-600/80 rounded-none whitespace-nowrap mobile-tab-trigger"
                  >
                    <ActivityLogIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Aktivitas</span>
                    <span className="sm:hidden">Aktivitas</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Profile Tab */}
              <TabsContent value="profile" className="mt-4 sm:mt-8 space-y-4 sm:space-y-6">
                <form onSubmit={handleBusinessUpdate} className="space-y-4 sm:space-y-6 max-w-full">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <UpdateIcon className="h-6 w-6 animate-spin mr-2" />
                      <span>Memuat data bisnis...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {/* Card layout for compact grouping */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-4">
                          <FormField label="Nama Bisnis" htmlFor="business-name">
                            <Input 
                              id="business-name"
                              value={businessForm.name}
                              onChange={(e) => setBusinessForm(p => ({ ...p, name: e.target.value }))}
                              placeholder="Nama Bisnis Anda"
                              required 
                            />
                          </FormField>
                          <FormField label="Email Bisnis" htmlFor="business-email">
                            <Input 
                              id="business-email"
                              type="email" 
                              value={businessForm.email}
                              onChange={(e) => setBusinessForm(p => ({ ...p, email: e.target.value }))}
                              placeholder="email@bisnis.com"
                              required 
                            />
                          </FormField>
                          <FormField label="Nomor Telepon" htmlFor="business-phone">
                            <Input 
                              id="business-phone"
                              value={businessForm.phone || ''}
                              onChange={(e) => setBusinessForm(p => ({ ...p, phone: e.target.value }))}
                              placeholder="+62 123 4567 8900"
                            />
                          </FormField>
                          <FormField label="Mata Uang" htmlFor="currency">
                            <Select
                              value={businessForm.currency}
                              onValueChange={(value) => setBusinessForm(p => ({ ...p, currency: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih mata uang" />
                              </SelectTrigger>
                              <SelectContent className="bg-white border border-gray-200 shadow-lg z-50">
                                <SelectItem value="IDR">Rupiah (IDR)</SelectItem>
                                <SelectItem value="USD">US Dollar (USD)</SelectItem>
                                <SelectItem value="SGD">Singapore Dollar (SGD)</SelectItem>
                                <SelectItem value="MYR">Malaysian Ringgit (MYR)</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormField>
                          <FormField label="Pajak Penjualan (%)" htmlFor="business-tax-rate">
                            <Input
                              id="business-tax-rate"
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              inputMode="decimal"
                              value={taxRateInput}
                              onChange={(e) => {
                                const value = e.target.value
                                setTaxRateInput(value)
                                if (value === '') {
                                  setBusinessForm(prev => ({ ...prev, taxRate: 0 }))
                                  return
                                }
                                const parsed = parseFloat(value)
                                if (!Number.isNaN(parsed)) {
                                  const clamped = Math.min(Math.max(parsed, 0), 100)
                                  setBusinessForm(prev => ({ ...prev, taxRate: clamped }))
                                }
                              }}
                              onBlur={(e) => {
                                const value = e.target.value
                                if (value === '') {
                                  setTaxRateInput('0')
                                  setBusinessForm(prev => ({ ...prev, taxRate: 0 }))
                                  return
                                }
                                const parsed = parseFloat(value)
                                if (Number.isNaN(parsed)) {
                                  setTaxRateInput('0')
                                  setBusinessForm(prev => ({ ...prev, taxRate: 0 }))
                                  return
                                }
                                const clamped = Math.min(Math.max(parsed, 0), 100)
                                const normalized = clamped.toString()
                                setTaxRateInput(normalized)
                                setBusinessForm(prev => ({ ...prev, taxRate: clamped }))
                              }}
                              placeholder="11"
                            />
                          </FormField>
                        </div>
                        <div className="flex flex-col gap-4">
                          {/* Interactive logo upload with preview */}
                          <FormField label="Logo Bisnis" htmlFor="business-logo">
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-20 h-20 rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-gray-300 bg-gray-100">
                                {businessForm.logo ? (
                                  <img src={businessForm.logo} alt="Logo Preview" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="text-xs text-gray-500 text-center">
                                    <ImageIcon className="w-6 h-6 mx-auto mb-1" />
                                    No Logo
                                  </div>
                                )}
                              </div>
                              <Input
                                type="file"
                                accept="image/*"
                                dropArea={true}
                                dropAreaText={uploadingLogo ? "Mengunggah logo..." : "Upload logo bisnis - Drag & drop atau klik untuk pilih"}
                                acceptedFileTypes="image/*"
                                maxFileSize={2 * 1024 * 1024}
                                onChange={handleLogoUpload}
                                onFileSelect={(files) => {
                                  if (files && files.length > 0) {
                                    const event = {
                                      target: { files }
                                    } as React.ChangeEvent<HTMLInputElement>
                                    handleLogoUpload(event)
                                  }
                                }}
                                disabled={uploadingLogo}
                                className="w-full"
                              />
                              {uploadingLogo && (
                                <div className="flex items-center gap-2 mt-2 text-sm text-blue-600">
                                  <UpdateIcon className="h-4 w-4 animate-spin" />
                                  Mengunggah logo...
                                </div>
                              )}
                              {businessForm.logo && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setBusinessForm(prev => ({ ...prev, logo: '' }))}
                                >
                                  <TrashIcon className="h-4 w-4 mr-1" />
                                  Hapus Logo
                                </Button>
                              )}
                            </div>
                          </FormField>
                          {/* Collapsible address section for compactness */}
                          <FormField label="Alamat Bisnis" htmlFor="business-address">
                            <TextareaField
                              value={businessForm.address || ''}
                              onChange={(e) => setBusinessForm(p => ({ ...p, address: e }))}
                              placeholder="Jl. Contoh No. 123, Kota, Kode Pos"
                              rows={2}
                              className="w-full resize-none"
                            />
                          </FormField>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end gap-3">
                        <SaveButton 
                          type="submit" 
                          saving={saving}
                          icon={<SaveIcon className="h-4 w-4" />}
                        >Simpan</SaveButton>
                      </div>
                    </div>
                  )}
                </form>
              </TabsContent>

              {/* SKU Settings Tab */}
              <TabsContent value="sku" className="space-y-4">
                  <div className="">
                    <div className="space-y-2 mb-5">
                      <Text>
                        <Heading mb="2" size="3" className="flex items-center gap-2">
                          Pengaturan SKU
                        </Heading>
                        Konfigurasi format SKU untuk bahan baku dan resep
                      </Text>
                    </div>
                    <form onSubmit={saveSkuSettings} className="space-y-4 sm:space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        <div className="space-y-4">
                          <h3 className="font-medium">Awalan SKU</h3>
                          <FormField
                            label="Awalan Bahan Baku"
                            helper="Awalan untuk SKU bahan baku (contoh: ING)"
                            htmlFor="ingredient-prefix"
                          >
                            <Input
                              id="ingredient-prefix"
                              value={skuSettings.ingredientPrefix}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  ingredientPrefix: e.target.value.toUpperCase(),
                                })
                              }
                              maxLength={5}
                            />
                          </FormField>
                          <FormField
                            label="Awalan Resep"
                            helper="Awalan untuk SKU resep (contoh: RCP)"
                            htmlFor="recipe-prefix"
                          >
                            <Input
                              id="recipe-prefix"
                              value={skuSettings.recipePrefix}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  recipePrefix: e.target.value.toUpperCase(),
                                })
                              }
                              maxLength={5}
                            />
                          </FormField>
                        </div>
                        <div className="space-y-4">
                          <h3 className="font-medium">Format Nomor</h3>
                          <FormField
                            label="Panjang Digit"
                            helper="Jumlah digit untuk nomor urut (contoh: 3 = 001, 4 = 0001)"
                          >
                            <Input
                              id="number-padding"
                              type="number"
                              min="1"
                              max="6"
                              value={skuSettings.numberPadding.toString()}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  numberPadding: parseInt(e.target.value) || 3,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Pemisah"
                            helper="Karakter pemisah antara awalan dan nomor (contoh: -)"
                            htmlFor="separator"
                          >
                            <Input
                              id="separator"
                              value={skuSettings.separator}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  separator: e.target.value,
                                })
                              }
                              maxLength={3}
                            />
                          </FormField>
                        </div>
                      </div>
                      <div className="space-y-4 pt-4 border-t">
                        <h3 className="font-medium">Nomor Berikutnya</h3>
                        <div className="grid grid-cols-1 gap-4 sm:gap-6">
                          <FormField
                            label="Nomor Bahan Baku Berikutnya"
                            htmlFor="next-ingredient-number"
                          >
                            <Input
                              id="next-ingredient-number"
                              type="number"
                              min="1"
                              value={skuSettings.nextIngredientNumber.toString()}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  nextIngredientNumber: parseInt(e.target.value) || 1,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Nomor Resep Berikutnya"
                            htmlFor="next-recipe-number"
                          >
                            <Input
                              id="next-recipe-number"
                              type="number"
                              min="1"
                              value={skuSettings.nextRecipeNumber.toString()}
                              onChange={(e) =>
                                setSkuSettings({
                                  ...skuSettings,
                                  nextRecipeNumber: parseInt(e.target.value) || 1,
                                })
                              }
                            />
                          </FormField>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end gap-3">
                        <SaveButton 
                          type="submit" 
                          saving={savingSku}
                          icon={<SaveIcon className="h-4 w-4" />}
                        >Simpan</SaveButton>
                      </div>
                    </form>
                  </div>
              </TabsContent>

              {/* Decimal Settings Tab */}
              <TabsContent value="decimal" className="space-y-4">
                  <div className="">
                    <div className="space-y-2 mb-5">
                      <Text>
                        <Heading mb="2" size="3" className="flex items-center gap-2">
                          <CheckIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          Pengaturan Format Angka
                        </Heading>
                        Konfigurasi format tampilan angka dan mata uang
                      </Text>
                    </div>
                    <form onSubmit={saveDecimalSettings} className="space-y-4 sm:space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        <div className="space-y-4">
                          <h3 className="font-medium">Pengaturan Angka</h3>
                          <FormField
                            label="Jumlah Desimal"
                            helper="Jumlah angka di belakang koma (contoh: 2 = 1.23)"
                          >
                            <Input
                              id="decimal-places"
                              type="number"
                              min="0"
                              max="6"
                              value={decimalSettings.decimalPlaces.toString()}
                              onChange={(e) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  decimalPlaces: parseInt(e.target.value) || 0,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Metode Pembulatan"
                            helper="Metode pembulatan angka (round, floor, ceil)"
                          >
                            <Select
                              value={decimalSettings.roundingMethod}
                              onValueChange={(value) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  roundingMethod: value as 'round' | 'floor' | 'ceil',
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih metode pembulatan" />
                              </SelectTrigger>
                              <SelectContent className="bg-white border border-gray-200 shadow-lg z-50">
                                <SelectItem value="round">Round</SelectItem>
                                <SelectItem value="floor">Floor</SelectItem>
                                <SelectItem value="ceil">Ceil</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormField>
                          <FormField
                            label="Pemisah Ribuan"
                            helper="Karakter pemisah ribuan (contoh: .)"
                            htmlFor="thousand-separator"
                          >
                            <Input
                              id="thousand-separator"
                              value={decimalSettings.thousandSeparator}
                              onChange={(e) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  thousandSeparator: e.target.value,
                                })
                              }
                              maxLength={3}
                            />
                          </FormField>
                          <FormField
                            label="Pemisah Desimal"
                            helper="Karakter pemisah desimal (contoh: ,)"
                            htmlFor="decimal-separator"
                          >
                            <Input
                              id="decimal-separator"
                              value={decimalSettings.decimalSeparator}
                              onChange={(e) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  decimalSeparator: e.target.value,
                                })
                              }
                              maxLength={3}
                            />
                          </FormField>
                        </div>
                        <div className="space-y-4">
                          <h3 className="font-medium">Pengaturan Mata Uang</h3>
                          <FormField
                            label="Simbol Mata Uang"
                            helper="Simbol yang digunakan sebelum angka (contoh: Rp)"
                            htmlFor="currency-symbol"
                          >
                            <Input
                              id="currency-symbol"
                              value={decimalSettings.currencySymbol}
                              onChange={(e) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  currencySymbol: e.target.value,
                                })
                              }
                              maxLength={5}
                            />
                          </FormField>
                          <FormField
                            label="Posisi Simbol"
                            helper="Posisi simbol sebelum atau sesudah angka"
                          >
                            <Select
                              value={decimalSettings.currencyPosition}
                              onValueChange={(value) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  currencyPosition: value as 'before' | 'after',
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih posisi simbol" />
                              </SelectTrigger>
                              <SelectContent className="bg-white border border-gray-200 shadow-lg z-50">
                                <SelectItem value="before">Sebelum Angka</SelectItem>
                                <SelectItem value="after">Sesudah Angka</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormField>
                          <FormField
                            label="Tampilkan Nol Akhir"
                            helper="Menampilkan angka nol di belakang koma"
                          >
                            <Select
                              value={decimalSettings.showTrailingZeros.toString()}
                              onValueChange={(value) =>
                                setDecimalSettings({
                                  ...decimalSettings,
                                  showTrailingZeros: value === 'true',
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih opsi" />
                              </SelectTrigger>
                              <SelectContent className="bg-white border border-gray-200 shadow-lg z-50">
                                <SelectItem value="true">Ya</SelectItem>
                                <SelectItem value="false">Tidak</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormField>
                        </div>
                      </div>
                      {/* Preview Section */}
                      <div className="col-span-2 mb-4">
                        <h3 className="font-medium mb-2">Preview Format</h3>
                        <div className="p-3 border rounded bg-gray-50 flex flex-col gap-2">
                          <span className="text-sm text-gray-600">Contoh Angka:</span>
                          <span className="font-mono text-lg">
                            {(() => {
                              const sampleNumber = 1234567.8912;
                              const { decimalPlaces, roundingMethod, thousandSeparator, decimalSeparator, currencySymbol, currencyPosition, showTrailingZeros } = decimalSettings;
                              let rounded = sampleNumber;
                              if (roundingMethod === 'round') rounded = Number(sampleNumber.toFixed(decimalPlaces));
                              if (roundingMethod === 'floor') rounded = Math.floor(sampleNumber * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
                              if (roundingMethod === 'ceil') rounded = Math.ceil(sampleNumber * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
                              let [intPart, decPart] = rounded.toFixed(decimalPlaces).split('.');
                              intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSeparator);
                              let formatted = decPart ? intPart + decimalSeparator + decPart : intPart;
                              if (!showTrailingZeros && decPart) {
                                formatted = intPart + decimalSeparator + decPart.replace(/0+$/, '');
                                if (formatted.endsWith(decimalSeparator)) formatted = formatted.slice(0, -decimalSeparator.length);
                              }
                              if (currencyPosition === 'before') {
                                formatted = currencySymbol + ' ' + formatted;
                              } else {
                                formatted = formatted + ' ' + currencySymbol;
                              }
                              return formatted;
                            })()}
                          </span>
                        </div>
                      </div>
                      <div className="pt-4">
                        <SaveButton 
                          type="submit" 
                          saving={savingDecimal}
                          icon={<SaveIcon className="h-4 w-4" />}
                        >Simpan</SaveButton>
                      </div>
                    </form>
                  </div>
              </TabsContent>

              {/* Categories Tab */}
              <TabsContent value="categories" className="space-y-4">
                <div className="">
                  <div className="space-y-2 mb-6">
                    <Text>
                      <Heading mb="2" size="3" className="flex items-center gap-2">
                        <MixerVerticalIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        Manajemen Kategori
                      </Heading>
                      Kelola kategori bahan baku dan resep
                    </Text>
                  </div>

                  {/* Quick Add Category Form */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 sm:p-6 mb-6 border border-blue-100">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Tambah Kategori Baru</h4>
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Plus className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <form onSubmit={handleAddCategory} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Nama Kategori</label>
                          <Input
                            placeholder="Contoh: Bumbu Dapur"
                            value={newCategory.name}
                            onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                            className="bg-white"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Tipe</label>
                          <Select
                            value={newCategory.type}
                            onValueChange={(value) => setNewCategory(prev => ({ ...prev, type: value }))}
                          >
                            <SelectTrigger className="bg-white">
                              <SelectValue placeholder="Pilih tipe" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ingredient">🥕 Bahan Baku</SelectItem>
                              <SelectItem value="recipe">🍰 Resep</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Warna</label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={newCategory.color}
                              onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                              className="w-12 h-10 p-1 bg-white"
                            />
                            <Input
                              value={newCategory.color}
                              onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                              placeholder="#6B7280"
                              className="flex-1 bg-white"
                            />
                          </div>
                        </div>
                        <div className="flex items-end">
                          <Button type="submit" disabled={addingCategory} className="w-full sm:w-auto">
                            {addingCategory ? <UpdateIcon className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                            Tambah
                          </Button>
                        </div>
                      </div>
                    </form>
                  </div>

                  {/* Categories List */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Daftar Kategori ({categories.length})</h4>
                      <div className="text-xs text-gray-500 hidden sm:block">Klik untuk edit</div>
                    </div>
                    
                    {categories.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                        <MixerVerticalIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <div className="mb-2 font-medium">Belum ada kategori</div>
                        <div className="text-sm">Tambah kategori pertama Anda di atas</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                        {categories.map(category => (
                          <div key={category.id} className="group bg-white border border-gray-200 rounded-lg hover:border-blue-200 hover:shadow-md transition-all duration-200">
                            {editingCategory?.id === category.id ? (
                              <form onSubmit={handleUpdateCategory} className="p-4">
                                <div className="space-y-3 mb-4">
                                  <Input
                                    placeholder="Nama kategori"
                                    value={editingCategory.name}
                                    onChange={(e) => setEditingCategory(prev => prev ? { ...prev, name: e.target.value } : null)}
                                    required
                                  />
                                  <Select
                                    value={editingCategory.type}
                                    onValueChange={(value) => setEditingCategory(prev => prev ? { ...prev, type: value } : null)}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="ingredient">🥕 Bahan Baku</SelectItem>
                                      <SelectItem value="recipe">🍰 Resep</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <div className="flex gap-2">
                                    <Input
                                      type="color"
                                      value={editingCategory.color}
                                      onChange={(e) => setEditingCategory(prev => prev ? { ...prev, color: e.target.value } : null)}
                                      className="w-12 h-10 p-1"
                                    />
                                    <Input
                                      value={editingCategory.color}
                                      onChange={(e) => setEditingCategory(prev => prev ? { ...prev, color: e.target.value } : null)}
                                      className="flex-1"
                                    />
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <SaveButton 
                                    type="submit" 
                                    saving={updatingCategory}
                                    icon={<SaveIcon className="h-4 w-4" />}
                                  >Simpan</SaveButton>
                                  <Button type="button" variant="outline" size="sm" onClick={() => setEditingCategory(null)}>
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </form>
                            ) : (
                              <div className="p-4 cursor-pointer" onClick={() => handleEditCategory(category)}>
                                <div className="flex items-center gap-3 mb-3">
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm"
                                    style={{ backgroundColor: category.color }}
                                  >
                                    {category.type === 'ingredient' ? '🥕' : '🍰'}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">{category.name}</div>
                                    <div className="text-xs text-gray-500 capitalize">
                                      {category.type === 'ingredient' ? 'Bahan Baku' : 'Resep'}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleEditCategory(category)
                                    }}
                                    className="flex-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  >
                                    <Pencil1Icon className="h-3 w-3 mr-1" />
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteCategory(category.id)
                                    }}
                                    disabled={deletingCategory === category.id}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                                  >
                                    {deletingCategory === category.id ? (
                                      <UpdateIcon className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <TrashIcon className="h-3 w-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Units Tab */}
              <TabsContent value="units" className="space-y-4">
                <div className="">
                  <div className="space-y-2 mb-6">
                    <Text>
                      <Heading mb="2" size="3" className="flex items-center gap-2">
                        <GlobeIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        Manajemen Satuan
                      </Heading>
                      Kelola satuan pembelian dan penggunaan
                    </Text>
                  </div>
                  {/* Quick Add Unit Form */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 sm:p-6 mb-6 border border-green-100">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Tambah Satuan Baru</h4>
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <Plus className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                    <form onSubmit={handleAddUnit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                        <div className="space-y-2 sm:col-span-2">
                          <label className="text-sm font-medium text-gray-700">Nama Satuan</label>
                          <Input
                            placeholder="Contoh: Kilogram, Liter, Pieces"
                            value={newUnit.name}
                            onChange={(e) => setNewUnit(prev => ({ ...prev, name: e.target.value }))}
                            className="bg-white"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Simbol</label>
                          <div className="flex gap-2">
                            <Input
                              placeholder="kg, L, pcs"
                              value={newUnit.symbol}
                              onChange={(e) => setNewUnit(prev => ({ ...prev, symbol: e.target.value }))}
                              className="bg-white"
                              required
                            />
                            <Button type="submit" disabled={addingUnit} className="px-4">
                              {addingUnit ? <UpdateIcon className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </form>
                  </div>

                  {/* Units List */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Daftar Satuan ({units.length})</h4>
                      <div className="text-xs text-gray-500 hidden sm:block">Klik untuk edit</div>
                    </div>
                    
                    {units.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                        <GlobeIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <div className="mb-2 font-medium">Belum ada satuan</div>
                        <div className="text-sm">Tambah satuan pertama Anda di atas</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                        {units.map(unit => (
                          <div key={unit.id} className="group bg-white border border-gray-200 rounded-lg hover:border-green-200 hover:shadow-md transition-all duration-200">
                            {editingUnit?.id === unit.id ? (
                              <form onSubmit={handleUpdateUnit} className="p-4">
                                <div className="space-y-3 mb-4">
                                  <Input
                                    placeholder="Nama satuan"
                                    value={editingUnit.name}
                                    onChange={(e) => setEditingUnit(prev => prev ? { ...prev, name: e.target.value } : null)}
                                    required
                                  />
                                  <Input
                                    placeholder="Simbol"
                                    value={editingUnit.symbol}
                                    onChange={(e) => setEditingUnit(prev => prev ? { ...prev, symbol: e.target.value } : null)}
                                    required
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <SaveButton 
                                    type="submit" 
                                    saving={updatingUnit}
                                    icon={<SaveIcon className="h-4 w-4" />}
                                  >Simpan</SaveButton>
                                  <Button type="button" variant="outline" size="sm" onClick={() => setEditingUnit(null)}>
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </form>
                            ) : (
                              <div className="p-4 cursor-pointer" onClick={() => handleEditUnit(unit)}>
                                <div className="flex items-center gap-3 mb-3">
                                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                    <span className="text-sm font-bold text-green-600">{unit.symbol}</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">{unit.name}</div>
                                    <div className="text-xs text-gray-500">Simbol: {unit.symbol}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleEditUnit(unit)
                                    }}
                                    className="flex-1 text-green-600 hover:text-green-700 hover:bg-green-50"
                                  >
                                    <Pencil1Icon className="h-3 w-3 mr-1" />
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteUnit(unit.id)
                                    }}
                                    disabled={deletingUnit === unit.id}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                                  >
                                    {deletingUnit === unit.id ? (
                                      <UpdateIcon className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <TrashIcon className="h-3 w-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Sales Channels Tab */}
              <TabsContent value="channels" className="space-y-4">
                <div className="">
                  <div className="space-y-2 mb-6">
                    <Text>
                      <Heading mb="2" size="3" className="flex items-center gap-2">
                        <CheckIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        Channel Penjualan
                      </Heading>
                      Kelola platform penjualan dan komisi
                    </Text>
                  </div>

                  {/* Quick Add Channel Form */}
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 sm:p-6 mb-6 border border-purple-100">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Tambah Channel Baru</h4>
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Plus className="h-4 w-4 text-purple-600" />
                      </div>
                    </div>
                    <form onSubmit={handleAddChannel} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Nama Channel</label>
                          <Input
                            placeholder="Contoh: Shopee, Tokopedia"
                            value={newChannel.name}
                            onChange={(e) => setNewChannel(prev => ({ ...prev, name: e.target.value }))}
                            className="bg-white"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Komisi (%)</label>
                          <Input
                            type="number"
                            placeholder="0-100"
                            value={newChannel.commission.toString()}
                            onChange={(e) => {
                              const value = e.target.value
                              if (value === '' || value === '0') {
                                setNewChannel({
                                  ...newChannel,
                                  commission: 0,
                                })
                              } else {
                                const parsed = parseFloat(value)
                                if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
                                  setNewChannel({
                                    ...newChannel,
                                    commission: parsed,
                                  })
                                }
                              }
                            }}
                            min={0}
                            max={100}
                            step={0.1}
                            className="bg-white"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Ikon Channel</label>
                          <SalesChannelSelector
                            value={newChannel.icon}
                            onValueChange={(icon) => setNewChannel(prev => ({ ...prev, icon }))}
                          />
                        </div>
                        <div className="flex items-end">
                          <Button type="submit" disabled={addingChannel} className="w-full sm:w-auto">
                            {addingChannel ? <UpdateIcon className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                            Tambah
                          </Button>
                        </div>
                      </div>
                    </form>
                  </div>
                  {/* Channels List */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Daftar Channel ({salesChannels.length})</h4>
                      <div className="text-xs text-gray-500 hidden sm:block">Klik untuk edit</div>
                    </div>
                    
                    {salesChannels.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                        <CheckIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <div className="mb-2 font-medium">Belum ada channel penjualan</div>
                        <div className="text-sm">Tambah channel pertama Anda di atas</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                        {salesChannels.map(channel => {
                          const scData = SALES_CHANNEL.find(icon => icon.id === channel.icon) || SALES_CHANNEL.find(icon => icon.id === 'other')
                          return (
                            <div key={channel.id} className="group bg-white border border-gray-200 rounded-lg hover:border-purple-200 hover:shadow-md transition-all duration-200">
                              {editingChannel?.id === channel.id ? (
                                <form onSubmit={handleUpdateChannel} className="p-4">
                                  <div className="space-y-3 mb-4">
                                    <Input
                                      placeholder="Nama channel"
                                      value={editingChannel.name}
                                      onChange={(e) => setEditingChannel(prev => prev ? { ...prev, name: e.target.value } : null)}
                                      required
                                    />
                                    <Input
                                      type="number"
                                      placeholder="Komisi (%)"
                                      value={editingChannel.commission.toString()}
                                      onChange={(e) => {
                                        const value = e.target.value
                                        if (value === '' || value === '0') {
                                          setEditingChannel(prev => prev ? { ...prev, commission: 0 } : null)
                                        } else {
                                          const parsed = parseFloat(value)
                                          if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
                                            setEditingChannel(prev => prev ? { ...prev, commission: parsed } : null)
                                          }
                                        }
                                      }}
                                      min={0}
                                      max={100}
                                      step={0.1}
                                      required
                                    />
                                    <SalesChannelSelector
                                      value={editingChannel.icon}
                                      onValueChange={(icon) => setEditingChannel(prev => prev ? { ...prev, icon } : null)}
                                    />
                                  </div>
                                  <div className="flex gap-2">
                                    <SaveButton 
                                      type="submit" 
                                      saving={updatingChannel}
                                      icon={<SaveIcon className="h-4 w-4" />}
                                    >Simpan</SaveButton>
                                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingChannel(null)}>
                                      <X className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </form>
                              ) : (
                                <div className="p-4 cursor-pointer" onClick={() => handleEditChannel(channel)}>
                                  <div className="flex items-center gap-3 mb-3">
                                    <div 
                                      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-medium"
                                      style={{ backgroundColor: scData?.color || '#6B7280' }}
                                    >
                                      {scData?.name || 'other'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-gray-900 truncate">{channel.name}</div>
                                      <div className="text-xs text-gray-500">Komisi: {channel.commission}%</div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleEditChannel(channel)
                                      }}
                                      className="flex-1 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                    >
                                      <Pencil1Icon className="h-3 w-3 mr-1" />
                                      Edit
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleDeleteChannel(channel.id)
                                      }}
                                      disabled={deletingChannel === channel.id}
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                                    >
                                      {deletingChannel === channel.id ? (
                                        <UpdateIcon className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <TrashIcon className="h-3 w-3" />
                                      )}
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Account Tab */}
              <TabsContent value="account" className="space-y-4">
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div className="">
                    <div className="space-y-2 mb-5">
                      <Text>
                        <Heading mb="2" size="3" className="flex items-center gap-2">
                          <AvatarIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          Profil Akun
                        </Heading>
                        Kelola informasi akun pribadi Anda
                      </Text>
                    </div>
                    <form onSubmit={handleAccountUpdate} className="space-y-4 sm:space-y-6 max-w-full sm:max-w-2xl">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:gap-6">
                          <FormField 
                            label="Nama Lengkap" 
                            htmlFor="account-name"
                            description="Nama lengkap Anda"
                          >
                            <Input 
                              id="account-name"
                              value={accountForm.name}
                              onChange={(e) => setAccountForm(p => ({ ...p, name: e.target.value }))}
                              placeholder="Nama Lengkap"
                              required 
                            />
                          </FormField>
                          
                          <FormField 
                            label="Email" 
                            htmlFor="account-email"
                            description="Email akun Anda"
                          >
                            <Input 
                              id="account-email"
                              type="email" 
                              value={accountForm.email}
                              onChange={(e) => setAccountForm(p => ({ ...p, email: e.target.value }))}
                              placeholder="email@example.com"
                              required 
                            />
                          </FormField>
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                        <Button 
                          type="button" 
                          variant="outline" 
                          className="w-full sm:w-auto order-2 sm:order-1"
                          onClick={resetAccountForm}
                        >
                          Batal
                        </Button>
                        <SaveButton 
                          type="submit" 
                          saving={accountSaving}
                          icon={<SaveIcon className="h-4 w-4" />}
                        >Simpan</SaveButton>
                      </div>
                    </form>
                  </div>
                  <div className="">
                    <div className="space-y-2 mb-5">
                      <Text>
                        <Heading mb="2" size="3" className="flex items-center gap-2">
                          Ganti Password
                        </Heading>
                        Atur password baru untuk akun Anda
                      </Text>
                    </div>
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password Saat Ini</label>
                        <Input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))} required />
                      </div>
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Password Baru</label>
                          <Input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))} required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Konfirmasi Password</label>
                          <Input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))} required />
                        </div>
                      </div>
                      <SaveButton 
                        type="submit" 
                        saving={passwordSaving}
                        icon={<SaveIcon className="h-4 w-4" />}
                      >Simpan</SaveButton>
                    </form>
                  </div>
                </div>
              </TabsContent>

              {/* Activity Tab */}
              <TabsContent value="activity" className="space-y-4">
                <div className="">
                  <div className="space-y-2 mb-5">
                    <Text>
                      <Heading mb="2" size="3" className="flex items-center gap-2">
                        <ActivityLogIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        Log Aktivitas
                      </Heading>
                      Riwayat lengkap aktivitas sistem dan pengguna
                    </Text>
                  </div>
                  
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <div className="text-center py-8">
                      <ActivityLogIcon className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Log Aktivitas Lengkap</h3>
                      <p className="text-gray-500 mb-4">
                        Lihat riwayat lengkap aktivitas sistem dengan fitur pencarian dan filter
                      </p>
                      <Button
                        onClick={() => window.location.href = '/settings/activity-log'}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Buka Log Aktivitas
                      </Button>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, open }))}
        title={confirmDialog.title}
        description={confirmDialog.description}
        onConfirm={confirmDialog.onConfirm}
      />
    </DashboardLayout>
  )
}
