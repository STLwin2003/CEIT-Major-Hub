import cors from 'cors'
import express from 'express'
import { config } from './config.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: config.frontendOrigins, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_request, response) => {
  response.json({ status: 'ok', service: 'ceit-major-hub-api' })
})

app.get(`${config.API_V1_PREFIX}/health`, (_request, response) => {
  response.json({ status: 'ok', service: 'ceit-major-hub-api' })
})

app.listen(config.PORT, () => {
  console.info(`CEIT Major Hub API listening on port ${config.PORT}`)
})
