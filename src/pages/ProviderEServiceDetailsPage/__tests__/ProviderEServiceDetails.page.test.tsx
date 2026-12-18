import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import ProviderEServiceDetailsPage from '../ProviderEServiceDetails.page'
import type * as ReactQuery from '@tanstack/react-query'
import type * as Stores from '@/stores'
import type * as Env from '@/config/env'

const { mockedGetDescriptorProvider, mockedUseQuery, flags } = vi.hoisted(() => ({
  mockedGetDescriptorProvider: vi.fn(),
  mockedUseQuery: vi.fn(),
  flags: { producerDashboard: true },
}))

vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof Env>()),
  get FEATURE_FLAG_PRODUCER_DASHBOARD() {
    return flags.producerDashboard
  },
}))

const mockedNavigate = vi.fn()

mockUseJwt()

vi.mock('@/components/layout/containers/NewPageContainer', () => ({
  NewPageContainer: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}))

vi.mock('@/router', () => ({
  routes: {
    PROVIDE_DASHBOARD: { authLevels: ['admin', 'support', 'api', 'viewer'] },
  },
  useParams: () => ({ eserviceId: 'eservice-id', descriptorId: 'descriptor-id' }),
  useNavigate: () => mockedNavigate,
}))

vi.mock('@/hooks/useMarkNotificationsAsRead', () => ({
  useMarkNotificationsAsRead: vi.fn(),
}))

vi.mock('@/hooks/useDrawerState', () => ({
  useDrawerState: () => ({ isOpen: false, openDrawer: vi.fn(), closeDrawer: vi.fn() }),
}))

vi.mock('@/stores', async (importOriginal) => ({
  ...(await importOriginal<typeof Stores>()),
  useDialog: () => ({ openDialog: vi.fn() }),
}))

vi.mock('@/hooks/useGetProviderEServiceActions', () => ({
  useGetProviderEServiceActions: () => ({
    primaryAction: undefined,
    secondaryAction: undefined,
    menuActions: [],
    headerInfoActions: [],
  }),
}))

vi.mock('@/api/eservice', () => ({
  EServiceQueries: {
    getDescriptorProvider: mockedGetDescriptorProvider,
  },
}))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactQuery>()),
  useQuery: mockedUseQuery,
}))

vi.mock('../components/ProviderEServiceDetailsTab/ProviderEServiceDetailsTab', () => ({
  ProviderEserviceDetailsTab: () => <div data-testid="eservice-details-tab" />,
}))

vi.mock('../components/ProviderEServiceKeychainsTab/ProviderEServiceKeychainsTab', () => ({
  ProviderEserviceKeychainsTab: () => <div data-testid="eservice-keychains-tab" />,
}))

vi.mock('../components/ProviderEServiceMonitoringTab/ProviderEServiceMonitoringTab', () => ({
  ProviderEServiceMonitoringTab: ({
    eserviceName,
    dailyCallsPerConsumer,
  }: {
    eserviceName?: string
    dailyCallsPerConsumer?: number
  }) => (
    <div
      data-testid="eservice-monitoring-tab"
      data-eservice-name={eserviceName}
      data-daily-calls-per-consumer={dailyCallsPerConsumer}
    />
  ),
}))

vi.mock('../components/ProviderEServiceDetailsTab/ProviderEServiceDetailsAlerts', () => ({
  ProviderEServiceDetailsAlerts: ({ onViewKeychains }: { onViewKeychains?: () => void }) => (
    <div data-testid="alerts" data-has-view-keychains={String(Boolean(onViewKeychains))} />
  ),
}))

vi.mock('@/components/shared/EServiceVersionSelectorDrawer', () => ({
  EServiceVersionSelectorDrawer: () => <div data-testid="version-selector-drawer" />,
}))

function renderPage(search = '') {
  const onUrlUpdate = vi.fn()

  return {
    ...renderWithApplicationContext(<ProviderEServiceDetailsPage />, {
      withReactQueryContext: true,
      withRouterContext: true,
      nuqsTestingAdapterProps: { searchParams: search, onUrlUpdate, hasMemory: true },
    }),
    onUrlUpdate,
  }
}

describe('ProviderEServiceDetailsPage', () => {
  beforeEach(() => {
    flags.producerDashboard = true
    mockUseJwt({ currentRoles: ['admin'] })
    mockedGetDescriptorProvider.mockReturnValue({ queryKey: ['EServiceGetDescriptorProvider'] })
    mockedUseQuery.mockReturnValue({
      data: {
        id: 'descriptor-id',
        version: '1',
        state: 'PUBLISHED',
        dailyCallsPerConsumer: 2000,
        eservice: {
          name: 'E-Service Name',
          descriptors: [{ id: 'descriptor-id', state: 'PUBLISHED', version: '1' }],
        },
      },
    })
  })

  it('shows e-service details at a monitoring deep link when the dashboard is disabled', () => {
    flags.producerDashboard = false
    renderPage('?tab=monitoring')

    expect(screen.queryByRole('tab', { name: 'tabs.monitoring' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('eservice-monitoring-tab')).not.toBeInTheDocument()
    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
  })

  it('passes the loaded e-service name and configured threshold to monitoring', () => {
    renderPage('?tab=monitoring')
    expect(screen.getByTestId('eservice-monitoring-tab')).toHaveAttribute(
      'data-eservice-name',
      'E-Service Name'
    )
    expect(screen.getByTestId('eservice-monitoring-tab')).toHaveAttribute(
      'data-daily-calls-per-consumer',
      '2000'
    )
  })

  it('shows both tabs and wires the view-keychains action for admin users', () => {
    renderPage()

    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'tabs.keychain' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'tabs.eserviceDetails',
      'tabs.keychain',
      'tabs.monitoring',
    ])
    expect(screen.getByTestId('alerts')).toHaveAttribute('data-has-view-keychains', 'true')
  })

  it('shows the keychain tab and wires the view-keychains action for support users', () => {
    mockUseJwt({ isAdmin: false, isSupport: true, currentRoles: ['support'] })

    renderPage()

    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'tabs.keychain' })).toBeInTheDocument()
    expect(screen.getByTestId('alerts')).toHaveAttribute('data-has-view-keychains', 'true')
  })

  it('shows the keychain tab and wires the view-keychains action for security operators', () => {
    mockUseJwt({ isAdmin: false, isOperatorSecurity: true, currentRoles: ['security'] })

    renderPage()

    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'tabs.keychain' })).toBeInTheDocument()
    expect(screen.getByTestId('alerts')).toHaveAttribute('data-has-view-keychains', 'true')
  })

  it.each([
    ['admin', { currentRoles: ['admin' as const] }],
    ['support', { isAdmin: false, isSupport: true, currentRoles: ['support' as const] }],
    [
      'security operator',
      { isAdmin: false, isOperatorSecurity: true, currentRoles: ['security' as const] },
    ],
  ])('preserves an authorized keychains deep link for %s users', (_, jwt) => {
    mockUseJwt(jwt)

    const { onUrlUpdate } = renderPage('?tab=keychains&filter=active')

    expect(screen.getByRole('tab', { name: 'tabs.keychain' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByRole('tabpanel', { name: 'tabs.keychain' })).toBeInTheDocument()
    expect(screen.queryByRole('tabpanel', { name: 'tabs.eserviceDetails' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tabpanel', { name: 'tabs.monitoring' })).not.toBeInTheDocument()
    expect(onUrlUpdate).not.toHaveBeenCalled()
  })

  it('hides the keychain tab and view-keychains action from API operators', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true, currentRoles: ['api'] })

    renderPage()

    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'tabs.keychain' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('eservice-keychains-tab')).not.toBeInTheDocument()
    expect(screen.getByTestId('alerts')).toHaveAttribute('data-has-view-keychains', 'false')
  })

  it('normalizes the keychains tab URL for API operators', async () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true, currentRoles: ['api'] })

    const { onUrlUpdate } = renderPage('?tab=keychains')

    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
    expect(screen.queryByTestId('eservice-keychains-tab')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(onUrlUpdate.mock.lastCall?.[0].searchParams.get('tab')).toBe('eserviceDetails')
    )
  })

  it('shows details and monitoring tabs but hides keychains for viewer users', () => {
    mockUseJwt({ isAdmin: false, isViewer: true, currentRoles: ['viewer'] })

    renderPage()

    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByRole('tab', { name: 'tabs.monitoring' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'tabs.keychain' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('eservice-keychains-tab')).not.toBeInTheDocument()
    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
    expect(screen.queryByTestId('eservice-monitoring-tab')).not.toBeInTheDocument()
    expect(screen.getByTestId('alerts')).toHaveAttribute('data-has-view-keychains', 'false')
  })

  it.each([
    ['admin', { currentRoles: ['admin' as const] }],
    ['support', { isAdmin: false, isSupport: true, currentRoles: ['support' as const] }],
    ['API operator', { isAdmin: false, isOperatorAPI: true, currentRoles: ['api' as const] }],
    ['viewer', { isAdmin: false, isViewer: true, currentRoles: ['viewer' as const] }],
  ])('opens the monitoring tab from ?tab=monitoring for %s users', (_, jwt) => {
    mockUseJwt(jwt)

    const { onUrlUpdate } = renderPage('?tab=monitoring&filter=active')

    expect(screen.getByRole('tab', { name: 'tabs.monitoring' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByTestId('eservice-monitoring-tab')).toBeInTheDocument()
    expect(screen.queryByTestId('eservice-details-tab')).not.toBeInTheDocument()
    // The testing adapter reads its own searchParams, not the unrelated memory router.
    expect(onUrlUpdate).not.toHaveBeenCalled()
  })

  it('normalizes the monitoring deep link for security operators', async () => {
    mockUseJwt({ isAdmin: false, isOperatorSecurity: true, currentRoles: ['security'] })

    const { onUrlUpdate } = renderPage('?tab=monitoring&filter=active')

    expect(screen.queryByRole('tab', { name: 'tabs.monitoring' })).not.toBeInTheDocument()
    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
    await waitFor(() =>
      expect(Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? [])).toEqual({
        tab: 'eserviceDetails',
        filter: 'active',
      })
    )
  })

  it('writes the selected tab, clears tab-specific filters and preserves unrelated query params', async () => {
    const user = userEvent.setup()
    const { onUrlUpdate } = renderPage(
      '?offset=20&signingStates=signed&eservicesIds=service-1&filter=active'
    )

    await user.click(screen.getByRole('tab', { name: 'tabs.monitoring' }))

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'tabs.monitoring' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      expect(Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? [])).toEqual({
        tab: 'monitoring',
        filter: 'active',
      })
    })
    expect(screen.getByTestId('eservice-monitoring-tab')).toBeInTheDocument()
    expect(screen.queryByTestId('eservice-details-tab')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'tabs.eserviceDetails' }))

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      expect(Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? [])).toEqual({
        tab: 'eserviceDetails',
        filter: 'active',
      })
    })
    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
  })

  it.each(['unknown', ''])(
    'normalizes invalid tab=%s to the e-service details tab',
    async (tab) => {
      const { onUrlUpdate } = renderPage(`?tab=${tab}&filter=active&offset=20`)

      expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
      expect(screen.queryByTestId('eservice-monitoring-tab')).not.toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      await waitFor(() =>
        expect(Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? [])).toEqual({
          tab: 'eserviceDetails',
          filter: 'active',
        })
      )
    }
  )

  it('keeps normalizing the keychains tab for viewer users', async () => {
    mockUseJwt({ isAdmin: false, isViewer: true, currentRoles: ['viewer'] })

    const { onUrlUpdate } = renderPage('?tab=keychains&filter=active')

    expect(screen.queryByTestId('eservice-keychains-tab')).not.toBeInTheDocument()
    expect(screen.getByTestId('eservice-details-tab')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'tabs.eserviceDetails' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await waitFor(() =>
      expect(Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? [])).toEqual({
        tab: 'eserviceDetails',
        filter: 'active',
      })
    )
  })

  it('does not show the delegator archiving alert when the descriptor is ARCHIVED and the request targets the current descriptor', () => {
    mockUseJwt({ jwt: { organizationId: 'delegator-id' } })

    mockedUseQuery.mockReturnValue({
      data: {
        id: 'descriptor-id',
        version: '1',
        state: 'ARCHIVED',
        archivingSchedule: { scope: 'ESERVICE' },
        archivedAt: '2026-12-01T00:00:00.000Z',
        delegation: {
          delegator: { id: 'delegator-id', name: 'Delegator name' },
          delegate: { id: 'delegate-id', name: 'Delegate name' },
        },
        eservice: {
          name: 'E-Service Name',
          descriptors: [{ id: 'descriptor-id', state: 'ARCHIVED', version: '1' }],
          delegatedArchivingRequest: {
            requestedAt: '2026-12-01T00:00:00.000Z',
            descriptorId: 'descriptor-id',
            requesterId: 'requester-id',
            gracePeriodDays: 30,
            archivingReason: 'Motivo archiviazione',
          },
        },
      },
    })

    renderPage()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the delegator archiving alert when the descriptor is ARCHIVED but the request targets the whole e-service', () => {
    mockUseJwt({ jwt: { organizationId: 'delegator-id' } })

    mockedUseQuery.mockReturnValue({
      data: {
        id: 'descriptor-id',
        version: '1',
        state: 'ARCHIVED',
        archivingSchedule: { scope: 'ESERVICE' },
        archivedAt: '2026-12-01T00:00:00.000Z',
        delegation: {
          delegator: { id: 'delegator-id', name: 'Delegator name' },
          delegate: { id: 'delegate-id', name: 'Delegate name' },
        },
        eservice: {
          name: 'E-Service Name',
          descriptors: [{ id: 'descriptor-id', state: 'ARCHIVED', version: '1' }],
          delegatedArchivingRequest: {
            requestedAt: '2026-12-01T00:00:00.000Z',
            requesterId: 'requester-id',
            gracePeriodDays: 30,
            archivingReason: 'Motivo archiviazione',
          },
        },
      },
    })

    renderPage()

    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
