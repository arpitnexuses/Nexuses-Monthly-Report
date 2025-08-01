"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { 
  FileText, 
  Calendar,
  User,
  Mail,
  ExternalLink,
  MessageSquare,
  Search,
  Eye,
  X,
  Trash2,
  TrendingUp,
  Download
} from "lucide-react"
import { useRouter } from "next/navigation"
import type { ReportData } from "@/types/report"

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportData[]>([])
  const [filteredReports, setFilteredReports] = useState<ReportData[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedReport, setSelectedReport] = useState<ReportData | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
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

  useEffect(() => {
    // Filter reports based on search term
    const filtered = reports.filter(report => 
      report.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.companyEmail.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredReports(filtered)
  }, [searchTerm, reports])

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
        setFilteredReports(data.reports)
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
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const openReportModal = (report: ReportData) => {
    setSelectedReport(report)
    setIsModalOpen(true)
  }

  const deleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to delete this report? This action cannot be undone.")) {
      return
    }

    setIsDeleting(reportId)
    try {
      const token = localStorage.getItem("adminToken")
      if (!token) {
        router.push("/admin")
        return
      }

      const response = await fetch(`/api/admin/reports?id=${reportId}`, {
        method: "DELETE",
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
        // Remove the report from the local state
        setReports(reports.filter(report => report._id !== reportId))
        setFilteredReports(filteredReports.filter(report => report._id !== reportId))
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to delete report")
      }
    } catch (error) {
      setError("Failed to delete report")
    } finally {
      setIsDeleting(null)
    }
  }

  const exportAllReports = () => {
    setIsExporting(true)
    
    try {
      // Prepare detailed report data
      const exportData = reports.map((report, index) => {
        const reportDate = new Date(report.createdAt)
        const formattedDate = reportDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        })

        const projectsData = report.projects.map((project, projectIndex) => ({
          projectNumber: projectIndex + 1,
          projectName: project.projectName || `Project ${projectIndex + 1}`,
          pipelineLink: project.pipelineLink || "Not provided",
          notionLink: project.notionLink || "Not provided",
          campaignInboxLink: project.campaignInboxLink || "Not provided",
          contentCalendarLink: project.contentCalendarLink || "Not provided",
          meetingsDone: project.meetingsDone,
          comments: project.comments || "No comments"
        }))

        return {
          reportNumber: index + 1,
          fullName: report.fullName,
          companyEmail: report.companyEmail,
          numberOfProjects: report.numberOfProjects,
          submissionDate: formattedDate,
          totalMeetings: report.projects.reduce((sum, project) => sum + project.meetingsDone, 0),
          projects: projectsData
        }
      })

      // Create CSV content
      let csvContent = "Report Number,Full Name,Company Email,Number of Projects,Submission Date,Total Meetings\n"
      
      reports.forEach((report, index) => {
        const reportDate = new Date(report.createdAt)
        const formattedDate = reportDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        })
        const totalMeetings = report.projects.reduce((sum, project) => sum + project.meetingsDone, 0)
        
        csvContent += `${index + 1},"${report.fullName}","${report.companyEmail}",${report.numberOfProjects},"${formattedDate}",${totalMeetings}\n`
      })

      // Add detailed project information
      csvContent += "\n\nDetailed Project Information:\n"
      csvContent += "Report Number,Project Number,Project Name,Pipeline Link,Notion Link,Campaign Inbox,Content Calendar,Meetings Done,Comments\n"
      
      reports.forEach((report, reportIndex) => {
        report.projects.forEach((project, projectIndex) => {
          csvContent += `${reportIndex + 1},${projectIndex + 1},"${project.projectName || `Project ${projectIndex + 1}`}","${project.pipelineLink || 'Not provided'}","${project.notionLink || 'Not provided'}","${project.campaignInboxLink || 'Not provided'}","${project.contentCalendarLink || 'Not provided'}",${project.meetingsDone},"${project.comments || 'No comments'}"\n`
        })
      })

      // Create and download the file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `nexuses-reports-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
    } catch (error) {
      console.error('Error exporting reports:', error)
      setError('Failed to export reports')
    } finally {
      setIsExporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">All Reports</h2>
          <p className="text-gray-600">View and manage all user responses</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Search and Stats */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">
              {filteredReports.length} {filteredReports.length === 1 ? 'Report' : 'Reports'}
            </Badge>
            {reports.length > 0 && (
              <Button
                onClick={exportAllReports}
                disabled={isExporting}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                {isExporting ? "Exporting..." : "Export All Reports"}
              </Button>
            )}
          </div>
        </div>

        {/* Reports List */}
        {filteredReports.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {searchTerm ? 'No reports found matching your search.' : 'No reports submitted yet.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredReports.map((report, index) => (
              <Card 
                key={index} 
                className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer"
                onClick={() => openReportModal(report)}
              >
                <CardContent className="p-4">
                  {/* Compact Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium text-sm">
                          {report.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">{report.fullName}</h3>
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Mail className="h-3 w-3" />
                          <span>{report.companyEmail}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <Badge variant="secondary" className="text-xs mb-1">
                          {report.numberOfProjects} {report.numberOfProjects === 1 ? 'Project' : 'Projects'}
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span>{formatDate(report.createdAt)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openReportModal(report)}
                          className="flex items-center gap-1 text-xs"
                        >
                          <Eye className="h-3 w-3" />
                          View Report
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteReport(report._id!)}
                          disabled={isDeleting === report._id}
                          className="h-8 w-8 p-0 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Compact Projects Section */}
                  <div className="border-t border-gray-100 pt-3">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-3 w-3 text-blue-600" />
                      <span className="text-xs font-medium text-gray-700">Projects</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {report.projects.map((project, projectIndex) => (
                        <div 
                          key={projectIndex} 
                          className="bg-gray-50 rounded-md p-2 border border-gray-100 hover:border-gray-200 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-1">
                            <h4 className="font-medium text-gray-900 text-xs truncate">
                              {project.projectName || `Project ${projectIndex + 1}`}
                            </h4>
                            <Badge variant="outline" className="text-xs px-1 py-0">
                              {project.meetingsDone}
                            </Badge>
                          </div>
                          {project.comments && (
                            <p className="text-xs text-gray-600 line-clamp-1">
                              {project.comments}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Report Detail Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto" style={{ width: '1200px', maxWidth: '95vw' }}>
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span>Report Details</span>
                
              </DialogTitle>
            </DialogHeader>
            
            {selectedReport && (
              <div className="space-y-6">
                {/* User Info */}
                <div className="bg-gray-50 p-6 rounded-lg">
                  <div className="flex items-center gap-6 mb-6">
                    <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium text-2xl">
                        {selectedReport.fullName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-2xl font-semibold text-gray-900 mb-2">{selectedReport.fullName}</h3>
                      <div className="flex items-center gap-2 text-gray-600 mb-1">
                        <Mail className="h-4 w-4" />
                        <span className="text-lg">{selectedReport.companyEmail}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Calendar className="h-4 w-4" />
                        <span>Submitted on {formatDate(selectedReport.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6">
                    <div className="bg-white p-4 rounded-lg border">
                      <p className="text-sm font-medium text-gray-600 mb-1">Total Projects</p>
                      <p className="text-3xl font-bold text-gray-900">{selectedReport.numberOfProjects}</p>
                    </div>
                    <div className="bg-white p-4 rounded-lg border">
                      <p className="text-sm font-medium text-gray-600 mb-1">Total Meetings</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {selectedReport.projects.reduce((sum, project) => sum + project.meetingsDone, 0)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Projects */}
                <div className="space-y-6">
                  <h4 className="text-xl font-semibold text-gray-900">Projects</h4>
                  <div className="grid gap-6">
                    {selectedReport.projects.map((project, projectIndex) => (
                      <Card key={projectIndex} className="border-l-4 border-l-blue-500">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <h5 className="text-lg font-semibold text-gray-900">
                              Project {projectIndex + 1}: {project.projectName || `Project ${projectIndex + 1}`}
                            </h5>
                            <Badge variant="outline" className="text-sm px-3 py-1">
                              {project.meetingsDone} meetings
                            </Badge>
                          </div>
                        </CardHeader>
                        
                        <CardContent className="space-y-6">
                          {/* Links */}
                          <div className="grid grid-cols-2 gap-4">
                            {project.pipelineLink && (
                              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                                <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                <a 
                                  href={project.pipelineLink} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline flex-1 truncate font-medium"
                                >
                                  Pipeline Link
                                </a>
                              </div>
                            )}
                            
                            {project.notionLink && (
                              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                                <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                <a 
                                  href={project.notionLink} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline flex-1 truncate font-medium"
                                >
                                  Notion Link
                                </a>
                              </div>
                            )}
                            
                            {project.campaignInboxLink && (
                              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                                <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                <a 
                                  href={project.campaignInboxLink} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline flex-1 truncate font-medium"
                                >
                                  Campaign Inbox
                                </a>
                              </div>
                            )}
                            
                            {project.contentCalendarLink && (
                              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                                <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                <a 
                                  href={project.contentCalendarLink} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline flex-1 truncate font-medium"
                                >
                                  Content Calendar
                                </a>
                              </div>
                            )}
                          </div>
                          
                          {/* Comments */}
                          {project.comments && (
                            <div className="p-5 bg-blue-50 rounded-lg">
                              <div className="flex items-center gap-2 mb-3">
                                <MessageSquare className="h-5 w-5 text-blue-600" />
                                <span className="font-semibold text-blue-900">Comments</span>
                              </div>
                              <p className="text-blue-800 leading-relaxed">{project.comments}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
} 