import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type * as ReactQuery from '@tanstack/react-query'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import PurposeTemplatesTab from '../PurposeTemplatesTab'

const { mockedGetCatalogPurposeTemplates, mockedTemplatesData, mockedNavigate } = vi.hoisted(
  () => ({
    mockedGetCatalogPurposeTemplates: vi.fn(),
    mockedTemplatesData: { current: undefined as unknown },
    mockedNavigate: vi.fn(),
  })
)

vi.mock('@/router', () => ({
  useParams: () => ({ eserviceId: 'eservice-id' }),
  useNavigate: () => mockedNavigate,
}))

vi.mock('@/api/eservice', () => ({
  EServiceQueries: {
    getProducers: vi.fn(() => ({ queryKey: ['producers'] })),
  },
}))

vi.mock('@/api/purposeTemplate/purposeTemplate.queries', () => ({
  PurposeTemplateQueries: {
    getCatalogPurposeTemplates: mockedGetCatalogPurposeTemplates,
  },
}))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactQuery>()),
  useQuery: (options: { queryKey?: string[] }) => {
    if (options.queryKey?.[0] === 'producers') {
      return { data: { results: [{ id: 'producer-id', name: 'Producer' }] } }
    }
    return { data: mockedTemplatesData.current }
  },
  keepPreviousData: {},
}))

const renderTab = (searchParams = '') =>
  renderWithApplicationContext(<PurposeTemplatesTab />, {
    withRouterContext: true,
    nuqsTestingAdapterProps: { searchParams, hasMemory: true },
  })

describe('PurposeTemplatesTab', () => {
  beforeEach(() => {
    mockedGetCatalogPurposeTemplates.mockReturnValue({ queryKey: ['purpose-templates'] })
    mockedTemplatesData.current = { results: [], pagination: { totalCount: 0 } }
    mockedNavigate.mockClear()
  })

  it('renders purpose-template filters and scopes the query to the current e-service', () => {
    renderTab()

    expect(screen.getByText('title')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'filters.name.label' })).toBeInTheDocument()
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /trigger/ })).toBeInTheDocument()
    expect(mockedGetCatalogPurposeTemplates).toHaveBeenCalledWith(
      expect.objectContaining({
        eserviceIds: ['eservice-id'],
        q: undefined,
        creatorIds: undefined,
        targetTenantKind: undefined,
      })
    )
  })

  it('omits the ALL recipient from the catalog query when selected', async () => {
    const user = userEvent.setup()
    renderTab()

    await user.click(screen.getByRole('button', { name: 'trigger' }))
    await user.click(screen.getByRole('combobox', { name: 'filters.recipient.label' }))
    await user.click(await screen.findByRole('option', { name: 'filters.recipient.options.ALL' }))
    await user.click(screen.getByRole('button', { name: 'actions.apply' }))

    await waitFor(() =>
      expect(mockedGetCatalogPurposeTemplates).toHaveBeenLastCalledWith(
        expect.objectContaining({
          eserviceIds: ['eservice-id'],
          targetTenantKind: undefined,
        })
      )
    )
  })

  it.each(['PA', 'PRIVATE'] as const)(
    'passes the %s recipient to the catalog query',
    (targetTenantKind) => {
      renderTab(`?targetTenantKind=${targetTenantKind}`)

      expect(mockedGetCatalogPurposeTemplates).toHaveBeenLastCalledWith(
        expect.objectContaining({
          eserviceIds: ['eservice-id'],
          targetTenantKind,
        })
      )
    }
  )

  it('renders the empty state when there are no purpose templates', () => {
    renderTab()

    expect(screen.getByText('empty.title')).toBeInTheDocument()
    expect(screen.getByText('empty.description')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('renders the creator hierarchy and navigates to the selected purpose template', async () => {
    const user = userEvent.setup()
    mockedTemplatesData.current = {
      results: [
        {
          id: 'template-1',
          purposeTitle: 'Template title',
          creator: {
            id: 'c1',
            name: 'Creator name',
            subUnitType: 'UO',
            parentTenants: [
              { id: 'parent-id', name: 'Parent organization', subUnitType: 'AOO' },
              { id: 'root-id', name: 'Root organization' },
            ],
          },
          targetTenantKind: 'PA',
        },
      ],
      pagination: { totalCount: 1 },
    }

    renderTab()

    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText('Template title')).toBeInTheDocument()
    expect(screen.getByText('Creator name - Parent organization')).toBeInTheDocument()
    expect(screen.getByText('Root organization')).toBeInTheDocument()
    expect(screen.getByText('table.columns.recipient.value.PA')).toBeInTheDocument()
    expect(screen.queryByText('empty.title')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'table.columns.actions.navigate' }))

    expect(mockedNavigate).toHaveBeenCalledWith('SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG_DETAILS', {
      params: { purposeTemplateId: 'template-1' },
    })
  })

  it('requests the next page when navigating the pagination', async () => {
    const user = userEvent.setup()
    mockedTemplatesData.current = {
      results: [
        {
          id: 'template-1',
          purposeTitle: 'Template title',
          creator: { id: 'c1', name: 'Creator name' },
          targetTenantKind: 'PA',
        },
      ],
      pagination: { totalCount: 25 },
    }

    renderTab()

    expect(mockedGetCatalogPurposeTemplates).toHaveBeenLastCalledWith(
      expect.objectContaining({ limit: 10, offset: 0 })
    )

    await user.click(screen.getByRole('button', { name: /next page/i }))

    await waitFor(() =>
      expect(mockedGetCatalogPurposeTemplates).toHaveBeenLastCalledWith(
        expect.objectContaining({ limit: 10, offset: 10 })
      )
    )
  })
})
