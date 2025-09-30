'use client'

import { Info, Lightbulb, AlertCircle, CheckCircle2 } from 'lucide-react'
import { FormTipItem, FormTipsCard } from '@/components/ui/form-tips'

interface RecipeFormTipsProps {
  step?: number
  formType?: 'new' | 'edit' | 'duplicate'
  className?: string
}

const getTipsForStep = (step: number, formType: 'new' | 'edit' | 'duplicate'): FormTipItem[] => {
  switch (step) {
    case 0: // Step 1: Recipe Information
      return [
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "Nama & Deskripsi",
          description: formType === 'edit'
            ? 'Perbarui nama hanya jika benar-benar perlu dan catat perubahan penting di deskripsi agar tim produksi paham konteks terbaru.'
            : 'Pilih nama yang menggambarkan rasa/varian dan tambahkan deskripsi singkat supaya tim produksi hingga penjualan memahami highlight resep.',
          type: 'tip'
        },
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "SKU (Opsional)",
          description: formType === 'edit'
            ? 'Sesuaikan SKU hanya jika diperlukan. Jika anda kosongkan, sistem akan tetap membuat SKU otomatis.'
            : 'Gunakan format yang mudah dipahami seperti CK-CHOCO-001 agar tracking inventori dan laporan berjalan rapi.',
          type: 'info'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: "Kategori & Label",
          description: formType === 'edit'
            ? 'Review kembali kategori dan status favorit. Sesuaikan bila positioning produk berubah agar laporan tetap relevan.'
            : 'Pilih kategori yang tepat dan tandai sebagai favorit bila sering digunakan supaya mudah ditemukan di daftar resep.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: "Gambar & Media",
          description: formType === 'edit'
            ? 'Perbarui foto hanya bila kualitasnya lebih baik. Pastikan ukuran di bawah 5MB agar upload tetap cepat.'
            : 'Unggah foto yang tajam (maks 5MB). Visual yang jelas membantu tim penjualan dan dokumentasi produk.',
          type: 'info'
        }
      ]

    case 1: // Step 2: Ingredients & Sub Recipes & Yield
      return [
        {
          icon: <AlertCircle className="h-4 w-4" />,
          title: "Data Bahan Wajib",
          description: 'Tambahkan minimal 1 bahan atau sub resep. Pastikan kuantitas, unit, dan harga bahan sudah mutakhir sebelum lanjut.',
          type: 'warning'
        },
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "Sub Resep & Komponen",
          description: 'Manfaatkan sub resep untuk komponen yang sering dipakai ulang (saus dasar, topping, dll) agar perhitungan COGS tetap konsisten.',
          type: 'tip'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: "Yield & Satuan",
          description: 'Isi jumlah hasil akhir dan satuannya dengan akurat (contoh: 12 slice, 1 loyang, 500 gram) supaya pembagian per porsi tepat.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: "Basic Recipe",
          description: 'Aktifkan opsi ini jika resep akan dipakai sebagai bahan pada resep lain. Memudahkan integrasi dan update harga otomatis.',
          type: 'info'
        },
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "Varian Penjualan",
          description: 'Siapkan varian (ukuran, rasa tambahan) sejak awal agar kalkulasi margin tiap opsi bisa Anda sesuaikan di langkah berikutnya.',
          type: 'tip'
        }
      ]

    case 2: // Step 3: Pricing & Extra Costs
      return [
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "Simple Margin Setter",
          description: 'Gunakan pengaturan margin sederhana untuk mencoba beberapa skenario harga jual dan lihat langsung pengaruhnya pada profit.',
          type: 'tip'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: "Biaya Tambahan",
          description: 'Aktifkan bagian Biaya Tambahan bila diperlukan, lalu isi biaya tenaga kerja, operasional, dan kemasan agar COGS lebih akurat.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: "Eksperimen Harga",
          description: 'Catat perubahan margin versus COGS. Coba beberapa skenario sebelum mengunci harga final agar tetap kompetitif.',
          type: 'info'
        }
      ]

    case 3: // Step 4: Review Summary
      return [
        {
          icon: <Lightbulb className="h-4 w-4" />,
          title: "Ringkasan Otomatis",
          description: 'Gunakan tab Ringkasan untuk memastikan nama, kategori, SKU, dan status favorit sudah sesuai dokumen produk Anda.',
          type: 'tip'
        },
        {
          icon: <CheckCircle2 className="h-4 w-4" />,
          title: "Cek Bahan & Sub Resep",
          description: 'Tab Bahan menampilkan total bahan dan sub resep. Pastikan jumlah dan satuannya konsisten dengan SOP produksi.',
          type: 'success'
        },
        {
          icon: <Info className="h-4 w-4" />,
          title: "Validasi Harga",
          description: 'Di tab Harga, pastikan margin dan pajak sudah sesuai. Lanjutkan hanya setelah nilai COGS dan harga jual final valid.',
          type: 'info'
        }
      ]

    default:
      return []
  }
}

const getTipsForDuplicateForm = (): FormTipItem[] => {
  return [
    {
      icon: <Info className="h-4 w-4" />,
      title: "Duplikasi Resep",
      description: 'Semua data dasar sudah disalin dari resep asli. Perbarui nama dan deskripsi agar tidak membingungkan tim.',
      type: 'info'
    },
    {
      icon: <Lightbulb className="h-4 w-4" />,
      title: "Nama & SKU Otomatis",
      description: 'Nama dan SKU otomatis ditandai sebagai salinan. Sesuaikan dengan format internal Anda sebelum dipublikasikan.',
      type: 'tip'
    },
    {
      icon: <CheckCircle2 className="h-4 w-4" />,
      title: "Bahan & Biaya Tersalin",
      description: 'Bahan, sub resep, dan biaya tambahan mengikuti resep sumber. Lakukan penyesuaian bila ada perubahan supplier atau ukuran.',
      type: 'success'
    },
    {
      icon: <AlertCircle className="h-4 w-4" />,
      title: "Periksa Kembali",
      description: 'Lakukan pengecekan ulang sebelum simpan. Fokus pada yield, margin, dan varian supaya salinan benar-benar siap dijual.',
      type: 'warning'
    }
  ]
}

export function RecipeFormTips({ step, formType = 'new', className }: RecipeFormTipsProps) {
  const tips = formType === 'duplicate' && step === undefined 
    ? getTipsForDuplicateForm() 
    : step !== undefined 
    ? getTipsForStep(step, formType) 
    : []

  return <FormTipsCard tips={tips} className={className} />
}
