import axiosInstance from '@/config/axios'
import { APP_MODE, BACKEND_FOR_FRONTEND_URL, MOCK_PRODUCER_DASHBOARD } from '@/config/env'
import type {
  GetProducerDashboardArchivingParams,
  GetProducerDashboardConsumerParams,
  GetProducerDashboardConsumersParams,
  GetProducerDashboardSaturationParams,
  GetProducerEServiceMonitoringParams,
  GetProducerEServiceMonitoringArchivingParams,
  GetProducerEServiceMonitoringConsumerPurposesParams,
  MonitoringArchiving,
  ProducerDashboard,
  ProducerDashboardConsumer,
  ProducerDashboardConsumers,
  ProducerDashboardSaturation,
  ProducerEServiceMonitoring,
  ProducerEServiceMonitoringSaturation,
  ProducerEServiceMonitoringConsumerPurposes,
  ProducerEServiceMonitoringArchivingAgreements,
  GetProducerEServiceMonitoringArchivingAgreementsParams,
} from '../api.generatedTypes'
import type { MonitoringConsumerPurposes } from './producer.types'
import type { GetProducerEServiceMonitoringSaturationRequest } from '@/types/monitoring.types'
import { withDefaultEServiceMonitoringSaturationParams } from '@/utils/monitoring.utils'

async function getDashboard(): Promise<ProducerDashboard> {
  // Dev-only offline mock. `import.meta.env.DEV` is statically false in production builds,
  // so this branch and the fixture chunk are tree-shaken. No catch-fallback, no latency.
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { mockProducerDashboard } = await import('../../../__mocks__/data/producer.mocks')
    return structuredClone(mockProducerDashboard)
  }


  const response = await axiosInstance.get<ProducerDashboard>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard`
  )

  return response.data
}

async function getDashboardConsumers(
  params: GetProducerDashboardConsumersParams
): Promise<ProducerDashboardConsumers> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { getMockProducerDashboardConsumers } =
      await import('../../../__mocks__/data/producer.mocks')
    return getMockProducerDashboardConsumers(params)
  }


  const response = await axiosInstance.get<ProducerDashboardConsumers>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/consumers`,
    { params }
  )

  return response.data
}

async function getDashboardConsumer({
  consumerId,
  ...params
}: GetProducerDashboardConsumerParams): Promise<ProducerDashboardConsumer> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { getMockProducerDashboardConsumer } =
      await import('../../../__mocks__/data/producer.mocks')
    return getMockProducerDashboardConsumer({ consumerId, ...params })
  }


  const response = await axiosInstance.get<ProducerDashboardConsumer>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/consumers/${consumerId}`,
    { params }
  )

  return response.data
}

async function getDashboardSaturation(
  params: GetProducerDashboardSaturationParams
): Promise<ProducerDashboardSaturation> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { getMockProducerDashboardSaturation } =
      await import('../../../__mocks__/data/producer.mocks')
    return getMockProducerDashboardSaturation(params)
  }


  const response = await axiosInstance.get<ProducerDashboardSaturation>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/saturation`,
    { params }
  )

  return response.data
}

async function getDashboardArchiving(
  params: GetProducerDashboardArchivingParams
): Promise<MonitoringArchiving> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { mockProducerDashboardArchiving } =
      await import('../../../__mocks__/data/producer.mocks')
    const fixture = structuredClone(mockProducerDashboardArchiving)
    return {
      results: fixture.results.slice(params.offset, params.offset + params.limit),
      pagination: { offset: params.offset, limit: params.limit, totalCount: fixture.results.length },
    }
  }

  const response = await axiosInstance.get<MonitoringArchiving>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/archiving`,
    { params }
  )

  return response.data
}

async function getProducerEServiceMonitoringArchivingAgreements(
  params: GetProducerEServiceMonitoringArchivingAgreementsParams
): Promise<ProducerEServiceMonitoringArchivingAgreements> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { loadMockProducerEServiceMonitoringArchivingAgreements } =
      await import('../../../__mocks__/data/producer-monitoring.mocks')
    return loadMockProducerEServiceMonitoringArchivingAgreements(params)
  }


  const response = await axiosInstance.get<ProducerEServiceMonitoringArchivingAgreements>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${params.eserviceId}/descriptors/${params.descriptorId}/monitoring/archivingAgreements`,
    { params }
  )
  return response.data
}

async function getEServiceMonitoring({
  eserviceId,
  descriptorId,
}: GetProducerEServiceMonitoringParams): Promise<ProducerEServiceMonitoring> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { getMockProducerEServiceMonitoring, getMockMonitoringDescriptor } =
      await import('../../../__mocks__/data/producer-monitoring.mocks')
    const params = { eserviceId, descriptorId }
    return getMockProducerEServiceMonitoring(params, await getMockMonitoringDescriptor(params))
  }


  const response = await axiosInstance.get<ProducerEServiceMonitoring>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${eserviceId}/descriptors/${descriptorId}/monitoring`
  )
  return response.data
}

async function getEServiceMonitoringArchiving({
  eserviceId,
  ...params
}: GetProducerEServiceMonitoringArchivingParams): Promise<MonitoringArchiving> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { loadMockProducerEServiceMonitoringArchiving } =
      await import('../../../__mocks__/data/producer-monitoring.mocks')
    return loadMockProducerEServiceMonitoringArchiving({ eserviceId, ...params })
  }

  const response = await axiosInstance.get<MonitoringArchiving>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${eserviceId}/monitoring/archiving`,
    { params }
  )
  return response.data
}

async function getEServiceMonitoringSaturation({
  eserviceId,
  descriptorId,
  ...params
}: GetProducerEServiceMonitoringSaturationRequest): Promise<ProducerEServiceMonitoringSaturation> {
  const resolvedParams = withDefaultEServiceMonitoringSaturationParams({
    eserviceId,
    descriptorId,
    ...params,
  })
  const { offset, limit, sortBy, q } = resolvedParams
  const requestParams = { offset, limit, sortBy, ...(q !== undefined ? { q } : {}) }

  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { getMockProducerEServiceMonitoringSaturation, getMockMonitoringDescriptor } =
      await import('../../../__mocks__/data/producer-monitoring.mocks')
    return getMockProducerEServiceMonitoringSaturation(
      resolvedParams,
      await getMockMonitoringDescriptor({ eserviceId, descriptorId })
    )
  }

  const response = await axiosInstance.get<ProducerEServiceMonitoringSaturation>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${eserviceId}/descriptors/${descriptorId}/monitoring/saturation`,
    { params: requestParams }
  )
  return response.data
}

async function getEServiceMonitoringConsumerPurposes({
  eserviceId,
  descriptorId,
  consumerId,
  ...params
}: GetProducerEServiceMonitoringConsumerPurposesParams): Promise<MonitoringConsumerPurposes> {
  if (import.meta.env.DEV && APP_MODE === 'development' && MOCK_PRODUCER_DASHBOARD) {
    const { loadMockProducerEServiceMonitoringConsumerPurposes } =
      await import('../../../__mocks__/data/producer-monitoring.mocks')
    return loadMockProducerEServiceMonitoringConsumerPurposes({
      eserviceId,
      descriptorId,
      consumerId,
      ...params,
    })
  }


  const response = await axiosInstance.get<MonitoringConsumerPurposes>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${eserviceId}/descriptors/${descriptorId}/monitoring/consumers/${consumerId}/purposes`,
    { params }
  )
  return response.data
}

export const ProducerServices = {
  getDashboard,
  getDashboardConsumers,
  getDashboardConsumer,
  getDashboardSaturation,
  getDashboardArchiving,
  getEServiceMonitoring,
  getEServiceMonitoringArchiving,
  getEServiceMonitoringSaturation,
  getEServiceMonitoringConsumerPurposes,
  getProducerEServiceMonitoringArchivingAgreements,
}
