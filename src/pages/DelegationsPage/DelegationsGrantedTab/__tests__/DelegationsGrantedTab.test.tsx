import React from 'react'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DelegationServices } from '@/api/delegation'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { DelegationsGrantedTab } from '../DelegationsGrantedTab'

describe('DelegationsGrantedTab', () => {
  beforeEach(() => {
    queryClient.clear()
    vi.spyOn(DelegationServices, 'getList').mockResolvedValue({
      results: [
        {
          id: 'delegation-id',
          eservice: { id: 'eservice-id', name: 'E-service A' },
          delegator: { id: 'organizationId', name: 'My organization' },
          delegate: { id: 'delegate-id', name: 'Delegate' },
          kind: 'DELEGATED_PRODUCER',
          state: 'ACTIVE',
        },
      ],
      pagination: { offset: 0, limit: 10, totalCount: 1 },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    queryClient.clear()
  })

  it('lets an admin navigate to creation and shows granted delegations', async () => {
    mockUseJwt({ isAdmin: true })
    const user = userEvent.setup()
    const { history } = renderWithApplicationContext(<DelegationsGrantedTab />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('E-service A')).toBeVisible()
    expect(screen.getByRole('table', { name: 'tabs.delegationsGranted' })).toBeVisible()
    expect(screen.getByText('Delegate')).toBeVisible()
    expect(DelegationServices.getList).toHaveBeenCalledWith(
      expect.objectContaining({ delegatorIds: ['organizationId'] })
    )
    const createLink = screen.getByRole('link', { name: 'createNewBtn' })
    expect(createLink).toHaveAttribute('href', '/it/aderente/deleghe/crea')
    await user.tab()
    expect(createLink).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(history.location.pathname).toBe('/it/aderente/deleghe/crea')
  })

  it('shows granted delegations without a creation link for non-admins', async () => {
    mockUseJwt({ isAdmin: false })
    renderWithApplicationContext(<DelegationsGrantedTab />, {
      withReactQueryContext: true,
      withRouterContext: true,
    })

    expect(await screen.findByText('E-service A')).toBeVisible()
    expect(screen.getByRole('table', { name: 'tabs.delegationsGranted' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'createNewBtn' })).not.toBeInTheDocument()
  })
})
