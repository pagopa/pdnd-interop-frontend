import { Suspense } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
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
import {
  getMockProducerEServiceMonitoring,
  getMockProducerEServiceMonitoringArchiving,
  getMockProducerEServiceMonitoringSaturation,
} from '../../../../__mocks__/data/producer-monitoring.mocks'

vi.unmock('react-i18next')

const ESERVICE_ID = '10000000-0000-4000-8000-000000000001'
const DESCRIPTOR_ID = '20000000-0000-4000-8000-000000001001'
const localeModules = import.meta.glob<{ default: Record<string, unknown> }>(
  '/src/static/locales/{it,en}/*.json',
  { eager: true }
)

beforeEach(() => {
  mockUseJwt({ currentRoles: ['admin'] })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoring(params)
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoringSaturation(params)
  )
  vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(async (params) =>
    getMockProducerEServiceMonitoringArchiving(params)
  )
  vi.spyOn(EServiceServices, 'getDescriptorProvider').mockImplementation(
    () => new Promise(() => {})
  )
})

afterEach(() => {
  cleanup()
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

    await user.click(
      await screen.findByRole('button', { name: eservice.read.monitoring.consumers.viewAll })
    )
    await screen.findByRole('heading', {
      level: 1,
      name: eservice.read.monitoring.consumers.title,
    })
    expect(window.location.pathname).toBe(consumptionPath)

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
    expect(
      await screen.findByRole('button', { name: eservice.read.monitoring.consumers.viewAll })
    ).toBeVisible()
    client.clear()
  }
)
