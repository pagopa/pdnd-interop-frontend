import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  GetProducerDashboardConsumerParams,
  GetProducerDashboardConsumersParams,
  GetProducerDashboardArchivingParams,
  GetProducerDashboardSaturationParams,
  GetProducerEServiceMonitoringConsumerPurposesParams,
  GetProducerEServiceMonitoringParams,
  GetProducerEServiceMonitoringArchivingParams,
} from '@/api/api.generatedTypes'
import { ProducerQueries } from '../producer.queries'
import { ProducerServices } from '../producer.services'
import type { GetProducerEServiceMonitoringSaturationRequest } from '@/types/monitoring.types'

vi.mock('../producer.services', () => ({
  ProducerServices: {
    getDashboard: vi.fn(),
    getDashboardConsumers: vi.fn(),
    getDashboardConsumer: vi.fn(),
    getDashboardSaturation: vi.fn(),
    getDashboardArchiving: vi.fn(),
    getEServiceMonitoring: vi.fn(),
    getEServiceMonitoringArchiving: vi.fn(),
    getEServiceMonitoringSaturation: vi.fn(),
    getEServiceMonitoringConsumerPurposes: vi.fn(),
  },
}))

const consumersParams: GetProducerDashboardConsumersParams = { offset: 0, limit: 10, q: 'Comune' }
const consumerParams: GetProducerDashboardConsumerParams = {
  consumerId: 'consumer-id',
  offset: 0,
  limit: 10,
}
const dashboardArchivingParams: GetProducerDashboardArchivingParams = { offset: 0, limit: 5 }
const dashboardSaturationParams: GetProducerDashboardSaturationParams = {
  offset: 0,
  limit: 5,
  sortBy: 'PERCENTAGE_DESC',
}
const monitoringParams: GetProducerEServiceMonitoringParams = {
  eserviceId: 'eservice-id',
  descriptorId: 'descriptor-id',
}
const monitoringArchivingParams: GetProducerEServiceMonitoringArchivingParams = {
  eserviceId: 'eservice-id',
  limit: 10,
  offset: 0,
}
const monitoringSaturationParams: GetProducerEServiceMonitoringSaturationRequest = {
  ...monitoringParams,
  offset: 2,
  q: 'Comune',
}
const purposesParams: GetProducerEServiceMonitoringConsumerPurposesParams = {
  ...monitoringParams,
  consumerId: 'consumer-id',
  offset: 0,
  limit: 5,
  states: ['ACTIVE'],
}

async function executeQuery(queryFn: unknown) {
  return (queryFn as () => Promise<unknown>)()
}

describe('ProducerQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('builds keys from the query name and its parameters', () => {
    expect(ProducerQueries.getDashboard().queryKey).toEqual(['ProducerGetDashboard'])
    expect(ProducerQueries.getDashboardConsumers(consumersParams).queryKey).toEqual([
      'ProducerGetDashboardConsumers',
      consumersParams,
    ])
    expect(ProducerQueries.getDashboardConsumer(consumerParams).queryKey).toEqual([
      'ProducerGetDashboardConsumer',
      consumerParams,
    ])
    expect(ProducerQueries.getDashboardSaturation(dashboardSaturationParams).queryKey).toEqual([
      'ProducerGetDashboardSaturation',
      dashboardSaturationParams,
    ])
    expect(ProducerQueries.getDashboardArchiving(dashboardArchivingParams).queryKey).toEqual([
      'ProducerGetDashboardArchiving',
      dashboardArchivingParams,
    ])
    expect(ProducerQueries.getEServiceMonitoring(monitoringParams).queryKey).toEqual([
      'ProducerGetEServiceMonitoring',
      monitoringParams,
    ])
    expect(
      ProducerQueries.getEServiceMonitoringArchiving(monitoringArchivingParams).queryKey
    ).toEqual(['ProducerGetEServiceMonitoringArchiving', monitoringArchivingParams])
    expect(
      ProducerQueries.getEServiceMonitoringSaturation(monitoringSaturationParams).queryKey
    ).toEqual([
      'ProducerGetEServiceMonitoringSaturation',
      { ...monitoringSaturationParams, limit: 5, sortBy: 'PERCENTAGE_DESC' },
    ])
    expect(ProducerQueries.getEServiceMonitoringConsumerPurposes(purposesParams).queryKey).toEqual([
      'ProducerGetEServiceMonitoringConsumerPurposes',
      purposesParams,
    ])
  })

  it('uses the documented polling policy only for the aggregate dashboard query', () => {
    expect(ProducerQueries.getDashboard().refetchInterval).toBe(60_000)
    const nonPollingQueries = [
      ProducerQueries.getDashboardConsumers(consumersParams),
      ProducerQueries.getDashboardConsumer(consumerParams),
      ProducerQueries.getDashboardSaturation(dashboardSaturationParams),
      ProducerQueries.getDashboardArchiving(dashboardArchivingParams),
      ProducerQueries.getEServiceMonitoring(monitoringParams),
      ProducerQueries.getEServiceMonitoringArchiving(monitoringArchivingParams),
      ProducerQueries.getEServiceMonitoringSaturation(monitoringSaturationParams),
      ProducerQueries.getEServiceMonitoringConsumerPurposes(purposesParams),
    ]
    expect(nonPollingQueries.every((options) => !('refetchInterval' in options))).toBe(true)
    expect(ProducerServices.getDashboard).not.toHaveBeenCalled()
  })

  it('executes each query function through its matching service with the expected parameters', async () => {
    const response = { results: [], marker: 'response' }
    vi.mocked(ProducerServices.getDashboard).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getDashboardConsumers).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getDashboardConsumer).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getDashboardSaturation).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getDashboardArchiving).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getEServiceMonitoring).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getEServiceMonitoringArchiving).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getEServiceMonitoringSaturation).mockResolvedValue(response as never)
    vi.mocked(ProducerServices.getEServiceMonitoringConsumerPurposes).mockResolvedValue(
      response as never
    )

    expect(await executeQuery(ProducerQueries.getDashboard().queryFn)).toBe(response)
    expect(ProducerServices.getDashboard).toHaveBeenCalledWith()

    expect(await executeQuery(ProducerQueries.getDashboardConsumers(consumersParams).queryFn)).toBe(
      response
    )
    expect(ProducerServices.getDashboardConsumers).toHaveBeenCalledWith(consumersParams)

    expect(await executeQuery(ProducerQueries.getDashboardConsumer(consumerParams).queryFn)).toBe(
      response
    )
    expect(ProducerServices.getDashboardConsumer).toHaveBeenCalledWith(consumerParams)

    expect(
      await executeQuery(ProducerQueries.getDashboardSaturation(dashboardSaturationParams).queryFn)
    ).toBe(response)
    expect(ProducerServices.getDashboardSaturation).toHaveBeenCalledWith(dashboardSaturationParams)

    expect(
      await executeQuery(ProducerQueries.getDashboardArchiving(dashboardArchivingParams).queryFn)
    ).toBe(response)
    expect(ProducerServices.getDashboardArchiving).toHaveBeenCalledWith(dashboardArchivingParams)

    expect(
      await executeQuery(ProducerQueries.getEServiceMonitoring(monitoringParams).queryFn)
    ).toBe(response)
    expect(ProducerServices.getEServiceMonitoring).toHaveBeenCalledWith(monitoringParams)

    expect(
      await executeQuery(
        ProducerQueries.getEServiceMonitoringArchiving(monitoringArchivingParams).queryFn
      )
    ).toBe(response)
    expect(ProducerServices.getEServiceMonitoringArchiving).toHaveBeenCalledWith(
      monitoringArchivingParams
    )

    const resolvedSaturationParams = {
      ...monitoringSaturationParams,
      limit: 5,
      sortBy: 'PERCENTAGE_DESC',
    }
    expect(
      await executeQuery(
        ProducerQueries.getEServiceMonitoringSaturation(monitoringSaturationParams).queryFn
      )
    ).toBe(response)
    expect(ProducerServices.getEServiceMonitoringSaturation).toHaveBeenCalledWith(
      resolvedSaturationParams
    )

    expect(
      await executeQuery(
        ProducerQueries.getEServiceMonitoringConsumerPurposes(purposesParams).queryFn
      )
    ).toBe(response)
    expect(ProducerServices.getEServiceMonitoringConsumerPurposes).toHaveBeenCalledWith(
      purposesParams
    )
  })
})
