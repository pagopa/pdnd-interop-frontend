import type { GetProducerEServiceMonitoringSaturationParams } from '@/api/api.generatedTypes'
import {
  DEFAULT_ESERVICE_MONITORING_SATURATION_PARAMS,
  type GetProducerEServiceMonitoringSaturationRequest,
} from '@/types/monitoring.types'

export function withDefaultEServiceMonitoringSaturationParams(
  params: GetProducerEServiceMonitoringSaturationRequest
): GetProducerEServiceMonitoringSaturationParams {
  return {
    ...params,
    offset: params.offset ?? DEFAULT_ESERVICE_MONITORING_SATURATION_PARAMS.offset,
    limit: params.limit ?? DEFAULT_ESERVICE_MONITORING_SATURATION_PARAMS.limit,
    sortBy: params.sortBy ?? DEFAULT_ESERVICE_MONITORING_SATURATION_PARAMS.sortBy,
  }
}
