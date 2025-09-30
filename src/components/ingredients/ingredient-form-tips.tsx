'use client'

import { Info, AlertCircle, CheckCircle2, Lightbulb } from 'lucide-react'
import { FormTipItem, FormTipsCard } from '@/components/ui/form-tips'

type Section = 'basic' | 'pricing'

type FormType = 'new' | 'edit'

interface IngredientFormTipsProps {
  section: Section
  formType?: FormType
  className?: string
}

const getTipsForSection = (section: Section, formType: FormType): FormTipItem[] => {
  switch (section) {
    case 'basic':
      return [
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: 'Nama & Deskripsi',
          description: formType === 'edit'
            ? 'Pastikan nama bahan tetap mudah dikenali tim produksi. Gunakan deskripsi untuk catatan perubahan penting.'
            : 'Gunakan nama yang jelas dan deskriptif agar mudah ditemukan. Tambahkan catatan penting pada deskripsi.',
          type: 'tip'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: 'SKU (Opsional)',
          description: formType === 'edit'
            ? 'Sesuaikan SKU hanya jika diperlukan. Jika anda kosongkan, sistem akan tetap membuat SKU otomatis.'
            : 'Jika menggunakan SKU, buat format yang konsisten dan unik. Contoh: BKK-GULA-01 atau SUSU-01.',
          type: 'info'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: 'Kategori',
          description: formType === 'edit'
            ? 'Pastikan kategori masih relevan dengan penggunaannya saat ini untuk memudahkan pelaporan.'
            : 'Pilih kategori yang tepat agar analisis stok dan biaya lebih mudah dilakukan.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: 'Supplier',
          description: formType === 'edit'
            ? 'Perbarui supplier jika sumber pembelian berubah agar riwayat harga tetap akurat.'
            : 'Tetapkan supplier utama untuk mempermudah pencatatan dan negosiasi harga di kemudian hari.',
          type: 'info'
        }
      ]

    case 'pricing':
      return [
        {
          icon: <AlertCircle className="h-4 w-4" />,
          title: 'Harga Beli',
          description: formType === 'edit'
            ? 'Jika harga berubah, cek dampaknya pada COGS resep terkait sebelum menyimpan.'
            : 'Masukkan harga total satu kemasan termasuk pajak atau ongkir agar perhitungan akurat.',
          type: 'warning'
        },
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: 'Jumlah Pembelian',
          description: 'Gunakan jumlah sesuai kemasan yang dibeli (contoh: 1 karung, 12 botol) untuk memudahkan stok.',
          type: 'tip'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: 'Unit Pembelian & Penggunaan',
          description: 'Pilih unit yang paling sering dipakai. Kombinasikan dengan faktor konversi bila unit pembelian dan pemakaian berbeda.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: 'Faktor Konversi',
          description: formType === 'edit'
            ? 'Koreksi konversi jika terjadi selisih stok. Contoh: 1 karton (12 botol) berarti faktor konversi 12.'
            : 'Isi berapa banyak unit penggunaan dalam satu unit pembelian. Contoh: 1 kg = 1000 gram.',
          type: 'info'
        }
      ]

    default:
      return []
  }
}

export function IngredientFormTips({ section, formType = 'new', className }: IngredientFormTipsProps) {
  const tips = getTipsForSection(section, formType)

  return <FormTipsCard tips={tips} className={className} />
}
