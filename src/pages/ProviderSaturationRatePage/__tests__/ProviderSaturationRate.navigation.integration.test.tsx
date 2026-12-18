import { Suspense } from 'react'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type Resource } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { ProducerServices } from '@/api/producer'
import { mockUseJwt } from '@/utils/testing.utils'
import ProviderDashboardPage from '@/pages/ProviderDashboardPage/ProviderDashboard.page'
import ProviderSaturationRatePage from '../ProviderSaturationRate.page'
import itDashboard from '@/static/locales/it/dashboard.json'
import enDashboard from '@/static/locales/en/dashboard.json'
import itPages from '@/static/locales/it/pages.json'
import enPages from '@/static/locales/en/pages.json'
import itShared from '@/static/locales/it/shared-components.json'
import enShared from '@/static/locales/en/shared-components.json'

vi.unmock('react-i18next')

const localeModules = import.meta.glob<{ default: Record<string, unknown> }>(
  '/src/static/locales/{it,en}/*.json',
  { eager: true }
)

beforeEach(() => {
  mockUseJwt({ currentRoles: ['admin'] })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  vi.spyOn(ProducerServices, 'getDashboard').mockResolvedValue({
    eservices: { total: 0, published: 0, suspended: 0, archiving: 0, archivingSuspended: 0 },
    pendingAgreements: 0,
    waitingForApprovalPurposes: 0,
    consumersWithActiveOrSuspendedAgreements: 0,
    alignment: { aligned: 0, agreementWithoutPurposes: 0, purposesWithoutAgreement: 0 },
    averageActivePurposesPerEService: 0,
  })
  vi.spyOn(ProducerServices, 'getDashboardConsumers').mockResolvedValue({
    totalConsumers: 0,
    results: [],
    pagination: { offset: 0, limit: 1, totalCount: 0 },
  })
  vi.spyOn(ProducerServices, 'getDashboardSaturation').mockResolvedValue({
    summary: { overThreshold: 0, nearThreshold: 0, total: 0 },
    results: [
      {
        eservice: { id: 'eservice-1', name: 'E-service 1' },
        descriptorId: 'descriptor-1',
        version: '1',
        activePurposesCount: 1,
        approvedDailyCalls: 1000,
        dailyCallsTotal: 2000,
        percentage: 50,
        waitingForApprovalDailyCalls: 0,
      },
    ],
    pagination: { offset: 0, limit: 10, totalCount: 1 },
  })
  vi.spyOn(ProducerServices, 'getDashboardArchiving').mockResolvedValue({
    results: [],
    pagination: { offset: 0, limit: 5, totalCount: 0 },
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

it.each([
  { language: 'it', pages: itPages, dashboard: itDashboard, labels: itShared.routeLabels },
  { language: 'en', pages: enPages, dashboard: enDashboard, labels: enShared.routeLabels },
] as const)(
  'navigates from the dashboard to consumption and back using the real breadcrumb in $language',
  async ({ language, pages, dashboard, labels }) => {
    const resources = Object.fromEntries(
      Object.entries(localeModules)
        .filter(([path]) => path.includes(`/locales/${language}/`))
        .map(([path, module]) => [path.split('/').pop()!.replace('.json', ''), module.default])
    )
    const i18n = createInstance()
    await i18n.init({
      lng: language,
      fallbackLng: false,
      resources: { [language]: resources } as Resource,
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    const dashboardPath = `/${language}/erogazione/panoramica`
    const consumptionPath = `${dashboardPath}/tasso-di-saturazione`
    window.history.replaceState(null, '', dashboardPath)
    const user = userEvent.setup()

    render(
      <QueryClientProvider client={client}>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider theme={theme}>
            <BrowserRouter>
              <NuqsAdapter>
                <Suspense fallback={<div role="status" />}>
                  <Routes>
                    <Route
                      path="/:lang/erogazione/panoramica"
                      element={<ProviderDashboardPage />}
                    />
                    <Route
                      path="/:lang/erogazione/panoramica/tasso-di-saturazione"
                      element={<ProviderSaturationRatePage />}
                    />
                  </Routes>
                </Suspense>
              </NuqsAdapter>
            </BrowserRouter>
          </ThemeProvider>
        </I18nextProvider>
      </QueryClientProvider>
    )

    await user.click(
      await screen.findByRole('button', { name: pages.dashboard.sections.thresholds.viewAll })
    )
    await screen.findByRole('heading', {
      level: 1,
      name: dashboard.providerSaturationRatePage.title,
    })
    expect(window.location.pathname).toBe(consumptionPath)
    expect(screen.queryByTestId('page-container-header-actions')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: i18n.t('common:actions.export') })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'prova' })).not.toBeInTheDocument()

    const breadcrumb = screen.getByRole('navigation', { name: 'breadcrumbs' })
    const items = within(breadcrumb).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      labels.PROVIDE,
      labels.PROVIDE_DASHBOARD,
      labels.PROVIDE_SATURATION_RATE,
    ])
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', `/${language}/erogazione`)
    const parent = within(items[1]).getByRole('link', { name: labels.PROVIDE_DASHBOARD })
    expect(parent).toHaveAttribute('href', dashboardPath)
    expect(within(items[2]).queryByRole('link')).not.toBeInTheDocument()

    await user.click(parent)
    await screen.findByRole('heading', { level: 1, name: pages.dashboard.title })
    expect(window.location.pathname).toBe(dashboardPath)
    act(() => window.history.back())
    await waitFor(() => expect(window.location.pathname).toBe(consumptionPath))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: dashboard.providerSaturationRatePage.title,
      })
    ).toBeVisible()
    client.clear()
  }
)
