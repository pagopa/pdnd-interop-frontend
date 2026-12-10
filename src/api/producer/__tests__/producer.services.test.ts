import { beforeEach, describe, expect, it, vi } from 'vitest'
import axiosInstance from '@/config/axios'
import { BACKEND_FOR_FRONTEND_URL } from '@/config/env'
import type {
  GetProducerDashboardConsumerParams,
  GetProducerDashboardConsumersParams,
  GetProducerDashboardSaturationParams,
  GetProducerEServiceMonitoringConsumerPurposesParams,
  GetProducerEServiceMonitoringParams,
  GetProducerEServiceMonitoringArchivingParams,
} from '@/api/api.generatedTypes'
import { ProducerServices } from '../producer.services'
import type { GetProducerEServiceMonitoringSaturationRequest } from '@/types/monitoring.types'

vi.mock('@/config/axios', () => ({
  default: {
    get: vi.fn(),
  },
}))

function respondWith(data: unknown) {
  vi.mocked(axiosInstance.get).mockResolvedValueOnce({ data } as never)
}

describe('ProducerServices', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('gets the dashboard and returns the response body unchanged', async () => {
    const response = {
      eservices: { total: 3, published: 1, suspended: 0, archiving: 1, archivingSuspended: 0 },
      pendingAgreements: 2,
      waitingForApprovalPurposes: 4,
      activeAgreements: 5,
      alignment: { aligned: 1, agreementWithoutPurposes: 2, purposesWithoutAgreement: 3 },
      averageActivePurposesPerEService: 1.5,
    }
    respondWith(response)

    await expect(ProducerServices.getDashboard()).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard`
    )
  })

  it('gets dashboard consumers with the supplied pagination and filters', async () => {
    const params: GetProducerDashboardConsumersParams = {
      offset: 10,
      limit: 5,
      q: 'Comune',
      sortBy: 'NAME_ASC',
    }
    const response = {
      totalConsumers: 1,
      results: [],
      pagination: { offset: 10, limit: 5, totalCount: 1 },
    }
    respondWith(response)

    await expect(ProducerServices.getDashboardConsumers(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/consumers`,
      { params }
    )
  })

  it('uses the consumer ID in the detail path and sends only the remaining params as query params', async () => {
    const params: GetProducerDashboardConsumerParams = {
      consumerId: 'consumer-id',
      offset: 10,
      limit: 5,
      q: 'Catasto',
      sortBy: 'DAILY_CALLS_DESC',
    }
    const response = { consumer: { id: params.consumerId }, results: [] }
    respondWith(response)

    await expect(ProducerServices.getDashboardConsumer(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/consumers/${params.consumerId}`,
      { params: { offset: 10, limit: 5, q: 'Catasto', sortBy: 'DAILY_CALLS_DESC' } }
    )
  })

  it('gets dashboard saturation with its query params', async () => {
    const params: GetProducerDashboardSaturationParams = {
      offset: 0,
      limit: 5,
      sortBy: 'PERCENTAGE_DESC',
    }
    const response = { summary: { overThreshold: 0, nearThreshold: 0, total: 0 }, results: [] }
    respondWith(response)

    await expect(ProducerServices.getDashboardSaturation(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/saturation`,
      { params }
    )
  })

  it('gets dashboard archiving with pagination params', async () => {
    const response = { results: [] }
    respondWith(response)

    const params = { offset: 5, limit: 5 }

    await expect(ProducerServices.getDashboardArchiving(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/archiving`,
      { params }
    )
  })

  it('gets e-service monitoring for the requested descriptor', async () => {
    const params: GetProducerEServiceMonitoringParams = {
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id',
    }
    const response = { percentage: 75 }
    respondWith(response)

    await expect(ProducerServices.getEServiceMonitoring(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/descriptors/${params.descriptorId}/monitoring`
    )
  })

  it('gets e-service archiving by e-service ID', async () => {
    const params: GetProducerEServiceMonitoringArchivingParams = {
      eserviceId: 'eservice-id',
      limit: 10,
      offset: 0,
    }
    const response = { results: [] }
    respondWith(response)

    await expect(ProducerServices.getEServiceMonitoringArchiving(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/monitoring/archiving`,
      { params: { limit: 10, offset: 0 } }
    )
  })

  it('applies default pagination and sorting to e-service saturation requests', async () => {
    const params: GetProducerEServiceMonitoringSaturationRequest = {
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id',
    }
    const response = { results: [] }
    respondWith(response)

    await expect(ProducerServices.getEServiceMonitoringSaturation(params)).resolves.toBe(response)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/descriptors/${params.descriptorId}/monitoring/saturation`,
      { params: { offset: 0, limit: 5, sortBy: 'PERCENTAGE_DESC' } }
    )
  })

  it('forwards provided e-service saturation filters without adding an absent search term', async () => {
    const params: GetProducerEServiceMonitoringSaturationRequest = {
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id',
      offset: 10,
      limit: 2,
      sortBy: 'NAME_ASC',
    }
    respondWith({ results: [] })

    await ProducerServices.getEServiceMonitoringSaturation(params)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/descriptors/${params.descriptorId}/monitoring/saturation`,
      { params: { offset: 10, limit: 2, sortBy: 'NAME_ASC' } }
    )
  })

  it('uses e-service, descriptor, and consumer IDs in the purposes path and forwards filters only', async () => {
    const params: GetProducerEServiceMonitoringConsumerPurposesParams = {
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id',
      consumerId: 'consumer-id',
      offset: 0,
      limit: 5,
      q: 'Consultazione',
      states: ['ACTIVE', 'DRAFT'],
      includeArchived: false,
    }
    const response = {
      results: [
        {
          purposeId: 'purpose-id',
          title: 'Consultazione',
          state: 'ACTIVE',
          dailyCalls: 1,
          submittedAt: '2025-03-01T10:00:00Z',
          hasPendingQuotaChange: false,
        },
      ],
      pagination: { offset: 0, limit: 5, totalCount: 1 },
    }
    respondWith(response)

    await expect(ProducerServices.getEServiceMonitoringConsumerPurposes(params)).resolves.toBe(
      response
    )
    expect(axiosInstance.get).toHaveBeenCalledWith(
      `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/descriptors/${params.descriptorId}/monitoring/consumers/${params.consumerId}/purposes`,
      {
        params: {
          offset: 0,
          limit: 5,
          q: 'Consultazione',
          states: ['ACTIVE', 'DRAFT'],
          includeArchived: false,
        },
      }
    )
  })
  it('propagates a purposes API failure instead of returning empty data', async () => {
    const error = new Error('purposes unavailable')
    vi.mocked(axiosInstance.get).mockRejectedValueOnce(error)

    await expect(
      ProducerServices.getEServiceMonitoringConsumerPurposes({
        eserviceId: 'eservice-id',
        descriptorId: 'descriptor-id',
        consumerId: 'consumer-id',
        offset: 0,
        limit: 5,
      })
    ).rejects.toBe(error)
  })
})
