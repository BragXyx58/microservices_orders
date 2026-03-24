import { getChannel } from './rabbit'
import { logger } from './logger'
import { pool, sql } from './db'

export async function startConsumer() {
  const channel = getChannel()
  const exchange = process.env.EXCHANGE_NAME || 'order.processing.exchange'

  const queue = 'order-status-service.payment-events'

  await channel.assertQueue(queue, { durable: true })

  await channel.bindQueue(queue, exchange, 'payment.success')
  await channel.bindQueue(queue, exchange, 'payment.failed')

  channel.consume(queue, async (msg: any) => {
    if (!msg) return

    try {
      const payload = JSON.parse(msg.content.toString())

      const newStatus =
        payload.status === 'SUCCESS'
          ? 'PAID'
          : 'CANCELLED'

      await pool.request()
        .input('id', sql.Int, payload.orderId)
        .input('status', sql.VarChar(50), newStatus)
        .query(`
          UPDATE dbo.orders
          SET status = @status,
              updated_at = SYSUTCDATETIME()
          WHERE id = @id
        `)

      logger.info({
        message: 'Order updated',
        orderId: payload.orderId,
        status: newStatus
      })

      channel.ack(msg)
    } catch (error) {
      logger.error({
        message: 'Order status error',
        error
      })

      channel.nack(msg, false, false)
    }
  })
}