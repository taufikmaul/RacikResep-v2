import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import path from 'path'
import { promises as fs } from 'fs'

async function deleteImageIfLocal(imageUrl?: string | null) {
  try {
    if (!imageUrl) return
    if (!imageUrl.startsWith('/uploads/')) return
    const uploadsPath = path.join(process.cwd(), 'public', imageUrl.replace(/^\//, ''))
    await fs.unlink(uploadsPath).catch(() => {})
  } catch {}
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { ids } = await request.json()
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Invalid IDs provided' }, { status: 400 })
    }

    // Get user's business
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { business: true }
    })

    if (!user?.business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    // Collect image URLs before deletion
    const recipes = await prisma.recipe.findMany({
      where: {
        id: { in: ids },
        businessId: user.business.id
      },
      select: { id: true, imageUrl: true }
    })

    // Delete recipes in bulk
    const result = await prisma.recipe.deleteMany({
      where: {
        id: { in: ids },
        businessId: user.business.id
      }
    })

    // Best-effort unlink images after DB deletion
    await Promise.all(recipes.map(r => deleteImageIfLocal(r.imageUrl)))

    return NextResponse.json({ 
      success: true, 
      deletedCount: result.count,
      message: `Successfully deleted ${result.count} recipes`
    })

  } catch (error) {
    console.error('Error in bulk delete recipes:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
