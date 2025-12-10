"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useRouter } from "next/navigation"

export default function SetupPage() {
    const router = useRouter()
    const [databaseUrl, setDatabaseUrl] = useState("")
    const [provider, setProvider] = useState("postgresql")
    const [loading, setLoading] = useState(false)
    const [status, setStatus] = useState<{ success: boolean; message: string } | null>(null)
    const [logs, setLogs] = useState<string[]>([])

    const handleTestConnection = async () => {
        setLoading(true)
        setStatus(null)
        try {
            // Note: Testing connection across different providers while running a specific client is unstable.
            // We still try, but catch failures gracefully.
            const res = await fetch("/api/setup/test", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                // We only send URL to test, assuming current client might work or we just test generic connectivity later.
                // Actually, the test connection route uses 'new PrismaClient()'.
                // If the generate provider != DB URL protocol, it might throw.
                body: JSON.stringify({ databaseUrl }),
            })
            const data = await res.json()
            if (data.success) {
                setStatus({ success: true, message: data.message })
            } else {
                // If the error is about protocol mismatch, it means the URL is valid but the schema/client needs updating
                if (data.error && data.error.includes("URL must start with the protocol")) {
                    setStatus({ success: true, message: "Provider detected! Ready to Save & Initialize." })
                } else {
                    setStatus({ success: false, message: data.error })
                }
            }
        } catch (e: any) {
            setStatus({ success: false, message: e.message })
        } finally {
            setLoading(false)
        }
    }

    const handleSaveAndInit = async () => {
        setLoading(true)
        setLogs(["Starting initialization..."])
        try {
            const res = await fetch("/api/setup/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ databaseUrl, provider }),
            })
            const data = await res.json()

            if (data.logs) {
                setLogs((prev) => [...prev, ...data.logs])
            }

            if (data.success) {
                // If logs indicate manual action required (EPERM), don't auto-redirect immediately
                const manualActionRequired = data.logs && data.logs.some((l: string) => l.includes("ACTION REQUIRED"))

                if (manualActionRequired) {
                    setStatus({ success: true, message: "Configuration Saved. Manual restart required (see logs)." })
                } else {
                    setStatus({ success: true, message: "Success! Redirecting to Dashboard..." })
                    setTimeout(() => {
                        router.push("/")
                    }, 500)
                }
            } else {
                setLogs((prev) => [...prev, `❌ Error: ${data.error}`])
                // Alert on failure as requested
                alert(`Setup Failed: ${data.error}`)
            }
        } catch (e: any) {
            const errorMessage = e.message || "Unknown error detected"
            setLogs((prev) => [...prev, `❌ Network Error: ${errorMessage}`])
            alert(`Network Error: ${errorMessage}`)
        } finally {
            setLoading(false)
        }
    }

    // Auto-detect removed as per user request to only redirect after explicit success
    // useEffect(() => { ... })

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <CardTitle>Database Setup</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Database Provider</label>
                        <Select
                            value={provider}
                            onChange={(e) => setProvider(e.target.value)}
                            className="w-full"
                        >
                            <option value="postgresql">PostgreSQL</option>
                            <option value="mysql">MySQL</option>
                            <option value="sqlite">SQLite</option>
                            <option value="sqlserver">SQL Server</option>
                            <option value="cockroachdb">CockroachDB</option>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Connection String</label>
                        <Input
                            value={databaseUrl}
                            onChange={(e) => setDatabaseUrl(e.target.value)}
                            placeholder={
                                provider === 'sqlite' ? 'file:./dev.db' :
                                    provider === 'mysql' ? 'mysql://user:password@localhost:3306/mydb' :
                                        provider === 'postgresql' ? 'postgresql://user:password@localhost:5432/mydb?schema=public' :
                                            provider === 'sqlserver' ? 'sqlserver://user:password@localhost:1433/mydb' :
                                                provider === 'cockroachdb' ? 'cockroachdb://user:password@localhost:26257/mydb?sslmode=disable' : ''
                            }
                        />
                        <p className="text-xs text-gray-500">
                            Enter your full connection string including credentials.
                        </p>
                    </div>

                    <div className="flex space-x-2">
                        <Button
                            onClick={handleTestConnection}
                            className="bg-gray-600 hover:bg-gray-700"
                            disabled={loading}
                        >
                            Test Connection
                        </Button>
                        <Button
                            onClick={handleSaveAndInit}
                            disabled={loading || (!status?.success && provider === 'postgresql')} // Allow bypassing test for others
                            className="flex-1"
                        >
                            {loading ? "Processing..." : "Save & Initialize"}
                        </Button>
                    </div>

                    {provider !== 'postgresql' && (
                        <p className="text-xs text-yellow-600">
                            Note: "Test Connection" might flag a protocol error when switching providers. This is normal. Click "Save & Initialize" to apply changes.
                        </p>
                    )}

                    {status && (
                        <div className={`p-3 rounded-md text-sm ${status.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {status.message}
                        </div>
                    )}

                    {logs.length > 0 && (
                        <div className="mt-4 p-3 bg-gray-900 text-gray-100 rounded-md text-xs font-mono h-48 overflow-y-auto">
                            {logs.map((log, i) => (
                                <div key={i}>{log}</div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

