"use client"

import { useState, useEffect } from "react"
import { format, subDays } from "date-fns"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Colors for charts
const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"]

interface Sale {
    id: number
    amount: number
    category: string
    date: string
    region: string
}

interface DashboardData {
    sales: Sale[]
    lineChartData: { date: string; amount: number }[]
    pieChartData: { name: string; value: number }[]
}

export default function Dashboard() {
    const [mounted, setMounted] = useState(false)
    const [data, setData] = useState<DashboardData>({
        sales: [],
        lineChartData: [],
        pieChartData: [],
    })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Default to last 30 days
    const [startDate, setStartDate] = useState(
        format(subDays(new Date(), 30), "yyyy-MM-dd")
    )
    const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [selectedCategory, setSelectedCategory] = useState("All")

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            setError(null)
            try {
                const query = new URLSearchParams({
                    startDate,
                    endDate,
                    category: selectedCategory,
                })
                const res = await fetch(`/api/sales?${query}`)
                if (!res.ok) {
                    const errorData = await res.json().catch(() => ({}))
                    throw new Error(errorData.error || "Failed to fetch data. Database might not be connected.")
                }
                const jsonData = await res.json()
                setData(jsonData)
            } catch (error: any) {
                console.error(error)
                setError(error.message)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [startDate, endDate, selectedCategory])

    // Prevent hydration mismatch for charts or date inputs
    if (!mounted) return null

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
                <Card className="w-full max-w-md border-red-200 shadow-md">
                    <CardHeader>
                        <CardTitle className="text-red-600">Connection Error</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-gray-600 font-medium">{error}</p>
                        <p className="text-sm text-gray-500">
                            It seems like the database connection is not established or the schema is invalid.
                        </p>
                        <a href="/setup">
                            <Button className="w-full bg-blue-600 hover:bg-blue-700">
                                Go to Database Setup
                            </Button>
                        </a>
                    </CardContent>
                </Card>
            </div>
        )
    }

    // Prevent hydration mismatch for charts or date inputs
    if (!mounted) return null

    const categories = ["All", "Electronics", "Clothing", "Home & Garden", "Books", "Sports"]

    return (
        <div className="p-8 space-y-8 bg-gray-50 min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Sales Dashboard</h1>
                <a href="/setup" className="text-sm font-medium text-blue-600 hover:underline">
                    ⚙️ Setup Database
                </a>
                <div className="flex items-center space-x-4 bg-white p-4 rounded-lg shadow-sm">
                    <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium">From:</label>
                        <Input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-auto"
                        />
                    </div>
                    <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium">To:</label>
                        <Input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-auto"
                        />
                    </div>
                    <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium">Category:</label>
                        <Select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="w-[180px]"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                        <Card className="col-span-4">
                            <CardHeader>
                                <CardTitle>Revenue Over Time</CardTitle>
                            </CardHeader>
                            <CardContent className="pl-2">
                                <div className="h-[350px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={data.lineChartData}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                            <XAxis
                                                dataKey="date"
                                                stroke="#888888"
                                                fontSize={12}
                                                tickLine={false}
                                                axisLine={false}
                                            />
                                            <YAxis
                                                stroke="#888888"
                                                fontSize={12}
                                                tickLine={false}
                                                axisLine={false}
                                                tickFormatter={(value) => `$${value}`}
                                            />
                                            <Tooltip
                                                formatter={(value: number) => [`$${value.toFixed(2)}`, "Revenue"]}
                                                contentStyle={{ borderRadius: '8px' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="amount"
                                                stroke="#2563eb" // primary blue
                                                strokeWidth={2}
                                                activeDot={{ r: 8 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="col-span-3">
                            <CardHeader>
                                <CardTitle>Sales by Category</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-[350px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={data.pieChartData}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                                                outerRadius={100}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {data.pieChartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Transactions</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3">ID</th>
                                            <th className="px-6 py-3">Date</th>
                                            <th className="px-6 py-3">Category</th>
                                            <th className="px-6 py-3">Region</th>
                                            <th className="px-6 py-3 text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.sales.slice(0, 10).map((sale) => (
                                            <tr key={sale.id} className="bg-white border-b hover:bg-gray-50">
                                                <td className="px-6 py-4 font-medium text-gray-900">#{sale.id}</td>
                                                <td className="px-6 py-4">{new Date(sale.date).toLocaleDateString()}</td>
                                                <td className="px-6 py-4">
                                                    <span className="bg-blue-100 text-blue-800 text-xs font-medium mr-2 px-2.5 py-0.5 rounded dark:bg-blue-900 dark:text-blue-300">
                                                        {sale.category}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">{sale.region}</td>
                                                <td className="px-6 py-4 text-right font-bold">${sale.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                        {data.sales.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No sales found</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    )
}
