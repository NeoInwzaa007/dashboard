import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

export async function POST(request: Request) {
    try {
        const { databaseUrl } = await request.json()

        if (!databaseUrl) {
            return NextResponse.json({ success: false, error: 'Database URL is required' }, { status: 400 })
        }

        // Attempt to connect with a fresh client
        const prisma = new PrismaClient({
            datasourceUrl: databaseUrl,
        })

        await prisma.$connect()
        await prisma.$disconnect()

        return NextResponse.json({ success: true, message: 'Connection successful!' })
    } catch (error: any) {
        console.error('Connection test error:', error)
        return NextResponse.json({
            success: false,
            error: `Connection failed: ${error.message}`
        }, { status: 500 })
    }
}
