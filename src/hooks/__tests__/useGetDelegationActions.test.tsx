import { renderHookWithApplicationContext, mockUseJwt } from '@/utils/testing.utils'
import { vi } from 'vitest'
import { useGetDelegationActions } from '../useGetDelegationActions'
import { createMockDelegation } from '../../../__mocks__/data/delegation.mocks'

const openDialogMock = vi.fn()

vi.mock('@/stores', async () => {
  const actual = await vi.importActual<typeof import('@/stores')>('@/stores')

  return {
    ...actual,
    useDialog: () => ({
      openDialog: openDialogMock,
      closeDialog: vi.fn(),
    }),
  }
})

describe('useGetDelegationActions', () => {
  beforeEach(() => {
    openDialogMock.mockClear()
    mockUseJwt({ isAdmin: true })
  })

  it('returns no actions when the delegation is undefined', () => {
    const { result } = renderHookWithApplicationContext(() => useGetDelegationActions(undefined), {
      withReactQueryContext: true,
    })

    expect(result.current).toEqual({ primary: undefined, secondary: undefined })
  })

  it('returns the revoke action for an active producer delegation and passes delegateName to the dialog', () => {
    const delegation = createMockDelegation({
      id: 'delegation-id',
      kind: 'DELEGATED_PRODUCER',
      state: 'ACTIVE',
      delegator: {
        id: 'organizationId',
        name: 'My organization',
      },
      delegate: {
        id: 'delegate-id',
        name: 'Delegated company',
      },
      eservice: {
        id: 'eservice-id',
        name: 'Eservice name',
      },
    })

    const { result } = renderHookWithApplicationContext(() => useGetDelegationActions(delegation), {
      withReactQueryContext: true,
    })

    expect(result.current.primary?.label).toBe('revoke')
    expect(result.current.secondary).toBeUndefined()
    expect(result.current.primary?.variant).toBe('outlined')

    result.current.primary?.action()

    expect(openDialogMock).toHaveBeenCalledWith({
      type: 'revokeDelegation',
      delegationId: 'delegation-id',
      eserviceName: 'Eservice name',
      delegateName: 'Delegated company',
      delegationKind: 'DELEGATED_PRODUCER',
    })
  })

  it('uses a fallback delegate name when the delegation has no delegate name', () => {
    const delegation = createMockDelegation({
      id: 'delegation-id',
      kind: 'DELEGATED_PRODUCER',
      state: 'ACTIVE',
      delegator: {
        id: 'organizationId',
        name: 'My organization',
      },
      delegate: {
        id: 'delegate-id',
        name: undefined,
      },
      eservice: {
        id: 'eservice-id',
        name: 'Eservice name',
      },
    })

    const { result } = renderHookWithApplicationContext(() => useGetDelegationActions(delegation), {
      withReactQueryContext: true,
    })

    result.current.primary?.action()

    expect(openDialogMock).toHaveBeenCalledWith({
      type: 'revokeDelegation',
      delegationId: 'delegation-id',
      eserviceName: 'Eservice name',
      delegateName: '-',
      delegationKind: 'DELEGATED_PRODUCER',
    })
  })

  it('returns accept and reject actions for an admin delegate waiting for approval', () => {
    const delegation = createMockDelegation({
      id: 'delegation-id',
      kind: 'DELEGATED_PRODUCER',
      state: 'WAITING_FOR_APPROVAL',
      delegator: {
        id: 'delegator-id',
        name: 'Delegator organization',
      },
      delegate: {
        id: 'organizationId',
        name: 'My organization',
      },
    })

    const { result } = renderHookWithApplicationContext(() => useGetDelegationActions(delegation), {
      withReactQueryContext: true,
    })

    expect(result.current.primary?.label).toBe('accept')
    expect(result.current.primary?.variant).toBe('contained')
    expect(result.current.secondary?.label).toBe('reject')
    expect(result.current.secondary?.variant).toBe('outlined')

    result.current.primary?.action()
    result.current.secondary?.action()

    expect(openDialogMock).toHaveBeenNthCalledWith(1, {
      type: 'acceptDelegation',
      delegationId: 'delegation-id',
      delegationKind: 'DELEGATED_PRODUCER',
    })
    expect(openDialogMock).toHaveBeenNthCalledWith(2, {
      type: 'rejectDelegation',
      delegationId: 'delegation-id',
      delegationKind: 'DELEGATED_PRODUCER',
    })
  })

  it('returns no actions when the current tenant is not an admin delegate', () => {
    mockUseJwt({ isAdmin: false })
    const delegation = createMockDelegation({
      state: 'WAITING_FOR_APPROVAL',
      delegator: { id: 'delegator-id', name: 'Delegator organization' },
      delegate: { id: 'organizationId', name: 'My organization' },
    })

    const { result } = renderHookWithApplicationContext(() => useGetDelegationActions(delegation), {
      withReactQueryContext: true,
    })

    expect(result.current).toEqual({ primary: undefined, secondary: undefined })
  })
})
