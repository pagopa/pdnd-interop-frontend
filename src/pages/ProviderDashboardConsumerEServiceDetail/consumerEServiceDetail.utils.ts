import { parseAsArrayOf, parseAsString } from 'nuqs'
import type { MUIColor } from '@/types/common.types'
import type { DateNameSortBy, PurposeVersionState } from '@/api/api.generatedTypes'
import type { RouteKey } from '@/router'

const idListParser = parseAsArrayOf(parseAsString)

/** Entry point the page was opened from; it is encoded in the route itself so it survives refresh/sharing. */
export type ConsumerEServiceDetailOrigin = 'dashboard' | 'monitoring'

export const ROUTE_KEY_BY_ORIGIN = {
  dashboard: 'PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL',
  monitoring: 'PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL',
} as const satisfies Record<ConsumerEServiceDetailOrigin, RouteKey>

export const PURPOSES_SORT_OPTIONS: DateNameSortBy[] = [
  'DATE_DESC',
  'DATE_ASC',
  'NAME_ASC',
  'NAME_DESC',
]
export const PURPOSES_DEFAULT_SORT: DateNameSortBy = 'DATE_DESC'

/** Archived purposes are included through a separate toggle, not a state option. */
export const PURPOSE_STATE_FILTER_OPTIONS = [
  'ACTIVE',
  'SUSPENDED',
  'WAITING_FOR_APPROVAL',
  'REJECTED',
] as const satisfies readonly PurposeVersionState[]

/** Keep the same thresholds as the monitoring SaturationDonut. */
export function getPercentageChipColor(percentage: number): MUIColor {
  if (percentage >= 90) return 'error'
  if (percentage >= 70) return 'warning'
  return 'success'
}

/**
 * Builds the search params understood by the provider purposes list: its `useFilters` hook
 * (`@/hooks/useFilters`) parses multiple autocomplete fields with nuqs
 * `parseAsArrayOf(parseAsString)`, so only ids/state values are serialized (no labels).
 */
export function buildWaitingPurposesListSearch({
  eserviceId,
  consumerId,
}: {
  eserviceId: string
  consumerId: string
}): string {
  return new URLSearchParams({
    eservicesIds: idListParser.serialize([eserviceId]),
    consumersIds: idListParser.serialize([consumerId]),
    states: idListParser.serialize(['WAITING_FOR_APPROVAL']),
  }).toString()
}
