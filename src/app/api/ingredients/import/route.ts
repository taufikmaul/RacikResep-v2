import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateSku } from '@/lib/sku'

// Simple CSV parser supporting quoted fields and commas
function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let i = 0
  const len = text.length
  let row: string[] = []
  let field = ''
  let inQuotes = false

  const pushField = () => { row.push(field); field = '' }
  const pushRow = () => { rows.push(row); row = [] }

  while (i < len) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < len && text[i + 1] === '"') { field += '"'; i += 2; continue } // escaped quote
        inQuotes = false; i++; continue
      }
      field += ch; i++; continue
    } else {
      if (ch === '"') { inQuotes = true; i++; continue }
      if (ch === ',') { pushField(); i++; continue }
      if (ch === '\n') { pushField(); pushRow(); i++; continue }
      if (ch === '\r') { i++; continue }
      field += ch; i++; continue
    }
  }
  // last field
  pushField()
  // if anything in row, push
  if (row.length) pushRow()
  // remove possible trailing empty last row and information rows starting with #
  return rows.filter(r => r.some(c => c.trim() !== '') && !r[0]?.trim().startsWith('#'))
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const businessId = session.user.business.id
    const userId = session.user.id

    const form = await request.formData()
    const file = form.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }
    const text = await file.text()
    const rows = parseCSV(text)
    if (rows.length === 0) {
      return NextResponse.json({ error: 'CSV is empty' }, { status: 400 })
    }

    // Filter out information columns (starting with #) and normalize headers
    const rawHeaders = rows[0]
    const validColumnIndices: number[] = []
    const headers: string[] = []
    
    rawHeaders.forEach((header, index) => {
      if (!header.trim().startsWith('#')) {
        validColumnIndices.push(index)
        const normalizedHeader = header.trim().replace(/\s*\*\s*$/, '').toLowerCase().replace(/\s+/g, '')
        headers.push(normalizedHeader)
      }
    })

    const requiredHeaders = [
      'name','description','categoryname','purchaseprice','packagesize','purchaseunitname','usageunitname','conversionfactor'
    ]
    const missing = requiredHeaders.filter(h => !headers.includes(h))
    if (missing.length > 0) {
      return NextResponse.json({ error: `Missing headers: ${missing.join(', ')}` }, { status: 400 })
    }

    const idx = (h: string) => headers.indexOf(h)

    let created = 0
    let updated = 0
    const errors: { row: number; error: string }[] = []

    for (let r = 1; r < rows.length; r++) {
      const rawCols = rows[r]
      // Filter columns to only include valid ones (non-information columns)
      const cols = validColumnIndices.map(index => rawCols[index] || '')
      
      try {
        const name = cols[idx('name')]?.trim()
        if (!name) { throw new Error('name is required') }
        const description = cols[idx('description')]?.trim() || null
        const categoryName = cols[idx('categoryname')]?.trim() || null
        const purchasePrice = parseFloat(cols[idx('purchaseprice')] || '')
        const packageSize = parseFloat(cols[idx('packagesize')] || '')
        const purchaseUnitName = cols[idx('purchaseunitname')]?.trim() || ''
        const usageUnitName = cols[idx('usageunitname')]?.trim() || ''
        const conversionFactor = parseFloat(cols[idx('conversionfactor')] || '')
        
        // Auto-generate unit symbols from names if not provided
        const purchaseUnitSymbol = purchaseUnitName.toLowerCase()
        const usageUnitSymbol = usageUnitName.toLowerCase()

        if (!isFinite(purchasePrice) || purchasePrice <= 0) throw new Error('invalid purchasePrice')
        if (!isFinite(packageSize) || packageSize <= 0) throw new Error('invalid packageSize')
        if (!isFinite(conversionFactor) || conversionFactor <= 0) throw new Error('invalid conversionFactor')
        if (!purchaseUnitName || !usageUnitName) throw new Error('unit names are required')

        // Resolve or create category
        let categoryId: string | null = null
        if (categoryName) {
          let category = await prisma.category.findFirst({ where: { businessId, type: 'ingredient', name: categoryName } })
          if (!category) {
            category = await prisma.category.create({ data: { name: categoryName, type: 'ingredient', businessId } })
          }
          categoryId = category.id
        }

        // Resolve or create units (unified system - no separate purchase/usage types)
        const findOrCreateUnit = async (name: string, symbol: string) => {
          const normalizedName = name.trim()
          const normalizedSymbol = (symbol || name).trim()
          
          // First try to find by exact name match (case insensitive)
          let unit = await prisma.unit.findFirst({ 
            where: { 
              businessId, 
              name: normalizedName
            } 
          })
          
          // Filter for exact match if found
          if (unit && unit.name.toLowerCase() !== normalizedName.toLowerCase()) {
            unit = null
          }
          
          // If not found by name, try by symbol (case insensitive)
          if (!unit) {
            unit = await prisma.unit.findFirst({ 
              where: { 
                businessId, 
                symbol: normalizedSymbol
              } 
            })
            
            // Filter for exact match if found
            if (unit && unit.symbol?.toLowerCase() !== normalizedSymbol.toLowerCase()) {
              unit = null
            }
          }
          
          // If still not found, try fuzzy matching for common variations
          if (!unit) {
            const commonVariations = [
              normalizedName.replace(/s$/, ''), // Remove plural 's'
              normalizedName + 's', // Add plural 's'
              normalizedName.replace(/\s+/g, ''), // Remove spaces
              normalizedName.replace(/-/g, ' '), // Replace hyphens with spaces
              normalizedName.replace(/\./g, ''), // Remove dots
            ]
            
            for (const variation of commonVariations) {
              unit = await prisma.unit.findFirst({
                where: {
                  businessId,
                  OR: [
                    { 
                      name: variation
                    },
                    { 
                      symbol: variation
                    }
                  ]
                }
              })
              if (unit) break
            }
          }
          
          // Create new unit if not found
          if (!unit) {
            unit = await prisma.unit.create({ 
              data: { 
                name: normalizedName, 
                symbol: normalizedSymbol, 
                type: 'general', 
                businessId 
              } 
            })
          }
          
          return unit
        }
        
        const purchaseUnit = await findOrCreateUnit(purchaseUnitName, purchaseUnitSymbol)
        const usageUnit = await findOrCreateUnit(usageUnitName, usageUnitSymbol)

        const costPerUnit = purchasePrice / (packageSize * conversionFactor)

        // Upsert by name within business
        const existing = await prisma.ingredient.findFirst({ where: { businessId, name } })
        if (existing) {
          await prisma.ingredient.update({
            where: { id: existing.id },
            data: {
              description,
              purchasePrice,
              packageSize,
              conversionFactor,
              costPerUnit,
              categoryId,
              purchaseUnitId: purchaseUnit.id,
              usageUnitId: usageUnit.id,
            },
          })
          updated++
        } else {
          // Generate SKU for new ingredient
          const sku = await generateSku('ingredient', businessId)
          
          await prisma.ingredient.create({
            data: {
              name,
              sku,
              description,
              purchasePrice,
              packageSize,
              conversionFactor,
              costPerUnit,
              categoryId,
              purchaseUnitId: purchaseUnit.id,
              usageUnitId: usageUnit.id,
              businessId,
            },
          })
          created++
        }
      } catch (e: any) {
        errors.push({ row: r + 1, error: e?.message || 'Unknown error' })
      }
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'Import Bahan',
        description: `Import bahan: ${created} dibuat, ${updated} diperbarui, ${errors.length} gagal`,
        entityType: 'ingredient',
        userId,
      },
    })

    return NextResponse.json({ created, updated, failed: errors.length, errors })
  } catch (error) {
    console.error('Error importing ingredients:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
