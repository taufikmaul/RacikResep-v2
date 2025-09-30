export type BusinessPresetKey =
  | 'bakery'
  | 'cake-shop'
  | 'restaurant'
  | 'coffee-shop'
  | 'catering'
  | 'general'

export interface StarterCategory {
  name: string
  type: 'ingredient' | 'recipe'
  color: string
}

export interface StarterUnit {
  name: string
  symbol: string
  type: 'purchase' | 'usage'
}

export interface StarterSalesChannel {
  name: string
  commission: number
  icon: string
}

export interface StarterIngredient {
  name: string
  description?: string
  purchasePrice: number
  packageSize: number
  conversionFactor: number
  category: string
  purchaseUnit: string
  usageUnit: string
}

export interface StarterRecipe {
  name: string
  description?: string
  category: string
  yield: number
  yieldUnit?: string
  basePrice?: number
  profitMargin?: number
  sellingPrice?: number
}

export interface BusinessPreset {
  label: string
  description: string
  categories: StarterCategory[]
  units: StarterUnit[]
  salesChannels: StarterSalesChannel[]
  sampleIngredients: StarterIngredient[]
  sampleRecipes: StarterRecipe[]
}

export const BUSINESS_PRESETS: Record<BusinessPresetKey, BusinessPreset> = {
  general: {
    label: 'Umum F&B',
    description: 'Preset default untuk bisnis F&B secara umum.',
    categories: [
      { name: 'Bahan Dasar', type: 'ingredient', color: '#3B82F6' },
      { name: 'Bumbu', type: 'ingredient', color: '#F97316' },
      { name: 'Minuman', type: 'recipe', color: '#10B981' },
      { name: 'Makanan Utama', type: 'recipe', color: '#8B5CF6' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Porsi', symbol: 'porsi', type: 'usage' },
      { name: 'Pcs', symbol: 'pcs', type: 'purchase' }
    ],
    salesChannels: [
      { name: 'Dine In', commission: 0, icon: 'other' },
      { name: 'Take Away', commission: 0, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' }
    ],
    sampleIngredients: [
      {
        name: 'Minyak Goreng Curah',
        description: 'Minyak goreng sawit curah 18 liter',
        purchasePrice: 250000,
        packageSize: 18,
        conversionFactor: 1000,
        category: 'Bahan Dasar',
        purchaseUnit: 'Liter',
        usageUnit: 'Mililiter'
      },
      {
        name: 'Garam Halus',
        description: 'Garam halus kemasan 1 kg',
        purchasePrice: 8000,
        packageSize: 1,
        conversionFactor: 1000,
        category: 'Bumbu',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      }
    ],
    sampleRecipes: [
      {
        name: 'Nasi Ayam Spesial',
        description: 'Menu andalan dengan ayam goreng dan sambal spesial',
        category: 'Makanan Utama',
        yield: 1,
        yieldUnit: 'Porsi',
        sellingPrice: 25000,
        profitMargin: 0.3
      }
    ]
  },
  bakery: {
    label: 'Bakery',
    description: 'Rekomendasi untuk toko roti dan pastry.',
    categories: [
      { name: 'Bahan Utama', type: 'ingredient', color: '#F97316' },
      { name: 'Bahan Basah', type: 'ingredient', color: '#22C55E' },
      { name: 'Isian & Topping', type: 'ingredient', color: '#A855F7' },
      { name: 'Kemasan', type: 'ingredient', color: '#3B82F6' },
      { name: 'Roti', type: 'recipe', color: '#F59E0B' },
      { name: 'Pastry', type: 'recipe', color: '#EC4899' },
      { name: 'Dessert', type: 'recipe', color: '#6366F1' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Pak', symbol: 'pak', type: 'purchase' },
      { name: 'Pcs', symbol: 'pcs', type: 'usage' }
    ],
    salesChannels: [
      { name: 'Dine In', commission: 0, icon: 'other' },
      { name: 'Take Away', commission: 0, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' },
      { name: 'ShopeeFood', commission: 22, icon: 'shopeefood' }
    ],
    sampleIngredients: [
      {
        name: 'Tepung Terigu Protein Tinggi',
        description: 'Karung 25kg untuk adonan roti',
        purchasePrice: 260000,
        packageSize: 25,
        conversionFactor: 1000,
        category: 'Bahan Utama',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      },
      {
        name: 'Mentega Tawar',
        description: 'Mentega 5kg untuk roti dan pastry',
        purchasePrice: 420000,
        packageSize: 5,
        conversionFactor: 1000,
        category: 'Bahan Basah',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      },
      {
        name: 'Cokelat Chips',
        description: 'Cokelat chips untuk topping',
        purchasePrice: 180000,
        packageSize: 2,
        conversionFactor: 1000,
        category: 'Isian & Topping',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      }
    ],
    sampleRecipes: [
      {
        name: 'Roti Tawar Signature',
        description: 'Roti tawar premium dengan tekstur lembut',
        category: 'Roti',
        yield: 1,
        yieldUnit: 'Pcs',
        sellingPrice: 25000,
        profitMargin: 0.35
      },
      {
        name: 'Croissant Mentega',
        description: 'Croissant klasik dengan butter premium',
        category: 'Pastry',
        yield: 1,
        yieldUnit: 'Pcs',
        sellingPrice: 28000,
        profitMargin: 0.38
      }
    ]
  },
  'cake-shop': {
    label: 'Cake Shop',
    description: 'Preset untuk toko kue dan dessert premium.',
    categories: [
      { name: 'Bahan Sponge', type: 'ingredient', color: '#F97316' },
      { name: 'Filling & Cream', type: 'ingredient', color: '#DB2777' },
      { name: 'Dekorasi', type: 'ingredient', color: '#3B82F6' },
      { name: 'Kemasan', type: 'ingredient', color: '#22C55E' },
      { name: 'Kue Ulang Tahun', type: 'recipe', color: '#F59E0B' },
      { name: 'Dessert Cup', type: 'recipe', color: '#8B5CF6' },
      { name: 'Slice Cake', type: 'recipe', color: '#EC4899' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Box', symbol: 'box', type: 'purchase' },
      { name: 'Slice', symbol: 'slice', type: 'usage' }
    ],
    salesChannels: [
      { name: 'Pre-Order', commission: 0, icon: 'other' },
      { name: 'Delivery', commission: 5, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' },
      { name: 'TikTok Shop', commission: 12, icon: 'tiktokshop' }
    ],
    sampleIngredients: [
      {
        name: 'Whipping Cream Cair',
        description: 'Cream cair 1 liter untuk filling',
        purchasePrice: 110000,
        packageSize: 1,
        conversionFactor: 1000,
        category: 'Filling & Cream',
        purchaseUnit: 'Liter',
        usageUnit: 'Mililiter'
      },
      {
        name: 'Cokelat Couverture',
        description: 'Cokelat couverture premium 2.5kg',
        purchasePrice: 450000,
        packageSize: 2.5,
        conversionFactor: 1000,
        category: 'Dekorasi',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      }
    ],
    sampleRecipes: [
      {
        name: 'Signature Chocolate Cake',
        description: 'Kue cokelat premium ukuran 20cm',
        category: 'Kue Ulang Tahun',
        yield: 1,
        yieldUnit: 'Pcs',
        sellingPrice: 350000,
        profitMargin: 0.4
      }
    ]
  },
  restaurant: {
    label: 'Restoran',
    description: 'Preset untuk restoran casual maupun fine dining.',
    categories: [
      { name: 'Protein', type: 'ingredient', color: '#F97316' },
      { name: 'Sayuran', type: 'ingredient', color: '#22C55E' },
      { name: 'Bumbu & Saus', type: 'ingredient', color: '#EF4444' },
      { name: 'Minuman', type: 'recipe', color: '#3B82F6' },
      { name: 'Main Course', type: 'recipe', color: '#8B5CF6' },
      { name: 'Side Dish', type: 'recipe', color: '#10B981' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Porsi', symbol: 'porsi', type: 'usage' },
      { name: 'Botol', symbol: 'btl', type: 'purchase' }
    ],
    salesChannels: [
      { name: 'Dine In', commission: 0, icon: 'other' },
      { name: 'Delivery', commission: 5, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' },
      { name: 'ShopeeFood', commission: 22, icon: 'shopeefood' }
    ],
    sampleIngredients: [
      {
        name: 'Ayam Fillet Dada',
        description: 'Fillet dada ayam tanpa tulang 10kg',
        purchasePrice: 410000,
        packageSize: 10,
        conversionFactor: 1000,
        category: 'Protein',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      },
      {
        name: 'Saus Teriyaki Botolan',
        description: 'Saus teriyaki 2 liter',
        purchasePrice: 95000,
        packageSize: 2,
        conversionFactor: 1000,
        category: 'Bumbu & Saus',
        purchaseUnit: 'Liter',
        usageUnit: 'Mililiter'
      }
    ],
    sampleRecipes: [
      {
        name: 'Chicken Teriyaki Rice',
        description: 'Menu spesial ayam teriyaki dengan nasi hangat',
        category: 'Main Course',
        yield: 1,
        yieldUnit: 'Porsi',
        sellingPrice: 38000,
        profitMargin: 0.32
      },
      {
        name: 'Lemon Iced Tea',
        description: 'Teh lemon segar untuk minuman andalan',
        category: 'Minuman',
        yield: 1,
        yieldUnit: 'Porsi',
        sellingPrice: 18000,
        profitMargin: 0.45
      }
    ]
  },
  'coffee-shop': {
    label: 'Coffee Shop',
    description: 'Preset untuk kedai kopi modern.',
    categories: [
      { name: 'Biji Kopi', type: 'ingredient', color: '#6B21A8' },
      { name: 'Susu & Cream', type: 'ingredient', color: '#F97316' },
      { name: 'Sirup & Topping', type: 'ingredient', color: '#EC4899' },
      { name: 'Kopi', type: 'recipe', color: '#8B5CF6' },
      { name: 'Signature Drink', type: 'recipe', color: '#0EA5E9' },
      { name: 'Snack', type: 'recipe', color: '#10B981' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Shot', symbol: 'shot', type: 'usage' },
      { name: 'Cup', symbol: 'cup', type: 'usage' }
    ],
    salesChannels: [
      { name: 'Dine In', commission: 0, icon: 'other' },
      { name: 'Take Away', commission: 0, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' },
      { name: 'Tokopedia', commission: 12, icon: 'tokopedia' }
    ],
    sampleIngredients: [
      {
        name: 'Biji Kopi Arabica Blend',
        description: 'Biji kopi house blend 5kg',
        purchasePrice: 650000,
        packageSize: 5,
        conversionFactor: 1000,
        category: 'Biji Kopi',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      },
      {
        name: 'Sirup Vanilla',
        description: 'Sirup vanilla botol 750ml',
        purchasePrice: 78000,
        packageSize: 0.75,
        conversionFactor: 1000,
        category: 'Sirup & Topping',
        purchaseUnit: 'Liter',
        usageUnit: 'Mililiter'
      }
    ],
    sampleRecipes: [
      {
        name: 'Caffe Latte Signature',
        description: 'Latte klasik dengan house blend',
        category: 'Kopi',
        yield: 1,
        yieldUnit: 'Cup',
        sellingPrice: 32000,
        profitMargin: 0.4
      },
      {
        name: 'Caramel Macchiato',
        description: 'Signature drink dengan caramel drizzle',
        category: 'Signature Drink',
        yield: 1,
        yieldUnit: 'Cup',
        sellingPrice: 36000,
        profitMargin: 0.42
      }
    ]
  },
  catering: {
    label: 'Catering',
    description: 'Preset untuk usaha katering dan meal prep.',
    categories: [
      { name: 'Bahan Pokok', type: 'ingredient', color: '#2563EB' },
      { name: 'Protein', type: 'ingredient', color: '#F97316' },
      { name: 'Sayuran', type: 'ingredient', color: '#22C55E' },
      { name: 'Sambal & Condiment', type: 'ingredient', color: '#EF4444' },
      { name: 'Menu Paket', type: 'recipe', color: '#8B5CF6' },
      { name: 'Snack Box', type: 'recipe', color: '#EC4899' }
    ],
    units: [
      { name: 'Kilogram', symbol: 'kg', type: 'purchase' },
      { name: 'Gram', symbol: 'g', type: 'usage' },
      { name: 'Liter', symbol: 'L', type: 'purchase' },
      { name: 'Mililiter', symbol: 'ml', type: 'usage' },
      { name: 'Pack', symbol: 'pack', type: 'purchase' },
      { name: 'Paket', symbol: 'paket', type: 'usage' }
    ],
    salesChannels: [
      { name: 'Corporate', commission: 0, icon: 'other' },
      { name: 'Event', commission: 0, icon: 'other' },
      { name: 'GoFood', commission: 20, icon: 'gofood' },
      { name: 'GrabFood', commission: 25, icon: 'grabfood' }
    ],
    sampleIngredients: [
      {
        name: 'Beras Premium',
        description: 'Beras 25kg untuk menu paket',
        purchasePrice: 315000,
        packageSize: 25,
        conversionFactor: 1000,
        category: 'Bahan Pokok',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      },
      {
        name: 'Cabai Merah',
        description: 'Cabai segar 5kg',
        purchasePrice: 250000,
        packageSize: 5,
        conversionFactor: 1000,
        category: 'Sambal & Condiment',
        purchaseUnit: 'Kilogram',
        usageUnit: 'Gram'
      }
    ],
    sampleRecipes: [
      {
        name: 'Paket Nasi Ayam Bakar',
        description: 'Menu katering dengan ayam bakar dan sambal',
        category: 'Menu Paket',
        yield: 1,
        yieldUnit: 'Paket',
        sellingPrice: 30000,
        profitMargin: 0.35
      }
    ]
  }
}

export function getBusinessPreset(key?: BusinessPresetKey): BusinessPreset {
  if (!key) {
    return BUSINESS_PRESETS.general
  }
  return BUSINESS_PRESETS[key] ?? BUSINESS_PRESETS.general
}
