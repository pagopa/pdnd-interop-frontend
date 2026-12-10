import { Suspense } from 'react'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type Resource } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { ProducerServices } from '@/api/producer'
import { EServiceServices } from '@/api/eservice'
import { routes } from '@/router'
import { mockUseJwt } from '@/utils/testing.utils'
import { ProviderEServiceMonitoringTab } from '@/pages/ProviderEServiceDetailsPage/components/ProviderEServiceMonitoringTab/ProviderEServiceMonitoringTab'
import ProviderEServiceMonitoringConsumersPage from '../ProviderEServiceMonitoringConsumers.page'
import itEservice from '@/static/locales/it/eservice.json'
import enEservice from '@/static/locales/en/eservice.json'
import itShared from '@/static/locales/it/shared-components.json'
import enShared from '@/static/locales/en/shared-components.json'
import { getMockProducerEServiceMonitoringSaturation } from '../../../../__mocks__/data/producer-monitoring.mocks'

vi.unmock('react-i18next')

const ESERVICE_ID = '10000000-0000-4000-8000-000000000001'
const DESCRIPTOR_ID = '20000000-0000-4000-8000-000000001001'
const localeModules = import.meta.glob<{ default: Record<string, unknown> }>(
  '/src/static/locales/{it,en}/*.json',
  { eager: true }
)
let client: QueryClient

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mockUseJwt({ currentRoles: ['admin'] })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  // These independent blocks must not gate navigation. Keep their real loading UI instead of
  // rendering unrelated charts/archiving rows on each leg of this routing test.
  vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(
    () => new Promise(() => {})
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(
    () => new Promise(() => {})
  )
  vi.spyOn(EServiceServices, 'getDescriptorProvider').mockImplementation(
    () => new Promise(() => {})
  )
})

afterEach(() => {
  cleanup()
  // Also dispose queries/timers when an assertion fails, not just at the end of a passing test.
  client.clear()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

it.each([
  {
    language: 'it',
    eservice: itEservice,
    labels: itShared.routeLabels,
    active: 'Visualizza consumi',
  },
  {
    language: 'en',
    eservice: enEservice,
    labels: enShared.routeLabels,
    active: 'View consumption',
  },
] as const)(
  'navigates from the monitoring tab to consumption with localized breadcrumbs in $language',
  async ({ language, eservice, labels, active }) => {
    // One consumer exercises the real table and navigation; pagination/row variants belong
    // to the monitoring table/page tests, not to this localized round trip.
    const data = getMockProducerEServiceMonitoringSaturation({
      eserviceId: ESERVICE_ID,
      descriptorId: DESCRIPTOR_ID,
      offset: 0,
      limit: 1,
    })
    const saturation = {
      ...data,
      activeConsumers: 1,
      pagination: { ...data.pagination, totalCount: 1 },
    }
    let resolveSaturation!: () => void
    vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation')
      .mockResolvedValue(saturation)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSaturation = () => resolve(saturation)
          })
      )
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
    const parentPath = `/${language}/erogazione/e-service/${ESERVICE_ID}/${DESCRIPTOR_ID}`
    const consumptionPath = `${parentPath}/monitoraggio/consumi-previsti`
    window.history.replaceState(null, '', parentPath)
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
                      path={`/:lang${routes.PROVIDE_ESERVICE_MANAGE.path}`}
                      element={<ProviderEServiceMonitoringTab eserviceName="E-service" />}
                    />
                    <Route
                      path={`/:lang${routes.PROVIDE_ESERVICE_MONITORING_CONSUMERS.path}`}
                      element={<ProviderEServiceMonitoringConsumersPage />}
                    />
                  </Routes>
                </Suspense>
              </NuqsAdapter>
            </BrowserRouter>
          </ThemeProvider>
        </I18nextProvider>
      </QueryClientProvider>
    )
    const consumersSection = () =>
      within(screen.getByRole('region', { name: eservice.read.monitoring.consumers.title }))
    const viewAllName = eservice.read.monitoring.consumers.viewAll
    expect(
      consumersSection().getByRole('status', { name: eservice.read.monitoring.consumers.loading })
    ).toBeVisible()
    expect(consumersSection().queryByRole('button', { name: viewAllName })).not.toBeInTheDocument()
    await act(async () => resolveSaturation())

    await user.click(await consumersSection().findByRole('button', { name: viewAllName }))
    await screen.findByRole('heading', {
      level: 1,
      name: eservice.read.monitoring.consumers.title,
    })
    expect(window.location.pathname).toBe(consumptionPath)
    const table = screen.getByRole('table', { name: eservice.read.monitoring.consumers.title })
    expect(
      await within(table).findByRole('cell', { name: saturation.results[0].consumer.name })
    ).toBeVisible()

    const items = within(screen.getByRole('navigation', { name: 'breadcrumbs' })).getAllByRole(
      'listitem'
    )
    expect(items.map((item) => item.textContent)).toEqual([
      labels.PROVIDE,
      labels.PROVIDE_ESERVICE_LIST,
      labels.PROVIDE_ESERVICE_MANAGE,
      active,
    ])
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', `/${language}/erogazione`)
    expect(within(items[1]).getByRole('link')).toHaveAttribute(
      'href',
      `/${language}/erogazione/e-service`
    )
    const parent = within(items[2]).getByRole('link', { name: labels.PROVIDE_ESERVICE_MANAGE })
    expect(parent).toHaveAttribute('href', parentPath)
    expect(within(items[3]).queryByRole('link')).not.toBeInTheDocument()
    expect(within(items[3]).getByText(active)).toHaveAttribute('aria-current', 'page')

    await user.click(parent)
    expect(window.location.pathname).toBe(parentPath)
    expect(await consumersSection().findByRole('button', { name: viewAllName })).toBeVisible()
    expect(
      screen.getAllByRole('status', { name: eservice.read.monitoring.cards.loading })
    ).toHaveLength(2)
    expect(
      screen.getByRole('status', { name: eservice.read.monitoring.archiving.loading })
    ).toBeVisible()
  }
)
