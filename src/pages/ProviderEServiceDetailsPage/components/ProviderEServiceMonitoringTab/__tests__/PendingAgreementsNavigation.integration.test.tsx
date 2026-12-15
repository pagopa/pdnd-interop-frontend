import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type Resource } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { ProducerServices } from '@/api/producer'
import axiosInstance from '@/config/axios'
import { mockUseJwt } from '@/utils/testing.utils'
import ProviderAgreementsListPage from '@/pages/ProviderAgreementsListPage/ProviderAgreementsList.page'
import ProviderPurposesListPage from '@/pages/ProviderPurposesListPage/ProviderPurposesList.page'
import { ProviderEServiceMonitoringTab } from '../ProviderEServiceMonitoringTab'
import {
  getMockProducerEServiceMonitoring,
  getMockProducerEServiceMonitoringArchiving,
  getMockProducerEServiceMonitoringSaturation,
} from '../../../../../../__mocks__/data/producer-monitoring.mocks'
import itEservice from '@/static/locales/it/eservice.json'
import enEservice from '@/static/locales/en/eservice.json'
import itAgreement from '@/static/locales/it/agreement.json'
import enAgreement from '@/static/locales/en/agreement.json'
import itPurpose from '@/static/locales/it/purpose.json'
import enPurpose from '@/static/locales/en/purpose.json'

vi.unmock('react-i18next')

const ESERVICE_ID = '10000000-0000-4000-8000-000000000001'
const DESCRIPTOR_ID = '20000000-0000-4000-8000-000000001001'
const ESERVICE_NAME = 'Servizio / dati & sicurezza'
const modules = import.meta.glob<{ default: Record<string, unknown> }>(
  '/src/static/locales/{it,en}/*.json',
  { eager: true }
)
const resources = Object.entries(modules).reduce<Resource>((result, [path, mod]) => {
  const parts = path.split('/')
  const language = parts[parts.length - 2]
  const namespace = parts[parts.length - 1].replace('.json', '')
  result[language] ??= {}
  result[language][namespace] = mod.default
  return result
}, {})

describe('monitoring pending requests navigation', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    {
      language: 'it',
      eservice: itEservice,
      purpose: itPurpose,
      cardKey: 'newPurposesCard',
      role: 'admin',
    },
    {
      language: 'en',
      eservice: enEservice,
      purpose: enPurpose,
      cardKey: 'newPurposesCard',
      role: 'api',
    },
    {
      language: 'it',
      eservice: itEservice,
      purpose: itPurpose,
      cardKey: 'quotaChangesCard',
      role: 'support',
    },
    {
      language: 'en',
      eservice: enEservice,
      purpose: enPurpose,
      cardKey: 'quotaChangesCard',
      role: 'viewer',
    },
  ] as const)(
    'passes the e-service and waiting filters from $cardKey in $language ($role) to the purposes HTTP request',
    async ({ language, eservice, purpose, cardKey, role }) => {
      const organizationId = '30000000-0000-4000-8000-000000000001'
      mockUseJwt({ currentRoles: [role], jwt: { organizationId } })
      vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(async (params) =>
        getMockProducerEServiceMonitoring(params)
      )
      vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation').mockImplementation(
        async (params) => getMockProducerEServiceMonitoringSaturation(params)
      )
      vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(
        async (params) => getMockProducerEServiceMonitoringArchiving(params)
      )
      const http = vi.spyOn(axiosInstance, 'get').mockResolvedValue({
        data: { results: [], pagination: { offset: 0, limit: 50, totalCount: 0 } },
      })
      const i18n = createInstance()
      await i18n.init({ lng: language, fallbackLng: false, resources })
      const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
      const user = userEvent.setup()
      window.history.replaceState(
        null,
        '',
        `/${language}/erogazione/e-service/${ESERVICE_ID}/${DESCRIPTOR_ID}?tab=monitoring`
      )
      render(
        <QueryClientProvider client={client}>
          <I18nextProvider i18n={i18n}>
            <ThemeProvider theme={theme}>
              <BrowserRouter>
                <NuqsAdapter>
                  <Routes>
                    <Route
                      path="/:language/erogazione/e-service/:eserviceId/:descriptorId"
                      element={<ProviderEServiceMonitoringTab eserviceName={ESERVICE_NAME} />}
                    />
                    <Route
                      path="/:language/erogazione/finalita"
                      element={<ProviderPurposesListPage />}
                    />
                  </Routes>
                </NuqsAdapter>
              </BrowserRouter>
            </ThemeProvider>
          </I18nextProvider>
        </QueryClientProvider>
      )

      const card = eservice.read.monitoring.consumption[cardKey]
      const region = await screen.findByRole('region', { name: card.heading })
      await user.click(within(region).getByRole('button', { name: card.action }))

      const waitingLabel = purpose.list.filters.statusField.optionLabels.WAITING_FOR_APPROVAL
      await waitFor(() => {
        expect(window.location.pathname).toBe(`/${language}/erogazione/finalita`)
        const search = new URLSearchParams(window.location.search)
        expect([...search.keys()].sort()).toEqual(['eservicesIds', 'states'])
        expect(search.get('eservicesIds')).toBe(ESERVICE_ID)
        expect(search.get('states')).toBe('WAITING_FOR_APPROVAL')
        expect(http.mock.calls.some(([url]) => String(url).endsWith('/producers/purposes'))).toBe(
          true
        )
      })
      const purposeRequests = http.mock.calls.filter(([url]) =>
        String(url).endsWith('/producers/purposes')
      )
      for (const [url, config] of purposeRequests) {
        expect(config?.params).toEqual({
          states: ['WAITING_FOR_APPROVAL'],
          offset: 0,
          limit: 10,
          producersIds: [organizationId],
          q: undefined,
          consumersIds: undefined,
          eservicesIds: [ESERVICE_ID],
        })
        const requestSearch = new URL(axiosInstance.getUri({ ...config, url }), 'http://localhost')
          .searchParams
        expect(requestSearch.get('eservicesIds')).toBe(ESERVICE_ID)
        expect(requestSearch.get('states')).toBe('WAITING_FOR_APPROVAL')
        expect([...requestSearch.keys()].sort()).toEqual([
          'eservicesIds',
          'limit',
          'offset',
          'producersIds',
          'states',
        ])
      }
      await user.click(
        await screen.findByRole('combobox', { name: purpose.list.filters.statusField.label })
      )
      const statusOptions = within(await screen.findByRole('listbox'))
      const waitingOption = statusOptions.getByRole('option', { name: waitingLabel })
      expect(waitingOption).toBeVisible()
      expect(waitingOption).toHaveAttribute('aria-selected', 'true')
      expect(statusOptions.getAllByRole('option', { selected: true })).toEqual([waitingOption])
    }
  )

  it.each([
    ['it', itEservice, itAgreement],
    ['en', enEservice, enAgreement],
  ] as const)(
    'passes both real destination filters to the agreements HTTP request in %s',
    async (language, eservice, agreement) => {
      mockUseJwt({ currentRoles: ['admin'] })
      vi.spyOn(ProducerServices, 'getEServiceMonitoring').mockImplementation(async (params) =>
        getMockProducerEServiceMonitoring(params)
      )
      vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation').mockImplementation(
        async (params) => getMockProducerEServiceMonitoringSaturation(params)
      )
      vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving').mockImplementation(
        async (params) => getMockProducerEServiceMonitoringArchiving(params)
      )
      const http = vi.spyOn(axiosInstance, 'get').mockResolvedValue({
        data: { results: [], pagination: { offset: 0, limit: 50, totalCount: 0 } },
      })
      const i18n = createInstance()
      await i18n.init({ lng: language, fallbackLng: false, resources })
      const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
      const user = userEvent.setup()
      window.history.replaceState(
        null,
        '',
        `/${language}/erogazione/e-service/${ESERVICE_ID}/${DESCRIPTOR_ID}?tab=monitoring`
      )
      render(
        <QueryClientProvider client={client}>
          <I18nextProvider i18n={i18n}>
            <ThemeProvider theme={theme}>
              <BrowserRouter>
                <NuqsAdapter>
                  <Routes>
                    <Route
                      path="/:language/erogazione/e-service/:eserviceId/:descriptorId"
                      element={<ProviderEServiceMonitoringTab eserviceName={ESERVICE_NAME} />}
                    />
                    <Route
                      path="/:language/erogazione/richieste"
                      element={<ProviderAgreementsListPage />}
                    />
                  </Routes>
                </NuqsAdapter>
              </BrowserRouter>
            </ThemeProvider>
          </I18nextProvider>
        </QueryClientProvider>
      )

      const pendingAgreementsCard = await screen.findByRole('region', {
        name: eservice.read.monitoring.versions.pendingAgreementsCard.heading,
      })
      await user.click(
        within(pendingAgreementsCard).getByRole('button', {
          name: eservice.read.monitoring.versions.pendingAgreementsCard.action,
        })
      )

      const pendingLabel = agreement.list.filters.statusField.optionLabels.PENDING
      await waitFor(() => {
        expect(window.location.pathname).toBe(`/${language}/erogazione/richieste`)
        const search = new URLSearchParams(window.location.search)
        expect(search.get('eservicesIds') ?? '').toEqual(ESERVICE_ID)
        expect(search.get('states') ?? '').toEqual('PENDING')
        expect(http.mock.calls).toEqual(
          expect.arrayContaining([
            [
              expect.stringMatching(/\/producers\/agreements$/),
              expect.objectContaining({
                params: expect.objectContaining({
                  eservicesIds: [ESERVICE_ID],
                  consumersIds: undefined,
                  states: ['PENDING'],
                }),
              }),
            ],
          ])
        )
      })
      const agreementRequests = http.mock.calls.filter(([url]) =>
        String(url).endsWith('/producers/agreements')
      )
      expect(agreementRequests.length).toBeGreaterThan(0)
      for (const [, config] of agreementRequests) {
        expect(config?.params).toEqual(
          expect.objectContaining({ eservicesIds: [ESERVICE_ID], states: ['PENDING'] })
        )
      }
    }
  )
})
