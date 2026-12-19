import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import activityRouter from './routes/activity.js'
import authRouter from './routes/auth.js'
import incidentRouter from './routes/incidents.js'
import serviceRouter from './routes/services.js'
import errorHandler from './middleware/errorHandler.js'

const app = express()

app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(morgan('dev'))
app.use(cookieParser())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})

app.use('/api/auth', authRouter)
app.use('/api/services', serviceRouter)
app.use('/api/incidents', incidentRouter)
app.use('/api/activity', activityRouter)

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Not Found' },
  })
})

app.use(errorHandler)

export default app
