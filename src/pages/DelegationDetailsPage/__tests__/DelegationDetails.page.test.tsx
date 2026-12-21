import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type * as ReactQuery from '@tanstack/react-query'
import type * as Router from '@/router'
import type * as Stores from '@/stores'
import { createMockDelegation } from '@/../__mocks__/data/delegation.mocks'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import type { Delegation } from '@/api/api.generatedTypes'
import { DelegationDetailsPage } from '../DelegationDetails.page'

const { delegationId, mockedUseQuery, openDialogMock } = vi.hoisted(() => ({
  delegationId: 'delegation-id-123',
  mockedUseQuery: vi.fn(),
  openDialogMock: vi.fn(),
}))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactQuery>()),
  useQuery: mockedUseQuery,
}))

vi.mock('@/router', async (importOriginal) => ({
  ...(await importOriginal<typeof Router>()),
  useParams: () => ({ delegationId }),
}))

vi.mock('@/stores', async (importOriginal) => ({
  ...(await importOriginal<typeof Stores>()),
  useDialog: () => ({
    openDialog: openDialogMock,
    closeDialog: vi.fn(),
  }),
}))

vi.mock('@/hooks/useMarkNotificationsAsRead', () => ({
  useMarkNotificationsAsRead: vi.fn(),
}))

vi.mock('../components/DelegationGeneralInfoSection', () => ({
  DelegationGeneralInfoSection: () => <div>Delegation general information</div>,
  DelegationGeneralInfoSectionSkeleton: () => null,
}))

function renderPage(delegation: Delegation) {
  mockedUseQuery.mockReturnValue({ data: delegation, isLoading: false })

  return renderWithApplicationContext(<DelegationDetailsPage />, {
    withRouterContext: true,
  })
}

describe('DelegationDetailsPage', () => {
  beforeEach(() => {
    mockedUseQuery.mockReset()
    openDialogMock.mockClear()
    mockUseJwt({ isAdmin: true })
  })

  it('renders the delegation state and the accept/reject actions for a delegate admin', () => {
    renderPage(
      createMockDelegation({
        id: delegationId,
        state: 'WAITING_FOR_APPROVAL',
        delegator: { id: 'delegator-id', name: 'Delegator organization' },
        delegate: { id: 'organizationId', name: 'My organization' },
      })
    )

    expect(screen.getByText('status.delegation.WAITING_FOR_APPROVAL')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'accept' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'reject' })).toBeInTheDocument()
    expect(screen.getByText('Delegation general information')).toBeInTheDocument()
  })

  it('opens the revoke dialog from the primary action for an active delegator', async () => {
    const user = userEvent.setup()
    renderPage(
      createMockDelegation({
        id: delegationId,
        state: 'ACTIVE',
        delegator: { id: 'organizationId', name: 'My organization' },
        delegate: { id: 'delegate-id', name: 'Delegate organization' },
      })
    )

    expect(screen.getByText('status.delegation.ACTIVE')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'revoke' }))

    expect(openDialogMock).toHaveBeenCalledWith({
      type: 'revokeDelegation',
      delegationId,
      eserviceName: '-',
      delegateName: 'Delegate organization',
      delegationKind: 'DELEGATED_PRODUCER',
    })
  })
})
