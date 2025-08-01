import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

interface AdminSignupData {
  name: string
  email: string
  password: string
}

export async function POST(request: NextRequest) {
  try {
    const body: AdminSignupData = await request.json()
    const { name, email, password } = body

    // Validate input
    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: "All fields are required" },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters long" },
        { status: 400 }
      )
    }

    const client = await clientPromise
    
    if (!process.env.DATABASE_NAME || !process.env.ADMIN_COLLECTION || !process.env.JWT_SECRET) {
      throw new Error('Required environment variables not found')
    }
    
    const db = client.db(process.env.DATABASE_NAME)
    const collection = db.collection(process.env.ADMIN_COLLECTION)

    // Check if admin already exists
    const existingAdmin = await collection.findOne({ email })
    if (existingAdmin) {
      return NextResponse.json(
        { success: false, error: "Admin with this email already exists" },
        { status: 409 }
      )
    }

    // Hash password
    const saltRounds = 12
    const hashedPassword = await bcrypt.hash(password, saltRounds)

    // Create admin
    const adminData = {
      name,
      email,
      password: hashedPassword,
      createdAt: new Date(),
    }

    const result = await collection.insertOne(adminData)

    // Generate JWT token
    const token = jwt.sign(
      { adminId: result.insertedId.toString(), email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )

    return NextResponse.json({
      success: true,
      token,
      admin: {
        id: result.insertedId,
        name,
        email,
      },
    })
  } catch (error) {
    console.error("Error creating admin:", error)
    return NextResponse.json(
      { success: false, error: "Failed to create admin account" },
      { status: 500 }
    )
  }
} 