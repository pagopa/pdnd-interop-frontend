import axiosInstance from '@/config/axios'
import { BACKEND_FOR_FRONTEND_URL } from '@/config/env'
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
  const response = await axiosInstance.get<ProducerDashboard>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard`
  )

  return response.data
}

async function getDashboardConsumers(
  params: GetProducerDashboardConsumersParams
): Promise<ProducerDashboardConsumers> {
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
  const response = await axiosInstance.get<ProducerDashboardConsumer>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/consumers/${consumerId}`,
    { params }
  )

  return response.data
}

async function getDashboardSaturation(
  params: GetProducerDashboardSaturationParams
): Promise<ProducerDashboardSaturation> {
  const response = await axiosInstance.get<ProducerDashboardSaturation>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/saturation`,
    { params }
  )

  return response.data
}

async function getDashboardArchiving(
  params: GetProducerDashboardArchivingParams
): Promise<MonitoringArchiving> {
  const response = await axiosInstance.get<MonitoringArchiving>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/dashboard/archiving`,
    { params }
  )

  return response.data
}

async function getProducerEServiceMonitoringArchivingAgreements(
  params: GetProducerEServiceMonitoringArchivingAgreementsParams
): Promise<ProducerEServiceMonitoringArchivingAgreements> {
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
  const response = await axiosInstance.get<ProducerEServiceMonitoring>(
    `${BACKEND_FOR_FRONTEND_URL}/producers/eservices/${eserviceId}/descriptors/${descriptorId}/monitoring`
  )
  return response.data
}

async function getEServiceMonitoringArchiving({
  eserviceId,
  ...params
}: GetProducerEServiceMonitoringArchivingParams): Promise<MonitoringArchiving> {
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
