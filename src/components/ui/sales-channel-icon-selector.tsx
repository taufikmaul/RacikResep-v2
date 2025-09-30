'use client'

import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'

interface SalesChannel {
  id: string
  name: string
  color: string
}

const SALES_CHANNEL: SalesChannel[] = [
  { id: 'shopeefood', name: 'ShopeeFood', color: '#EE4D2D' },
  { id: 'gofood', name: 'GoFood', color: '#00AA13' },
  { id: 'grabfood', name: 'GrabFood', color: '#00B14F' },
  { id: 'tokopedia', name: 'Tokopedia', color: '#42B883' },
  { id: 'shopee', name: 'Shopee', color: '#EE4D2D' },
  { id: 'tiktokshop', name: 'TikTok Shop', color: '#000000' },
  { id: 'lazada', name: 'Lazada', color: '#0F146D' },
  { id: 'bukalapak', name: 'Bukalapak', color: '#E31E24' },
  { id: 'blibli', name: 'Blibli', color: '#FF6B35' },
  { id: 'zalora', name: 'Zalora', color: '#FF6B6B' },
  { id: 'other', name: 'Lainnya', color: '#6B7280' }
]

interface SalesChannelSelectorProps {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
}

export function SalesChannelSelector({ 
  value, 
  onValueChange, 
  placeholder = "Pilih ikon channel" 
}: SalesChannelSelectorProps) {
  const salesChannel = SALES_CHANNEL.find(sc => sc.id === value)

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder}>
          {salesChannel && (
            <div className="flex items-center gap-2">
              <div 
                className="w-6 h-6 rounded-full"
                style={{ backgroundColor: salesChannel.color }}
              />
              <span>{salesChannel.name}</span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {SALES_CHANNEL.map((sc) => (
          <SelectItem key={sc.id} value={sc.id}>
            <div className="flex items-center gap-2">
              <div 
                className="w-6 h-6 rounded-full"
                style={{ backgroundColor: sc.color }}
              />
              <span>{sc.name}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { SALES_CHANNEL }