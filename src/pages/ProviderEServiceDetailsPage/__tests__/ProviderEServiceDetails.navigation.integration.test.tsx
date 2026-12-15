import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { EServiceServices } from '@/api/eservice'
import { ProducerServices } from '@/api/producer'
import { DelegationServices } from '@/api/delegation'
import { NotificationServices } from '@/api/notification'
import { mockUseJwt } from '@/utils/testing.utils'
import { ProviderDashboardSaturationTable } from '@/pages/ProviderDashboardPage/components/ProviderDashboardSaturationTable'
import { providerSaturationRateMockItems } from '@/pages/ProviderSaturationRatePage/providerSaturationRate.mock'
import ProviderDashboardConsumerEServiceDetail from '@/pages/ProviderDashboardConsumerEServiceDetail/ProviderDashboardConsumerEServiceDetail.page'
import { createMockEServiceDescriptorProvider } from '../../../../__mocks__/data/eservice.mocks'
import {
  mockProducerDashboardConsumerEServices,
  mockProducerDashboardConsumers,
} from '../../../../__mocks__/data/producer.mocks'
import {
  getMockProducerEServiceMonitoring,
  getMockProducerEServiceMonitoringArchiving,
  getMockProducerEServiceMonitoringConsumerPurposes,
  getMockProducerEServiceMonitoringSaturation,
} from '../../../../__mocks__/data/producer-monitoring.mocks'
import ProviderEServiceDetailsPage from '../ProviderEServiceDetails.page'

// Keep the real page, panels, source actions, application routing hooks and nuqs adapter.
// Only the API services and authenticated identity are replaced.
const resource =
  mockProducerDashboardConsumerEServices[mockProducerDashboardConsumers[0].consumer.id][0]
const item = {
  ...providerSaturationRateMockItems[0],
  eservice: resource.eservice,
  descriptorId: resource.descriptorId,
}
const descriptor = createMockEServiceDescriptorProvider({
  id: item.descriptorId,
  eservice: {
    id: item.eservice.id,
    name: item.eservice.name,
    descriptors: [{ id: item.descriptorId, state: 'PUBLISHED', version: '1' }],
  },
})
const detailsPath = `/ui/it/erogazione/e-service/${item.eservice.id}/${item.descriptorId}`
const saturationPath = '/ui/it/erogazione/panoramica/tasso-di-saturazione'
const dashboardPath = '/ui/it/erogazione/panoramica'
let client: QueryClient

function renderApp(url: string) {
  window.history.replaceState({ usr: { source: 'monitoring-test' } }, '', url)
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <BrowserRouter basename="/ui">
          <NuqsAdapter>
            <Routes>
              <Route
                path="/:lang/erogazione/e-service/:eserviceId/:descriptorId"
                element={<ProviderEServiceDetailsPage />}
              />
              <Route
                path="/:lang/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/fruitori/:consumerId"
                element={<ProviderDashboardConsumerEServiceDetail origin="monitoring" />}
              />
              <Route
                path="/:lang/erogazione/panoramica/tasso-di-saturazione"
                element={<ProviderDashboardSaturationTable saturationItems={[item]} />}
              />
              <Route
                path="/:lang/erogazione/panoramica"
                element={<ProviderDashboardSaturationTable saturationItems={[item]} dashboard />}
              />
            </Routes>
          </NuqsAdapter>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

function expectSelectedTab(name: string) {
  expect(screen.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getAllByRole('tabpanel')).toHaveLength(1)
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  mockUseJwt({ currentRoles: ['admin'] })
  vi.spyOn(EServiceServices, 'getDescriptorProvider').mockResolvedValue(descriptor)
  vi.spyOn(DelegationServices, 'getList').mockResolvedValue({
    results: [],
    pagination: { offset: 0, limit: 50, totalCount: 0 },
  })
  vi.spyOn(NotificationServices, 'markNotificationsAsReadByEntityId').mockResolvedValue()
  vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoring(params, descriptor)
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoringSaturation(params, descriptor)
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoringArchiving(params)
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringConsumerPurposes').mockImplementation(
    async (params) => getMockProducerEServiceMonitoringConsumerPurposes(params)
  )
})

afterEach(() => {
  // Unmount before restoring useJwt: changing its hook implementation on a mounted
  // component would turn async query notifications into invalid hook updates.
  cleanup()
  client.clear()
  vi.restoreAllMocks()
  window.history.replaceState({}, '', '/')
})

describe('provider e-service tabs with the real router and NuqsAdapter', () => {
  it.each([
    ['admin', {}],
    ['support', { isAdmin: false, isSupport: true }],
    ['api', { isAdmin: false, isOperatorAPI: true }],
    ['viewer', { isAdmin: false, isViewer: true }],
  ] as const)('reads a monitoring deep link and reload for %s', async (role, jwt) => {
    mockUseJwt({ ...jwt, currentRoles: [role] })
    const url = `${detailsPath}?tab=monitoring&filter=active&offset=20#section`
    const view = renderApp(url)

    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    await waitFor(() =>
      expect(ProducerServices.getEServiceMonitoring).toHaveBeenCalledWith({
        eserviceId: item.eservice.id,
        descriptorId: item.descriptorId,
      })
    )
    expect(window.location.search).toBe('?tab=monitoring&filter=active&offset=20')
    expect(window.location.hash).toBe('#section')
    expect(screen.queryByRole('tab', { name: 'tabs.keychain' }) !== null).toBe(
      ['admin', 'support'].includes(role)
    )

    const reloadUrl = window.location.href
    view.unmount()
    renderApp(reloadUrl)
    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    expect(window.location.href).toBe(reloadUrl)
  })

  it('hides monitoring and normalizes its deep link for the security role', async () => {
    mockUseJwt({ currentRoles: ['security'] })
    renderApp(`${detailsPath}?tab=monitoring&filter=active`)

    await screen.findByRole('tab', { name: 'tabs.eserviceDetails' })
    expect(screen.queryByRole('tab', { name: 'tabs.monitoring' })).not.toBeInTheDocument()
    expectSelectedTab('tabs.eserviceDetails')
    await waitFor(() =>
      expect(window.location.search).toBe('?tab=eserviceDetails&filter=active')
    )
    expect(ProducerServices.getEServiceMonitoring).not.toHaveBeenCalled()
  })

  it('navigates from the saturation action to monitoring and restores it with browser back/forward', async () => {
    const user = userEvent.setup()
    renderApp(saturationPath)
    await user.click(screen.getByRole('button', { name: 'inspectEService' }))

    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    expect(window.location.pathname).toBe(detailsPath)
    expect(window.location.search).toBe('?tab=monitoring')

    act(() => window.history.back())
    await screen.findByRole('button', { name: 'inspectEService' })
    expect(window.location.pathname).toBe(saturationPath)

    act(() => window.history.forward())
    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    expect(window.location.search).toBe('?tab=monitoring')
  })

  it('opens the e-service monitoring tab from the dashboard projected-consumption action', async () => {
    const user = userEvent.setup()
    renderApp(dashboardPath)
    await user.click(screen.getByRole('button', { name: 'viewVersionAriaLabel' }))

    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    expect(window.location.pathname).toBe(detailsPath)
    expect(window.location.search).toBe('?tab=monitoring')
    await waitFor(() =>
      expect(ProducerServices.getEServiceMonitoring).toHaveBeenCalledWith({
        eserviceId: item.eservice.id,
        descriptorId: item.descriptorId,
      })
    )
    expect(ProducerServices.getEServiceMonitoringConsumerPurposes).not.toHaveBeenCalled()
    expect(window.location.pathname).not.toContain('/finalita')
  })

  it('keeps projected-consumption actions disabled when the role cannot access e-service details', async () => {
    mockUseJwt({ currentRoles: ['reviewer'] })
    renderApp(dashboardPath)
    expect(await screen.findByText(item.eservice.name)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'viewVersionAriaLabel' })).not.toBeInTheDocument()
    expect(window.location.pathname).toBe(dashboardPath)
    expect(ProducerServices.getEServiceMonitoring).not.toHaveBeenCalled()
  })

  it('does not make the monitoring deep link depend on a hardcoded e-service ID', async () => {
    const user = userEvent.setup()
    const secondItem = {
      ...item,
      descriptorId: `${item.descriptorId}-second`,
      eservice: { id: `${item.eservice.id}-second`, name: 'Second monitoring service' },
    }
    const secondDescriptor = createMockEServiceDescriptorProvider({
      id: secondItem.descriptorId,
      eservice: {
        id: secondItem.eservice.id,
        name: secondItem.eservice.name,
        descriptors: [{ id: secondItem.descriptorId, state: 'PUBLISHED', version: '2' }],
      },
    })
    vi.spyOn(EServiceServices, 'getDescriptorProvider').mockResolvedValue(secondDescriptor)
    window.history.replaceState(null, '', dashboardPath)
    render(
      <QueryClientProvider client={client}>
        <ThemeProvider theme={theme}>
          <BrowserRouter basename="/ui">
            <NuqsAdapter>
              <Routes>
                <Route
                  path="/:lang/erogazione/e-service/:eserviceId/:descriptorId"
                  element={<ProviderEServiceDetailsPage />}
                />
                <Route
                  path="/:lang/erogazione/panoramica"
                  element={
                    <ProviderDashboardSaturationTable saturationItems={[secondItem]} dashboard />
                  }
                />
              </Routes>
            </NuqsAdapter>
          </BrowserRouter>
        </ThemeProvider>
      </QueryClientProvider>
    )
    await user.click(screen.getByRole('button', { name: 'viewVersionAriaLabel' }))
    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expect(window.location.pathname).toBe(
      `/ui/it/erogazione/e-service/${secondItem.eservice.id}/${secondItem.descriptorId}`
    )
    expect(window.location.search).toBe('?tab=monitoring')
  })

  it('restores monitoring and its query when returning from the real consumer detail', async () => {
    const user = userEvent.setup()
    renderApp(`${detailsPath}?tab=monitoring&filter=active`)

    await user.click((await screen.findAllByRole('button', { name: 'viewConsumerAriaLabel' }))[0])
    await waitFor(() => {
      expect(window.location.pathname).toContain(`${detailsPath}/monitoraggio/fruitori/`)
      expect(ProducerServices.getEServiceMonitoringConsumerPurposes).toHaveBeenCalledWith(
        expect.objectContaining({
          eserviceId: item.eservice.id,
          descriptorId: item.descriptorId,
        })
      )
    })
    expect(screen.queryByRole('tab', { name: 'tabs.monitoring' })).not.toBeInTheDocument()

    act(() => window.history.back())

    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')
    expect(window.location.pathname).toBe(detailsPath)
    expect(Object.fromEntries(new URLSearchParams(window.location.search))).toEqual({
      tab: 'monitoring',
      filter: 'active',
    })
  })

  it('updates the actual URL on tab selection, preserves unrelated query/hash/state and reloads the selection', async () => {
    const user = userEvent.setup()
    const view = renderApp(
      `${detailsPath}?tab=eserviceDetails&filter=active&offset=20&signingStates=signed&eservicesIds=service-1#section`
    )
    await user.click(await screen.findByRole('tab', { name: 'tabs.monitoring' }))

    await waitFor(() => {
      expectSelectedTab('tabs.monitoring')
      expect(Object.fromEntries(new URLSearchParams(window.location.search))).toEqual({
        tab: 'monitoring',
        filter: 'active',
      })
    })
    expect(window.location.hash).toBe('#section')
    expect(window.history.state.usr).toEqual({ source: 'monitoring-test' })

    const reloadUrl = window.location.href
    view.unmount()
    renderApp(reloadUrl)
    await screen.findByRole('tab', { name: 'tabs.monitoring' })
    expectSelectedTab('tabs.monitoring')

    await user.click(screen.getByRole('tab', { name: 'tabs.eserviceDetails' }))
    await waitFor(() => {
      expectSelectedTab('tabs.eserviceDetails')
      expect(new URLSearchParams(window.location.search).get('tab')).toBe('eserviceDetails')
    })
    expect(new URLSearchParams(window.location.search).get('filter')).toBe('active')
  })

  it.each([
    ['unknown', {}],
    ['', {}],
    ['keychains', { isAdmin: false, isViewer: true }],
    ['keychains', { isAdmin: false, isOperatorAPI: true }],
  ])('normalizes invalid or unauthorized tab=%s in the real URL', async (tab, jwt) => {
    mockUseJwt(jwt)
    renderApp(`${detailsPath}?tab=${tab}&filter=active&offset=20`)

    await screen.findByRole('tab', { name: 'tabs.eserviceDetails' })
    await waitFor(() => {
      expectSelectedTab('tabs.eserviceDetails')
      expect(Object.fromEntries(new URLSearchParams(window.location.search))).toEqual({
        tab: 'eserviceDetails',
        filter: 'active',
      })
    })
    expect(ProducerServices.getEServiceMonitoring).not.toHaveBeenCalled()
  })
})
