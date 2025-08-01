import { MongoClient } from "mongodb"

const uri = process.env.MONGODB_URI

if (!uri) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env.local')
}

let client: MongoClient
let clientPromise: Promise<MongoClient>

// Different connection strategies to handle SSL/TLS issues
const connectionStrategies = [
  // Strategy 1: Standard connection with minimal options
  {
    retryWrites: true,
    retryReads: true,
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 30000,
  },
  // Strategy 2: More conservative settings
  {
    retryWrites: true,
    retryReads: true,
    maxPoolSize: 1,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    connectTimeoutMS: 10000,
  },
  // Strategy 3: Minimal configuration
  {
    retryWrites: true,
    maxPoolSize: 1,
  }
]

// Alternative connection method for Windows SSL issues
async function createAlternativeConnection(uri: string): Promise<MongoClient> {
  // Try to modify the URI to handle SSL issues
  let modifiedUri = uri
  
  // If it's a mongodb+srv URI, try converting to mongodb://
  if (uri.startsWith('mongodb+srv://')) {
    // Extract components from mongodb+srv URI
    const match = uri.match(/mongodb\+srv:\/\/([^:]+):([^@]+)@([^\/]+)\/([^?]+)(\?.*)?/)
    if (match) {
      const [, username, password, host, database, query] = match
      // Try with direct connection to primary node
      modifiedUri = `mongodb://${username}:${password}@${host}/${database}${query || ''}`
      console.log('Trying alternative connection with direct URI...')
    }
  }
  
  const client = new MongoClient(modifiedUri, {
    retryWrites: true,
    maxPoolSize: 1,
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 30000,
  })
  
  return client
}

// Enhanced retry connection function with multiple strategies
async function connectWithRetry(uri: string, maxRetries = 3): Promise<MongoClient> {
  let lastError: Error | null = null

  // First try the standard strategies
  for (let strategyIndex = 0; strategyIndex < connectionStrategies.length; strategyIndex++) {
    const options = connectionStrategies[strategyIndex]
    console.log(`Trying connection strategy ${strategyIndex + 1}...`)

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const client = new MongoClient(uri, options)
        await client.connect()
        console.log(`MongoDB connected successfully with strategy ${strategyIndex + 1} on attempt ${attempt}`)
        return client
      } catch (error) {
        lastError = error as Error
        console.error(`Strategy ${strategyIndex + 1}, attempt ${attempt} failed:`, error)
        
        if (attempt === maxRetries) {
          console.log(`Strategy ${strategyIndex + 1} failed after ${maxRetries} attempts, trying next strategy...`)
          break
        }
        
        // Wait before retrying (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000))
      }
    }
  }
  
  // If all standard strategies fail, try alternative connection
  console.log('All standard strategies failed, trying alternative connection method...')
  try {
    const client = await createAlternativeConnection(uri)
    await client.connect()
    console.log('MongoDB connected successfully with alternative method')
    return client
  } catch (alternativeError) {
    console.error('Alternative connection method also failed:', alternativeError)
    throw new Error(`Failed to connect to MongoDB after trying all strategies. Last error: ${lastError?.message}`)
  }
}

if (process.env.NODE_ENV === "development") {
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }

  if (!globalWithMongo._mongoClientPromise) {
    globalWithMongo._mongoClientPromise = connectWithRetry(uri)
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  clientPromise = connectWithRetry(uri)
}

export default clientPromise
