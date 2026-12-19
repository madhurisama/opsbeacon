import 'dotenv/config'
import { pathToFileURL } from 'node:url'
import app from './app.js'
import { connectDB } from './config/db.js'
import { getJwtSecret } from './config/jwt.js'

export async function startServer({
  databaseConnect = connectDB,
  listen = app.listen.bind(app),
} = {}) {
  try {
    getJwtSecret()
    await databaseConnect()
    const port = Number(process.env.PORT) || 5000
    return listen(port, () => {
      console.log(`OpsBeacon API listening on port ${port}`)
    })
  } catch {
    console.error(
      'Unable to start OpsBeacon API. Check JWT_SECRET, MONGODB_URI, and database availability.',
    )
    return null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startServer()
  if (!server) {
    process.exitCode = 1
  }
}
