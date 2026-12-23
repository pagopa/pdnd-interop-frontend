import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type Resource } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { AgreementServices } from '@/api/agreement'
import { ProducerServices } from '@/api/producer'
import type { MonitoringArchivingRow } from '@/api/api.generatedTypes'
import { mockUseJwt } from '@/utils/testing.utils'
import ProviderAgreementsListPage from '@/pages/ProviderAgreementsListPage/ProviderAgreementsList.page'
import { ProviderDashboardArchivingTable } from '../components/ProviderDashboardArchivingTable'

vi.unmock('react-i18next')

const firstEService = { id: 'eservice-archiving-a', name: 'First service' }
const secondEService = { id: 'eservice-archiving-b', name: 'Second service – Città / 2 & "Test"' }
const archivingRows: MonitoringArchivingRow[] = [
  {
    eservice: firstEService,
    descriptorId: 'descriptor-a',
    version: '1',
    consumersCount: 2,
    archivableOn: '2026-12-01',
  },
  {
    eservice: secondEService,
    descriptorId: 'descriptor-b',
    version: '7',
    consumersCount: 4,
    archivableOn: '2026-12-02',
  },
]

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

describe('dashboard archiving row navigation integration', () => {
  beforeEach(() => {
    mockUseJwt({ currentRoles: ['admin'] })
    vi.spyOn(ProducerServices, 'getDashboardArchiving').mockResolvedValue({
      results: archivingRows,
      pagination: { offset: 0, limit: 5, totalCount: archivingRows.length },
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('navigates to received requests with the selected e-service filter and API parameter', async () => {
    const agreementList = vi
      .spyOn(AgreementServices, 'getProducerAgreementsList')
      .mockResolvedValue({
        results: [],
        pagination: { offset: 0, limit: 10, totalCount: 0 },
      })
    vi.spyOn(AgreementServices, 'getProducerEServiceList').mockResolvedValue({
      results: [firstEService, secondEService],
      pagination: { offset: 0, limit: 50, totalCount: 2 },
    })
    vi.spyOn(AgreementServices, 'getConsumers').mockResolvedValue({
      results: [],
      pagination: { offset: 0, limit: 50, totalCount: 0 },
    })

    const i18n = createInstance()
    await i18n.init({
      lng: 'it',
      fallbackLng: false,
      resources,
      interpolation: { escapeValue: false },
    })
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })
    const user = userEvent.setup()

    window.history.replaceState(null, '', '/it/erogazione/panoramica')
    render(
      <QueryClientProvider client={client}>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider theme={theme}>
            <BrowserRouter>
              <NuqsAdapter>
                <Routes>
                  <Route
                    path="/:language/erogazione/panoramica"
                    element={<ProviderDashboardArchivingTable />}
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

    const secondRow = (await screen.findByText(secondEService.name)).closest('tr')
    expect(secondRow).not.toBeNull()
    await user.click(
      within(secondRow!).getByRole('button', {
        name: `Vai alle richieste di fruizione ricevute per ${secondEService.name}`,
      })
    )

    await waitFor(() => {
      expect(window.location.pathname).toBe('/it/erogazione/richieste')
      const search = new URLSearchParams(window.location.search)
      expect(search.get('eservicesIds') ?? '').toEqual(secondEService.id)
      expect([...search.keys()]).toEqual(['eservicesIds'])
    })

    // The destination parses the deeplink into its autocomplete filter and the filtered
    // identifier reaches the actual agreements query service (not descriptor/version data).
    expect(await screen.findByText(secondEService.name)).toBeInTheDocument()
    await waitFor(() =>
      expect(agreementList).toHaveBeenCalledWith(
        expect.objectContaining({
          eservicesIds: [secondEService.id],
          consumersIds: undefined,
          states: ['ACTIVE', 'ARCHIVED', 'PENDING', 'SUSPENDED', 'REJECTED'],
        })
      )
    )
    for (const [params] of agreementList.mock.calls) {
      if (params?.eservicesIds?.length) {
        expect(params.eservicesIds).toEqual([secondEService.id])
        expect(params).not.toHaveProperty('descriptorId')
        expect(params).not.toHaveProperty('version')
        expect(params).not.toHaveProperty('versions')
      }
    }

    client.clear()
  })
})
