import * as amqp from 'amqplib'

let connection: any
let channel: any

export async function initRabbit() {
  connection = await amqp.connect(
    process.env.RABBITMQ_URL || 'amqp://localhost:5672'
  )

  channel = await connection.createChannel()

  const exchange = process.env.EXCHANGE_NAME || 'order.processing.exchange'

  await channel.assertExchange(exchange, 'topic', {
    durable: true
  })

  return channel
}

export function getChannel() {
  if (!channel) {
    throw new Error('RabbitMQ not initialized')
  }
  return channel
}