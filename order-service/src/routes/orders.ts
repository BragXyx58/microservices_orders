import { Router } from 'express'
import { pool, sql } from '../db'
import { getChannel } from '../rabbit'
import { logger } from '../logger'

const router = Router()

router.post('/', async (req, res) => {
  try {
    const { userEmail, amount } = req.body

    if (!userEmail || !amount) {
      return res.status(400).json({
        message: 'userEmail and amount are required'
      })
    }

    const result = await pool.request()
      .input('user_email', sql.VarChar(255), userEmail)
      .input('amount', sql.Decimal(10, 2), amount)
      .input('status', sql.VarChar(50), 'NEW')
      .query(`
        INSERT INTO dbo.orders (user_email, amount, status)
        OUTPUT INSERTED.id, INSERTED.user_email, INSERTED.amount, INSERTED.status, INSERTED.created_at
        VALUES (@user_email, @amount, @status)
      `)

    const order = result.recordset[0]

    const event = {
      orderId: order.id,
      userEmail: order.user_email,
      amount: Number(order.amount),
      createdAt: order.created_at
    }

    const channel = getChannel()
    const exchange = process.env.EXCHANGE_NAME || 'order.processing.exchange'

    channel.publish(
      exchange,
      'order.created',
      Buffer.from(JSON.stringify(event)),
      { persistent: true }
    )

    logger.info({
      message: 'Order created',
      orderId: order.id
    })

    res.status(201).json(order)
  } catch (error) {
    logger.error({
      message: 'Create order error',
      error
    })

    res.status(500).json({
      message: 'Internal server error'
    })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT id, user_email, amount, status, created_at, updated_at
        FROM dbo.orders
        WHERE id = @id
      `)

    if (result.recordset.length === 0) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    res.json(result.recordset[0])
  } catch (error) {
    logger.error({
      message: 'Get order error',
      error
    })

    res.status(500).json({
      message: 'Internal server error'
    })
  }
})

export default router