import type {
  GetProducerEServiceMonitoringArchivingParams,
  GetProducerEServiceMonitoringArchivingAgreementsParams,
  GetProducerEServiceMonitoringConsumerPurposesParams,
  GetProducerEServiceMonitoringParams,
  DateNameSortBy,
  MonitoringArchiving,
  ProducerEServiceMonitoring,
  ProducerEServiceMonitoringArchivingAgreements,
  ProducerEServiceMonitoringSaturation,
  ProducerEServiceDescriptor,
  PurposeVersionState,
} from '@/api/api.generatedTypes'
import type {
  MonitoringConsumerPurposeItem,
  MonitoringConsumerPurposes,
} from '@/api/producer/producer.types'

import { NotFoundError } from '@/utils/errors.utils'
import {
  mockProducerDashboardConsumerEServices,
  mockProducerDashboardConsumers,
} from './producer.mocks'
import type { GetProducerEServiceMonitoringSaturationRequest } from '@/types/monitoring.types'
import { withDefaultEServiceMonitoringSaturationParams } from '@/utils/monitoring.utils'

// The first consumer-detail link is a real fixture pair, not a wildcard for arbitrary IDs.
const selected =
  mockProducerDashboardConsumerEServices[mockProducerDashboardConsumers[0].consumer.id][0]
const eservice = selected.eservice
const descriptorId = selected.descriptorId
const otherDescriptorId = '20000000-0000-4000-8000-000000000001'
const oldestDescriptorId = '20000000-0000-4000-8000-000000000099'
// These are the consumer fixtures used by the dashboard and monitoring detail entry points.
// The remaining consumers intentionally have no pending quota-change indicator.
const consumersWithPendingQuotaChange = new Set([
  mockProducerDashboardConsumers[0].consumer.id,
  mockProducerDashboardConsumers[1].consumer.id,
])

const monitoring: ProducerEServiceMonitoring = {
  approvedDailyCalls: 38500,
  dailyCallsTotal: 50000,
  percentage: 77,
  waitingForApprovalNewPurposes: 4,
  waitingForApprovalQuotaChanges: 3,
  consumersByVersion: {
    total: 40,
    versions: [
      { descriptorId, version: selected.version, consumersCount: 25 },
      { descriptorId: otherDescriptorId, version: '2', consumersCount: 10 },
      { descriptorId: oldestDescriptorId, version: '0', consumersCount: 5 },
    ],
    medianUpgradeDays: 12,
  },
  consumersByKind: { total: 40, pa: 35, gspScp: 3, private: 2 },
  pendingAgreements: 1,
}

const archiving: MonitoringArchiving = {
  results: [
    {
      eservice,
      descriptorId: oldestDescriptorId,
      version: '0',
      consumersCount: 5,
      archivableOn: '2026-12-01T09:00:00Z',
    },
    {
      eservice,
      descriptorId,
      version: selected.version,
      consumersCount: 25,
      archivableOn: '2027-01-15T09:00:00Z',
    },
  ],
  pagination: { offset: 0, limit: 10, totalCount: 2 },
}

function archivingEserviceResults(
  results: MonitoringArchiving['results'],
  { offset, limit }: Pick<GetProducerEServiceMonitoringArchivingParams, 'offset' | 'limit'>
): MonitoringArchiving {
  return {
    results: structuredClone(results.slice(offset, offset + limit)),
    pagination: { offset, limit, totalCount: results.length },
  }
}

const saturation: ProducerEServiceMonitoringSaturation = {
  eservice,
  version: selected.version,
  otherVersions: [
    { descriptorId: otherDescriptorId, version: '2' },
    { descriptorId: oldestDescriptorId, version: '0' },
  ],
  dailyCallsPerConsumer: 10000,
  dailyCallsTotal: 50000,
  customizedQuotaConsumers: 0,
  activeConsumers: 25,
  results: Array.from({ length: 25 }, (_, index) => {
    const approvedDailyCalls = [0, 12000, 9000, 8000, 5500, 4000][index] ?? 0
    return {
      consumer: mockProducerDashboardConsumers[index]?.consumer ?? {
        id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
        name: `Ente territoriale ${index + 1}`,
        kind: 'PA',
      },
      activePurposesCount: index === 0 ? selected.activePurposesCount : index <= 5 ? index : 0,
      approvedDailyCalls,
      dailyCallsPerConsumer: 10000,
      percentage: approvedDailyCalls / 100,
      waitingForApprovalDailyCalls: index >= 1 && index <= 3 ? 1000 : 0,
    }
  }),
  pagination: { offset: 0, limit: 5, totalCount: 25 },
}

// Archived version fixture: lets the archiving-table chevron open a populated monitoring tab.
// E-service-wide counters (versions, kinds, pending agreements) intentionally stay identical.
const oldestApprovedDailyCalls = [2000, 1500, 1200, 800, 500]
const oldestMonitoring: ProducerEServiceMonitoring = {
  ...structuredClone(monitoring),
  approvedDailyCalls: 6000,
  percentage: 12,
  waitingForApprovalNewPurposes: 0,
  waitingForApprovalQuotaChanges: 0,
}

const oldestSaturation: ProducerEServiceMonitoringSaturation = {
  ...structuredClone(saturation),
  version: '0',
  otherVersions: [
    { descriptorId, version: selected.version },
    { descriptorId: otherDescriptorId, version: '2' },
  ],
  activeConsumers: oldestApprovedDailyCalls.length,
  results: oldestApprovedDailyCalls.map((approvedDailyCalls, index) => ({
    consumer: structuredClone(mockProducerDashboardConsumers[index + 5].consumer),
    activePurposesCount: 1,
    approvedDailyCalls,
    dailyCallsPerConsumer: 10000,
    percentage: approvedDailyCalls / 100,
    waitingForApprovalDailyCalls: 0,
  })),
  pagination: { offset: 0, limit: 5, totalCount: oldestApprovedDailyCalls.length },
}

const fixtures: Record<
  string,
  { monitoring: ProducerEServiceMonitoring; saturation: ProducerEServiceMonitoringSaturation }
> = {
  [descriptorId]: { monitoring, saturation },
  [oldestDescriptorId]: { monitoring: oldestMonitoring, saturation: oldestSaturation },
}

// Keep the offline dashboard fixture, but also support a real classic-page resource.
// Only monitoring is simulated: identity/version metadata and access errors come from the shell API.
export async function getMockMonitoringDescriptor(params: GetProducerEServiceMonitoringParams) {
  if (params.eserviceId === eservice.id) return undefined
  const { EServiceServices } = await import('@/api/eservice/eservice.services')
  return EServiceServices.getDescriptorProvider(params.eserviceId, params.descriptorId)
}

function getKnownDescriptorFixture(
  params: GetProducerEServiceMonitoringParams,
  descriptor?: ProducerEServiceDescriptor
) {
  if (descriptor) {
    if (descriptor.id !== params.descriptorId || descriptor.eservice.id !== params.eserviceId) {
      throw new NotFoundError({
        type: 'about:blank',
        status: 404,
        title: 'Not Found',
        detail: `Descriptor ${params.descriptorId} not found for eService ${params.eserviceId}`,
      })
    }
    const realEService = { id: descriptor.eservice.id, name: descriptor.eservice.name }
    const versions = descriptor.eservice.descriptors.map(({ id, version }) => ({
      descriptorId: id,
      version,
      consumersCount: 25,
    }))
    const total = versions.length * 25
    return {
      monitoring: {
        ...structuredClone(monitoring),
        consumersByVersion: {
          total,
          versions,
        },
        consumersByKind: {
          total,
          pa: versions.length * 20,
          gspScp: versions.length * 3,
          private: versions.length * 2,
        },
      },
      saturation: {
        ...structuredClone(saturation),
        eservice: realEService,
        version: descriptor.version,
        otherVersions: descriptor.eservice.descriptors
          .filter(({ id }) => id !== descriptor.id)
          .map(({ id, version }) => ({ descriptorId: id, version })),
      },
    }
  }
  const fixture = params.eserviceId === eservice.id ? fixtures[params.descriptorId] : undefined
  if (!fixture) {
    throw new NotFoundError()
  }
  return fixture
}

export function getMockProducerEServiceMonitoring(
  params: GetProducerEServiceMonitoringParams,
  descriptor?: ProducerEServiceDescriptor
): ProducerEServiceMonitoring {
  return structuredClone(getKnownDescriptorFixture(params, descriptor).monitoring)
}

export async function loadMockProducerEServiceMonitoringArchiving(
  params: GetProducerEServiceMonitoringArchivingParams
): Promise<MonitoringArchiving> {
  if (params.eserviceId === eservice.id) return getMockProducerEServiceMonitoringArchiving(params)
  const { EServiceServices } = await import('@/api/eservice/eservice.services')
  const resource = await EServiceServices.getSingle(params.eserviceId)
  if (!resource.latestActiveDescriptorId) return archivingEserviceResults([], params)
  const descriptor = await EServiceServices.getDescriptorProvider(
    params.eserviceId,
    resource.latestActiveDescriptorId
  )
  // Simulated schedules must never link to synthetic descriptors on a real e-service.
  const results = descriptor.eservice.descriptors.map((version, index) => ({
    eservice: { id: resource.id, name: resource.name },
    descriptorId: version.id,
    version: version.version,
    consumersCount: 25,
    archivableOn:
      version.archivableOn ?? archiving.results[index % archiving.results.length].archivableOn,
  }))
  return archivingEserviceResults(results, params)
}

export function getMockProducerEServiceMonitoringArchiving({
  eserviceId,
  offset,
  limit,
}: GetProducerEServiceMonitoringArchivingParams): MonitoringArchiving {
  return archivingEserviceResults(eserviceId === eservice.id ? archiving.results : [], {
    offset,
    limit,
  })
}

export async function loadMockProducerEServiceMonitoringArchivingAgreements({
  eserviceId,
  descriptorId: requestedDescriptorId,
  offset,
  limit,
  q,
  sortBy = 'DATE_DESC',
}: GetProducerEServiceMonitoringArchivingAgreementsParams): Promise<ProducerEServiceMonitoringArchivingAgreements> {
  const { results: versions } = await loadMockProducerEServiceMonitoringArchiving({
    eserviceId,
    offset: 0,
    limit: Number.MAX_SAFE_INTEGER,
  })
  const version = versions.find((item) => item.descriptorId === requestedDescriptorId)
  if (!version || version.version === undefined) {
    throw new NotFoundError({
      type: 'about:blank',
      status: 404,
      title: 'Not Found',
      detail: 'Mock monitoring archiving resource not found',
    })
  }

  const fixture = eserviceId === eservice.id ? fixtures[requestedDescriptorId] : undefined
  if (eserviceId === eservice.id && !fixture) {
    throw new NotFoundError({
      type: 'about:blank',
      status: 404,
      title: 'Not Found',
      detail: 'Mock monitoring resource not found',
    })
  }
  const consumers = fixture?.saturation.results ?? saturation.results
  const query = q?.toLocaleLowerCase('it') ?? ''
  const results = consumers
    .map(({ consumer }, index) => ({
      agreement: {
        id: `${(index + 1).toString(16).padStart(8, '0')}${requestedDescriptorId.slice(8)}`,
        state: 'ACTIVE' as const,
      },
      consumer,
      submittedAt: new Date(Date.UTC(2026, 9, 1 + index)).toISOString(),
    }))
    .filter(({ consumer }) => consumer.name.toLocaleLowerCase('it').includes(query))

  results.sort((a, b) => {
    const nameComparison = a.consumer.name.localeCompare(b.consumer.name, 'it')
    let comparison: number
    switch (sortBy) {
      case 'DATE_ASC':
        comparison = a.submittedAt.localeCompare(b.submittedAt)
        break
      case 'NAME_ASC':
        comparison = nameComparison
        break
      case 'NAME_DESC':
        comparison = -nameComparison
        break
      default:
        comparison = b.submittedAt.localeCompare(a.submittedAt)
    }
    return comparison || nameComparison || a.agreement.id.localeCompare(b.agreement.id)
  })

  return structuredClone({
    eservice: version.eservice,
    version: version.version,
    archivableOn: version.archivableOn,
    otherVersions: versions.flatMap((item) =>
      item.descriptorId && item.version !== undefined && item.descriptorId !== requestedDescriptorId
        ? [{ descriptorId: item.descriptorId, version: item.version }]
        : []
    ),
    results: results.slice(offset, offset + limit),
    pagination: { offset, limit, totalCount: results.length },
  })
}

export function getMockProducerEServiceMonitoringSaturation(
  params: GetProducerEServiceMonitoringSaturationRequest,
  descriptor?: ProducerEServiceDescriptor
): ProducerEServiceMonitoringSaturation {
  const {
    eserviceId,
    descriptorId: requestedDescriptorId,
    offset,
    limit,
    q,
    sortBy = 'PERCENTAGE_DESC',
  } = withDefaultEServiceMonitoringSaturationParams(params)
  const { saturation: fixture } = getKnownDescriptorFixture(
    {
      eserviceId,
      descriptorId: requestedDescriptorId,
    },
    descriptor
  )
  const query = q?.toLowerCase() ?? ''
  const filtered = fixture.results.filter(({ consumer }) =>
    consumer.name.toLowerCase().includes(query)
  )
  filtered.sort((a, b) => {
    const nameComparison = a.consumer.name.localeCompare(b.consumer.name, 'it')
    let comparison: number
    switch (sortBy) {
      case 'PERCENTAGE_ASC':
        comparison = a.percentage - b.percentage
        break
      case 'NAME_ASC':
        comparison = nameComparison
        break
      case 'NAME_DESC':
        comparison = -nameComparison
        break
      default:
        comparison = b.percentage - a.percentage
    }
    return comparison || nameComparison || a.consumer.id.localeCompare(b.consumer.id)
  })
  return structuredClone({
    ...fixture,
    results: filtered.slice(offset, offset + limit),
    pagination: { offset, limit, totalCount: filtered.length },
  })
}

function buildMockConsumerPurposes(
  consumerName: string,
  activePurposesCount: number,
  waitingForApprovalDailyCalls = 0,
  hasPendingQuotaChange = false
): MonitoringConsumerPurposeItem[] {
  const purposes: MonitoringConsumerPurposeItem[] = Array.from(
    { length: activePurposesCount },
    (_, index) => ({
      purposeId: `40000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      title: `Consultazione ${consumerName} ${index + 1}`,
      dailyCalls: 1000 * (index + 1),
      state: 'ACTIVE',
      purposeVersionCreatedAt: new Date(Date.UTC(2026, 10, 15 - index)).toISOString(),
      hasPendingQuotaChange: hasPendingQuotaChange && index === 0,
    })
  )

  const additionalStates: PurposeVersionState[] = ['DRAFT', 'SUSPENDED', 'ARCHIVED']
  purposes.push(
    ...additionalStates.map((state, index) => ({
      purposeId: `40000000-0000-4000-8000-${String(activePurposesCount + index + 1).padStart(12, '0')}`,
      title: `${state === 'DRAFT' ? 'Bozza' : state === 'SUSPENDED' ? 'Sospesa' : 'Archiviata'} ${consumerName}`,
      dailyCalls: 0,
      state,
      purposeVersionCreatedAt: new Date(Date.UTC(2026, 10, 12 - index)).toISOString(),
      hasPendingQuotaChange: false,
    }))
  )

  // Mirrors the saturation fixture: a waiting purpose exists only when that consumer has waiting calls.
  if (waitingForApprovalDailyCalls > 0) {
    purposes.push({
      purposeId: `40000000-0000-4000-8000-${String(activePurposesCount + additionalStates.length + 1).padStart(12, '0')}`,
      title: `Nuova finalità ${consumerName}`,
      dailyCalls: waitingForApprovalDailyCalls,
      state: 'WAITING_FOR_APPROVAL',
      purposeVersionCreatedAt: new Date(Date.UTC(2026, 10, 16)).toISOString(),
      hasPendingQuotaChange: false,
    })
  }

  return purposes
}

// Consumer-dashboard rows use their own descriptor IDs. Resolve only exact fixture pairs:
// they are not real shell resources, and unrelated IDs must not acquire a fake relationship.
function getDashboardConsumerSaturation(params: GetProducerEServiceMonitoringParams) {
  for (const [consumerId, rows] of Object.entries(mockProducerDashboardConsumerEServices)) {
    const row = rows.find(
      (item) => item.eservice.id === params.eserviceId && item.descriptorId === params.descriptorId
    )
    if (!row) continue
    const consumer = mockProducerDashboardConsumers.find(
      (item) => item.consumer.id === consumerId
    )?.consumer
    if (!consumer) return undefined

    const dailyCallsPerConsumer = 10000
    return {
      eservice: row.eservice,
      version: row.version,
      otherVersions: [],
      dailyCallsPerConsumer,
      results: [
        {
          consumer,
          activePurposesCount: row.activePurposesCount,
          approvedDailyCalls: row.approvedDailyCalls,
          dailyCallsPerConsumer,
          percentage: (row.approvedDailyCalls / dailyCallsPerConsumer) * 100,
          waitingForApprovalDailyCalls: 0,
        },
      ],
    }
  }
  return undefined
}

export function getMockProducerEServiceMonitoringConsumerPurposes(
  {
    eserviceId,
    descriptorId: requestedDescriptorId,
    consumerId,
    offset,
    limit,
    q,
    sortBy = 'DATE_DESC',
    states,
    includeArchived = false,
  }: GetProducerEServiceMonitoringConsumerPurposesParams,
  descriptor?: ProducerEServiceDescriptor
): MonitoringConsumerPurposes {
  const identity = { eserviceId, descriptorId: requestedDescriptorId }
  // Preserve the shared monitoring fixtures (including their other consumers and versions).
  const dashboardSaturation =
    !descriptor && !(eserviceId === eservice.id && fixtures[requestedDescriptorId])
      ? getDashboardConsumerSaturation(identity)
      : undefined
  const saturation =
    dashboardSaturation ?? getKnownDescriptorFixture(identity, descriptor).saturation
  const consumerPurposeRow = saturation.results.find(({ consumer }) => consumer.id === consumerId)
  const consumer = consumerPurposeRow?.consumer
  const purposes = consumerPurposeRow
    ? buildMockConsumerPurposes(
        consumerPurposeRow.consumer.name,
        consumerPurposeRow.activePurposesCount,
        consumerPurposeRow.waitingForApprovalDailyCalls,
        consumersWithPendingQuotaChange.has(consumerPurposeRow.consumer.id)
      )
    : []
  const waitingForApprovalPurposes = purposes.filter(
    ({ state }) => state === 'WAITING_FOR_APPROVAL'
  ).length
  const query = q?.toLocaleLowerCase('it') ?? ''
  const filtered = purposes.filter(
    (purpose) =>
      purpose.title.toLocaleLowerCase('it').includes(query) &&
      (includeArchived || purpose.state !== 'ARCHIVED') &&
      (!states?.length || states.includes(purpose.state))
  )

  filtered.sort((a, b) => {
    const nameComparison = a.title.localeCompare(b.title, 'it')
    let comparison: number
    switch (sortBy as DateNameSortBy) {
      case 'DATE_ASC':
        comparison = (a.purposeVersionCreatedAt ?? '').localeCompare(
          b.purposeVersionCreatedAt ?? ''
        )
        break
      case 'NAME_ASC':
        comparison = nameComparison
        break
      case 'NAME_DESC':
        comparison = -nameComparison
        break
      default:
        comparison = (b.purposeVersionCreatedAt ?? '').localeCompare(
          a.purposeVersionCreatedAt ?? ''
        )
    }
    return comparison || nameComparison || a.purposeId.localeCompare(b.purposeId)
  })

  return structuredClone({
    eservice: saturation.eservice,
    version: saturation.version,
    ...(consumer ? { consumer } : {}),
    dailyCallsPerConsumer:
      consumerPurposeRow?.dailyCallsPerConsumer ?? saturation.dailyCallsPerConsumer,
    approvedDailyCalls: consumerPurposeRow?.approvedDailyCalls ?? 0,
    percentage: consumerPurposeRow?.percentage ?? 0,
    waitingForApprovalPurposes,
    results: filtered.slice(offset, offset + limit),
    pagination: { offset, limit, totalCount: filtered.length },
  })
}

export async function loadMockProducerEServiceMonitoringConsumerPurposes(
  params: GetProducerEServiceMonitoringConsumerPurposesParams
): Promise<MonitoringConsumerPurposes> {
  const descriptor = getDashboardConsumerSaturation(params)
    ? undefined
    : await getMockMonitoringDescriptor(params)
  return getMockProducerEServiceMonitoringConsumerPurposes(params, descriptor)
}
