import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import type { ReportData } from "@/types/report"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const client = await clientPromise
    
    if (!process.env.DATABASE_NAME || !process.env.REPORTS_COLLECTION) {
      throw new Error('Database configuration not found in environment variables')
    }
    
    const db = client.db(process.env.DATABASE_NAME)
    const collection = db.collection(process.env.REPORTS_COLLECTION)

    // Check if a report with the same email already exists
    const existingReport = await collection.findOne({ companyEmail: body.companyEmail })
    
    if (existingReport) {
      return NextResponse.json(
        { 
          success: false, 
          error: "A report with this email already exists. Each user can only submit one report." 
        }, 
        { status: 409 }
      )
    }

    const reportData: ReportData = {
      ...body,
      createdAt: new Date(),
    }

    const result = await collection.insertOne(reportData)

    return NextResponse.json({
      success: true,
      id: result.insertedId,
    })
  } catch (error) {
    console.error("Error saving report:", error)
    return NextResponse.json({ success: false, error: "Failed to save report" }, { status: 500 })
  }
}
