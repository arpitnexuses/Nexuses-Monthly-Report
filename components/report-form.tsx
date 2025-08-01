"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, ArrowRight, CheckCircle } from "lucide-react"
import type { ProjectData, ReportData } from "@/types/report"

export default function ReportForm() {
  const [step, setStep] = useState(1)
  const [fullName, setFullName] = useState("")
  const [companyEmail, setCompanyEmail] = useState("")
  const [numberOfProjects, setNumberOfProjects] = useState("")
  const [projects, setProjects] = useState<ProjectData[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState("")

  const initializeProjects = () => {
    const count = Number.parseInt(numberOfProjects)
    if (count > 0) {
      const newProjects: ProjectData[] = Array(count)
        .fill(null)
        .map(() => ({
          projectName: "",
          pipelineLink: "",
          notionLink: "",
          campaignInboxLink: "",
          contentCalendarLink: "",
          meetingsDone: 0,
          comments: "",
        }))
      setProjects(newProjects)
      setStep(2)
    }
  }

  const updateProject = (index: number, field: keyof ProjectData, value: string | number) => {
    const updatedProjects = [...projects]
    updatedProjects[index] = {
      ...updatedProjects[index],
      [field]: value,
    }
    setProjects(updatedProjects)
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setError("")

    const reportData: Omit<ReportData, "createdAt"> = {
      fullName,
      companyEmail,
      numberOfProjects: Number.parseInt(numberOfProjects),
      projects,
    }

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reportData),
      })

      const result = await response.json()

      if (response.ok) {
        setIsSubmitted(true)
      } else {
        if (response.status === 409) {
          setError("A report with this email already exists. Each user can only submit one report.")
        } else {
          setError(result.error || "Failed to submit report. Please try again.")
        }
      }
    } catch (error) {
      console.error("Error submitting report:", error)
      setError("Failed to submit report. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Report Submitted!</h2>
            <p className="text-gray-600">Your monthly report has been successfully saved to the database.</p>
            <Button onClick={() => window.location.reload()} className="mt-6">
              Submit Another Report
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <img 
              src="https://cdn-nexlink.s3.us-east-2.amazonaws.com/Nexuses-logo-dark_7e83c816-ad05-48a5-ba7f-3b159d2910e3.png"
              alt="Nexuses Logo"
              className="h-20 w-auto object-contain"
            />
          </div>
          <CardTitle className="text-3xl font-bold text-gray-900">Nexuses Monthly Report</CardTitle>
        </CardHeader>

        <CardContent className="p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium text-gray-700">
                  Full Name
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyEmail" className="text-sm font-medium text-gray-700">
                  Company Email
                </Label>
                <Input
                  id="companyEmail"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="Enter your company email"
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="numberOfProjects" className="text-sm font-medium text-gray-700">
                  Number of Projects
                </Label>
                <Input
                  id="numberOfProjects"
                  type="number"
                  min="1"
                  max="20"
                  value={numberOfProjects}
                  onChange={(e) => setNumberOfProjects(e.target.value)}
                  placeholder="Enter number of projects"
                  className="w-full"
                />
              </div>

              <Button
                onClick={initializeProjects}
                disabled={!fullName || !companyEmail || !numberOfProjects || Number.parseInt(numberOfProjects) < 1}
                className="w-full"
              >
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-6">
                <Button variant="outline" onClick={() => setStep(1)} className="flex items-center">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <h3 className="text-lg font-semibold">Project Details</h3>
                <div></div>
              </div>

              <div className="space-y-8">
                {projects.map((project, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardHeader>
                      <CardTitle className="text-lg">Project {index + 1}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-700">Project Name</Label>
                          <Input
                            type="text"
                            value={project.projectName}
                            onChange={(e) => updateProject(index, "projectName", e.target.value)}
                            placeholder="Enter project name"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-700">Pipeline Link</Label>
                          <Input
                            type="url"
                            value={project.pipelineLink}
                            onChange={(e) => updateProject(index, "pipelineLink", e.target.value)}
                            placeholder="https://..."
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-700">Notion Project Management Link</Label>
                          <Input
                            type="url"
                            value={project.notionLink}
                            onChange={(e) => updateProject(index, "notionLink", e.target.value)}
                            placeholder="https://notion.so/..."
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-700">Campaign Inbox Link</Label>
                          <Input
                            type="url"
                            value={project.campaignInboxLink}
                            onChange={(e) => updateProject(index, "campaignInboxLink", e.target.value)}
                            placeholder="https://..."
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-700">Content Calendar Link</Label>
                          <Input
                            type="url"
                            value={project.contentCalendarLink}
                            onChange={(e) => updateProject(index, "contentCalendarLink", e.target.value)}
                            placeholder="https://..."
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">Number of Meetings Done</Label>
                        <Input
                          type="number"
                          min="0"
                          value={project.meetingsDone === 0 ? '' : project.meetingsDone}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numValue = value === '' ? 0 : parseInt(value) || 0;
                            updateProject(index, "meetingsDone", numValue);
                          }}
                          placeholder="0"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">Comments</Label>
                        <Textarea
                          value={project.comments}
                          onChange={(e) => updateProject(index, "comments", e.target.value)}
                          placeholder="Add any additional comments or notes..."
                          rows={3}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
