import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET() {
    try {
        await prisma.$connect()
        const count = await prisma.sale.count()
        return NextResponse.json({ configured: true, count })
    } catch (error) {
        return NextResponse.json({ configured: false, error: 'Database not connected' }, { status: 500 })
    } finally {
        await prisma.$disconnect()
    }
}
