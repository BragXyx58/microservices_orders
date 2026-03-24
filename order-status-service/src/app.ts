import 'dotenv/config'
import { initRabbit } from './rabbit'
import { startConsumer } from './consumer'
import { logger } from './logger'
import { poolConnect } from './db'

async function start() {
  try {
    await poolConnect
    logger.info({ message: 'DB connected' })

    await initRabbit()
    logger.info({ message: 'RabbitMQ connected' })

    await startConsumer()

    logger.info({ message: 'Order Status service started' })
  } catch (error) {
    logger.error({ message: 'Service start error', error })
    process.exit(1)
  }
}

start()