import React from 'react'
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EServiceQueries } from '@/api/eservice'
import type { CatalogEService, CatalogUseCase } from '@/api/api.generatedTypes'
import { queryClient } from '@/config/query-client'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { createMockEServiceCatalog } from '@/../__mocks__/data/eservice.mocks'
import FeaturedTab from '../FeaturedTab'

vi.mock('@/api/eservice', () => ({
  EServiceQueries: {
    getFeaturedEServicesCatalog: vi.fn(),
    getCatalogUseCases: vi.fn(),
  },
}))

vi.mock('../components', () => ({
  EServiceCatalogGrid: ({ catalog }: { catalog?: CatalogEService[] }) => (
    <ul aria-label="Featured e-services">
      {catalog?.map((catalogItem) => (
        <li key={catalogItem.id}>{catalogItem.name}</li>
      ))}
    </ul>
  ),
  EServiceCatalogGridSkeleton: () => <div role="status">Loading e-services</div>,
}))

const queryKey = ['EServiceGetFeaturedEServicesCatalog']
const queryFn = vi.fn<() => Promise<CatalogEService[]>>()
const useCasesQueryFn = vi.fn<() => Promise<CatalogUseCase[]>>()

const renderTab = (onGoToCatalog = vi.fn(), searchParams = '') =>
  renderWithApplicationContext(<FeaturedTab onGoToCatalog={onGoToCatalog} />, {
    withRouterContext: true,
    withReactQueryContext: true,
    nuqsTestingAdapterProps: { searchParams, hasMemory: true },
  })

const createEServices = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createMockEServiceCatalog({ id: `eservice-${index + 1}`, name: `E-service ${index + 1}` })
  )

const createUseCase = (): CatalogUseCase => ({
  name: 'Citizens services',
  description: 'Services for citizens',
  slug: '/use-cases/citizens',
  fieldId: 'CITIZEN_SERVICES',
  subscribedEservices: [],
  unsubscribedEservices: [],
})

const getVisibleNames = () =>
  within(screen.getByRole('list', { name: 'Featured e-services' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('FeaturedTab', () => {
  beforeEach(() => {
    queryClient.clear()
    queryFn.mockReset()
    vi.mocked(EServiceQueries.getFeaturedEServicesCatalog).mockReturnValue({
      queryKey,
      queryFn,
      retry: false,
      throwOnError: false,
      staleTime: Infinity,
    } as never)
    vi.mocked(EServiceQueries.getCatalogUseCases).mockReturnValue({
      queryKey: ['EServiceGetCatalogUseCases'],
      queryFn: useCasesQueryFn,
      retry: false,
      throwOnError: false,
      staleTime: Infinity,
    } as never)
    useCasesQueryFn.mockResolvedValue([createUseCase()])
  })

  afterEach(() => {
    queryClient.clear()
    vi.clearAllMocks()
  })

  it('renders the skeleton while the e-services are loading', () => {
    queryFn.mockReturnValue(new Promise(() => {}))

    renderTab()

    expect(screen.getByRole('status')).toHaveTextContent('Loading e-services')
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'emptyStateBanner.eservices.goToCatalogButtonLabel' })
    ).not.toBeInTheDocument()
  })

  it('does not render any empty state banner while the use cases are loading', async () => {
    queryFn.mockResolvedValue(createEServices(1))
    useCasesQueryFn.mockReturnValue(new Promise(() => {}))

    renderTab()

    expect(await screen.findByRole('list', { name: 'Featured e-services' })).toBeInTheDocument()
    expect(screen.queryByText(/emptyStateBanner/)).not.toBeInTheDocument()
  })

  it('renders the no-results banner and navigates to the catalog when clicked', async () => {
    const user = userEvent.setup()
    const onGoToCatalog = vi.fn()
    queryFn.mockResolvedValue([])

    renderTab(onGoToCatalog)

    expect(
      await screen.findByText('emptyStateBanner.eservices.noResults.title')
    ).toBeInTheDocument()
    expect(screen.getByText('emptyStateBanner.eservices.noResults.description')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Featured e-services' })).not.toBeInTheDocument()
    expect(await screen.findAllByRole('heading', { name: createUseCase().name })).not.toHaveLength(
      0
    )

    await user.click(
      screen.getByRole('button', { name: 'emptyStateBanner.eservices.goToCatalogButtonLabel' })
    )

    expect(onGoToCatalog).toHaveBeenCalledTimes(1)
  })

  it('renders the combined banner when the request fails without cached data', async () => {
    queryFn.mockRejectedValue(new Error('network error'))
    useCasesQueryFn.mockRejectedValue(new Error('network error'))

    renderTab()

    expect(
      await screen.findByText('emptyStateBanner.eservicesAndUseCases.title')
    ).toBeInTheDocument()
    expect(
      screen.getByText('emptyStateBanner.eservicesAndUseCases.description')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'emptyStateBanner.eservices.goToCatalogButtonLabel' })
    ).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('renders the available use cases alongside the featured e-services', async () => {
    const [eservice] = createEServices(1)
    const useCase = createUseCase()
    queryFn.mockResolvedValue([eservice])
    useCasesQueryFn.mockResolvedValue([useCase])

    renderTab()

    expect(await screen.findAllByRole('heading', { name: useCase.name })).not.toHaveLength(0)
    expect(await screen.findByText(eservice.name)).toBeInTheDocument()
    expect(screen.queryByText(/emptyStateBanner\./)).not.toBeInTheDocument()
  })

  it.each(['empty', 'error'] as const)(
    'shows the use case banner while keeping e-services visible when use cases are %s',
    async (state) => {
      const [eservice] = createEServices(1)
      queryFn.mockResolvedValue([eservice])
      if (state === 'empty') {
        useCasesQueryFn.mockResolvedValue([])
      } else {
        useCasesQueryFn.mockRejectedValue(new Error('network error'))
      }

      renderTab()

      await waitFor(() =>
        expect(queryClient.getQueryState(['EServiceGetCatalogUseCases'])?.status).toBe(
          state === 'empty' ? 'success' : 'error'
        )
      )
      expect(await screen.findByText('emptyStateBanner.useCases.title')).toBeInTheDocument()
      expect(await screen.findByText(eservice.name)).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: createUseCase().name })).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'emptyStateBanner.eservices.goToCatalogButtonLabel' })
      ).not.toBeInTheDocument()
    }
  )

  it('shows the combined banner when both lists are empty', async () => {
    queryFn.mockResolvedValue([])
    useCasesQueryFn.mockResolvedValue([])

    renderTab()

    await waitFor(() => {
      expect(queryClient.getQueryState(queryKey)?.status).toBe('success')
      expect(queryClient.getQueryState(['EServiceGetCatalogUseCases'])?.status).toBe('success')
    })
    expect(
      await screen.findByText('emptyStateBanner.eservicesAndUseCases.title')
    ).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Featured e-services' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: createUseCase().name })).not.toBeInTheDocument()
  })

  it.each([4, 6, 10, 12])('renders the first page of %i e-services', async (count) => {
    const eservices = createEServices(count)
    queryFn.mockResolvedValue(eservices)

    renderTab()

    await screen.findByRole('list', { name: 'Featured e-services' })

    expect(getVisibleNames()).toEqual(eservices.slice(0, 6).map((eservice) => eservice.name))
    const pagination = screen.getAllByRole('navigation')[0]
    expect(screen.queryByText(/emptyStateBanner\./)).not.toBeInTheDocument()
    if (count > 6) {
      expect(within(pagination).getByRole('button', { name: /2/ })).toBeInTheDocument()
    } else {
      expect(within(pagination).queryByRole('button', { name: /2/ })).not.toBeInTheDocument()
    }
    expect(within(pagination).queryByRole('button', { name: /3/ })).not.toBeInTheDocument()
  })

  it.each([10, 12])('changes pages locally for %i e-services', async (count) => {
    const user = userEvent.setup()
    const eservices = createEServices(count)
    queryFn.mockResolvedValue(eservices)

    renderTab()

    await screen.findByRole('list', { name: 'Featured e-services' })
    const pagination = screen.getAllByRole('navigation')[0]
    await user.click(within(pagination).getByRole('button', { name: /2/ }))

    await waitFor(() => {
      expect(getVisibleNames()).toEqual(eservices.slice(6, 12).map((eservice) => eservice.name))
    })

    await user.click(within(pagination).getByRole('button', { name: /1/ }))

    await waitFor(() => {
      expect(getVisibleNames()).toEqual(eservices.slice(0, 6).map((eservice) => eservice.name))
    })
    expect(queryFn).toHaveBeenCalledTimes(1)
  })

  it('reads the initial page from the URL offset', async () => {
    const eservices = createEServices(10)
    queryFn.mockResolvedValue(eservices)

    renderTab(vi.fn(), '?offset=6')

    await screen.findByRole('list', { name: 'Featured e-services' })

    expect(getVisibleNames()).toEqual(eservices.slice(6).map((eservice) => eservice.name))
  })
})
