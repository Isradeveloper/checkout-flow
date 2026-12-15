import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkoutPaymentRepository } from './checkout-payment.repository'

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn<(url: string, body: unknown, config?: unknown) => Promise<{ data: unknown }>>(),
}))

vi.mock('@/shared/infrastructure/http/api', () => ({
  api: { post: postMock },
}))

describe('checkoutPaymentRepository', () => {
  beforeEach(() => {
    postMock.mockReset()
  })

  it('pays with a provider token and never sends PAN or CVV to the API', async () => {
    postMock.mockResolvedValue({
      data: {
        orderNumber: 'ORD-1',
        transactionUid: 'tx-uid',
        transactionStatus: 'APPROVED',
        orderStatus: 'PAID',
      },
    })

    const result = await checkoutPaymentRepository.payTransaction({
      transactionUid: 'tx-uid',
      cardToken: { id: 'tok_stub_approved' },
      installments: 3,
      acceptance: {
        acceptanceToken: 'acceptance-token',
        acceptPersonalAuth: 'personal-auth-token',
      },
      card: { cardLast4: '1111', cardExpMonth: 12, cardExpYear: 2030 },
      delivery: {
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: '+573001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '1234567890',
        address: 'Calle 1',
        city: 'Bogotá',
        state: null,
        zip: null,
        country: 'CO',
      },
    })

    expect(result.isOk()).toBe(true)
    expect(postMock).toHaveBeenCalledOnce()

    const [url, body] = postMock.mock.calls[0]!
    expect(url).toBe('/transactions/tx-uid/pay')
    expect(body).toMatchObject({
      cardToken: 'tok_stub_approved',
      installments: 3,
      cardLast4: '1111',
      cardExpMonth: 12,
      cardExpYear: 2030,
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
    })
    expect(body).not.toHaveProperty('card')
    expect(JSON.stringify(body)).not.toContain('cvv')
    expect(JSON.stringify(body)).not.toContain('number')
  })
})
