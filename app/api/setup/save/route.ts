import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { exec } from 'child_process'
import util from 'util'

const execPromise = util.promisify(exec)

export async function POST(request: Request) {
    try {
        let { databaseUrl, provider } = await request.json()

        if (!databaseUrl || !provider) {
            return NextResponse.json({ success: false, error: 'Database URL and Provider are required' }, { status: 400 })
        }

        // Sanitize databaseUrl: remove "DATABASE_URL=" prefix and surrounding quotes if present
        databaseUrl = databaseUrl.trim()
        if (databaseUrl.startsWith("DATABASE_URL=")) {
            databaseUrl = databaseUrl.replace("DATABASE_URL=", "")
        }
        databaseUrl = databaseUrl.replace(/^["']|["']$/g, "")

        const logs: string[] = []

        // 1. Update schema.prisma provider
        const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma')
        if (fs.existsSync(schemaPath)) {
            let schemaContent = fs.readFileSync(schemaPath, 'utf8')

            // Regex to replace provider in datasource db block
            // Looks for datasource db { ... provider = "old" ... }
            // Simple regex assuming standard formatting
            const newProviderLine = `provider = "${provider}"`
            // We replace the provider line specifically within the datasource block ?? 
            // Simpler: Just replace the first occurrence of provider = "..." after "datasource db"
            // Or just replace standard providers. 
            // Let's use a robust regex for the datasource block

            if (schemaContent.includes('datasource db {')) {
                // Replace the provider line specifically within the datasource block ?? 
                // Simpler: Just replace the first occurrence of provider = "..." after "datasource db"
                // Or just replace standard providers. 
                // Let's use a robust regex for the datasource block
                schemaContent = schemaContent.replace(
                    /datasource db\s*{[\s\S]*?}/,
                    (match) => {
                        return match.replace(/provider\s*=\s*".*?"/, `provider = "${provider}"`)
                    }
                )

                fs.writeFileSync(schemaPath, schemaContent)
                logs.push(`✅ schema.prisma updated to use provider: ${provider}`)
            }
        } else {
            throw new Error("prisma/schema.prisma not found")
        }

        // 2. Write to .env
        const envPath = path.join(process.cwd(), '.env')
        const envContent = `DATABASE_URL="${databaseUrl}"\n`
        fs.writeFileSync(envPath, envContent)
        logs.push('✅ Parsed .env file updated.')

        // 3. Run prisma generate (Essential when switching providers)
        try {
            logs.push('⏳ Running "npx prisma generate"...')
            const { stdout: genStdout, stderr: genStderr } = await execPromise('npx prisma generate', {
                cwd: process.cwd()
            })
            logs.push(genStdout)
            if (genStderr) logs.push(`Warning: ${genStderr}`)
            logs.push('✅ Prisma Client generated.')
        } catch (e: any) {
            logs.push(`⚠️ Generate failed: ${e.message}`)
            if (e.message.includes('EPERM') && process.platform === 'win32') {
                logs.push('👉 This is a known Windows file locking issue. The configuration was SAVED.')
                logs.push('👉 ACTION REQUIRED: Please stop the server (Ctrl+C), run "npx prisma generate", and restart.')
            }
        }

        // 4. Run prisma db push
        try {
            logs.push('⏳ Running "npx prisma db push"...')
            const { stdout: pushStdout, stderr: pushStderr } = await execPromise('npx prisma db push', {
                cwd: process.cwd()
            })
            logs.push(pushStdout)
            if (pushStderr) logs.push(`Warning: ${pushStderr}`)
            logs.push('✅ Database schema pushed successfully.')
        } catch (e: any) {
            logs.push(`⚠️ DB Push failed: ${e.message}`)
            // Don't throw, just log. The user might need to restart first.
        }

        // 5. Run seed
        try {
            logs.push('⏳ Running seed script...')
            const { stdout: seedStdout, stderr: seedStderr } = await execPromise('npx tsx prisma/seed.ts', {
                cwd: process.cwd()
            })
            logs.push(seedStdout)
            if (seedStderr) logs.push(`Warning: ${seedStderr}`)
            logs.push('✅ Database seeded successfully.')
        } catch (e: any) {
            logs.push(`❌ Seeding failed: ${e.message}`)
        }

        return NextResponse.json({ success: true, logs })
    } catch (error: any) {
        console.error('Setup error:', error)
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 })
    }
}
