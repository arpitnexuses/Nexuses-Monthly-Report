import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

interface AdminLoginData {
  email: string
  password: string
}

export async function POST(request: NextRequest) {
  try {
    const body: AdminLoginData = await request.json()
    const { email, password } = body

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      )
    }

    // Check environment variables first
    if (!process.env.DATABASE_NAME || !process.env.ADMIN_COLLECTION || !process.env.JWT_SECRET) {
      console.error("Missing environment variables:", {
        DATABASE_NAME: !!process.env.DATABASE_NAME,
        ADMIN_COLLECTION: !!process.env.ADMIN_COLLECTION,
        JWT_SECRET: !!process.env.JWT_SECRET,
      })
      return NextResponse.json(
        { success: false, error: "Server configuration error" },
        { status: 500 }
      )
    }

    // Attempt to connect to MongoDB with better error handling
    let client
    try {
      client = await clientPromise
    } catch (connectionError) {
      console.error("MongoDB connection failed:", connectionError)
      return NextResponse.json(
        { 
          success: false, 
          error: "Database connection error. Please check your MongoDB configuration and try again." 
        },
        { status: 503 }
      )
    }
    
    const db = client.db(process.env.DATABASE_NAME)
    const collection = db.collection(process.env.ADMIN_COLLECTION)

    // Find admin by email
    const admin = await collection.findOne({ email })
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Generate JWT token
    const token = jwt.sign(
      { adminId: admin._id.toString(), email: admin.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )

    return NextResponse.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
      },
    })
  } catch (error) {
    console.error("Error logging in admin:", error)
    
    // Provide more specific error messages based on error type
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase()
      
      if (errorMessage.includes('mongoserverselectionerror') || 
          errorMessage.includes('ssl') || 
          errorMessage.includes('tls') ||
          errorMessage.includes('network')) {
        return NextResponse.json(
          { 
            success: false, 
            error: "Database connection error. Please check your MongoDB Atlas configuration and ensure your IP is whitelisted." 
          },
          { status: 503 }
        )
      }
      
      if (errorMessage.includes('authentication')) {
        return NextResponse.json(
          { success: false, error: "Database authentication failed. Please check your MongoDB credentials." },
          { status: 503 }
        )
      }
    }
    
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred. Please try again later." },
      { status: 500 }
    )
  }
} 