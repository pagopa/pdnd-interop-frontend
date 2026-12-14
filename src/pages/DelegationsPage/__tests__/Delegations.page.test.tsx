import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DelegationServices } from '@/api/delegation'
import { queryClient } from '@/config/query-client'
import {
  mockUseGetActiveUserParty,
  mockUseJwt,
  renderWithApplicationContext,
} from '@/utils/testing.utils'
import { DelegationsPage } from '../Delegations.page'

describe('DelegationsPage', () => {
  beforeEach(() => {
    queryClient.clear()
    mockUseGetActiveUserParty()
    vi.spyOn(DelegationServices, 'getList').mockImplementation(async (params) => ({
      results: [
        {
          id: 'delegation-id',
          eservice: { id: 'eservice-id', name: `E-service ${params.offset}` },
          delegator: { id: 'delegator-id', name: 'Delegator' },
          delegate: { id: 'delegate-id', name: 'Delegate' },
          kind: 'DELEGATED_PRODUCER',
          state: 'ACTIVE',
        },
      ],
      pagination: { offset: params.offset ?? 0, limit: params.limit ?? 10, totalCount: 25 },
    }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    queryClient.clear()
  })

  it('switches tabs, resets pagination and requests received delegations', async () => {
    mockUseJwt()
    renderWithApplicationContext(<DelegationsPage />, {
      withReactQueryContext: true,
      withRouterContext: true,
      nuqsTestingAdapterProps: { searchParams: '?offset=10', hasMemory: true },
    })
    const user = userEvent.setup()

    expect(await screen.findByText('E-service 10')).toBeVisible()
    expect(screen.getByRole('tab', { name: 'tabs.delegationsGranted' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByRole('link', { name: 'createNewBtn' })).toBeVisible()
    expect(DelegationServices.getList).toHaveBeenCalledWith(
      expect.objectContaining({ delegatorIds: ['organizationId'], offset: 10 })
    )

    await user.click(screen.getByRole('tab', { name: 'tabs.delegationsReceived' }))

    expect(await screen.findByText('E-service 0')).toBeVisible()
    expect(screen.getByRole('tab', { name: 'tabs.delegationsReceived' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.queryByRole('link', { name: 'createNewBtn' })).not.toBeInTheDocument()
    await waitFor(() =>
      expect(DelegationServices.getList).toHaveBeenLastCalledWith(
        expect.objectContaining({ delegateIds: ['organizationId'], offset: 0 })
      )
    )

    await user.click(screen.getByRole('tab', { name: 'tabs.availability' }))
    expect(screen.getByRole('tab', { name: 'tabs.availability' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByText('consumeDelegation.label')).toBeVisible()
  })

  it('does not offer delegation creation to non-admin users', async () => {
    mockUseJwt({ isAdmin: false })
    renderWithApplicationContext(<DelegationsPage />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('E-service 0')).toBeVisible()
    expect(screen.queryByRole('link', { name: 'createNewBtn' })).not.toBeInTheDocument()
  })
})
