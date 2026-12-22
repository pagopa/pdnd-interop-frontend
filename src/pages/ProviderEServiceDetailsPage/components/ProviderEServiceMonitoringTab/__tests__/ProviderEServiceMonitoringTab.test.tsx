import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { ThemeProvider } from '@mui/material'
import { theme } from '@pagopa/interop-fe-commons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import * as router from '@/router'
import { ProducerServices } from '@/api/producer'
import type { ProducerEServiceMonitoring } from '@/api/api.generatedTypes'
import { mockUseJwt } from '@/utils/testing.utils'
import { formatDateStringNumeric, formatThousands } from '@/utils/format.utils'
import itEservice from '@/static/locales/it/eservice.json'
import enEservice from '@/static/locales/en/eservice.json'
import itAgreement from '@/static/locales/it/agreement.json'
import enAgreement from '@/static/locales/en/agreement.json'
import itPurpose from '@/static/locales/it/purpose.json'
import enPurpose from '@/static/locales/en/purpose.json'
import itShared from '@/static/locales/it/shared-components.json'
import enShared from '@/static/locales/en/shared-components.json'
import {
  getMockProducerEServiceMonitoring,
  getMockProducerEServiceMonitoringArchiving,
  getMockProducerEServiceMonitoringSaturation,
} from '../../../../../../__mocks__/data/producer-monitoring.mocks'
import { ProviderEServiceMonitoringTab } from '../ProviderEServiceMonitoringTab'
import { ProviderEServiceMonitoringConsumersTable } from '../ProviderEServiceMonitoringConsumersTable'

vi.unmock('react-i18next')

const ESERVICE_ID = '10000000-0000-4000-8000-000000000001'
const ESERVICE_NAME = 'E-service / dati & sicurezza'
const DESCRIPTOR_ID = '20000000-0000-4000-8000-000000001001'
const OLDEST_DESCRIPTOR_ID = '20000000-0000-4000-8000-000000000099'

const navigateMock = vi.fn()
const getMonitoring = vi.spyOn(ProducerServices, 'getEServiceMonitoring')
const getSaturation = vi.spyOn(ProducerServices, 'getEServiceMonitoringSaturation')
const getArchiving = vi.spyOn(ProducerServices, 'getEServiceMonitoringArchiving')

const copy = itEservice.read.monitoring

const renderTab = async ({
  language = 'it',
  descriptorId = DESCRIPTOR_ID,
  eserviceName = ESERVICE_NAME,
  dailyCallsPerConsumer = 2000,
}: {
  language?: 'it' | 'en'
  descriptorId?: string
  eserviceName?: string | null
  dailyCallsPerConsumer?: number | null
} = {}) => {
  vi.spyOn(router, 'useParams').mockReturnValue({ eserviceId: ESERVICE_ID, descriptorId })
  const i18n = createInstance()
  await i18n.init({
    lng: language,
    fallbackLng: false,
    resources: {
      it: {
        eservice: itEservice,
        agreement: itAgreement,
        purpose: itPurpose,
        'shared-components': itShared,
      },
      en: {
        eservice: enEservice,
        agreement: enAgreement,
        purpose: enPurpose,
        'shared-components': enShared,
      },
    },
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  const view = () => (
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={theme}>
          <MemoryRouter>
            <NuqsAdapter>
              <ProviderEServiceMonitoringTab
                eserviceName={eserviceName ?? undefined}
                dailyCallsPerConsumer={dailyCallsPerConsumer ?? undefined}
              />
            </NuqsAdapter>
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  )
  const result = render(view())
  return { ...result, client, rerenderTab: () => result.rerender(view()) }
}

const getConsumersTable = (labels = copy) =>
  screen.getByRole('table', { name: labels.consumers.title })
const getArchivingTable = (labels = copy) =>
  screen.getByRole('table', { name: labels.archiving.title })
const waitForData = async (labels = copy) => {
  await screen.findByText(labels.versions.byKindCard.heading)
  await waitFor(() => expect(within(getConsumersTable(labels)).getAllByRole('row')).toHaveLength(6))
  await waitFor(() => expect(within(getArchivingTable(labels)).getAllByRole('row')).toHaveLength(3))
}

describe('ProviderEServiceMonitoringTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseJwt({ currentRoles: ['admin'] })
    vi.spyOn(router, 'useNavigate').mockReturnValue(navigateMock)
    getMonitoring.mockImplementation(async (params) => getMockProducerEServiceMonitoring(params))
    getSaturation.mockImplementation(async (params) =>
      getMockProducerEServiceMonitoringSaturation(params)
    )
    getArchiving.mockImplementation(async (params) =>
      getMockProducerEServiceMonitoringArchiving(params)
    )
  })

  it('requests the selected e-service/descriptor and uses them in the query keys', async () => {
    const { client } = await renderTab()
    await waitForData()

    const monitoringParams = { eserviceId: ESERVICE_ID, descriptorId: DESCRIPTOR_ID }
    const archivingParams = { eserviceId: ESERVICE_ID, offset: 0, limit: 50 }
    expect(getMonitoring).toHaveBeenCalledExactlyOnceWith(monitoringParams)
    expect(getSaturation).toHaveBeenCalledExactlyOnceWith(monitoringParams)
    expect(getArchiving).toHaveBeenCalledExactlyOnceWith(archivingParams)
    expect(
      client
        .getQueryCache()
        .getAll()
        .map(({ queryKey }) => queryKey)
    ).toEqual(
      expect.arrayContaining([
        ['ProducerGetEServiceMonitoring', monitoringParams],
        ['ProducerGetEServiceMonitoringSaturation', monitoringParams],
        ['ProducerGetEServiceMonitoringArchiving', archivingParams],
      ])
    )
  })

  it('refetches descriptor blocks on version changes without displaying previous-version metrics', async () => {
    const { rerenderTab } = await renderTab()
    await waitForData()
    let resolveMonitoring!: (data: ProducerEServiceMonitoring) => void
    getMonitoring.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMonitoring = resolve
        })
    )
    vi.spyOn(router, 'useParams').mockReturnValue({
      eserviceId: ESERVICE_ID,
      descriptorId: OLDEST_DESCRIPTOR_ID,
    })

    rerenderTab()

    await waitFor(() =>
      expect(getMonitoring).toHaveBeenLastCalledWith({
        eserviceId: ESERVICE_ID,
        descriptorId: OLDEST_DESCRIPTOR_ID,
      })
    )
    expect(screen.getAllByRole('status', { name: copy.cards.loading })).toHaveLength(2)
    expect(
      screen.queryByRole('region', {
        name: copy.consumption.consumptionCard.heading,
      })
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(getSaturation).toHaveBeenLastCalledWith({
        eserviceId: ESERVICE_ID,
        descriptorId: OLDEST_DESCRIPTOR_ID,
      })
    )
    resolveMonitoring(
      getMockProducerEServiceMonitoring({
        eserviceId: ESERVICE_ID,
        descriptorId: OLDEST_DESCRIPTOR_ID,
      })
    )
    await waitForData()
    const consumption = screen.getByRole('region', {
      name: copy.consumption.consumptionCard.heading,
    })
    expect(within(consumption).getByText('12%')).toBeInTheDocument()
    expect(within(consumption).queryByText('77%')).not.toBeInTheDocument()
    // Archiving is e-service-wide, so version changes must not refetch it.
    expect(getArchiving).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['it', itEservice],
    ['en', enEservice],
  ] as const)('renders sections, cards and tables in %s', async (language, resource) => {
    const labels = resource.read.monitoring
    await renderTab({ language })
    await waitForData(labels)

    expect(screen.getByRole('heading', { level: 2, name: labels.consumption.title })).toBeVisible()
    expect(screen.getByText(labels.consumption.description)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: labels.versions.title })).toBeVisible()
    for (const heading of [
      labels.consumption.consumptionCard.heading,
      labels.consumption.newPurposesCard.heading,
      labels.consumption.quotaChangesCard.heading,
      labels.versions.byVersionCard.heading,
      labels.versions.byKindCard.heading,
      labels.versions.pendingAgreementsCard.heading,
    ]) {
      expect(screen.getByRole('region', { name: heading })).toBeInTheDocument()
    }
    const versionCard = screen.getByRole('region', { name: labels.versions.byVersionCard.heading })
    expect(
      within(versionCard).getByText(language === 'en' ? 'total consumers' : 'fruitori totali')
    ).toBeVisible()
    expect(
      within(versionCard).queryByText(language === 'en' ? 'consumers' : 'fruitori', { exact: true })
    ).not.toBeInTheDocument()
    expect(screen.getByText(labels.versions.byKindCard.pa)).toBeInTheDocument()
    expect(screen.getByText(labels.consumers.title)).toBeInTheDocument()
    expect(screen.getByText(labels.archiving.title)).toBeInTheDocument()

    const consumersHeaders = within(getConsumersTable(labels))
      .getAllByRole('columnheader')
      .map((header) => header.textContent)
    expect(consumersHeaders.slice(0, 5)).toEqual([
      labels.consumers.columns.consumer,
      labels.consumers.columns.purposes,
      labels.consumers.columns.percentage,
      labels.consumers.columns.calls,
      labels.consumers.columns.callsToApprove,
    ])
    const archivingHeaders = within(getArchivingTable(labels))
      .getAllByRole('columnheader')
      .map((header) => header.textContent)
    expect(archivingHeaders.slice(0, 3)).toEqual([
      labels.archiving.columns.version,
      labels.archiving.columns.consumers,
      labels.archiving.columns.archivableOn,
    ])
  })

  it('renders the five preview rows sorted by percentage with valid phrasing markup', async () => {
    await renderTab()
    await waitForData()

    const expected = getMockProducerEServiceMonitoringSaturation({
      eserviceId: ESERVICE_ID,
      descriptorId: DESCRIPTOR_ID,
      offset: 0,
      limit: 5,
      sortBy: 'PERCENTAGE_DESC',
    }).results
    const rows = within(getConsumersTable()).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(5)
    rows.forEach((row, index) => {
      const item = expected[index]
      expect(within(row).getByText(item.consumer.name)).toBeInTheDocument()
      expect(
        within(row).getByText(
          `${formatThousands(item.approvedDailyCalls)} / ${formatThousands(item.dailyCallsPerConsumer)}`
        )
      ).toBeInTheDocument()
      expect(row.querySelector('p p, p div')).toBeNull()
    })
    within(getArchivingTable())
      .getAllByRole('row')
      .forEach((row) => expect(row.querySelector('p p, p div')).toBeNull())
  })

  it('opens the consumer e-service detail from the preview chevron with the actual ids', async () => {
    const user = userEvent.setup()
    await renderTab()
    await waitForData()

    const [firstRow] = within(getConsumersTable()).getAllByRole('row').slice(1)
    const name = within(firstRow).getAllByText(/./)[0].textContent ?? ''
    const expected = getMockProducerEServiceMonitoringSaturation({
      eserviceId: ESERVICE_ID,
      descriptorId: DESCRIPTOR_ID,
      offset: 0,
      limit: 5,
      sortBy: 'PERCENTAGE_DESC',
    }).results[0]
    expect(name).toBe(expected.consumer.name)
    await user.click(
      within(firstRow).getByRole('button', {
        name: copy.consumers.viewConsumerAriaLabel.replace('{{name}}', expected.consumer.name),
      })
    )
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith(
      'PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL',
      {
        params: {
          eserviceId: ESERVICE_ID,
          descriptorId: DESCRIPTOR_ID,
          consumerId: expected.consumer.id,
        },
      }
    )
  })

  it('hides the consumer chevron when the consumer e-service detail route is not accessible', async () => {
    mockUseJwt({ currentRoles: [] })
    await renderTab()
    await waitForData()

    expect(
      within(getConsumersTable()).queryByRole('button', {
        name: new RegExp(`^${copy.consumers.viewConsumerAriaLabel.replace('{{name}}', '')}`),
      })
    ).not.toBeInTheDocument()
    expect(within(getConsumersTable()).queryByTestId('ChevronRightIcon')).not.toBeInTheDocument()
  })

  it.each([
    {
      language: 'it',
      labels: itEservice.read.monitoring,
      notices: [
        'L’esportazione dei dati non è ancora disponibile.',
        'L’elenco delle finalità non permette ancora di filtrare per versione e tipo di richiesta.',
      ],
    },
    {
      language: 'en',
      labels: enEservice.read.monitoring,
      notices: [
        'Data export is not available yet.',
        'The purpose list cannot yet be filtered by version and request type.',
      ],
    },
  ] as const)(
    'keeps export disabled and opens the full consumers list in $language',
    async ({ language, labels, notices }) => {
      const user = userEvent.setup()
      await renderTab({ language })
      await waitForData(labels)

      const viewAllButton = screen.getByRole('button', { name: labels.consumers.viewAll })
      expect(viewAllButton).toBeEnabled()
      await user.click(viewAllButton)
      expect(navigateMock).toHaveBeenCalledExactlyOnceWith(
        'PROVIDE_ESERVICE_MONITORING_CONSUMERS',
        {
          params: { eserviceId: ESERVICE_ID, descriptorId: DESCRIPTOR_ID },
        }
      )

      expect(
        screen.queryByRole('button', { name: labels.consumption.export })
      ).not.toBeInTheDocument()

      for (const notice of notices) expect(screen.queryByText(notice)).not.toBeInTheDocument()
    }
  )

  it.each(['admin', 'api', 'support', 'viewer'] as const)(
    'opens waiting purposes from both cards for %s without requiring the e-service name',
    async (role) => {
      mockUseJwt({ currentRoles: [role] })
      const user = userEvent.setup()
      await renderTab({ eserviceName: null })
      await waitForData()

      for (const card of [copy.consumption.newPurposesCard, copy.consumption.quotaChangesCard]) {
        const region = screen.getByRole('region', { name: card.heading })
        const button = within(region).getByRole('button', { name: card.action })
        expect(button).toBeEnabled()
        await user.click(button)
        expect(navigateMock).toHaveBeenLastCalledWith('PROVIDE_PURPOSE_LIST', {
          urlParams: {
            eservicesIds: ESERVICE_ID,
            states: 'WAITING_FOR_APPROVAL',
          },
        })
      }
      expect(navigateMock).toHaveBeenCalledTimes(2)
    }
  )

  it.each([{ roles: ['security'] }, { roles: [] }] as const)(
    'hides both purposes CTAs for inaccessible roles $roles',
    async ({ roles }) => {
      mockUseJwt({ currentRoles: [...roles] })
      await renderTab()
      await waitForData()

      for (const card of [copy.consumption.newPurposesCard, copy.consumption.quotaChangesCard]) {
        expect(
          within(screen.getByRole('region', { name: card.heading })).queryByRole('button')
        ).not.toBeInTheDocument()
      }
      expect(navigateMock).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['it', itEservice, itAgreement],
    ['en', enEservice, enAgreement],
  ] as const)(
    'opens the agreement list with localized filters in %s',
    async (language, eservice, _agreement) => {
      const user = userEvent.setup()
      await renderTab({ language })
      await waitForData(eservice.read.monitoring)

      const pendingAgreementsCard = screen.getByRole('region', {
        name: eservice.read.monitoring.versions.pendingAgreementsCard.heading,
      })
      await user.click(
        within(pendingAgreementsCard).getByRole('button', {
          name: eservice.read.monitoring.versions.pendingAgreementsCard.action,
        })
      )
      expect(navigateMock).toHaveBeenCalledExactlyOnceWith('PROVIDE_AGREEMENT_LIST', {
        urlParams: {
          eservicesIds: ESERVICE_ID,
          states: 'PENDING',
        },
      })
    }
  )

  it('hides the agreements CTA until the e-service name is available', async () => {
    await renderTab({ eserviceName: null })
    await waitForData()

    expect(
      within(
        screen.getByRole('region', { name: copy.versions.pendingAgreementsCard.heading })
      ).queryByRole('button', { name: copy.versions.pendingAgreementsCard.action })
    ).not.toBeInTheDocument()
  })

  it('hides the agreements CTA for roles without access to the agreement list', async () => {
    mockUseJwt({ currentRoles: ['security'] })
    await renderTab()
    await waitForData()

    expect(
      within(
        screen.getByRole('region', { name: copy.versions.pendingAgreementsCard.heading })
      ).queryByRole('button', { name: copy.versions.pendingAgreementsCard.action })
    ).not.toBeInTheDocument()
  })

  it('opens the archiving consumers page for each selected version', async () => {
    const user = userEvent.setup()
    await renderTab()
    await waitForData()

    const [oldestRow, currentRow] = within(getArchivingTable()).getAllByRole('row').slice(1)
    const results = getMockProducerEServiceMonitoringArchiving({
      eserviceId: ESERVICE_ID,
      offset: 0,
      limit: 10,
    }).results
    expect(within(oldestRow).getByText('Versione 0')).toBeInTheDocument()
    expect(
      within(oldestRow).getByText(formatDateStringNumeric('2026-12-01T00:00:00Z'))
    ).toBeInTheDocument()

    for (const [index, row, version] of [
      [0, oldestRow, '0'],
      [1, currentRow, '1'],
    ] as const) {
      const button = within(row).getByRole('button', {
        name: copy.archiving.viewConsumersAriaLabel.replace(
          '{{version}}',
          copy.archiving.version.replace('{{version}}', version)
        ),
      })
      expect(button).toBeEnabled()
      await user.click(button)
      expect(navigateMock).toHaveBeenLastCalledWith(
        'PROVIDE_ESERVICE_MONITORING_ARCHIVING_VERSIONS_CONSUMERS',
        { params: { eserviceId: ESERVICE_ID, descriptorId: results[index].descriptorId } }
      )
    }
    expect(navigateMock).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['it', itEservice],
    ['en', enEservice],
  ] as const)(
    'leaves a missing version blank with a disabled generic chevron in %s',
    async (language, resource) => {
      const labels = resource.read.monitoring
      getArchiving.mockResolvedValue({
        results: [
          {
            eservice: { id: ESERVICE_ID, name: 'Anagrafe Nazionale' },
            consumersCount: 7,
            archivableOn: '2027-03-01T00:00:00Z',
          },
        ],
        pagination: { offset: 0, limit: 10, totalCount: 1 },
      })
      await renderTab({ language })

      const table = await screen.findByRole('table', { name: labels.archiving.title })
      const button = await within(table).findByRole('button', {
        name: labels.archiving.viewConsumersUnnumberedAriaLabel,
      })
      expect(button).toBeDisabled()
      const row = within(table).getAllByRole('row')[1]
      expect(within(row).getAllByRole('cell')[0]).toHaveTextContent(/^$/)
      expect(row).not.toHaveTextContent('Tutte le versioni')
      expect(row).not.toHaveTextContent('Whole e-service')
      expect(row).not.toHaveTextContent('undefined')
      expect(navigateMock).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['it', 'desktop'],
    ['it', 'mobile'],
    ['en', 'desktop'],
    ['en', 'mobile'],
  ] as const)('renders archiving chips in %s on %s', async (language, viewport) => {
    if (viewport === 'mobile') {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    }
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 12, 23, 55))
    try {
      const { archiving } = (language === 'en' ? enEservice : itEservice).read.monitoring
      const days = [11, 12, 13, 22, 23]
      getArchiving.mockResolvedValue({
        results: days.map((day, index) => ({
          eservice: { id: ESERVICE_ID, name: 'Anagrafe Nazionale' },
          descriptorId: `version-${index}`,
          version: String(index),
          consumersCount: 0,
          archivableOn: new Date(2026, 10, day, 0, 5).toISOString(),
        })),
        pagination: { offset: 0, limit: 10, totalCount: days.length },
      })
      await renderTab({ language })
      const table = await screen.findByRole(viewport === 'mobile' ? 'group' : 'table', {
        name: archiving.title,
        busy: false,
      })
      const dateCells =
        viewport === 'mobile'
          ? within(table).getAllByRole('definition', { name: archiving.columns.archivableOn })
          : within(table)
              .getAllByRole('row')
              .slice(1)
              .map((row) => within(row).getAllByRole('cell')[2])
      const expected = [
        archiving.relative.pastDue,
        archiving.relative.today,
        archiving.relative.inDays_one.replace('{{count}}', '1'),
        archiving.relative.inDays_other.replace('{{count}}', '10'),
        archiving.relative.inDays_other.replace('{{count}}', '11'),
      ]
      expect(dateCells).toHaveLength(expected.length)
      dateCells.forEach((cell, index) => {
        const chip = within(cell).getByText(expected[index]).closest('.MuiChip-root')
        expect(chip).toHaveClass(index === 4 ? 'MuiChip-colorInfo' : 'MuiChip-colorError')
        expect(chip?.previousElementSibling).toHaveTextContent(`${days[index]}/11/2026`)
        expect(cell.querySelector('p p, p div')).toBeNull()
      })
    } finally {
      vi.useRealTimers()
      if (viewport === 'mobile') vi.unstubAllGlobals()
    }
  })

  it('opens a populated monitoring tab for the archived version fixture', async () => {
    await renderTab({ descriptorId: OLDEST_DESCRIPTOR_ID })
    await waitForData()

    expect(getMonitoring).toHaveBeenCalledWith({
      eserviceId: ESERVICE_ID,
      descriptorId: OLDEST_DESCRIPTOR_ID,
    })
    const [oldestRow] = within(getArchivingTable()).getAllByRole('row').slice(1)
    expect(
      within(oldestRow).getByRole('button', {
        name: copy.archiving.viewConsumersAriaLabel.replace(
          '{{version}}',
          copy.archiving.version.replace('{{version}}', '0')
        ),
      })
    ).toBeEnabled()
  })

  it('shows loading states without stale or zero values', async () => {
    const pending = () => new Promise<never>(() => undefined)
    getMonitoring.mockImplementation(pending)
    getSaturation.mockImplementation(pending)
    getArchiving.mockImplementation(pending)
    await renderTab()

    expect(screen.getAllByRole('status', { name: copy.cards.loading })).toHaveLength(2)
    expect(screen.getByRole('status', { name: copy.consumers.loading })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: copy.archiving.loading })).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: copy.consumption.consumptionCard.heading })
    ).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumers.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumption.newPurposesCard.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumption.quotaChangesCard.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.versions.pendingAgreementsCard.empty)).not.toBeInTheDocument()
  })

  it.each([
    ['it', itEservice],
    ['en', enEservice],
  ] as const)('renders an empty consumer panel in %s', async (language, resource) => {
    const labels = resource.read.monitoring
    getSaturation.mockImplementation(async (params) => ({
      ...getMockProducerEServiceMonitoringSaturation(params),
      results: [],
      pagination: { offset: 0, limit: 5, totalCount: 0 },
    }))
    getArchiving.mockResolvedValue({
      results: [],
      pagination: { offset: 0, limit: 10, totalCount: 0 },
    })
    await renderTab({ language })

    const message = await screen.findByText(labels.consumers.empty)
    const section = screen.getByRole('region', { name: labels.consumers.title })
    expect(within(section).getByText(labels.consumers.description)).toBeInTheDocument()
    expect(within(section).queryByRole('table')).not.toBeInTheDocument()
    expect(within(section).queryByRole('columnheader')).not.toBeInTheDocument()
    expect(within(section).queryByRole('row')).not.toBeInTheDocument()
    expect(within(section).queryByRole('navigation')).not.toBeInTheDocument()
    expect(message.closest('[role="status"]')).toBeInTheDocument()
    expect(within(section).queryByText(itShared.table.noResultsTitle)).not.toBeInTheDocument()
    expect(within(section).queryByText(enShared.table.noResultsTitle)).not.toBeInTheDocument()
    const archiveMessage = await screen.findByText(labels.archiving.empty)
    const archive = screen.getByRole('region', { name: labels.archiving.title })
    expect(archiveMessage.closest('[role="status"]')).toContainElement(
      within(archive).getByTestId('ErrorOutlineIcon')
    )
    expect(within(archive).queryByRole('table')).not.toBeInTheDocument()
    expect(within(archive).queryByRole('columnheader')).not.toBeInTheDocument()
    expect(within(archive).queryByRole('row')).not.toBeInTheDocument()
  })

  it.each([
    ['it', 0, 'chiamate API/giorno'],
    ['it', 1, 'chiamata API/giorno'],
    ['it', 2000, 'chiamate API/giorno'],
    ['en', 0, 'API calls/day'],
    ['en', 1, 'API call/day'],
    ['en', 2000, 'API calls/day'],
  ] as const)('renders empty cards in %s (%i)', async (language, count, unit) => {
    const labels = (language === 'it' ? itEservice : enEservice).read.monitoring
    const total = language === 'it' ? '0 / 50.000' : '0 / 50,000'
    const perConsumer = count === 2000 && language === 'en' ? '2,000' : String(count)
    getMonitoring.mockImplementation(async (params) => ({
      ...getMockProducerEServiceMonitoring(params),
      approvedDailyCalls: 0,
      percentage: 0,
      dailyCallsTotal: 50000,
      waitingForApprovalNewPurposes: 0,
      waitingForApprovalQuotaChanges: 0,
      pendingAgreements: 0,
      consumersByVersion: {
        total: 0,
        versions: [{ descriptorId: DESCRIPTOR_ID, version: '1', consumersCount: 0 }],
        olderVersionsConsumersCount: 0,
        medianUpgradeDays: 0,
      },
      consumersByKind: { total: 0, pa: 0, gspScp: 0, private: 0 },
    }))
    await renderTab({ language, dailyCallsPerConsumer: count })
    await waitForData(labels)

    const consumption = screen.getByRole('region', {
      name: labels.consumption.consumptionCard.heading,
    })
    expect(within(consumption).getByText('0%')).toBeVisible()
    expect(within(consumption).getByText(total)).toBeVisible()
    expect(
      within(consumption).getByText(labels.consumption.consumptionCard.description)
    ).toBeVisible()
    const consumers = screen.getByRole('region', { name: labels.versions.byVersionCard.heading })
    expect(within(consumers).getByText('0')).toBeVisible()
    expect(
      within(consumers).getAllByText(language === 'en' ? '0 consumers' : '0 fruitori')
    ).toHaveLength(2)
    expect(within(consumers).getByText(language === 'en' ? 'consumers' : 'fruitori')).toBeVisible()
    expect(
      within(consumers).queryByText(language === 'en' ? 'total consumers' : 'fruitori totali')
    ).not.toBeInTheDocument()
    expect(
      within(consumers).getByRole('img', {
        name: language === 'en' ? 'consumers: 0' : 'fruitori: 0',
      })
    ).toBeInTheDocument()
    expect(within(consumers).getByText(labels.versions.byVersionCard.olderVersions)).toBeVisible()
    expect(within(consumers).getByText(labels.versions.byVersionCard.latestVersion)).toBeVisible()
    expect(within(consumers).queryByText(/Version[ei] 1/)).not.toBeInTheDocument()
    expect(within(consumers).queryByText(/^(Tempo mediano|Median time)/)).not.toBeInTheDocument()
    for (const card of [consumption, consumers]) {
      const chart = within(card).getByRole('img')
      await waitFor(() => {
        const arcs = Array.from(chart.querySelectorAll('path.MuiPieArc-root')).filter((arc) =>
          /a/i.test(arc.getAttribute('d') ?? '')
        )
        expect(arcs).toHaveLength(1)
        expect(arcs[0]).toHaveAttribute('fill', theme.palette.grey[200])
      })
    }
    const kinds = screen.getByRole('region', { name: labels.versions.byKindCard.heading })
    expect(within(kinds).getAllByText('0')).toHaveLength(3)
    for (const label of [
      labels.versions.byKindCard.pa,
      labels.versions.byKindCard.gspScp,
      labels.versions.byKindCard.private,
    ]) {
      expect(within(kinds).getByText(label)).toBeVisible()
    }
    expect(
      within(kinds).queryByText(labels.versions.byKindCard.total.replace('{{total}}', '0'))
    ).not.toBeInTheDocument()
    const purposes = screen.getByRole('region', {
      name: labels.consumption.newPurposesCard.heading,
    })
    expect(
      within(purposes).getByText(labels.consumption.newPurposesCard.thresholdHeading)
    ).toBeVisible()
    expect(within(purposes).getByText(perConsumer)).toBeVisible()
    expect(within(purposes).getByText(unit)).toBeVisible()
    for (const [heading, message, hasCheck] of [
      [labels.consumption.newPurposesCard.heading, labels.consumption.newPurposesCard.empty, true],
      [
        labels.consumption.quotaChangesCard.heading,
        labels.consumption.quotaChangesCard.empty,
        false,
      ],
      [
        labels.versions.pendingAgreementsCard.heading,
        labels.versions.pendingAgreementsCard.empty,
        true,
      ],
    ] as const) {
      const card = screen.getByRole('region', { name: heading })
      expect(within(card).getByText(message)).toBeVisible()
      if (heading !== labels.consumption.newPurposesCard.heading || count !== 0) {
        expect(within(card).queryByText('0')).not.toBeInTheDocument()
      }
      expect(within(card).queryByRole('button')).not.toBeInTheDocument()
      expect(within(card).queryByRole('img')).not.toBeInTheDocument()
      if (hasCheck) {
        expect(within(card).getByTestId('CheckRoundedIcon').parentElement).toHaveAttribute(
          'aria-hidden',
          'true'
        )
      } else {
        expect(within(card).queryByTestId('CheckRoundedIcon')).not.toBeInTheDocument()
      }
    }
  })

  it.each([
    ['waitingForApprovalNewPurposes', copy.consumption.newPurposesCard],
    ['waitingForApprovalQuotaChanges', copy.consumption.quotaChangesCard],
    ['pendingAgreements', copy.versions.pendingAgreementsCard],
  ] as const)('handles zero %s alone', async (field, emptyCard) => {
    getMonitoring.mockImplementation(async (params) => ({
      ...getMockProducerEServiceMonitoring(params),
      [field]: 0,
    }))
    await renderTab()

    const card = await screen.findByRole('region', { name: emptyCard.heading })
    expect(within(card).getByText(emptyCard.empty)).toBeVisible()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
  })

  it.each([
    ['waitingForApprovalNewPurposes', copy.consumption.quotaChangesCard],
    ['waitingForApprovalQuotaChanges', copy.consumption.newPurposesCard],
  ] as const)('keeps the other purpose CTA usable when %s is zero', async (field, activeCard) => {
    getMonitoring.mockImplementation(async (params) => ({
      ...getMockProducerEServiceMonitoring(params),
      [field]: 0,
    }))
    const user = userEvent.setup()
    await renderTab()
    await waitForData()

    const card = screen.getByRole('region', { name: activeCard.heading })
    await user.click(within(card).getByRole('button', { name: activeCard.action }))
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith('PROVIDE_PURPOSE_LIST', {
      urlParams: {
        eservicesIds: ESERVICE_ID,
        states: 'WAITING_FOR_APPROVAL',
      },
    })
  })

  it('shows errors per block and recovers on retry', async () => {
    const user = userEvent.setup()
    getMonitoring.mockRejectedValueOnce(new Error('monitoring'))
    getSaturation.mockRejectedValueOnce(new Error('saturation'))
    getArchiving.mockRejectedValueOnce(new Error('archiving'))
    await renderTab()

    expect(await screen.findAllByText(copy.cards.loadError)).toHaveLength(2)
    expect(await screen.findByText(copy.consumers.loadError)).toBeInTheDocument()
    expect(await screen.findByText(copy.archiving.loadError)).toBeInTheDocument()
    expect(screen.queryByText(copy.consumers.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumption.newPurposesCard.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumption.quotaChangesCard.empty)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.versions.pendingAgreementsCard.empty)).not.toBeInTheDocument()

    const retryButtons = screen.getAllByRole('button', { name: copy.cards.retry })
    expect(retryButtons).toHaveLength(4)
    for (const button of retryButtons) await user.click(button)

    await waitForData()
    expect(screen.queryByText(copy.cards.loadError)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.consumers.loadError)).not.toBeInTheDocument()
    expect(screen.queryByText(copy.archiving.loadError)).not.toBeInTheDocument()
  })

  it.each<{
    name: string
    counts: number[]
    expected: number[]
    older?: number | null
    language?: 'it' | 'en'
    median?: number
  }>([
    { name: 'no versions or aggregate', counts: [], expected: [] },
    { name: 'one version', counts: [7], expected: [7] },
    { name: 'one consumer', counts: [1], expected: [1] },
    { name: 'two versions', counts: [7, 4], expected: [7, 4] },
    ...(['it', 'en'] as const).flatMap((language) => [
      {
        name: `${language} three versions without aggregate`,
        language,
        counts: [7, 4, 1],
        expected: [7, 4, 1],
        median: 1,
      },
      {
        name: `${language} three versions with null aggregate`,
        language,
        counts: [7, 4, 2],
        older: null,
        expected: [7, 4, 2],
      },
      {
        name: `${language} three versions with positive aggregate`,
        language,
        counts: [7, 4, 2],
        older: 5,
        expected: [7, 4, 5],
        median: 3,
      },
      {
        name: `${language} three versions with zero aggregate`,
        language,
        counts: [7, 4, 2],
        older: 0,
        expected: [7, 4, 0],
      },
    ]),
    {
      name: 'two versions and backend aggregate',
      counts: [7, 4],
      older: 5,
      expected: [7, 4, 5],
    },
    {
      name: 'two versions and zero aggregate',
      counts: [7, 4],
      older: 0,
      expected: [7, 4, 0],
    },
    { name: 'one version and aggregate', counts: [7], older: 3, expected: [7, 3] },
    { name: 'one version and zero aggregate', counts: [7], older: 0, expected: [7, 0] },
    { name: 'zero first and second counts', counts: [0, 0], older: 3, expected: [0, 0, 3] },
    { name: 'zero aggregate only', counts: [], older: 0, expected: [0] },
    { name: 'positive aggregate only', counts: [], older: 5, expected: [5] },
    ...(['it', 'en'] as const).flatMap((language) =>
      [0, 1, 3].map((median) => ({
        name: `${language} median ${median}`,
        language,
        median,
        counts: [0, 1],
        older: 2,
        expected: [0, 1, 2],
      }))
    ),
  ])('groups consumer versions: $name', async ({ counts, older, expected, language, median }) => {
    const labels = (language === 'en' ? enEservice : itEservice).read.monitoring
    getMonitoring.mockImplementation(async (params) => {
      const data = getMockProducerEServiceMonitoring(params)
      data.consumersByVersion = {
        total: counts.reduce((sum, count) => sum + count, 0) + (older ?? 0),
        versions: counts.map((consumersCount, index) => ({
          descriptorId: `version-${index}`,
          version: `v${index}`,
          consumersCount,
        })),
        ...(median !== undefined && { medianUpgradeDays: median }),
      }
      if (older !== undefined) {
        // Exercise a null response without changing the generated API contract.
        Object.assign(data.consumersByVersion, { olderVersionsConsumersCount: older })
      }
      return data
    })
    await renderTab({ language })
    const card = await screen.findByRole('region', { name: labels.versions.byVersionCard.heading })
    const rows = within(card).queryAllByRole('listitem')
    const rowLabels = [
      ...(counts.length > 0 ? [labels.versions.byVersionCard.latestVersion] : []),
      ...(counts.length > 1 ? [language === 'en' ? 'Version v1' : 'Versione v1'] : []),
      ...(older != null
        ? [labels.versions.byVersionCard.olderVersions]
        : counts.length > 2
          ? [language === 'en' ? 'Version v2' : 'Versione v2']
          : []),
    ]
    const colors = [
      ...(counts.length > 0 ? [theme.colors.turquoise[600]] : []),
      ...(counts.length > 1 ? [theme.colors.blue[500]] : []),
      ...(older != null || counts.length > 2 ? [theme.colors.warning[500]] : []),
    ]
    expect(rows).toHaveLength(expected.length)
    rows.forEach((row, index) => {
      expect(within(row).getByText(rowLabels[index])).toBeVisible()
      const unit =
        language === 'en'
          ? expected[index] === 1
            ? 'consumer'
            : 'consumers'
          : expected[index] === 1
            ? 'fruitore'
            : 'fruitori'
      expect(within(row).getByText(`${expected[index]} ${unit}`)).toBeVisible()
      expect(row.firstElementChild).toHaveStyle({ backgroundColor: colors[index] })
    })
    expect(
      within(card).getByText(String(counts.reduce((sum, count) => sum + count, 0) + (older ?? 0)))
    ).toBeVisible()
    if (median !== undefined) {
      const value = within(card).getByText(new RegExp(`^${median} `), { selector: 'strong' })
      const footer = value.parentElement
      expect(footer).toHaveTextContent(
        language === 'en'
          ? `Median time to upgrade to the latest version: ${median} ${median === 1 ? 'day' : 'days'} after publication.`
          : `Tempo mediano di aggiornamento all’ultima versione: ${median} ${median === 1 ? 'giorno' : 'giorni'} dalla pubblicazione.`
      )
      expect(footer?.querySelectorAll('strong')).toHaveLength(1)
      expect(footer).toHaveStyle({ fontSize: '0.875rem' })
      expect(value).toHaveStyle({ color: theme.palette.text.primary, fontSize: 'inherit' })
      expect(value.closest('p')).toHaveStyle({ borderTop: '1px solid black' })
    }
    await waitFor(() => {
      const arcs = Array.from(within(card).getByRole('img').querySelectorAll('path.MuiPieArc-root'))
        .filter((arc) => /a/i.test(arc.getAttribute('d') ?? ''))
        .map((arc) => arc.getAttribute('fill'))
      expect(arcs).toEqual(
        expected.some((count) => count > 0)
          ? colors.filter((_, index) => expected[index] > 0)
          : [theme.palette.grey[200]]
      )
    })
  })

  it('uses the backend total and aggregate independently without changing the response', async () => {
    const data = getMockProducerEServiceMonitoring({
      eserviceId: ESERVICE_ID,
      descriptorId: DESCRIPTOR_ID,
    })
    data.consumersByVersion = {
      total: 99,
      versions: [
        { descriptorId: 'latest', version: '3', consumersCount: 2 },
        { descriptorId: 'second', version: '2', consumersCount: 3 },
        { descriptorId: 'third', version: '1', consumersCount: 4 },
      ],
      olderVersionsConsumersCount: 7,
    }
    const original = structuredClone(data)
    getMonitoring.mockResolvedValue(data)

    const { client } = await renderTab()
    const card = await screen.findByRole('region', { name: copy.versions.byVersionCard.heading })
    const rows = within(card).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('2 fruitori'),
      expect.stringContaining('3 fruitori'),
      expect.stringContaining('7 fruitori'),
    ])
    expect(within(card).queryByText('Versione 1')).not.toBeInTheDocument()
    expect(within(card).getByText(copy.versions.byVersionCard.olderVersions)).toBeVisible()
    expect(within(card).getByText('99')).toBeVisible()
    expect(data).toEqual(original)
    expect(
      client.getQueryData([
        'ProducerGetEServiceMonitoring',
        { eserviceId: ESERVICE_ID, descriptorId: DESCRIPTOR_ID },
      ])
    ).toEqual(original)
  })

  it('omits older versions and median when optional fields are absent', async () => {
    getMonitoring.mockImplementation(async (params) => {
      const data: ProducerEServiceMonitoring = getMockProducerEServiceMonitoring(params)
      delete data.consumersByVersion.medianUpgradeDays
      delete data.consumersByVersion.olderVersionsConsumersCount
      return data
    })
    await renderTab()
    await waitForData()

    expect(screen.queryByText(copy.versions.byVersionCard.olderVersions)).not.toBeInTheDocument()
    expect(screen.queryByText(/^Tempo mediano di aggiornamento/)).not.toBeInTheDocument()
    expect(screen.getByText(copy.versions.byVersionCard.latestVersion)).toBeInTheDocument()
  })

  it('shows optional older versions and median upgrade days when present', async () => {
    getMonitoring.mockImplementation(async (params) => {
      const data = getMockProducerEServiceMonitoring(params)
      data.consumersByVersion.olderVersionsConsumersCount = 2
      data.consumersByVersion.medianUpgradeDays = 1
      data.consumersByVersion.versions[0].consumersCount = 1
      return data
    })
    await renderTab({ language: 'en' })
    await waitForData(enEservice.read.monitoring)

    const card = screen.getByRole('region', {
      name: enEservice.read.monitoring.versions.byVersionCard.heading,
    })
    expect(within(card).getByText('Latest version')).toBeVisible()
    expect(within(card).getByText('1 consumer')).toBeVisible()
    expect(within(card).getByText('Version 2')).toBeVisible()
    const older = within(card).getByText('Older versions').closest('li')
    expect(older).not.toBeNull()
    expect(within(older as HTMLElement).getByText('2 consumers')).toBeVisible()
    expect(
      screen.getByText(enEservice.read.monitoring.versions.byVersionCard.olderVersions)
    ).toBeInTheDocument()
    expect(within(card).getByText('1 day', { selector: 'strong' }).parentElement).toHaveTextContent(
      'Median time to upgrade to the latest version: 1 day after publication.'
    )
  })
})

describe('ProviderEServiceMonitoringConsumersTable pagination', () => {
  beforeEach(() => {
    mockUseJwt({ currentRoles: ['admin'] })
  })

  const renderTable = (totalCount: number) => {
    const consumersData = getMockProducerEServiceMonitoringSaturation({
      eserviceId: ESERVICE_ID,
      descriptorId: DESCRIPTOR_ID,
    })
    consumersData.pagination = { offset: 0, limit: 10, totalCount }
    return render(
      <ThemeProvider theme={theme}>
        <MemoryRouter>
          <ProviderEServiceMonitoringConsumersTable
            eserviceId={ESERVICE_ID}
            descriptorId={DESCRIPTOR_ID}
            consumersData={consumersData}
            pagination={{
              page: 1,
              count: 2,
              itemsPerPageOptions: {
                label: 'Righe per pagina',
                limit: 10,
                options: [10, 25],
                onLimitChange: vi.fn(),
              },
              onChange: vi.fn(),
            }}
          />
        </MemoryRouter>
      </ThemeProvider>
    )
  }

  it('hides the pagination when the total is 10 or fewer', () => {
    renderTable(10)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('shows the pagination when the total exceeds 10', () => {
    renderTable(11)
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })
})
