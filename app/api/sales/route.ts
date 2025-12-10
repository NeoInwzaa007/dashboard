import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { startOfDay, endOfDay, parseISO, format } from 'date-fns'

const prisma = new PrismaClient()

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const category = searchParams.get('category')

    const where: any = {}

    if (startDate) {
        where.date = {
            ...where.date,
            gte: startOfDay(parseISO(startDate)),
        }
    }

    if (endDate) {
        where.date = {
            ...where.date,
            lte: endOfDay(parseISO(endDate)),
        }
    }

    if (category && category !== 'All') {
        where.category = category
    }

    try {
        const sales = await prisma.sale.findMany({
            where,
            orderBy: {
                date: 'desc',
            },
        })

        // Group by Date for Line Chart
        const salesByDate = sales.reduce((acc, sale) => {
            const dateStr = format(sale.date, 'yyyy-MM-dd')
            if (!acc[dateStr]) {
                acc[dateStr] = 0
            }
            acc[dateStr] += sale.amount
            return acc
        }, {} as Record<string, number>)

        const lineChartData = Object.entries(salesByDate)
            .map(([date, amount]) => ({ date, amount }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        // Group by Category for Pie Chart
        const salesByCategory = sales.reduce((acc, sale) => {
            if (!acc[sale.category]) {
                acc[sale.category] = 0
            }
            acc[sale.category] += sale.amount
            return acc
        }, {} as Record<string, number>)

        const pieChartData = Object.entries(salesByCategory).map(([name, value]) => ({
            name,
            value,
        }))

        return NextResponse.json({
            sales, // For table
            lineChartData,
            pieChartData,
        })
    } catch (error) {
        console.error('Error fetching sales:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
