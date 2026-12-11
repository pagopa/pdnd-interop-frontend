import React from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CompactDelegation } from '@/api/api.generatedTypes'
import { DelegationServices } from '@/api/delegation'
import { PREFETCH_STALE_TIME } from '@/config/constants'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { DelegationsTable } from '../DelegationsTable'

const delegation: CompactDelegation = {
  id: 'delegation-id',
  eservice: { id: 'eservice-id', name: 'E-service A' },
  delegate: { id: 'delegate-id', name: 'Delegate' },
  delegator: { id: 'delegator-id', name: 'Delegator' },
  kind: 'DELEGATED_PRODUCER',
  state: 'ACTIVE',
}

describe('DelegationsTable', () => {
  beforeEach(() => {
    queryClient.clear()
    mockUseJwt()
    vi.spyOn(DelegationServices, 'getList').mockResolvedValue({
      results: [delegation],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    queryClient.clear()
  })

  it.each([
    ['DELEGATION_GRANTED', 'delegateName', 'Delegate'],
    ['DELEGATION_RECEIVED', 'delegatorName', 'Delegator'],
  ] as const)(
    'renders each column and its content for %s',
    async (delegationType, tenantHeading, tenantName) => {
      renderWithApplicationContext(<DelegationsTable delegationType={delegationType} />, {
        withReactQueryContext: true,
        withRouterContext: true,
      })

      expect(await screen.findByText('E-service A')).toBeVisible()
      expect(screen.getByRole('columnheader', { name: 'eserviceName' })).toBeVisible()
      expect(screen.getByRole('columnheader', { name: 'delegationKind' })).toBeVisible()
      expect(screen.getByRole('columnheader', { name: tenantHeading })).toBeVisible()
      expect(screen.getByRole('columnheader', { name: 'status' })).toBeVisible()
      expect(screen.getByText('delegationKind.producer')).toBeVisible()
      expect(screen.getByText(tenantName)).toBeVisible()
      expect(screen.getByText('status.delegation.ACTIVE')).toBeVisible()
    }
  )

  it.each(['desktop', 'mobile'] as const)(
    'renders labels and navigates to the correct details in the %s layout',
    async (layout) => {
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
          matches: layout === 'mobile',
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }))
      )
      const prefetch = vi.spyOn(queryClient, 'prefetchQuery').mockResolvedValue()
      const { history } = renderWithApplicationContext(
        <DelegationsTable delegationType="DELEGATION_GRANTED" />,
        { withReactQueryContext: true, withRouterContext: true }
      )
      const user = userEvent.setup()
      const details = await screen.findByRole('link', {
        name: 'actions.inspect: E-service A - Delegate',
      })
      const table = screen.getByRole(layout === 'mobile' ? 'group' : 'table', {
        name: 'tabs.delegationsGranted',
      })

      for (const label of ['eserviceName', 'delegationKind', 'delegateName', 'status']) {
        expect(within(table).getByText(label)).toBeVisible()
      }
      expect(details).toHaveAttribute('href', '/it/aderente/deleghe/delegation-id')
      await user.hover(details)
      expect(prefetch).toHaveBeenCalledWith(
        expect.objectContaining({
          queryKey: ['DelegationGetSingle', 'delegation-id'],
          staleTime: PREFETCH_STALE_TIME,
        })
      )
      await user.click(details)
      expect(history.location.pathname).toBe('/it/aderente/deleghe/delegation-id')
    }
  )

  it('shows a loading table rather than an empty state while the query is pending', () => {
    vi.mocked(DelegationServices.getList).mockReturnValue(new Promise(() => {}))
    renderWithApplicationContext(<DelegationsTable delegationType="DELEGATION_GRANTED" />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(screen.getByRole('table', { name: 'tabs.delegationsGranted' })).toHaveAttribute(
      'aria-busy',
      'true'
    )
    expect(screen.queryByText('list.noDelegationsLabel')).not.toBeInTheDocument()
  })

  it('shows the empty state when there are no delegations', async () => {
    vi.mocked(DelegationServices.getList).mockResolvedValue({
      results: [],
      pagination: { offset: 0, limit: 10, totalCount: 0 },
    })
    renderWithApplicationContext(<DelegationsTable delegationType="DELEGATION_GRANTED" />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('list.noDelegationsLabel')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('renders missing e-service and consumer kind without the former approval menu', async () => {
    vi.mocked(DelegationServices.getList).mockResolvedValue({
      results: [
        {
          ...delegation,
          eservice: undefined,
          kind: 'DELEGATED_CONSUMER',
          state: 'WAITING_FOR_APPROVAL',
          delegate: { id: 'organizationId', name: 'Delegate' },
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })
    renderWithApplicationContext(<DelegationsTable delegationType="DELEGATION_RECEIVED" />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('delegationKind.consumer')).toBeVisible()
    const table = screen.getByRole('table', { name: 'tabs.delegationsReceived' })
    expect(within(table).getByText('-')).toBeVisible()
    expect(
      within(table).getByRole('link', { name: 'actions.inspect: - - Delegator' })
    ).toBeVisible()
    expect(within(table).queryByRole('button')).not.toBeInTheDocument()
  })

  it.each([
    ['DELEGATION_GRANTED', 'delegate'],
    ['DELEGATION_RECEIVED', 'delegator'],
  ] as const)('shows the %s tenant hierarchy', async (delegationType, tenantKey) => {
    vi.mocked(DelegationServices.getList).mockResolvedValue({
      results: [
        {
          ...delegation,
          [tenantKey]: {
            id: 'unit-id',
            name: 'Unit',
            subUnitType: 'UO',
            parentTenants: [
              { id: 'area-id', name: 'Area', subUnitType: 'AOO' },
              { id: 'root-id', name: 'Root organization' },
            ],
          },
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })
    renderWithApplicationContext(<DelegationsTable delegationType={delegationType} />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('Unit - Area')).toBeVisible()
    expect(screen.getByText('Root organization')).toBeVisible()
    expect(screen.getByRole('link', { name: 'actions.inspect: E-service A - Unit' })).toBeVisible()
  })

  it.each([
    ['DELEGATION_GRANTED', 'delegatorIds'],
    ['DELEGATION_RECEIVED', 'delegateIds'],
  ] as const)('keeps pagination working for %s', async (delegationType, tenantFilter) => {
    vi.mocked(DelegationServices.getList).mockImplementation(async (params) => ({
      results: [
        { ...delegation, eservice: { id: 'eservice-id', name: `E-service ${params.offset}` } },
      ],
      pagination: { offset: params.offset ?? 0, limit: params.limit ?? 10, totalCount: 25 },
    }))
    renderWithApplicationContext(<DelegationsTable delegationType={delegationType} />, {
      withReactQueryContext: true,
      withRouterContext: true,
      nuqsTestingAdapterProps: { hasMemory: true },
    })
    const user = userEvent.setup()

    expect(await screen.findByText('E-service 0')).toBeVisible()
    const pagination = screen.getByRole('navigation')
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    await user.click(within(pagination).getByRole('button', { name: /2/ }))
    expect(await screen.findByText('E-service 10')).toBeVisible()
    await waitFor(() =>
      expect(DelegationServices.getList).toHaveBeenLastCalledWith(
        expect.objectContaining({ offset: 10, limit: 10, [tenantFilter]: ['organizationId'] })
      )
    )
  })
})
