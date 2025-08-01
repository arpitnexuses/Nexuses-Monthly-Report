export interface ProjectData {
  projectName: string
  pipelineLink: string
  notionLink: string
  campaignInboxLink: string
  contentCalendarLink: string
  meetingsDone: number
  comments: string
}

export interface ReportData {
  _id?: string
  fullName: string
  companyEmail: string
  numberOfProjects: number
  projects: ProjectData[]
  createdAt: Date
}
