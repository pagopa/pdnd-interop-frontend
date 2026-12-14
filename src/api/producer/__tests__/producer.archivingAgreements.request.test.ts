import { afterEach, describe, expect, it, vi } from 'vitest'
import axiosInstance from '@/config/axios'
import { BACKEND_FOR_FRONTEND_URL } from '@/config/env'
import { ProducerServices } from '../producer.services'

describe('archiving agreements request', () => {
  const originalAdapter = axiosInstance.defaults.adapter

  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter
    vi.unstubAllGlobals()
  })

  it.each([
    {
      query: { limit: 10, offset: 0, sortBy: 'DATE_DESC' as const },
      expectedQuery: 'limit=10&offset=0&sortBy=DATE_DESC',
    },
    {
      query: { limit: 5, offset: 10, q: 'Comune & città', sortBy: 'NAME_ASC' as const },
      expectedQuery: 'limit=5&offset=10&q=Comune%20%26%20citt%C3%A0&sortBy=NAME_ASC',
    },
  ])(
    'serializes only supported query parameters: $expectedQuery',
    async ({ query, expectedQuery }) => {
      let requestUrl = ''
      const responseData = { results: [] }
      vi.stubGlobal('localStorage', { getItem: vi.fn(() => null) })
      axiosInstance.defaults.adapter = async (config) => {
        requestUrl = axiosInstance.getUri(config)
        return { data: responseData, status: 200, statusText: 'OK', headers: {}, config }
      }

      await expect(
        ProducerServices.getProducerEServiceMonitoringArchivingAgreements({
          eserviceId: 'eservice-id',
          descriptorId: 'descriptor-id',
          ...query,
        })
      ).resolves.toEqual(responseData)

      expect(requestUrl).toBe(
        `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/eservice-id/descriptors/descriptor-id/monitoring/archivingAgreements?${expectedQuery}`
      )
    }
  )
})
