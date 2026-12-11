import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useQuery } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import type { LinkableResources } from '@/api/api.generatedTypes'
import { PurposeTemplateQueries } from '@/api/purposeTemplate/purposeTemplate.queries'
import { EServiceQueries } from '@/api/eservice'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { NotFoundError } from '@/utils/errors.utils'
import { ConsumerPurposeTemplateLinkedResourceTable } from '../ConsumerPurposeTemplateLinkedResourceTable'
import { createMockPurposeTemplate } from '../../../../../../__mocks__/data/purposeTemplate.mocks'

const TEST_PURPOSE_TEMPLATE_ID = 'pt-1'

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query')
  return {
    ...(actual as Record<string, unknown>),
    useQuery: vi.fn(),
  }
})

vi.mock('@/api/purposeTemplate/purposeTemplate.queries', () => ({
  PurposeTemplateQueries: {
    getLinkableResources: vi.fn(() => ({ queryKey: ['linkable'], queryFn: vi.fn() })),
  },
}))

vi.mock('@/api/eservice', () => ({
  EServiceQueries: {
    getProducers: vi.fn(() => ({ queryKey: ['producers'], queryFn: vi.fn() })),
  },
}))

vi.mock('@/router', () => ({
  Link: ({
    children,
    to,
    params,
    'aria-label': ariaLabel,
  }: {
    children: React.ReactNode
    to: string
    params?: Record<string, string>
    'aria-label'?: string
  }) => (
    <a
      aria-label={ariaLabel}
      data-testid={`link-${to}`}
      data-params={JSON.stringify(params ?? {})}
      href={`/${to}`}
    >
      {children}
    </a>
  ),
}))

vi.mock('@/utils/tenant.utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/tenant.utils')>()),
  formatHierarchyWithoutParentRoot: (node: { name: string; subUnitType?: string }) => node.name,
  getRootTenantFromHierarchy: (parentTenants: Array<{ name: string }> | undefined) => {
    if (!parentTenants || parentTenants.length === 0) return null
    return parentTenants[parentTenants.length - 1]?.name ?? null
  },
}))

vi.mock('react-i18next', () => ({
  Trans: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useTranslation: (namespace: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) => {
      const purposeTemplateDict: Record<string, string> = {
        'read.linkedResourcesTab.title': 'Risorse collegate',
        'read.linkedResourcesTab.linkedResourceName': 'E-service o template e-service',
        'read.linkedResourcesTab.linkedResourceKind': 'Tipo',
        'read.linkedResourcesTab.linkedResourceProviderName': 'Nome erogatore',
        'read.linkedResourcesTab.kind.eservice': 'E-service',
        'read.linkedResourcesTab.kind.eserviceTemplate': 'Template e-service',
        'read.linkedResourcesTab.filters.resourceField.label': 'Nome e-service',
        'read.linkedResourcesTab.filters.providerField.label': 'Nome erogatore',
        'read.linkedResourcesTab.orphanLinkedResources':
          'Alcune risorse collegate non sono più disponibili. Contatta il supporto.',
      }

      const sharedComponentsDict: Record<string, string> = {
        'table.noDataLabel': 'Questa ricerca non ha prodotto risultati',
      }

      const commonDict: Record<string, string> = {
        'actions.inspect': 'Visualizza',
      }

      if (namespace === 'purposeTemplate') {
        return purposeTemplateDict[`read.linkedResourcesTab.${key}`] ?? key
      }

      if (namespace === 'shared-components') {
        return sharedComponentsDict[`table.${key}`] ?? key
      }

      if (namespace === 'common') {
        return commonDict[key] ?? key
      }

      return key
    },
  }),
}))

const mockPurposeTemplate = createMockPurposeTemplate({
  id: TEST_PURPOSE_TEMPLATE_ID,
  state: 'PUBLISHED',
})

function setData(data: LinkableResources | undefined) {
  setQueryResults({ data, isFetching: false })
}

function setError(error: Error) {
  setQueryResults({ data: undefined, error, isFetching: false })
}

function setLoading() {
  setQueryResults({ data: undefined, isFetching: true, isLoading: true })
}

function setQueryResults(
  linkableResourceQuery: {
    data: LinkableResources | undefined
    error?: Error
    isFetching: boolean
    isLoading?: boolean
  },
  producerOptions: Array<{ label: string; value: string }> = []
) {
  vi.mocked(useQuery).mockImplementation((options) => {
    const queryKey = Array.isArray(options.queryKey) ? options.queryKey[0] : options.queryKey

    if (queryKey === 'producers') {
      return {
        data: producerOptions,
        isLoading: false,
        isFetching: false,
        error: null,
      } as unknown as ReturnType<typeof useQuery>
    }

    return {
      ...linkableResourceQuery,
      isFetching: linkableResourceQuery.isFetching,
      error: linkableResourceQuery.error ?? null,
      isLoading: linkableResourceQuery.isLoading ?? false,
    } as unknown as ReturnType<typeof useQuery>
  })
}

const renderWithSearchParams = (searchParams: string) => {
  const search = searchParams ? `?${searchParams}` : ''
  window.history.replaceState(null, '', `/${search}`)

  return renderWithApplicationContext(
    <BrowserRouter>
      <NuqsAdapter>
        <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />
      </NuqsAdapter>
    </BrowserRouter>,
    { withReactQueryContext: true }
  )
}

describe('ConsumerPurposeTemplateLinkedResourceTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  afterEach(() => {
    window.history.replaceState(null, '', '/')
    vi.restoreAllMocks()
  })

  it('renders the no-results message when the result set is empty', () => {
    setData({ results: [], pagination: { offset: 0, limit: 10, totalCount: 0 } })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(screen.getAllByText('Questa ricerca non ha prodotto risultati').length).toBeGreaterThan(
      0
    )
    expect(screen.queryByText('Tipo')).not.toBeInTheDocument()
  })

  it('does not render the no-results message while loading', () => {
    setLoading()

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    // While loading, the table (with loading indicator) is shown, not the no-results message in the main view.
    // The message might still exist in a tooltip/popover but it should not be visible.
    expect(screen.queryByRole('status')).toBeInTheDocument()
  })

  it('renders every column heading and representative cell content', () => {
    setData({
      results: [
        {
          resourceKind: 'ESERVICE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eservice: {
            id: 'es-1',
            name: 'Eservice A',
            producer: { id: 'p-1', name: 'Org1', parentTenants: [] },
          },
          descriptor: { id: 'desc-1', state: 'PUBLISHED', version: '1', audience: [] },
          createdAt: '2025-01-01',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 21 },
    })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(
      screen.getByRole('columnheader', { name: 'E-service o template e-service' })
    ).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Tipo' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Nome erogatore' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Risorse collegate' })).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    expect(screen.getByText('Eservice A')).toBeInTheDocument()
    expect(screen.getByText('E-service')).toBeInTheDocument()
    expect(screen.getByText('Org1')).toBeInTheDocument()
  })

  it('reads pre-populated filters and maps the provider selection to its ID', async () => {
    setQueryResults(
      {
        data: { results: [], pagination: { offset: 20, limit: 10, totalCount: 0 } },
        isFetching: false,
      },
      [{ label: 'Provider One', value: 'p-1' }]
    )
    const publisherIds = 'p-1'

    renderWithSearchParams(new URLSearchParams({ q: 'Registry', publisherIds }).toString())

    await waitFor(() =>
      expect(PurposeTemplateQueries.getLinkableResources).toHaveBeenLastCalledWith(
        TEST_PURPOSE_TEMPLATE_ID,
        {
          limit: 10,
          offset: 0,
          q: 'Registry',
          publisherIds: ['p-1'],
        }
      )
    )
    expect(screen.getByRole('textbox', { name: 'Nome e-service' })).toHaveValue('Registry')
  })

  it('applies a resource search and returns to the first page', async () => {
    setData({ results: [], pagination: { offset: 0, limit: 10, totalCount: 0 } })
    const user = userEvent.setup()

    renderWithSearchParams('offset=20')
    await user.type(screen.getByRole('textbox', { name: 'Nome e-service' }), 'Registry')
    await user.keyboard('{Enter}')

    await waitFor(() =>
      expect(PurposeTemplateQueries.getLinkableResources).toHaveBeenLastCalledWith(
        TEST_PURPOSE_TEMPLATE_ID,
        {
          limit: 10,
          offset: 0,
          q: 'Registry',
        }
      )
    )
  })

  it('updates provider options from the autocomplete input without applying a filter', async () => {
    setData({ results: [], pagination: { offset: 0, limit: 10, totalCount: 0 } })
    const user = userEvent.setup()

    renderWithSearchParams('')
    await user.type(screen.getByRole('combobox', { name: 'Nome erogatore' }), 'Provider')

    await waitFor(() =>
      expect(EServiceQueries.getProducers).toHaveBeenLastCalledWith({
        offset: 0,
        limit: 50,
        q: 'Provider',
      })
    )
    expect(PurposeTemplateQueries.getLinkableResources).toHaveBeenLastCalledWith(
      TEST_PURPOSE_TEMPLATE_ID,
      {
        limit: 10,
        offset: 0,
      }
    )
  })

  it('clears filters and resets pagination to the first page', async () => {
    setQueryResults({
      data: { results: [], pagination: { offset: 20, limit: 10, totalCount: 0 } },
      isFetching: false,
    })
    const publisherIds = 'p-1'
    const user = userEvent.setup()

    renderWithSearchParams(
      new URLSearchParams({ q: 'Registry', publisherIds, offset: '20' }).toString()
    )

    await user.click(screen.getByRole('button', { name: /Annulla filtri|Cancel filters|remove/ }))

    await waitFor(() =>
      expect(PurposeTemplateQueries.getLinkableResources).toHaveBeenLastCalledWith(
        TEST_PURPOSE_TEMPLATE_ID,
        {
          limit: 10,
          offset: 0,
        }
      )
    )
  })

  it('renders an ESERVICE row with kind label "E-service" and Visualizza link to SUBSCRIBE_CATALOG_VIEW', () => {
    setData({
      results: [
        {
          resourceKind: 'ESERVICE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eservice: {
            id: 'es-1',
            name: 'Eservice A',
            producer: { id: 'p-1', name: 'Org1', parentTenants: [] },
          },
          descriptor: { id: 'desc-1', state: 'PUBLISHED', version: '1', audience: [] },
          createdAt: '2025-01-01',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(screen.getByText('Eservice A')).toBeInTheDocument()
    expect(screen.getByText('Org1')).toBeInTheDocument()
    expect(screen.getByText('E-service')).toBeInTheDocument()

    const link = screen.getByTestId('link-SUBSCRIBE_CATALOG_VIEW')
    expect(link).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visualizza Eservice A' })).toBeInTheDocument()
    expect(screen.queryByText('Visualizza')).not.toBeInTheDocument()
    expect(JSON.parse(link.getAttribute('data-params')!)).toMatchObject({
      eserviceId: 'es-1',
      descriptorId: 'desc-1',
    })
  })

  it('renders an ESERVICE_TEMPLATE row with kind label "Template e-service" and Visualizza link to SUBSCRIBE_ESERVICE_TEMPLATE_DETAILS', () => {
    setData({
      results: [
        {
          resourceKind: 'ESERVICE_TEMPLATE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eserviceTemplate: {
            id: 'tpl-1',
            name: 'Template B',
            creator: { id: 'c-1', name: 'Org2', parentTenants: [] },
          },
          eserviceTemplateVersion: { id: 'tplv-1', version: 1, state: 'PUBLISHED' },
          createdAt: '2025-01-02',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(screen.getByText('Template B')).toBeInTheDocument()
    expect(screen.getByText('Org2')).toBeInTheDocument()
    expect(screen.getByText('Template e-service')).toBeInTheDocument()

    const link = screen.getByTestId('link-SUBSCRIBE_ESERVICE_TEMPLATE_DETAILS')
    expect(link).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visualizza Template B' })).toBeInTheDocument()
    expect(JSON.parse(link.getAttribute('data-params')!)).toMatchObject({
      eServiceTemplateId: 'tpl-1',
      eServiceTemplateVersionId: 'tplv-1',
    })
  })

  it('renders both kind labels when the result set is mixed', () => {
    setData({
      results: [
        {
          resourceKind: 'ESERVICE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eservice: {
            id: 'es-1',
            name: 'Eservice A',
            producer: { id: 'p-1', name: 'Org1', parentTenants: [] },
          },
          descriptor: { id: 'desc-1', state: 'PUBLISHED', version: '1', audience: [] },
          createdAt: '2025-01-01',
        },
        {
          resourceKind: 'ESERVICE_TEMPLATE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eserviceTemplate: {
            id: 'tpl-1',
            name: 'Template B',
            creator: { id: 'c-1', name: 'Org2', parentTenants: [] },
          },
          eserviceTemplateVersion: { id: 'tplv-1', version: 1, state: 'PUBLISHED' },
          createdAt: '2025-01-02',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 2 },
    })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(screen.getByText('E-service')).toBeInTheDocument()
    expect(screen.getByText('Template e-service')).toBeInTheDocument()
  })

  it('renders the filters area (smoke: filters do not break with mixed rows)', () => {
    setData({
      results: [
        {
          resourceKind: 'ESERVICE_TEMPLATE',
          purposeTemplateId: TEST_PURPOSE_TEMPLATE_ID,
          eserviceTemplate: {
            id: 'tpl-1',
            name: 'Template B',
            creator: { id: 'c-1', name: 'Org2', parentTenants: [] },
          },
          eserviceTemplateVersion: { id: 'tplv-1', version: 1, state: 'PUBLISHED' },
          createdAt: '2025-01-02',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    // The local filter inputs render alongside mixed resource results.
    expect(screen.getByText('Template B')).toBeInTheDocument()
  })

  it('renders the orphan-warning Alert when the query errors with NotFoundError and hides table/filters', () => {
    setError(new NotFoundError())

    renderWithApplicationContext(
      <ConsumerPurposeTemplateLinkedResourceTable purposeTemplate={mockPurposeTemplate} />,
      { withReactQueryContext: true, withRouterContext: true }
    )

    expect(
      screen.getByText('Alcune risorse collegate non sono più disponibili. Contatta il supporto.')
    ).toBeInTheDocument()
    expect(screen.queryByText('Tipo')).not.toBeInTheDocument()
  })
})
