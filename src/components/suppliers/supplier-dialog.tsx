'use client'

import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Save, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface Supplier {
  id: string
  name: string
  contactName?: string
  email?: string
  phone?: string
  address?: string
  notes?: string
}

interface SupplierDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  supplier?: Supplier | null
}

export function SupplierDialog({ isOpen, onClose, onSuccess, supplier }: SupplierDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    notes: ''
  })

  useEffect(() => {
    if (supplier) {
      setFormData({
        name: supplier.name || '',
        contactName: supplier.contactName || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        notes: supplier.notes || ''
      })
    } else {
      setFormData({
        name: '',
        contactName: '',
        email: '',
        phone: '',
        address: '',
        notes: ''
      })
    }
  }, [supplier, isOpen])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error('Nama supplier wajib diisi')
      return
    }

    setLoading(true)
    try {
      const url = supplier ? `/api/suppliers/${supplier.id}` : '/api/suppliers'
      const method = supplier ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success(supplier ? 'Supplier berhasil diperbarui' : 'Supplier berhasil ditambahkan')
        onSuccess()
        onClose()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Gagal menyimpan supplier')
      }
    } catch (error) {
      console.error('Error saving supplier:', error)
      toast.error('Gagal menyimpan supplier')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={supplier ? 'Edit Supplier' : 'Tambah Supplier'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nama Supplier */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Nama Supplier *
            </label>
            <Input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Contoh: PT Indofood Sukses Makmur"
              required
            />
          </div>

          {/* Nama Kontak */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Nama Kontak
            </label>
            <Input
              name="contactName"
              value={formData.contactName}
              onChange={handleChange}
              placeholder="Contoh: John Doe"
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Email
            </label>
            <Input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Contoh: contact@indofood.com"
            />
          </div>

          {/* Telepon */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Telepon
            </label>
            <Input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Contoh: +62 21 1234 5678"
            />
          </div>
        </div>

        {/* Alamat */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Alamat
          </label>
          <Textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Masukkan alamat lengkap supplier"
            rows={3}
          />
        </div>

        {/* Catatan */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Catatan
          </label>
          <Textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            placeholder="Catatan tambahan tentang supplier"
            rows={3}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-4 pt-6 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {supplier ? 'Simpan Perubahan' : 'Simpan Supplier'}
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
