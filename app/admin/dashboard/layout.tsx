"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  LayoutDashboard, 
  FileText, 
  LogOut, 
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  Eye
} from "lucide-react"
import { useRouter } from "next/navigation"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = () => {
    localStorage.removeItem("adminToken")
    router.push("/admin")
  }

  const navigationItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      description: "Analytics & Overview",
      href: "/admin/dashboard"
    },
    {
      id: "reports",
      label: "Reports",
      icon: FileText,
      description: "View All Responses",
      href: "/admin/dashboard/reports"
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Fixed Sidebar */}
      <div className="w-64 bg-gradient-to-b from-slate-800 via-slate-700 to-slate-800 shadow-2xl fixed h-full overflow-y-auto border-r border-slate-600">
        <div className="flex flex-col h-full">
                    {/* Logo Section */}
          <div className="p-6 border-b border-slate-700">
            <div className="flex items-center justify-center">
              <img 
                src="https://cdn-nexlink.s3.us-east-2.amazonaws.com/Nexuses-logo-white_fcc59df4-b0be-47d1-b2ae-aeea3835a1b0.png"
                alt="Nexuses Logo"
                className="h-16 w-auto object-contain"
              />
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 p-6 pt-8">
            <nav className="space-y-3">
              {navigationItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg"
                        : "text-slate-300 hover:bg-slate-700 hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <div className="text-left">
                      <div className="font-medium">{item.label}</div>
                      <div className={`text-xs ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                        {item.description}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Logout Button at Bottom */}
          <div className="p-6 border-t border-slate-600">
            <div className="text-center mb-4">
              <p className="text-slate-300 text-sm font-medium">Admin Panel</p>
            </div>
            <Button 
              variant="outline" 
              onClick={handleLogout}
              className="w-full flex items-center gap-2 bg-slate-700 border-slate-500 text-white hover:bg-slate-600 hover:text-white hover:border-slate-400 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content with Sidebar Offset */}
      <div className="flex-1 ml-64">
        {children}
      </div>
    </div>
  )
} 