import type { GetProducerEServiceMonitoringSaturationParams } from '@/api/api.generatedTypes'

export type GetProducerEServiceMonitoringSaturationRequest = Omit<
  GetProducerEServiceMonitoringSaturationParams,
  'offset' | 'limit' | 'sortBy'
> &
  Partial<Pick<GetProducerEServiceMonitoringSaturationParams, 'offset' | 'limit' | 'sortBy'>>
