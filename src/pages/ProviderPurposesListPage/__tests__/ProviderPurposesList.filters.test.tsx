import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { queryOptions } from '@tanstack/react-query'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { queryClient } from '@/config/query-client'
import { createMockPurpose } from '@/../__mocks__/data/purpose.mocks'
import { EServiceQueries } from '@/api/eservice'
import { PurposeQueries } from '@/api/purpose'
import axiosInstance from '@/config/axios'
import type { CompactOrganizations, ProducerEServices } from '@/api/api.generatedTypes'
import { buildWaitingPurposesListSearch } from '@/pages/ProviderDashboardConsumerEServiceDetail/consumerEServiceDetail.utils'
import ProviderPurposesListPage from '../ProviderPurposesList.page'

const eservices: ProducerEServices = {
  results: [
    { id: 'eservice-1', name: 'First e-service', mode: 'DELIVER', isTemplateInstance: false },
    { id: 'eservice-2', name: 'Second e-service', mode: 'DELIVER', isTemplateInstance: false },
  ],
  pagination: { offset: 0, limit: 50, totalCount: 2 },
}

const consumers: CompactOrganizations = {
  results: [
    { id: 'consumer-1', name: 'First consumer' },
    { id: 'consumer-2', name: 'Second consumer' },
  ],
  pagination: { offset: 0, limit: 50, totalCount: 2 },
}

const mockQueries = () => {
  vi.spyOn(EServiceQueries, 'getConsumers').mockImplementation((params) =>
    queryOptions({ queryKey: ['consumers', params], queryFn: () => Promise.resolve(consumers) })
  )
  vi.spyOn(EServiceQueries, 'getProviderList').mockImplementation((params) =>
    queryOptions({
      queryKey: ['provider-eservices', params],
      queryFn: () => Promise.resolve(eservices),
    })
  )
  return vi.spyOn(PurposeQueries, 'getProducersList').mockImplementation((params) =>
    queryOptions({
      queryKey: ['provider-purposes', params],
      queryFn: () =>
        Promise.resolve({
          results: [createMockPurpose({ title: 'A purpose', currentVersion: { state: 'ACTIVE' } })],
          pagination: { offset: params.offset, limit: params.limit, totalCount: 25 },
        }),
    })
  )
}

type InitialFilters = { q?: string; states?: string[]; offset?: number }

const buildSearchParams = ({ q, states, offset }: InitialFilters = {}) => {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (states) params.set('states', states.join(','))
  if (offset) params.set('offset', String(offset))
  const search = params.toString()
  return search ? `?${search}` : ''
}

type User = ReturnType<typeof userEvent.setup>

const applyName = async (user: User, value: string) => {
  await user.type(
    await screen.findByRole('textbox', { name: /nameField\.label/ }),
    `${value}{Enter}`
  )
}

// mui-italia Autocomplete scrolls the highlighted option with a CSS.escape-d "#id" selector that jsdom cannot parse
const ignoreUnparsableScrollSelector = () => {
  const querySelector = Element.prototype.querySelector
  vi.spyOn(Element.prototype, 'querySelector').mockImplementation(function (
    this: Element,
    selector: string
  ) {
    return selector.startsWith('\\#') ? null : querySelector.call(this, selector)
  })
}

const selectOption = async (user: User, field: RegExp, option: RegExp) => {
  await user.click(await screen.findByRole('combobox', { name: field }))
  await user.click(await screen.findByRole('option', { name: option }))
}

const submitFilters = (user: User) => user.click(screen.getByRole('button', { name: 'button' }))

const resetFilters = async (user: User) => {
  await user.click(await screen.findByRole('button', { name: 'remove' }))
}

const renderPage = (initialFilters: InitialFilters = {}) =>
  renderWithApplicationContext(
    <NuqsTestingAdapter searchParams={buildSearchParams(initialFilters)} hasMemory>
      <ProviderPurposesListPage />
    </NuqsTestingAdapter>,
    { withRouterContext: true, withReactQueryContext: true }
  )

describe('ProviderPurposesListPage filters', () => {
  let listSpy: ReturnType<typeof mockQueries>
  const lastQuery = () => {
    const calls = listSpy.mock.calls
    return calls[calls.length - 1][0]
  }

  beforeEach(() => {
    queryClient.clear()
    mockUseJwt({ jwt: { organizationId: 'provider-id' } })
    listSpy = mockQueries()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('queries only with the current organization and the default pagination when no filter is set', async () => {
    renderPage()

    await screen.findByText('A purpose')

    expect(lastQuery()).toEqual({ producersIds: ['provider-id'], limit: 10, offset: 0 })
  })

  it('reads the initial filters from the url', async () => {
    renderPage({ q: 'my-name', states: ['ACTIVE', 'SUSPENDED'] })

    await screen.findByText('A purpose')

    expect(lastQuery()).toMatchObject({ q: 'my-name', states: ['ACTIVE', 'SUSPENDED'] })
  })

  describe('producers purposes wire query from deep links', () => {
    const ESERVICE_ID = '6b616459-5408-4903-b5cf-39cf4757406b'
    const CONSUMER_ID = 'e79a24cd-8edc-441e-ae8d-e87c3aea0059'

    // Exercises the real PurposeServices + axios paramsSerializer and returns the raw query string.
    const getProducersPurposesWireQuery = async (search: string) => {
      listSpy.mockRestore()
      const http = vi.spyOn(axiosInstance, 'get').mockResolvedValue({
        data: {
          results: [createMockPurpose({ title: 'A purpose', currentVersion: { state: 'ACTIVE' } })],
          pagination: { offset: 0, limit: 10, totalCount: 1 },
        },
      })
      renderWithApplicationContext(
        <NuqsTestingAdapter searchParams={search} hasMemory>
          <ProviderPurposesListPage />
        </NuqsTestingAdapter>,
        { withRouterContext: true, withReactQueryContext: true }
      )
      await screen.findByText('A purpose')
      const [url, config] = http.mock.calls.findLast(([url]) =>
        String(url).endsWith('/producers/purposes')
      )!
      const uri = axiosInstance.getUri({ ...config, url })
      return uri.slice(uri.indexOf('?') + 1)
    }

    it('accepts a direct valid link without relying on the link builder', async () => {
      const search = new URLSearchParams({
        eservicesIds: ESERVICE_ID,
        consumersIds: CONSUMER_ID,
        states: 'WAITING_FOR_APPROVAL',
      }).toString()

      expect(await getProducersPurposesWireQuery(`?${search}`)).toBe(
        `eservicesIds=${ESERVICE_ID}&consumersIds=${CONSUMER_ID}` +
          '&states=WAITING_FOR_APPROVAL&limit=10&offset=0&producersIds=provider-id'
      )
    })

    it('sends only ids/states on the wire for the waiting-for-approval deep link', async () => {
      const search = buildWaitingPurposesListSearch({
        eserviceId: ESERVICE_ID,
        consumerId: CONSUMER_ID,
      })

      expect(await getProducersPurposesWireQuery(`?${search}`)).toBe(
        `eservicesIds=${ESERVICE_ID}&consumersIds=${CONSUMER_ID}` +
          '&states=WAITING_FOR_APPROVAL&limit=10&offset=0&producersIds=provider-id'
      )
    })
  })

  it('shows the total number of results next to the filters', async () => {
    renderPage()

    expect(await screen.findByText('results')).toBeInTheDocument()
  })

  it('adds the name to the payload only after submitting it', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(await screen.findByRole('textbox', { name: /nameField\.label/ }), 'my-name')
    expect(lastQuery().q).toBeUndefined()

    await user.keyboard('{Enter}')

    await waitFor(() => expect(lastQuery().q).toBe('my-name'))
  })

  it('adds the selected e-service, consumer and status to the payload once submitted', async () => {
    ignoreUnparsableScrollSelector()
    const user = userEvent.setup()
    renderPage()

    await selectOption(user, /eserviceField\.label/, /Second e-service/)
    await selectOption(user, /consumerField\.label/, /First consumer/)
    await selectOption(user, /statusField\.label/, /optionLabels\.SUSPENDED/)
    expect(lastQuery().eservicesIds).toBeUndefined()

    await submitFilters(user)

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        eservicesIds: ['eservice-2'],
        consumersIds: ['consumer-1'],
        states: ['SUSPENDED'],
      })
    )
  })

  it('removes the filters from the payload when they are reset', async () => {
    const user = userEvent.setup()
    renderPage({ q: 'my-name', states: ['ACTIVE'] })
    await screen.findByText('A purpose')
    expect(lastQuery()).toMatchObject({ q: 'my-name', states: ['ACTIVE'] })

    await resetFilters(user)

    await waitFor(() => {
      expect(lastQuery().q).toBeUndefined()
      expect(lastQuery().states).toBeUndefined()
    })
    expect(lastQuery()).toMatchObject({ producersIds: ['provider-id'] })
  })

  it('does not send empty filters to the API', async () => {
    renderPage({ q: '', states: [] })

    await screen.findByText('A purpose')

    expect(lastQuery()).toEqual({ producersIds: ['provider-id'], limit: 10, offset: 0 })
  })

  it('returns to the first page when the filters are applied', async () => {
    const user = userEvent.setup()
    renderPage({ offset: 10 })
    await screen.findByText('A purpose')
    expect(lastQuery().offset).toBe(10)

    await applyName(user, 'my-name')

    await waitFor(() => expect(lastQuery()).toMatchObject({ q: 'my-name', offset: 0 }))
  })

  it('returns to the first page when the filters are reset', async () => {
    const user = userEvent.setup()
    renderPage({ q: 'my-name', offset: 10 })
    await screen.findByText('A purpose')
    expect(lastQuery()).toMatchObject({ q: 'my-name', offset: 10 })

    await resetFilters(user)

    await waitFor(() => {
      expect(lastQuery().q).toBeUndefined()
      expect(lastQuery().offset).toBe(0)
    })
  })
})
