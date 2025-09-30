'use client'

import { useMemo } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Info } from 'lucide-react'

interface RecipeExtraCostsProps {
  enabled: boolean
  laborCost: string | number
  operationalCost: string | number
  packagingCost: string | number
  onToggle: (enabled: boolean) => void
  onChange: (field: 'laborCost' | 'operationalCost' | 'packagingCost', value: string) => void
  className?: string
}

export function RecipeExtraCosts({
  enabled,
  laborCost,
  operationalCost,
  packagingCost,
  onToggle,
  onChange,
  className
}: RecipeExtraCostsProps) {
  const totalExtraCosts = useMemo(() => {
    const labor = parseFloat(String(laborCost)) || 0
    const operational = parseFloat(String(operationalCost)) || 0
    const packaging = parseFloat(String(packagingCost)) || 0
    return labor + operational + packaging
  }, [laborCost, operationalCost, packagingCost])

  return (
    <Card className={className}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-lg sm:text-xl">Biaya Tambahan (Opsional)</CardTitle>
          <CardDescription className="text-sm text-gray-600">
            Tambahkan biaya di luar bahan seperti tenaga kerja, operasional, dan kemasan bila relevan.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-600">
            {enabled ? 'Aktif' : 'Nonaktif'}
          </span>
          <Switch checked={enabled} onCheckedChange={onToggle} aria-label="Toggle extra cost section" />
        </div>
      </CardHeader>
      {enabled ? (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CostField
              label="Biaya Tenaga Kerja"
              description="Upah per batch/porsi untuk tim produksi."
              value={laborCost}
              onChange={(value) => onChange('laborCost', value)}
            />
            <CostField
              label="Biaya Operasional"
              description="Listrik, gas, atau overhead per batch."
              value={operationalCost}
              onChange={(value) => onChange('operationalCost', value)}
            />
            <CostField
              label="Biaya Kemasan"
              description="Total biaya kemasan per batch atau per porsi."
              value={packagingCost}
              onChange={(value) => onChange('packagingCost', value)}
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 rounded-lg px-3 py-2">
            <Info className="h-4 w-4" />
            <span>Total biaya tambahan saat ini: <strong>Rp {totalExtraCosts.toLocaleString('id-ID')}</strong></span>
          </div>
        </CardContent>
      ) : (
        <CardContent className="text-sm text-gray-600">
          Biaya tambahan akan dianggap 0 hingga Anda mengaktifkan kembali bagian ini.
        </CardContent>
      )}
    </Card>
  )
}

interface CostFieldProps {
  label: string
  description: string
  value: string | number
  onChange: (value: string) => void
}

function CostField({ label, description, value, onChange }: CostFieldProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="relative">
       <Input
          type="number"
          currency
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          className="pl-10"
          placeholder="0"
        />
      </div>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  )
}
