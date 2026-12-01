import type {
  ProducerEServiceMonitoringConsumerPurposes,
  ProducerEServiceMonitoringConsumerPurposesItem,
} from '../api.generatedTypes'

// Temporary endpoint-specific extension until the field is included in the OpenAPI contract.
export type MonitoringConsumerPurposeItem = ProducerEServiceMonitoringConsumerPurposesItem & {
  hasPendingQuotaChange?: boolean
}

export type MonitoringConsumerPurposes = Omit<
  ProducerEServiceMonitoringConsumerPurposes,
  'results'
> & {
  results: MonitoringConsumerPurposeItem[]
}
