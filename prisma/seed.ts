import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    // Clear existing data
    await prisma.sale.deleteMany({})

    const userCategories = ['Electronics', 'Clothing', 'Home & Garden', 'Books', 'Sports']
    const regions = ['North', 'South', 'East', 'West']

    const sales = []

    // Generate 50 dummy sales
    for (let i = 0; i < 50; i++) {
        const category = userCategories[Math.floor(Math.random() * userCategories.length)]
        const region = regions[Math.floor(Math.random() * regions.length)]
        const amount = parseFloat((Math.random() * 200 + 10).toFixed(2)) // Random amount between 10 and 210

        // Random date within the last 30 days
        const date = new Date()
        date.setDate(date.getDate() - Math.floor(Math.random() * 30))

        sales.push({
            category,
            region,
            amount,
            date
        })
    }

    console.log(`Start seeding ...`)
    for (const s of sales) {
        const sale = await prisma.sale.create({
            data: s,
        })
        console.log(`Created sale with id: ${sale.id}`)
    }
    console.log(`Seeding finished.`)
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
