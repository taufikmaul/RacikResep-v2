'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { DataTable, Column, PaginationInfo } from '@/components/ui/data-table'
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Phone, 
  Mail, 
  MapPin, 
  User,
  Loader2,
  Building2
} from 'lucide-react'
import toast from 'react-hot-toast'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import { SupplierDialog } from '@/components/suppliers/supplier-dialog'

interface Supplier {
  id: string
  name: string
  contactName?: string
  email?: string
  phone?: string
  address?: string
  notes?: string
  createdAt: string
  _count: {
    ingredients: number
  }
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  })
  const [supplierDialog, setSupplierDialog] = useState<{
    isOpen: boolean
    supplier: Supplier | null
  }>({ isOpen: false, supplier: null })
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean
    supplier: Supplier | null
  }>({ isOpen: false, supplier: null })
  const [deletingSupplier, setDeletingSupplier] = useState<string | null>(null)

  useEffect(() => {
    fetchSuppliers()
  }, [pagination.page, pagination.limit, sortBy, sortOrder, searchTerm])

  const fetchSuppliers = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
        ...(searchTerm && { search: searchTerm })
      })
      
      const response = await fetch(`/api/suppliers?${params}`)
      if (response.ok) {
        const result = await response.json()
        setSuppliers(result.data || [])
        setPagination({
          page: result.pagination?.page || pagination.page,
          limit: result.pagination?.limit || pagination.limit,
          totalCount: result.pagination?.total || 0,
          totalPages: result.pagination?.pages || 0,
          hasNext: result.pagination?.page < result.pagination?.pages,
          hasPrev: result.pagination?.page > 1
        })
      } else {
        toast.error('Gagal memuat data supplier')
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error)
      toast.error('Gagal memuat data supplier')
    } finally {
      setLoading(false)
    }
  }

  const handleSearchChange = (search: string) => {
    setSearchTerm(search)
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const handleSortChange = (newSortBy: string, newSortOrder: 'asc' | 'desc') => {
    setSortBy(newSortBy)
    setSortOrder(newSortOrder)
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, page }))
  }

  const handleLimitChange = (limit: number) => {
    setPagination(prev => ({ ...prev, limit, page: 1 }))
  }

  const handleDelete = async (supplier: Supplier) => {
    setDeletingSupplier(supplier.id)
    try {
      const response = await fetch(`/api/suppliers/${supplier.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Supplier berhasil dihapus')
        fetchSuppliers()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Gagal menghapus supplier')
      }
    } catch (error) {
      console.error('Error deleting supplier:', error)
      toast.error('Gagal menghapus supplier')
    } finally {
      setDeletingSupplier(null)
    }
  }

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Nama Supplier',
      sortable: true,
      render: (supplier) => (
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Building2 className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900">{supplier.name}</div>
            {supplier.contactName && (
              <div className="text-sm text-gray-500 flex items-center gap-1">
                <User className="h-3 w-3" />
                {supplier.contactName}
              </div>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'email',
      header: 'Email',
      sortable: false,
      render: (supplier) => supplier.email ? (
        <div className="text-sm text-gray-900 flex items-center gap-2">
          <Mail className="h-4 w-4 text-gray-400" />
          {supplier.email}
        </div>
      ) : (
        <span className="text-sm text-gray-500">-</span>
      )
    },
    {
      key: 'phone',
      header: 'Telepon',
      sortable: false,
      render: (supplier) => supplier.phone ? (
        <div className="text-sm text-gray-900 flex items-center gap-2">
          <Phone className="h-4 w-4 text-gray-400" />
          {supplier.phone}
        </div>
      ) : (
        <span className="text-sm text-gray-500">-</span>
      )
    },
    {
      key: 'address',
      header: 'Alamat',
      sortable: false,
      render: (supplier) => supplier.address ? (
        <div className="text-sm text-gray-900 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-gray-400" />
          <span className="truncate max-w-xs">{supplier.address}</span>
        </div>
      ) : (
        <span className="text-sm text-gray-500">-</span>
      )
    },
    {
      key: 'ingredients',
      header: 'Jumlah Bahan',
      sortable: true,
      render: (supplier) => (
        <Badge variant="secondary">
          {supplier._count.ingredients} Bahan
        </Badge>
      )
    },
    {
      key: 'createdAt',
      header: 'Tanggal Dibuat',
      sortable: true,
      render: (supplier) => (
        <div className="text-sm text-gray-900">
          {new Date(supplier.createdAt).toLocaleDateString('id-ID')}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Aksi',
      render: (supplier) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSupplierDialog({ isOpen: true, supplier })}
            className="h-8 w-8 p-0"
            title="Edit Supplier"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeleteDialog({ isOpen: true, supplier })}
            disabled={deletingSupplier === supplier.id}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
            title="Hapus Supplier"
          >
            {deletingSupplier === supplier.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      )
    }
  ]

  const emptyState = (
    <div className="text-center py-12">
      <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {searchTerm ? 'Supplier tidak ditemukan' : 'Belum ada supplier'}
      </h3>
      <p className="text-gray-600 mb-4">
        {searchTerm 
          ? 'Coba gunakan kata kunci yang berbeda'
          : 'Mulai dengan menambahkan supplier pertama Anda'
        }
      </p>
      {!searchTerm && (
        <Button onClick={() => setSupplierDialog({ isOpen: true, supplier: null })}>
          <Plus className="h-4 w-4 mr-2" />
          Tambah Supplier
        </Button>
      )}
    </div>
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Data Supplier</h1>
            <p className="text-gray-600">Kelola informasi supplier bahan baku</p>
          </div>
          <Button
            onClick={() => setSupplierDialog({ isOpen: true, supplier: null })}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Tambah Supplier
          </Button>
        </div>

        <DataTable
          data={suppliers}
          columns={columns}
          pagination={pagination}
          loading={loading}
          searchTerm={searchTerm}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSearchChange={handleSearchChange}
          onSortChange={handleSortChange}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          searchPlaceholder="Cari supplier..."
          emptyState={emptyState}
          minSearchLength={3}
          renderItemCard={(supplier) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 truncate">{supplier.name}</div>
                    {supplier.contactName && (
                      <div className="text-sm text-gray-500 truncate flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {supplier.contactName}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant="secondary">
                    {supplier._count.ingredients} Bahan
                  </Badge>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                {supplier.email && (
                  <div className="text-gray-600 flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    {supplier.email}
                  </div>
                )}
                {supplier.phone && (
                  <div className="text-gray-600 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    {supplier.phone}
                  </div>
                )}
                {supplier.address && (
                  <div className="text-gray-600 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}
              </div>

              {supplier.notes && (
                <div className="p-2 bg-gray-50 rounded text-sm text-gray-600">
                  <strong>Catatan:</strong> {supplier.notes}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Dibuat: {new Date(supplier.createdAt).toLocaleDateString('id-ID')}</span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSupplierDialog({ isOpen: true, supplier })}
                  className="flex-1"
                >
                  <Edit className="h-4 w-4 mr-2" /> Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteDialog({ isOpen: true, supplier })}
                  disabled={deletingSupplier === supplier.id}
                  className="flex-1 text-red-600 hover:text-red-700"
                >
                  {deletingSupplier === supplier.id ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Menghapus...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" /> Hapus
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        />
      </div>

      {/* Supplier Dialog */}
      <SupplierDialog
        isOpen={supplierDialog.isOpen}
        onClose={() => setSupplierDialog({ isOpen: false, supplier: null })}
        onSuccess={fetchSuppliers}
        supplier={supplierDialog.supplier}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, supplier: null })}
        onConfirm={() => {
          if (deleteDialog.supplier) {
            handleDelete(deleteDialog.supplier)
            setDeleteDialog({ isOpen: false, supplier: null })
          }
        }}
        title="Hapus Supplier"
        description={`Apakah Anda yakin ingin menghapus supplier "${deleteDialog.supplier?.name}"?`}
        confirmText="Hapus"
        cancelText="Batal"
        variant="destructive"
      />
    </DashboardLayout>
  )
}
