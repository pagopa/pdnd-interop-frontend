import { Suspense } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProducerServices } from '@/api/producer'
import {
  mockUseCurrentRoute,
  mockUseJwt,
  mockUseParams,
  renderWithApplicationContext,
} from '@/utils/testing.utils'
import {
  getMockProducerDashboardConsumers,
  getMockProducerDashboardSaturation,
  mockProducerDashboard,
  mockProducerDashboardArchiving,
} from '../../../../__mocks__/data/producer.mocks'
import {
  getMockProducerEServiceMonitoring,
  getMockProducerEServiceMonitoringArchiving,
  getMockProducerEServiceMonitoringSaturation,
} from '../../../../__mocks__/data/producer-monitoring.mocks'
import ProviderDashboardPage from '../ProviderDashboard.page'
import { ProviderEServiceMonitoringTab } from '../../ProviderEServiceDetailsPage/components/ProviderEServiceMonitoringTab/ProviderEServiceMonitoringTab'

const eserviceId = '10000000-0000-4000-8000-000000000001'
const descriptorId = '20000000-0000-4000-8000-000000001001'
const clients: QueryClient[] = []

const scopes = [
  {
    name: 'ProviderDashboard',
    queryCount: 4,
    services: [
      'getDashboard',
      'getDashboardConsumers',
      'getDashboardSaturation',
      'getDashboardArchiving',
    ],
    element: <ProviderDashboardPage />,
  },
  {
    name: 'e-service monitoring tab including mounted children',
    queryCount: 3,
    services: [
      'getEServiceMonitoring',
      'getEServiceMonitoringSaturation',
      'getEServiceMonitoringArchiving',
    ],
    element: <ProviderEServiceMonitoringTab />,
  },
] as const

function renderScope(element: React.ReactElement, enabled = true) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, enabled } },
  })
  clients.push(client)
  const view = renderWithApplicationContext(
    <QueryClientProvider client={client}>
      <Suspense fallback={null}>{element}</Suspense>
    </QueryClientProvider>,
    { withRouterContext: true }
  )
  return { ...view, client }
}

describe('Provider monitoring polling', () => {
  beforeEach(() => {
    // Keep timeouts real so React Query notifications and RTL waitFor can settle normally.
    // Only the polling intervals are advanced by the test clock.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    mockUseJwt({ currentRoles: ['admin'] })
    mockUseCurrentRoute({ routeKey: 'PROVIDE_DASHBOARD' })
    mockUseParams({ eserviceId, descriptorId })
    vi.spyOn(ProducerServices, 'getDashboard').mockResolvedValue(mockProducerDashboard)
    vi.spyOn(ProducerServices, 'getDashboardConsumers').mockImplementation(async (params) =>
      getMockProducerDashboardConsumers(params)
    )
    vi.spyOn(ProducerServices, 'getDashboardSaturation').mockImplementation(async (params) =>
      getMockProducerDashboardSaturation(params)
    )
    vi.spyOn(ProducerServices, 'getDashboardArchiving').mockResolvedValue(
      mockProducerDashboardArchiving
    )
    vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(async (params) =>
      getMockProducerEServiceMonitoring(params)
    )
    vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation').mockImplementation(
      async (params) => getMockProducerEServiceMonitoringSaturation(params)
    )
    vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(
      async (params) => getMockProducerEServiceMonitoringArchiving(params)
    )
    vi.spyOn(ProducerServices, 'getDashboardConsumer')
    vi.spyOn(ProducerServices, 'getEServiceMonitoringConsumerPurposes')
  })

  afterEach(() => {
    // Also runs on assertion failures: unmount observers before clearing their clients/timers.
    cleanup()
    clients.splice(0).forEach((client) => client.clear())
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it.each(scopes)(
    '$name refetches every mounted query at 60 seconds and stops on unmount',
    async ({ element, services, queryCount }) => {
      const { client, unmount } = renderScope(element)
      await waitFor(() => {
        expect(client.getQueryCache().getAll()).toHaveLength(queryCount)
        expect(client.isFetching()).toBe(0)
        for (const service of services) {
          expect(ProducerServices[service]).toHaveBeenCalledTimes(1)
        }
      })
      const initialCalls = services.map(
        (service) => vi.mocked(ProducerServices[service]).mock.calls
      )

      await act(async () => vi.advanceTimersByTimeAsync(59_999))
      for (const service of services) {
        expect(ProducerServices[service]).toHaveBeenCalledTimes(1)
      }

      await act(async () => vi.advanceTimersByTimeAsync(1))
      await waitFor(() => {
        expect(client.isFetching()).toBe(0)
        for (const service of services) {
          expect(ProducerServices[service]).toHaveBeenCalledTimes(2)
        }
      })
      // Polling must recur, not act as a one-off delayed refetch.
      await act(async () => vi.advanceTimersByTimeAsync(60_000))
      await waitFor(() => {
        expect(client.isFetching()).toBe(0)
        for (const [index, service] of services.entries()) {
          expect(ProducerServices[service]).toHaveBeenCalledTimes(3)
          expect(vi.mocked(ProducerServices[service]).mock.calls[2]).toEqual(initialCalls[index][0])
        }
      })
      // Navigation destinations are not children mounted by either scope.
      expect(ProducerServices.getDashboardConsumer).not.toHaveBeenCalled()
      expect(ProducerServices.getEServiceMonitoringConsumerPurposes).not.toHaveBeenCalled()

      unmount()
      expect(vi.getTimerCount()).toBe(0)
      await act(async () => vi.advanceTimersByTimeAsync(60_000))
      for (const service of services) {
        expect(ProducerServices[service]).toHaveBeenCalledTimes(3)
      }
    }
  )

  it('does not fetch or poll monitoring queries disabled by the QueryClient', async () => {
    const { client, unmount } = renderScope(<ProviderEServiceMonitoringTab />, false)

    await act(async () => vi.advanceTimersByTimeAsync(120_000))

    expect(client.getQueryCache().getAll()).toHaveLength(3)
    for (const query of client.getQueryCache().getAll()) {
      expect(query.state).toMatchObject({ status: 'pending', fetchStatus: 'idle' })
    }
    for (const service of scopes[1].services) {
      expect(ProducerServices[service]).not.toHaveBeenCalled()
    }
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
