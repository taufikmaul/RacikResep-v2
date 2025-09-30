import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.business?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const headers = [
      'Name *',
      'Description',
      'Category Name',
      'Purchase Price *',
      'Package Size *',
      'Purchase Unit Name *',
      'Usage Unit Name *',
      'Conversion Factor *',
      '',
      '',
      '# Available Categories',
      '# Available Purchase Units',
      '# Available Usage Units',
    ]

    const sample = [
      'Gula Pasir',
      'Gula putih halus',
      'Bahan Kering',
      '15000',
      '1',
      'Kilogram',
      'Gram',
      '1000',
      '',
      '',
      'Bahan Kering',
      'Kilogram',
      'Gram',
    ]

    // Create additional rows for vertical information display
    const infoRows = [
      ['', '', '', '', '', '', '', '', '', '', 'Bahan Basah', 'Gram', 'Mililiter'],
      ['', '', '', '', '', '', '', '', '', '', 'Dairy', 'Liter', 'Piece'],
      ['', '', '', '', '', '', '', '', '', '', 'Protein', 'Mililiter', 'Teaspoon'],
      ['', '', '', '', '', '', '', '', '', '', 'Sayuran', 'Piece', 'Tablespoon'],
      ['', '', '', '', '', '', '', '', '', '', 'Buah-buahan', 'Pack', 'Cup'],
      ['', '', '', '', '', '', '', '', '', '', 'Bumbu & Rempah', 'Box', 'Slice'],
      ['', '', '', '', '', '', '', '', '', '', 'Pewarna & Perasa', 'Bottle', 'Drop'],
      ['', '', '', '', '', '', '', '', '', '', 'Kemasan', 'Can', 'Pinch'],
      ['', '', '', '', '', '', '', '', '', '', '', 'Bag', 'Dash'],
      ['', '', '', '', '', '', '', '', '', '', '', 'Sack', 'Unit'],
      ['', '', '', '', '', '', '', '', '', '', '', 'Dozen', ''],
      ['', '', '', '', '', '', '', '', '', '', '', 'Unit', ''],
    ]

    let csv = headers.join(',') + '\n' + sample.join(',') + '\n'
    infoRows.forEach(row => {
      csv += row.join(',') + '\n'
    })

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="RacikResep_ingredients-template.csv"',
      },
    })
  } catch (error) {
    console.error('Error generating template:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
