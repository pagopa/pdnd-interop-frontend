import type { ReactNode } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/mui-italia'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type * as LayoutContainers from '@/components/layout/containers'
import type {
  GetProducerEServiceMonitoringConsumerPurposesParams,
  ProducerEServiceMonitoringConsumerPurposes,
} from '@/api/api.generatedTypes'
import { ProducerServices } from '@/api/producer'
import type {
  MonitoringConsumerPurposeItem,
  MonitoringConsumerPurposes,
} from '@/api/producer/producer.types'
import { mockUseJwt } from '@/utils/testing.utils'
import { getParentRoutes, routes } from '@/router'
import ProviderDashboardConsumerEServiceDetail from '../ProviderDashboardConsumerEServiceDetail.page'
import type { ConsumerEServiceDetailOrigin } from '../consumerEServiceDetail.utils'
import itPages from '@/static/locales/it/pages.json'
import enPages from '@/static/locales/en/pages.json'
import itCommon from '@/static/locales/it/common.json'
import enCommon from '@/static/locales/en/common.json'
import itFilters from '@/static/locales/it/filters.json'
import enFilters from '@/static/locales/en/filters.json'
import itPurpose from '@/static/locales/it/purpose.json'
import enPurpose from '@/static/locales/en/purpose.json'
import { formatDateStringNumeric } from '@/utils/format.utils'

vi.unmock('react-i18next')
vi.mock('@/api/producer/producer.services', () => ({
  ProducerServices: { getEServiceMonitoringConsumerPurposes: vi.fn() },
}))

vi.mock('@/components/layout/containers', async (importOriginal) => {
  const actual = (await importOriginal()) as typeof LayoutContainers
  return {
    ...actual,
    PageContainer: ({
      isLoading,
      title,
      description,
      titleAction,
      navigation,
      children,
    }: {
      isLoading?: boolean
      title: string
      description: string
      titleAction?: ReactNode
      navigation?: { breadcrumbRouteLabelOverrides?: Record<string, string | false> }
      children: ReactNode
    }) => (
      <main>
        <div data-testid="breadcrumbs">
          {JSON.stringify(navigation?.breadcrumbRouteLabelOverrides ?? {})}
        </div>
        {!isLoading && title && <h1>{title}</h1>}
        <p>{description}</p>
        {titleAction}
        {children}
      </main>
    ),
  }
})

const ESERVICE_ID = 'eservice-1'
const DESCRIPTOR_ID = 'descriptor-2'
const CONSUMER_ID = 'consumer-1'
const OTHER_CONSUMER_ID = 'consumer-2'
const getPurposes = vi.mocked(ProducerServices.getEServiceMonitoringConsumerPurposes)
const copy = itPages.providerDashboardConsumerEServiceDetail

type Params = GetProducerEServiceMonitoringConsumerPurposesParams

// Legacy fields are deliberately present to verify that the UI ignores them.
type PurposeWithLegacyDates = MonitoringConsumerPurposeItem & {
  updatedAt?: string
  submittedAt?: string
}

const buildResponse = (
  params: Params,
  overrides: Partial<MonitoringConsumerPurposes> = {}
): MonitoringConsumerPurposes => {
  const isOther = params.consumerId === OTHER_CONSUMER_ID
  return {
    eservice: { id: ESERVICE_ID, name: 'Anagrafe nazionale' },
    version: '2',
    consumer: isOther
      ? { id: OTHER_CONSUMER_ID, name: 'Comune di Roma', kind: 'PA' }
      : { id: CONSUMER_ID, name: 'Regione Lombardia', kind: 'PA' },
    dailyCallsPerConsumer: 10000,
    customizedByAttribute: isOther
      ? undefined
      : { id: 'attr-1', name: 'Regioni', kind: 'CERTIFIED' },
    approvedDailyCalls: 9500,
    percentage: 95,
    waitingForApprovalPurposes: isOther ? 0 : 2,
    results: isOther
      ? [
          {
            purposeId: 'purpose-roma',
            title: 'Finalità Roma',
            dailyCalls: 10,
            state: 'ACTIVE',
            purposeVersionCreatedAt: '2025-02-01T10:00:00Z',
            hasPendingQuotaChange: false,
          },
        ]
      : [
          {
            purposeId: 'purpose-1',
            title: 'Verifica residenza',
            dailyCalls: 1200,
            state: 'ACTIVE',
            purposeVersionCreatedAt: '2025-03-01T10:00:00Z',
            hasPendingQuotaChange: false,
          },
          {
            purposeId: 'purpose-2',
            title: 'Controllo ISEE',
            dailyCalls: 300,
            state: 'SUSPENDED',
            suspendedByConsumer: true,
            purposeVersionCreatedAt: '2025-02-01T10:00:00Z',
            hasPendingQuotaChange: false,
          },
        ],
    pagination: {
      offset: params.offset,
      limit: params.limit,
      totalCount: isOther ? 1 : 2,
    },
    ...overrides,
  }
}

const dashboardPath = (consumerId = CONSUMER_ID) =>
  `/it/erogazione/panoramica/fruitori/${consumerId}/e-service/${ESERVICE_ID}/${DESCRIPTOR_ID}`
const monitoringPath = (consumerId = CONSUMER_ID) =>
  `/it/erogazione/e-service/${ESERVICE_ID}/${DESCRIPTOR_ID}/monitoraggio/fruitori/${consumerId}`

const GoToConsumer = ({ origin }: { origin: ConsumerEServiceDetailOrigin }) => {
  const navigate = useNavigate()
  const to = origin === 'dashboard' ? dashboardPath : monitoringPath
  return <button onClick={() => navigate(to(OTHER_CONSUMER_ID))}>switch consumer</button>
}

const GoToDashboardVersion = () => {
  const navigate = useNavigate()
  return (
    <button onClick={() => navigate(dashboardPath().replace(DESCRIPTOR_ID, 'descriptor-1'))}>
      switch version
    </button>
  )
}

const renderPage = async ({
  origin = 'dashboard',
  language = 'it',
  search = '',
  showVersionNavigation = false,
}: {
  origin?: ConsumerEServiceDetailOrigin
  language?: 'it' | 'en'
  search?: string
  showVersionNavigation?: boolean
} = {}) => {
  const i18n = createInstance()
  await i18n.init({
    lng: language,
    fallbackLng: false,
    resources: {
      it: { pages: itPages, filters: itFilters, common: itCommon, purpose: itPurpose },
      en: { pages: enPages, filters: enFilters, common: enCommon, purpose: enPurpose },
    },
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, throwOnError: true } },
  })
  const path =
    origin === 'dashboard'
      ? '/:language/erogazione/panoramica/fruitori/:consumerId/e-service/:eserviceId/:descriptorId'
      : '/:language/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/fruitori/:consumerId'
  const initial = origin === 'dashboard' ? dashboardPath() : monitoringPath()
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={theme}>
          <MemoryRouter initialEntries={[`${initial}${search}`]}>
            <NuqsTestingAdapter searchParams={search} hasMemory>
              <Routes>
                <Route
                  path={path}
                  element={
                    <>
                      <GoToConsumer origin={origin} />
                      {showVersionNavigation && <GoToDashboardVersion />}
                      <ProviderDashboardConsumerEServiceDetail origin={origin} />
                    </>
                  }
                />
              </Routes>
            </NuqsTestingAdapter>
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  )
}

const mainCalls = () => getPurposes.mock.calls.map(([params]) => params)
const breadcrumbs = () =>
  JSON.parse(screen.getByTestId('breadcrumbs').textContent ?? '{}') as Record<
    string,
    string | false
  >

describe('ProviderDashboardConsumerEServiceDetail', () => {
  beforeEach(() => {
    getPurposes.mockReset()
    getPurposes.mockImplementation(async (params) => buildResponse(params))
    mockUseJwt({ currentRoles: ['admin'] })
  })

  describe('routes', () => {
    it('registers one alias per entry point with origin-specific parent hierarchy', () => {
      expect(routes.PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL.path).toBe(
        '/erogazione/panoramica/fruitori/:consumerId/e-service/:eserviceId/:descriptorId'
      )
      expect(routes.PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL.path).toBe(
        '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/fruitori/:consumerId'
      )
      expect(getParentRoutes('PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL')).toEqual([
        'DEFAULT',
        'PROVIDE',
        'PROVIDE_DASHBOARD',
        'PROVIDE_DASHBOARD_CONSUMERS',
        'PROVIDE_DASHBOARD_CONSUMER_DETAIL',
      ])
      expect(getParentRoutes('PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL')).toEqual([
        'DEFAULT',
        'PROVIDE',
        'PROVIDE_ESERVICE_LIST',
        'PROVIDE_ESERVICE_MANAGE',
      ])
    })
  })

  it.each([
    { language: 'it', labels: itPages.providerDashboardConsumerEServiceDetail },
    { language: 'en', labels: enPages.providerDashboardConsumerEServiceDetail },
  ] as const)('renders header, summary and table in $language', async ({ language, labels }) => {
    const user = userEvent.setup()
    await renderPage({ language })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Anagrafe nazionale, V2' })
    ).toBeVisible()
    expect(screen.getByText(labels.description)).toBeInTheDocument()
    const summary = screen.getByText(labels.summary.consumer).closest('dl')!
    const entries = Array.from(summary.children)
    expect(entries.slice(0, 3).map((entry) => entry.textContent)).toEqual([
      labels.summary.consumer,
      'Regione Lombardia',
      labels.summary.threshold,
    ])
    expect(within(summary).queryByText(labels.summary.version)).not.toBeInTheDocument()
    expect(within(summary).queryByRole('link')).not.toBeInTheDocument()
    const customChip = screen.getByText(labels.summary.customizedThreshold)
    await user.hover(customChip)
    expect(
      await screen.findByRole('tooltip', {
        name: `${labels.summary.attributeKind.CERTIFIED}: Regioni`,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(labels.summary.percentageAriaLabel.replace('{{value}}', '95'))
    ).toBeInTheDocument()

    const table = screen.getByRole('table', {
      name: labels.tableAriaLabel.replace('{{name}}', 'Regione Lombardia'),
    })
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((header) => header.textContent)
    expect(headers.slice(0, 4)).toEqual([
      labels.columns.title,
      labels.columns.dailyCalls,
      labels.columns.state,
      labels.columns.purposeVersionCreatedAt,
    ])
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    expect(within(table).getByText(formatDateStringNumeric('2025-03-01T10:00:00Z'))).toBeVisible()

    //TODO FOR NOW I COMMENT THE EXPORT BUTTON TESTS

    // const exportButton = screen.getByRole('button', { name: labels.export })
    // expect(exportButton).toBeDisabled()
    // expect(exportButton).not.toHaveAttribute('aria-describedby')
    // expect(exportButton).not.toHaveAccessibleDescription()
    // expect(
    //   screen.queryByText(
    //     language === 'it'
    //       ? 'L’esportazione dei dati non è ancora disponibile.'
    //       : 'Data export is not available yet.'
    //   )
    // ).not.toBeInTheDocument()
    // exportButton.click()
    // expect(exportButton).toBeDisabled()
  })

  it.each([
    { language: 'it', labels: itPages.providerDashboardConsumerEServiceDetail },
    { language: 'en', labels: enPages.providerDashboardConsumerEServiceDetail },
  ] as const)(
    'keeps the monitoring e-service summary in $language',
    async ({ language, labels }) => {
      await renderPage({ origin: 'monitoring', language })
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Regione Lombardia' })
      ).toBeVisible()
      const summary = screen.getByText(labels.summary.eservice).closest('dl')!
      const entries = Array.from(summary.children)
      expect(entries[0]).toHaveTextContent(labels.summary.eservice)
      expect(entries[1]).toHaveTextContent(
        labels.summary.eserviceValue
          .replace('{{name}}', 'Anagrafe nazionale')
          .replace('{{version}}', '2')
      )
      expect(within(summary).queryByText(labels.summary.consumer)).not.toBeInTheDocument()
      expect(within(summary).queryByRole('link')).not.toBeInTheDocument()
    }
  )

  it('requests newest first by default with includeArchived=false', async () => {
    await renderPage()
    await screen.findByRole('table')
    expect(getPurposes).toHaveBeenCalledTimes(1)
    expect(mainCalls()[0]).toEqual(
      expect.objectContaining({
        eserviceId: ESERVICE_ID,
        descriptorId: DESCRIPTOR_ID,
        consumerId: CONSUMER_ID,
        offset: 0,
        sortBy: 'DATE_DESC',
        includeArchived: false,
      })
    )
    expect(mainCalls()[0].states).toBeUndefined()
  })

  it.each([
    { origin: 'dashboard', language: 'it', label: 'Data ricezione richiesta' },
    { origin: 'dashboard', language: 'en', label: 'Request received on' },
    { origin: 'monitoring', language: 'it', label: 'Data ricezione richiesta' },
    { origin: 'monitoring', language: 'en', label: 'Request received on' },
  ] as const)(
    'renders only the purpose version creation date in $language from $origin',
    async ({ origin, language, label }) => {
      getPurposes.mockImplementation(async (params) => {
        const response = buildResponse(params)
        const first = response.results[0]
        const { purposeVersionCreatedAt: _removed, ...withoutDate } = response.results[1]
        const results: PurposeWithLegacyDates[] = [
          {
            ...first,
            purposeVersionCreatedAt: '2025-03-15T12:00:00Z',
            updatedAt: '2024-06-10T12:00:00Z',
            submittedAt: '2023-08-20T12:00:00Z',
          },
          { ...withoutDate, updatedAt: '2024-06-10T12:00:00Z' },
          {
            ...withoutDate,
            purposeId: 'purpose-3',
            title: 'Data non definita',
            purposeVersionCreatedAt: undefined,
            submittedAt: '2023-08-20T12:00:00Z',
          },
        ]
        return {
          ...response,
          results,
          pagination: { ...response.pagination, totalCount: 3 },
        }
      })

      await renderPage({ origin, language })
      const table = await screen.findByRole('table')
      expect(within(table).getByRole('columnheader', { name: label })).toBeVisible()
      const rows = within(table).getAllByRole('row')
      expect(within(rows[1]).getAllByRole('cell')[3]).toHaveTextContent(/^15\/03\/2025$/)
      expect(within(rows[2]).getAllByRole('cell')[3]).toHaveTextContent(/^-\s*$/)
      expect(within(rows[3]).getAllByRole('cell')[3]).toHaveTextContent(/^-\s*$/)
    }
  )

  it('links each row to the provider purpose detail and shows suspension origin', async () => {
    await renderPage()
    const table = await screen.findByRole('table')
    const row = within(table).getAllByRole('row')[2]
    expect(
      within(row).getByText(itCommon.status.agreement.frontendStatus.suspendedByConsumer)
    ).toBeInTheDocument()
    expect(
      within(row).getByRole('link', {
        name: copy.goToPurpose.replace('{{title}}', 'Controllo ISEE'),
      })
    ).toHaveAttribute('href', '/it/erogazione/finalita/purpose-2')
  })

  it.each([
    { origin: 'dashboard', language: 'it', message: 'Hai una richiesta di cambio stima in attesa' },
    { origin: 'monitoring', language: 'en', message: 'You have a pending estimate change request' },
    { origin: 'dashboard', language: 'en', message: 'You have a pending estimate change request' },
    {
      origin: 'monitoring',
      language: 'it',
      message: 'Hai una richiesta di cambio stima in attesa',
    },
  ] as const)(
    'shows only true flags alongside all suspension chips from $origin in $language',
    async ({ origin, language, message }) => {
      getPurposes.mockImplementation(async (params) => {
        const response = buildResponse(params)
        const active = response.results[0]
        const suspended = response.results[1]
        return {
          ...response,
          results: [
            { ...active, hasPendingQuotaChange: true },
            { ...suspended, suspendedByProducer: true, hasPendingQuotaChange: true },
            { ...active, purposeId: 'false', title: 'False flag', hasPendingQuotaChange: false },
            {
              ...active,
              purposeId: 'false-2',
              title: 'Another false flag',
              hasPendingQuotaChange: false,
            },
          ],
          pagination: { ...response.pagination, totalCount: 4 },
        }
      })
      const user = userEvent.setup()
      await renderPage({ origin, language })
      const table = await screen.findByRole('table')
      const rows = within(table).getAllByRole('row')
      expect(within(rows[1]).getByRole('img', { name: message })).toBeInTheDocument()
      const indicator = within(rows[2]).getByRole('img', { name: message })
      const common = language === 'it' ? itCommon : enCommon
      expect(
        within(rows[2]).getByText(common.status.agreement.frontendStatus.suspendedByConsumer)
      ).toBeInTheDocument()
      expect(
        within(rows[2]).getByText(common.status.agreement.frontendStatus.suspendedByProducer)
      ).toBeInTheDocument()
      expect(within(rows[3]).queryByRole('img', { name: message })).not.toBeInTheDocument()
      expect(within(rows[4]).queryByRole('img', { name: message })).not.toBeInTheDocument()
      expect(indicator.tagName).not.toBe('BUTTON')

      await user.hover(indicator)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(message)
      await user.unhover(indicator)
      await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument())
      for (let i = 0; i < 50 && document.activeElement !== indicator; i++) await user.tab()
      expect(indicator).toHaveFocus()
      expect(await screen.findByRole('tooltip')).toHaveTextContent(message)
    }
  )

  it.each([
    {
      origin: 'dashboard',
      language: 'it',
      message: 'Hai una richiesta di cambio stima in attesa',
    },
    {
      origin: 'monitoring',
      language: 'en',
      message: 'You have a pending estimate change request',
    },
    {
      origin: 'dashboard',
      language: 'en',
      message: 'You have a pending estimate change request',
    },
    {
      origin: 'monitoring',
      language: 'it',
      message: 'Hai una richiesta di cambio stima in attesa',
    },
  ] as const)(
    'shows the localized touch tooltip in the mobile table from $origin in $language',
    async ({ origin, language, message }) => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
      try {
        getPurposes.mockImplementation(async (params) => {
          const response = buildResponse(params)
          return {
            ...response,
            results: [
              { ...response.results[0], hasPendingQuotaChange: true },
              {
                ...response.results[1],
                suspendedByProducer: true,
                hasPendingQuotaChange: true,
              },
              {
                ...response.results[0],
                purposeId: 'false',
                title: 'False flag',
                hasPendingQuotaChange: false,
              },
              {
                ...response.results[0],
                purposeId: 'false-2',
                title: 'Another false flag',
                hasPendingQuotaChange: false,
              },
            ],
            pagination: { ...response.pagination, totalCount: 4 },
          }
        })
        await renderPage({ origin, language })
        const list = await screen.findByRole('group', {
          name: (language === 'it'
            ? itPages
            : enPages
          ).providerDashboardConsumerEServiceDetail.tableAriaLabel.replace(
            '{{name}}',
            'Regione Lombardia'
          ),
        })
        expect(within(list).getByText('Controllo ISEE')).toBeInTheDocument()
        expect(
          within(list).getByText(
            (language === 'it' ? itCommon : enCommon).status.agreement.frontendStatus
              .suspendedByConsumer
          )
        ).toBeInTheDocument()
        expect(
          within(list).getByText(
            (language === 'it' ? itCommon : enCommon).status.agreement.frontendStatus
              .suspendedByProducer
          )
        ).toBeInTheDocument()
        expect(within(list).getAllByRole('img', { name: message })).toHaveLength(2)
        expect(within(list).getByText('False flag')).toBeInTheDocument()
        expect(within(list).getByText('Another false flag')).toBeInTheDocument()
        const indicator = within(list).getAllByRole('img', { name: message })[1]
        fireEvent.touchStart(indicator)
        expect(await screen.findByRole('tooltip')).toHaveTextContent(message)
        fireEvent.touchEnd(indicator)
      } finally {
        vi.unstubAllGlobals()
      }
    }
  )

  it('refreshes the pending indicator when switching versions from the dashboard', async () => {
    getPurposes.mockImplementation(async (params) => {
      const response = buildResponse(params)
      return {
        ...response,
        results: response.results.map((row, index) => ({
          ...row,
          hasPendingQuotaChange: index === 0 && params.descriptorId === DESCRIPTOR_ID,
        })),
      }
    })
    const user = userEvent.setup()
    await renderPage({ origin: 'dashboard', showVersionNavigation: true })
    const message = 'Hai una richiesta di cambio stima in attesa'
    expect(await screen.findByRole('img', { name: message })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'switch version' }))
    await waitFor(() =>
      expect(getPurposes).toHaveBeenLastCalledWith(
        expect.objectContaining({ descriptorId: 'descriptor-1' })
      )
    )
    await waitFor(() =>
      expect(screen.queryByRole('img', { name: message })).not.toBeInTheDocument()
    )
  })

  it('hides the purpose chevron for roles without access', async () => {
    mockUseJwt({ currentRoles: ['security'] })
    await renderPage()
    await screen.findByRole('table')
    expect(screen.queryByRole('link', { name: /Vedi la finalità/ })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: copy.waitingApproval.action })
    ).not.toBeInTheDocument()
    expect(screen.getByText(copy.waitingApproval.title)).toBeInTheDocument()
  })

  it('shows the waiting-for-approval warning with a filtered purposes list CTA', async () => {
    await renderPage()
    const cta = await screen.findByRole('link', { name: copy.waitingApproval.action })
    expect(screen.getByText(copy.waitingApproval.title)).toBeInTheDocument()
    expect(getPurposes).toHaveBeenCalledTimes(1)
    const url = new URL(cta.getAttribute('href') ?? '', 'http://localhost')
    expect(url.pathname).toBe('/it/erogazione/finalita')
    expect(JSON.parse(url.searchParams.get('eservicesIds') ?? '')).toEqual([
      ['Anagrafe nazionale', ESERVICE_ID],
    ])
    expect(JSON.parse(url.searchParams.get('consumersIds') ?? '')).toEqual([
      ['Regione Lombardia', CONSUMER_ID],
    ])
    expect(JSON.parse(url.searchParams.get('states') ?? '')).toEqual([
      [
        itPurpose.list.filters.statusField.optionLabels.WAITING_FOR_APPROVAL,
        'WAITING_FOR_APPROVAL',
      ],
    ])
  })

  it.each(['zero', 'missing'] as const)(
    'hides the warning when the aggregate is %s',
    async (value) => {
      getPurposes.mockImplementation(async (params) => {
        const response = buildResponse(params, { waitingForApprovalPurposes: 0 })
        if (value === 'missing') Reflect.deleteProperty(response, 'waitingForApprovalPurposes')
        return response
      })
      await renderPage()
      expect(await screen.findByRole('table')).toBeInTheDocument()
      expect(screen.queryByText(copy.waitingApproval.title)).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: copy.waitingApproval.action })
      ).not.toBeInTheDocument()
      expect(getPurposes).toHaveBeenCalledTimes(1)
    }
  )

  it('submits the search and resets the page', async () => {
    const user = userEvent.setup()
    await renderPage({ search: '?offset=10' })
    await screen.findByRole('table')
    await user.type(screen.getByRole('textbox', { name: copy.searchPlaceholder }), 'isee')
    await user.click(screen.getByRole('button', { name: itFilters.button }))
    await waitFor(() =>
      expect(mainCalls().at(-1)).toEqual(expect.objectContaining({ q: 'isee', offset: 0 }))
    )
  })

  it('hydrates state filters from the URL', async () => {
    await renderPage({ search: '?states=SUSPENDED,ACTIVE' })
    await screen.findByRole('table')
    expect(mainCalls()[0].states).toEqual(['SUSPENDED', 'ACTIVE'])
  })

  it.each([
    { language: 'it' as const, pages: itPages, filters: itFilters },
    { language: 'en' as const, pages: enPages, filters: enFilters },
  ])(
    'renders the localized drawer and selects all states with the keyboard in $language',
    async ({ language, pages, filters }) => {
      const user = userEvent.setup()
      const labels = pages.providerDashboardConsumerEServiceDetail
      await renderPage({ language })
      await screen.findByRole('table')
      const trigger = screen.getByRole('button', { name: filters.additionals.trigger })
      trigger.focus()
      await user.keyboard('{Enter}')
      const drawer = await screen.findByRole('dialog', { name: filters.additionals.title })
      expect(drawer).toHaveAccessibleDescription(filters.additionals.subtitle)
      expect(within(drawer).getByLabelText(labels.filters.includeArchived)).not.toBeChecked()
      const select = within(drawer).getByRole('combobox', { name: labels.filters.states })
      select.focus()
      await user.keyboard('{ArrowDown}')
      const all = await screen.findByRole('option', { name: labels.filters.selectAll })
      expect(all).toHaveFocus()
      await user.keyboard('{Enter}')
      for (const state of ['ACTIVE', 'SUSPENDED', 'WAITING_FOR_APPROVAL', 'REJECTED'] as const) {
        expect(
          screen.getByRole('option', { name: labels.filters.stateOptions[state] })
        ).toHaveAttribute('aria-selected', 'true')
      }
      await user.keyboard('{Escape}')
      await user.click(
        within(drawer).getByRole('button', { name: filters.additionals.actions.apply })
      )
      await waitFor(() =>
        expect(mainCalls().at(-1)?.states).toEqual([
          'ACTIVE',
          'SUSPENDED',
          'WAITING_FOR_APPROVAL',
          'REJECTED',
        ])
      )
      await waitFor(() => expect(trigger).toHaveFocus())
    }
  )

  it('renders request dates from purposeVersionCreatedAt rather than a legacy updatedAt value', async () => {
    getPurposes.mockImplementation(async (params) => {
      const response = buildResponse(params)
      return {
        ...response,
        results: response.results.map(
          (purpose): PurposeWithLegacyDates => ({
            ...purpose,
            updatedAt: '2024-06-15T12:00:00Z',
          })
        ),
      }
    })
    await renderPage()
    const table = await screen.findByRole('table')
    const row = within(table).getByText('Verifica residenza').closest('tr')!
    expect(within(row).getAllByRole('cell')[3]).toHaveTextContent(
      formatDateStringNumeric('2025-03-01T10:00:00Z')
    )
    expect(within(row).queryByText(formatDateStringNumeric('2024-06-15T12:00:00Z'))).toBeNull()
    const otherRow = within(table).getByText('Controllo ISEE').closest('tr')!
    expect(within(otherRow).getAllByRole('cell')[3]).toHaveTextContent(
      formatDateStringNumeric('2025-02-01T10:00:00Z')
    )
  })

  it('changes sort and resets the page', async () => {
    const user = userEvent.setup()
    await renderPage({ search: '?offset=10' })
    await screen.findByRole('table')
    expect(mainCalls()[0]).toEqual(expect.objectContaining({ offset: 10, sortBy: 'DATE_DESC' }))
    await user.click(screen.getByRole('button', { name: copy.sorting.DATE_DESC }))
    await user.click(screen.getByRole('menuitem', { name: copy.sorting.NAME_ASC }))
    await waitFor(() =>
      expect(mainCalls().at(-1)).toEqual(expect.objectContaining({ offset: 0, sortBy: 'NAME_ASC' }))
    )
  })

  it('uses scoped dashboard breadcrumb labels', async () => {
    await renderPage({ origin: 'dashboard' })
    await screen.findByRole('table')
    expect(breadcrumbs()).toEqual({
      PROVIDE_DASHBOARD_CONSUMER_DETAIL: itPages.providerDashboardConsumerDetail.breadcrumbLabel,
      PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL: copy.breadcrumbEService,
    })
  })

  it('uses scoped monitoring breadcrumb labels', async () => {
    await renderPage({ origin: 'monitoring' })
    await screen.findByRole('table')
    expect(breadcrumbs()).toEqual({
      PROVIDE_ESERVICE_MANAGE: copy.breadcrumbManageEService,
      PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL:
        itPages.providerDashboardConsumerDetail.breadcrumbLabel,
    })
    expect(
      within(screen.getByText(copy.summary.eservice).closest('dl')!).queryByRole('link')
    ).not.toBeInTheDocument()
  })

  it('shows a loading state while pending', async () => {
    getPurposes.mockImplementation(() => new Promise(() => {}))
    await renderPage()
    expect(await screen.findByRole('status')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it.each(['dashboard', 'monitoring'] as const)(
    'shows an error with retry in %s',
    async (origin) => {
      const user = userEvent.setup()
      getPurposes.mockRejectedValueOnce(new Error('boom'))
      await renderPage({ origin })
      expect(await screen.findByText(copy.loadError)).toBeInTheDocument()
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: copy.retry }))
      expect(await screen.findByRole('table')).toBeInTheDocument()
      expect(await screen.findByText(copy.waitingApproval.title)).toBeInTheDocument()
      expect(getPurposes).toHaveBeenCalledTimes(2)
    }
  )

  it.each([
    { origin: 'dashboard', title: 'Anagrafe nazionale, V2' },
    { origin: 'monitoring', title: copy.fallbackTitle },
  ] as const)('shows the $origin fallback when consumer is missing', async ({ origin, title }) => {
    getPurposes.mockImplementation(async (params) =>
      buildResponse(params, {
        consumer: undefined,
        waitingForApprovalPurposes: 0,
        results: [],
        pagination: { offset: 0, limit: 10, totalCount: 0 },
      })
    )
    await renderPage({ origin })
    expect(await screen.findByText(copy.noRelationship)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText(copy.waitingApproval.title)).not.toBeInTheDocument()
  })

  it.each(['dashboard', 'monitoring'] as const)(
    'shows an empty purposes panel and recovers after clearing search from %s',
    async (origin) => {
      const user = userEvent.setup()
      getPurposes.mockImplementation(async (params) =>
        params.q
          ? buildResponse(params, {
              results: [],
              pagination: { offset: 0, limit: 10, totalCount: 0 },
            })
          : buildResponse(params)
      )
      await renderPage({ origin, search: '?q=missing' })
      const message = await screen.findByText(copy.empty)
      expect(message.closest('[role="status"]')).toContainElement(
        screen.getByTestId('ErrorOutlineIcon')
      )
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      expect(screen.queryByRole('columnheader')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: itFilters.remove }))
      expect(await screen.findByRole('table')).toBeInTheDocument()
    }
  )

  it('does not show the previous consumer data when the consumer changes', async () => {
    const user = userEvent.setup()
    let resolveOther: (value: ProducerEServiceMonitoringConsumerPurposes) => void = () => {}
    getPurposes.mockImplementation((params) =>
      params.consumerId === OTHER_CONSUMER_ID
        ? new Promise((resolve) => {
            resolveOther = () => resolve(buildResponse(params))
          })
        : Promise.resolve(buildResponse(params))
    )
    await renderPage({ origin: 'monitoring' })
    await screen.findByRole('heading', { level: 1, name: 'Regione Lombardia' })
    await user.click(screen.getByRole('button', { name: 'switch consumer' }))
    await waitFor(() => expect(screen.queryByText('Verifica residenza')).not.toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
    expect(screen.queryByText(copy.waitingApproval.title)).not.toBeInTheDocument()
    resolveOther(buildResponse({} as Params))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Comune di Roma' })
    ).toBeInTheDocument()
    expect(screen.getByText('Finalità Roma')).toBeInTheDocument()
  })
})
