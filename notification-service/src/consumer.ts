import { getChannel } from './rabbit'
import { logger } from './logger'
import { pool, sql } from './db'

export async function startConsumer() {
  const channel = getChannel()
  const exchange = process.env.EXCHANGE_NAME || 'order.processing.exchange'

  const queue = 'notification-service.payment-events'

  await channel.assertQueue(queue, { durable: true })

  await channel.bindQueue(queue, exchange, 'payment.success')
  await channel.bindQueue(queue, exchange, 'payment.failed')

  channel.consume(queue, async (msg: any) => {
    if (!msg) return

    try {
      const payload = JSON.parse(msg.content.toString())

      const messageText =
        payload.status === 'SUCCESS'
          ? `Order #${payload.orderId}: payment successful`
          : `Order #${payload.orderId}: payment failed`

      await pool.request()
        .input('order_id', sql.Int, payload.orderId)
        .input('message_type', sql.VarChar(50), payload.status)
        .input('message_text', sql.VarChar(500), messageText)
        .query(`
          INSERT INTO dbo.notifications (order_id, message_type, message_text)
          VALUES (@order_id, @message_type, @message_text)
        `)

      logger.info({
        message: 'Notification processed',
        orderId: payload.orderId,
        status: payload.status
      })

      channel.ack(msg)
    } catch (error) {
      logger.error({
        message: 'Notification error',
        error
      })

      channel.nack(msg, false, false)
    }
  })
}