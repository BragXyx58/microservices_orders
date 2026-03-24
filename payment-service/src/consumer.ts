import { getChannel } from './rabbit'
import { logger } from './logger'
import { pool, sql } from './db'

export async function startConsumer() {
  const channel = getChannel()
  const exchange = process.env.EXCHANGE_NAME || 'order.processing.exchange'

  const queue = 'payment-service.order-created'

  await channel.assertQueue(queue, { durable: true })
  await channel.bindQueue(queue, exchange, 'order.created')

  channel.consume(queue, async (msg: any) => {
    if (!msg) return

    try {
      const payload = JSON.parse(msg.content.toString())

      const isSuccess = Math.random() > 0.5
      const status = isSuccess ? 'SUCCESS' : 'FAILED'
      const reason = isSuccess ? null : 'Random payment failure'

      const result = await pool.request()
        .input('order_id', sql.Int, payload.orderId)
        .input('status', sql.VarChar(50), status)
        .input('reason', sql.VarChar(255), reason)
        .query(`
          INSERT INTO dbo.payments (order_id, status, reason)
          OUTPUT INSERTED.id, INSERTED.order_id, INSERTED.status, INSERTED.reason, INSERTED.created_at
          VALUES (@order_id, @status, @reason)
        `)

      const payment = result.recordset[0]

      const event = {
        orderId: payment.order_id,
        paymentId: payment.id,
        status: payment.status,
        reason: payment.reason,
        processedAt: payment.created_at
      }

      const routingKey =
        isSuccess ? 'payment.success' : 'payment.failed'

      channel.publish(
        exchange,
        routingKey,
        Buffer.from(JSON.stringify(event)),
        { persistent: true }
      )

      logger.info({
        message: 'Payment processed',
        orderId: payload.orderId,
        status
      })

      channel.ack(msg)
    } catch (error) {
      logger.error({
        message: 'Payment error',
        error
      })

      channel.nack(msg, false, false)
    }
  })
}