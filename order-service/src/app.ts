import 'dotenv/config'
import express from 'express'
import { poolConnect } from './db'
import { initRabbit } from './rabbit'
import { logger } from './logger'
import ordersRouter from './routes/orders'

const app = express()
app.use(express.json())

app.use('/orders', ordersRouter)

const PORT = Number(process.env.PORT || 3001)

async function start() {
  try {
    await poolConnect
    logger.info({ message: 'DB connected' })

    await initRabbit()
    logger.info({ message: 'RabbitMQ connected' })

    app.listen(PORT, '0.0.0.0', () => {
      logger.info({ message: 'Order service started', port: PORT })
    })
  } catch (error) {
    logger.error({ message: 'Service start error', error })
    process.exit(1)
  }
}

start()