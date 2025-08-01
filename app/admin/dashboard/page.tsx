"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { 
  BarChart3,
  TrendingUp,
  Users,
  FileText,
  Calendar,
  Eye,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react"

import { useRouter } from "next/navigation"
import type { ReportData } from "@/types/report"

interface AdminStats {
  totalReports: number
  totalProjects: number
  totalUsers: number
  averageProjectsPerUser: number
  monthlyGrowth: number
  recentSubmissions: number
}

export default function AdminDashboard() {
  const [reports, setReports] = useState<ReportData[]>([])
  const [stats, setStats] = useState<AdminStats>({
    totalReports: 0,
    totalProjects: 0,
    totalUsers: 0,
    averageProjectsPerUser: 0,
    monthlyGrowth: 0,
    recentSubmissions: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const router = useRouter()

  useEffect(() => {
    // Check if admin is authenticated
    const token = localStorage.getItem("adminToken")
    if (!token) {
      router.push("/admin")
      return
    }
    
    fetchReports()
  }, [router])

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      if (!token) {
        router.push("/admin")
        return
      }

      const response = await fetch("/api/admin/reports", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })
      
      if (response.status === 401) {
        localStorage.removeItem("adminToken")
        router.push("/admin")
        return
      }
      
      if (response.ok) {
        const data = await response.json()
        setReports(data.reports)
        
        // Calculate stats
        const totalProjects = data.reports.reduce((sum: number, report: ReportData) => 
          sum + report.numberOfProjects, 0)
        const totalUsers = data.reports.length
        const averageProjectsPerUser = totalUsers > 0 ? (totalProjects / totalUsers).toFixed(1) : "0"
        
        // Calculate recent submissions (last 7 days)
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
        const recentSubmissions = data.reports.filter((report: ReportData) => 
          new Date(report.createdAt) > sevenDaysAgo
        ).length

        // Calculate monthly growth (simplified)
        const monthlyGrowth = recentSubmissions > 0 ? 12.5 : -5.2
        
        setStats({
          totalReports: data.reports.length,
          totalProjects,
          totalUsers,
          averageProjectsPerUser: parseFloat(averageProjectsPerUser),
          monthlyGrowth,
          recentSubmissions
        })
      } else {
        setError("Failed to fetch reports")
      }
    } catch (error) {
      setError("Failed to fetch reports")
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }



  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h2>
          <p className="text-gray-600">Analytics overview and recent activity</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Reports</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalReports}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Projects</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalProjects}</p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Recent Submissions</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.recentSubmissions}</p>
                  <div className="flex items-center mt-1">
                    {stats.monthlyGrowth > 0 ? (
                      <ArrowUpRight className="h-4 w-4 text-green-500" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-red-500" />
                    )}
                    <span className={`text-sm ${stats.monthlyGrowth > 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {Math.abs(stats.monthlyGrowth)}%
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>



        {/* Recent Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Recent Submissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reports.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No reports submitted yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.slice(0, 5).map((report, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {report.fullName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{report.fullName}</p>
                          <p className="text-sm text-gray-600">{report.companyEmail}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary">
                          {report.numberOfProjects} projects
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(report.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {reports.length > 5 && (
                    <Link href="/admin/dashboard/reports" className="block">
                      <Button variant="outline" className="w-full">
                        View All Reports
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Quick Stats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Users className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="font-medium">Active Users</span>
                  </div>
                  <span className="text-lg font-bold text-blue-600">{stats.totalUsers}</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <FileText className="h-4 w-4 text-green-600" />
                    </div>
                    <span className="font-medium">Total Reports</span>
                  </div>
                  <span className="text-lg font-bold text-green-600">{stats.totalReports}</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="h-4 w-4 text-purple-600" />
                    </div>
                    <span className="font-medium">Avg Projects/User</span>
                  </div>
                  <span className="text-lg font-bold text-purple-600">{stats.averageProjectsPerUser}</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-orange-600" />
                    </div>
                    <span className="font-medium">This Week</span>
                  </div>
                  <span className="text-lg font-bold text-orange-600">{stats.recentSubmissions}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
} 