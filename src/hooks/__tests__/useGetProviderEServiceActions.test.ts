import { createMockEServiceProvider } from '@/../__mocks__/data/eservice.mocks'
import { createMockDelegationWithCompactTenants } from '@/../__mocks__/data/delegation.mocks'
import { EServiceMutations } from '@/api/eservice'
import { useGetProviderEServiceActions } from '../useGetProviderEServiceActions'
import { mockUseJwt, renderHookWithApplicationContext } from '@/utils/testing.utils'
import { act } from 'react-dom/test-utils'
import { screen, waitFor } from '@testing-library/react'
import { useDialogStore } from '@/stores'
import type {
  ArchivingSchedule,
  DelegatedArchivingRequest,
  ProducerEService,
} from '@/api/api.generatedTypes'

mockUseJwt({ isAdmin: true })

function renderUseGetProviderEServiceTableActionsHook(
  descriptorMock: ProducerEService,
  opts: { where?: 'tableRow' | 'detailsPage'; hasPersonalData?: boolean } = {}
) {
  return renderHookWithApplicationContext(
    () =>
      useGetProviderEServiceActions(
        descriptorMock.id,
        descriptorMock.activeDescriptor?.state,
        descriptorMock.draftDescriptor?.state,
        descriptorMock.activeDescriptor?.id,
        descriptorMock.draftDescriptor?.id,
        descriptorMock.mode,
        descriptorMock.name,
        descriptorMock.isNewTemplateVersionAvailable ?? false,
        descriptorMock.isTemplateInstance,
        descriptorMock.delegation,
        opts.hasPersonalData,
        opts.where
      ),
    {
      withReactQueryContext: true,
      withRouterContext: true,
    }
  )
}

describe('useGetProviderEServiceTableActions tests', () => {
  it('should return the correct actions if the user is admin and e-service is DRAFT with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('delete')
  })

  it('should not return actions if user is admin and delegator, e-service is DRAFT with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is admin and delegate, e-service is DRAFT with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is admin and e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is admin and delegator, e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('approve')
    expect(result.current.menuActions[1].label).toBe('reject')
  })

  it('should not return actions if user is admin and delegate, e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is admin and e-service is ARCHIVED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is admin and delegator, e-service is ARCHIVED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is admin and delegate, e-service is ARCHIVED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is admin and e-service is DEPRECATED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('suspendVersion')
  })

  it('should not return actions if user is admin and delegator, e-service is DEPRECATED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is admin and delegate, e-service is DEPRECATED', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and e-service is PUBLISHED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('createNewVersion')
    expect(result.current.menuActions[2].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(4)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
    expect(result.current.menuActions[2].label).toBe('deleteDraft')
    expect(result.current.menuActions[3].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and delegator, e-service is PUBLISHED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is admin and delegator, e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is admin and delegator, e-service is PUBLISHED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is admin and delegate, e-service is PUBLISHED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('createNewVersion')
    expect(result.current.menuActions[1].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and delegate, e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('manageDraft')
    expect(result.current.menuActions[1].label).toBe('deleteDraft')
    expect(result.current.menuActions[2].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and delegate, e-service is PUBLISHED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is admin and e-service is SUSPENDED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('cloneEservice')
    expect(result.current.menuActions[2].label).toBe('createNewVersion')
  })

  it('should return the correct actions if user is admin and e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(4)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('cloneEservice')
    expect(result.current.menuActions[2].label).toBe('manageDraft')
    expect(result.current.menuActions[3].label).toBe('deleteDraft')
  })

  it('should return the correct actions if user is admin and delegator, e-service is SUSPENDED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is admin and delegator, e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is admin and delegator, e-service is SUSPENDED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is admin and delegate, e-service is SUSPENDED with no draft descriptors', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('createNewVersion')
  })

  it('should return the correct actions if user is admin and delegate, e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
    expect(result.current.menuActions[2].label).toBe('deleteDraft')
  })

  it('should return the correct actions if user is admin and delegate, e-service is SUSPENDED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
  })

  it('should return the correct actions if user is an api operator and e-service is DRAFT with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('delete')
  })

  it('should not return actions if user is an api operator and delegator, e-service is DRAFT with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is DRAFT with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'DRAFT', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('approve')
    expect(result.current.menuActions[1].label).toBe('reject')
  })

  it('should not return actions if user is an api operator and delegate, e-service is WAITING_FOR_APPROVAL with no active descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      draftDescriptor: { id: 'test-1', state: 'WAITING_FOR_APPROVAL', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and e-service is ARCHIVED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and delegator, e-service is ARCHIVED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and delegate, e-service is ARCHIVED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and e-service is DEPRECATED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and delegator, e-service is DEPRECATED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should not return actions if user is an api operator and delegate, e-service is DEPRECATED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('should return the correct actions if user is an api operator and e-service is PUBLISHED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('createNewVersion')
    expect(result.current.menuActions[2].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is an api operator and e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(4)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
    expect(result.current.menuActions[2].label).toBe('deleteDraft')
    expect(result.current.menuActions[3].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is PUBLISHED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is PUBLISHED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is PUBLISHED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('createNewVersion')
    expect(result.current.menuActions[1].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is PUBLISHED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('manageDraft')
    expect(result.current.menuActions[1].label).toBe('deleteDraft')
    expect(result.current.menuActions[2].label).toBe('suspendVersion')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is PUBLISHED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('suspendVersion')
  })

  it('should return suspend action if user is an api operator and template instance e-service is PUBLISHED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      isTemplateInstance: true,
      isNewTemplateVersionAvailable: false,
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions.map((a) => a.label)).toContain('suspendVersion')
  })

  it('should return the correct actions if user is an api operator and e-service is SUSPENDED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('cloneEservice')
    expect(result.current.menuActions[2].label).toBe('createNewVersion')
  })

  it('should return the correct actions if user is an api operator and e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(4)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('cloneEservice')
    expect(result.current.menuActions[2].label).toBe('manageDraft')
    expect(result.current.menuActions[3].label).toBe('deleteDraft')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is SUSPENDED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is SUSPENDED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is ARCHIVING', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is an api operator and delegator, e-service is ARCHIVING_SUSPENDED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('cloneEservice')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is SUSPENDED with no draft descriptors', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(2)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('createNewVersion')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is SUSPENDED with a draft descriptor in state DRAFT', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(3)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
    expect(result.current.menuActions[1].label).toBe('manageDraft')
    expect(result.current.menuActions[2].label).toBe('deleteDraft')
  })

  it('should return the correct actions if user is an api operator and delegate, e-service is SUSPENDED with a draft descriptor in state WAITING_FOR_APPROVAL', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'WAITING_FOR_APPROVAL', version: '2' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'delegator-name',
        },
      }),
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(1)
    expect(result.current.menuActions[0].label).toBe('reactivateVersion')
  })

  it('should return reactivate action if user is an api operator and template instance e-service is SUSPENDED', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      isTemplateInstance: true,
      isNewTemplateVersionAvailable: false,
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions.map((a) => a.label)).toContain('reactivateVersion')
  })

  it('should navigate to PROVIDE_ESERVICE_EDIT page on clone action success', async () => {
    mockUseJwt({ isAdmin: true })
    const cloneMutate = vi.fn((_: unknown, options?: { onSuccess?: (data: unknown) => void }) => {
      options?.onSuccess?.({
        id: '6dbb7416-8315-4970-a6be-393a03d0a79d',
        descriptorId: 'fd09a069-81f8-4cb5-a302-64320e83a033',
      })
    })
    const cloneSpy = vi.spyOn(EServiceMutations, 'useCloneFromVersion').mockReturnValueOnce({
      mutate: cloneMutate,
    } as unknown as ReturnType<typeof EServiceMutations.useCloneFromVersion>)

    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'test-2', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result, history } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)

    const cloneAction = result.current.menuActions[1]

    expect(cloneAction.label).toBe('cloneEservice')

    act(() => {
      cloneAction.action()
    })

    await waitFor(() => {
      expect(history.location.pathname).toBe(
        '/it/erogazione/e-service/6dbb7416-8315-4970-a6be-393a03d0a79d/fd09a069-81f8-4cb5-a302-64320e83a033/modifica'
      )
    })

    cloneSpy.mockRestore()
  })

  it('should navigate to PROVIDE_ESERVICE_EDIT page on create new draft action success', async () => {
    mockUseJwt({ isAdmin: true })
    const createDraftMutate = vi.fn(
      (_: unknown, options?: { onSuccess?: (data: unknown) => void }) => {
        options?.onSuccess?.({ id: 'test-id' })
      }
    )
    const createDraftSpy = vi
      .spyOn(EServiceMutations, 'useCreateVersionDraft')
      .mockReturnValueOnce({
        mutate: createDraftMutate,
      } as unknown as ReturnType<typeof EServiceMutations.useCreateVersionDraft>)

    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result, history } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)

    const cloneAction = result.current.menuActions[2]

    expect(cloneAction.label).toBe('createNewVersion')

    act(() => {
      cloneAction.action()
    })

    await waitFor(() => {
      expect(history.location.pathname).toBe(
        '/it/erogazione/e-service/ad474d35-7939-4bee-bde9-4e469cca1030/test-id/modifica'
      )
    })

    createDraftSpy.mockRestore()
  })

  it('should not return actions if the user is a security operator', () => {
    mockUseJwt({ isAdmin: false, isOperatorSecurity: true })

    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock)
    expect(result.current.menuActions).toHaveLength(0)
  })
})

function renderDetailsPageHook(
  descriptorMock: ProducerEService,
  options: {
    archivingSchedule?: Pick<ArchivingSchedule, 'scope'> & Partial<ArchivingSchedule>
    delegatedArchivingRequest?: DelegatedArchivingRequest
    latestDescriptorId?: string
    isActiveDescriptor?: boolean
    isEServiceBeingArchived?: boolean
    hasMultipleVersions?: boolean
  } = {}
) {
  const hasMultipleVersions = options.hasMultipleVersions ?? true
  const archivingScheduleMock: ArchivingSchedule | undefined = options.archivingSchedule
    ? {
        archivableOn: options.archivingSchedule.archivableOn ?? '2026-01-01T00:00:00.000Z',
        startedAt: options.archivingSchedule.startedAt ?? '2026-01-01T00:00:00.000Z',
        scope: options.archivingSchedule.scope,
        gracePeriodDays: options.archivingSchedule.gracePeriodDays ?? 30,
      }
    : undefined
  return renderHookWithApplicationContext(
    () =>
      useGetProviderEServiceActions(
        descriptorMock.id,
        descriptorMock.activeDescriptor?.state,
        descriptorMock.draftDescriptor?.state,
        descriptorMock.activeDescriptor?.id,
        descriptorMock.draftDescriptor?.id,
        descriptorMock.mode,
        descriptorMock.name,
        descriptorMock.isNewTemplateVersionAvailable ?? false,
        descriptorMock.isTemplateInstance,
        descriptorMock.delegation,
        undefined,
        'detailsPage',
        archivingScheduleMock,
        options.latestDescriptorId,
        hasMultipleVersions ? () => {} : undefined,
        options.isActiveDescriptor,
        options.isEServiceBeingArchived,
        options.delegatedArchivingRequest
      ),
    {
      withReactQueryContext: true,
      withRouterContext: true,
    }
  )
}

describe('useGetProviderEServiceActions slot split (where=detailsPage, admin happy path)', () => {
  beforeEach(() => {
    mockUseJwt({ isAdmin: true })
  })

  it('PUBLISHED: suspend and createNewVersion in header, clone+archiveEservice+viewAllVersions in menu, no primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.secondaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'createNewVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('viewAllVersions is omitted when the caller passes no onViewAllVersions (e-service with a single version)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { hasMultipleVersions: false })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'archiveEservice',
    ])
  })

  it('DEPRECATED: suspend and archiveVersion in header, createNewVersion+clone+archiveEservice+viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'archiveVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('DEPRECATED: as a delegate, on a version with an existing delegatedArchivingRequest header must show cancelArchivingVersion button and hide archiveVersion button', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'Comune di Roma',
        },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
      },
    })

    const archiveVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'archiveVersion'
    )
    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(archiveVersionAction).toBeUndefined()
    expect(cancelArchivingVersionAction).toBeDefined()
  })

  it('DEPRECATED + delegator on details page: no header actions, menu keeps only viewAllVersions when available', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock)

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).toEqual(['viewAllVersions'])
  })

  it('DEPRECATED + delegator on details page without viewAllVersions callback: no header actions and empty menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, { hasMultipleVersions: false })

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('DEPRECATED: descriptor as a delegate with a rejected delegatedArchivingRequest: header must show archiveVersion button and hide cancelArchivingVersion button', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'Comune di Roma',
        },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        rejectedAt: '2026-12-03T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        rejectionReason: 'Rejected',
      },
    })

    const archiveVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'archiveVersion'
    )
    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(archiveVersionAction).toBeDefined()
    expect(cancelArchivingVersionAction).toBeUndefined()

    act(() => {
      archiveVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.requestArchiving' })).toBeInTheDocument()
  })

  describe('delegator name with the tenant hierarchy', () => {
    const delegatorWithHierarchy = {
      id: 'delegator-id',
      name: 'Ufficio permessi ZTL',
      subUnitType: 'UO' as const,
      parentTenants: [
        { id: 'aoo-id', name: 'Direzione Mobilità', subUnitType: 'AOO' as const },
        { id: 'comune-id', name: 'Comune di Milano' },
      ],
    }
    const hierarchyName = 'Ufficio permessi ZTL - Direzione Mobilità - Comune di Milano'

    const createDelegatedDescriptor = (
      delegator: typeof delegatorWithHierarchy | { id: string; name: string }
    ) =>
      createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
        delegation: createMockDelegationWithCompactTenants({
          delegate: { id: 'organizationId', name: 'Comune di Roma' },
          delegator,
        }),
      })

    it('archiveVersion opens the dialog with the delegator name followed by its parent tenants', () => {
      const { result } = renderDetailsPageHook(createDelegatedDescriptor(delegatorWithHierarchy))

      act(() => {
        result.current.headerInfoActions
          .find((action) => action.label === 'archiveVersion')
          ?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'archiveVersion',
        isDelegate: true,
        delegatorName: hierarchyName,
      })
    })

    it('archiveVersion opens the dialog with only the delegator name when it has no parent tenants', () => {
      const { result } = renderDetailsPageHook(
        createDelegatedDescriptor({ id: 'delegator-id', name: 'Comune di Milano' })
      )

      act(() => {
        result.current.headerInfoActions
          .find((action) => action.label === 'archiveVersion')
          ?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'archiveVersion',
        delegatorName: 'Comune di Milano',
      })
    })

    it('cancelArchivingVersion opens the dialog with the delegator name followed by its parent tenants', () => {
      const { result } = renderDetailsPageHook(createDelegatedDescriptor(delegatorWithHierarchy), {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'test-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
        },
      })

      act(() => {
        result.current.headerInfoActions
          .find((action) => action.label === 'cancelArchivingVersion')
          ?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'cancelVersionArchiving',
        isDelegate: true,
        delegatorName: hierarchyName,
      })
    })

    it('archiveEservice opens the dialog with the delegator name followed by its parent tenants', () => {
      const { result } = renderDetailsPageHook(createDelegatedDescriptor(delegatorWithHierarchy))

      act(() => {
        result.current.menuActions.find((action) => action.label === 'archiveEservice')?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'archiveEservice',
        isDelegate: true,
        delegatorName: hierarchyName,
      })
    })

    it('archiveEservice opens the dialog with only the delegator name when it has no parent tenants', () => {
      const { result } = renderDetailsPageHook(
        createDelegatedDescriptor({ id: 'delegator-id', name: 'Comune di Milano' })
      )

      act(() => {
        result.current.menuActions.find((action) => action.label === 'archiveEservice')?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'archiveEservice',
        delegatorName: 'Comune di Milano',
      })
    })

    it('cancelArchivingEservice opens the dialog with the delegator name followed by its parent tenants', () => {
      const { result } = renderDetailsPageHook(createDelegatedDescriptor(delegatorWithHierarchy), {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
        },
      })

      act(() => {
        result.current.primaryAction?.action()
      })

      expect(useDialogStore.getState().dialog).toMatchObject({
        type: 'cancelEserviceArchiving',
        isDelegate: true,
        delegatorName: hierarchyName,
      })
    })
  })

  it('DEPRECATED: as a delegate, if theres another pending archiving request for a different descriptor: archiveVersion opens block dialog', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: {
          id: 'organizationId',
          name: 'Comune di Roma',
        },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'different-descriptor-id',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    const archiveVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'archiveVersion'
    )

    expect(archiveVersionAction).toBeDefined()

    act(() => {
      archiveVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.goBack' })).toBeInTheDocument()
  })

  it('DEPRECATED delegate with an existing delegatedArchivingRequest: cancelArchivingVersion action opens delegate pending cancel dialog', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
      },
    })

    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(cancelArchivingVersionAction).toBeDefined()

    act(() => {
      cancelArchivingVersionAction?.action()
    })

    expect(
      screen.getByRole('button', { name: 'actions.keepArchivingDelegate' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'actions.cancelArchivingDelegate' })
    ).toBeInTheDocument()
  })

  it('SUSPENDED non-active delegate with an existing delegatedArchivingRequest: header shows cancelArchivingVersion and hides archiveVersion', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      isActiveDescriptor: false,
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
      },
    })

    const labels = result.current.headerInfoActions.map((action) => action.label)
    expect(labels).toContain('reactivateVersion')
    expect(labels).toContain('cancelArchivingVersion')
    expect(labels).not.toContain('archiveVersion')
  })

  it('SUSPENDED non-active delegate with a rejected delegatedArchivingRequest: header shows archiveVersion and hides cancelArchivingVersion', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      isActiveDescriptor: false,
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        rejectedAt: '2026-12-03T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        rejectionReason: 'Rejected',
      },
    })

    const labels = result.current.headerInfoActions.map((action) => action.label)
    const archiveVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'archiveVersion'
    )
    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(labels).toContain('reactivateVersion')
    expect(labels).toContain('archiveVersion')
    expect(labels).not.toContain('cancelArchivingVersion')
    expect(archiveVersionAction).toBeDefined()
    expect(cancelArchivingVersionAction).toBeUndefined()

    act(() => {
      archiveVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.requestArchiving' })).toBeInTheDocument()
  })

  it('SUSPENDED on the active descriptor: reactivate and createNewVersion in header, clone+archiveEservice+viewAllVersions in menu (active version is never archivable as single descriptor)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { isActiveDescriptor: true })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'createNewVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('SUSPENDED on a non-active descriptor (e.g. suspended deprecated): reactivate and archiveVersion in header, full menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { isActiveDescriptor: false })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'archiveVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVED with a newer descriptor (e-service still active): viewLatestVersion in header, full menu with createNewVersion+archiveEservice', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { latestDescriptorId: 'newer-id' })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['viewLatestVersion'])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVED + delegator on details page: viewLatestVersion in header, menu keeps only viewAllVersions', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, { latestDescriptorId: 'newer-id' })

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['viewLatestVersion'])
    expect(result.current.menuActions.map((a) => a.label)).toEqual(['viewAllVersions'])
  })

  it('ARCHIVED + delegator on details page without newer descriptor: no header actions, menu keeps only viewAllVersions', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock)

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).toEqual(['viewAllVersions'])
  })

  it('ARCHIVED with no newer descriptor (whole e-service archived): no header actions, clone+viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING with DESCRIPTOR scope: suspend and cancelArchivingVersion in header, no primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'cancelArchivingVersion',
    ])
  })

  it('ARCHIVING with DESCRIPTOR scope (DELEGATOR): cancelArchivingVersion in header, no primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: {
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
        delegate: {
          id: 'delegate-id',
          name: 'delegate-name',
        },
      },
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['cancelArchivingVersion'])
  })

  it('ARCHIVING with ESERVICE scope (DELEGATOR): cancelArchivingEservice as primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: {
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
        delegate: {
          id: 'delegate-id',
          name: 'delegate-name',
        },
      },
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
  })

  it('ARCHIVING with DESCRIPTOR scope and ESERVICE archiving (DELEGATOR): cancelArchivingVersion in header, cancelArchivingEservice as primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: {
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
        delegate: {
          id: 'delegate-id',
          name: 'delegate-name',
        },
      },
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isEServiceBeingArchived: true,
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['cancelArchivingVersion'])
  })

  it('delegate cancel archiving dialog uses delegate-approved variant when state is ARCHIVING, even without acceptedAt', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-new',
        gracePeriodDays: 30,
      },
    })

    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(cancelArchivingVersionAction).toBeDefined()

    act(() => {
      cancelArchivingVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.cancelApproved' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.closeApproved' })).toBeInTheDocument()
  })

  it('delegate cancel archiving dialog uses delegate-approved variant when state is ARCHIVING regardless of acceptedAt', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-new',
        gracePeriodDays: 30,
      },
    })

    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(cancelArchivingVersionAction).toBeDefined()

    act(() => {
      cancelArchivingVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.cancelApproved' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.closeApproved' })).toBeInTheDocument()
  })

  it('delegate cancel archiving dialog uses delegate-approved variant when state is ARCHIVING_SUSPENDED', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'test-1',
        requesterId: 'requester-new',
        gracePeriodDays: 30,
      },
    })

    const cancelArchivingVersionAction = result.current.headerInfoActions.find(
      (action) => action.label === 'cancelArchivingVersion'
    )

    expect(cancelArchivingVersionAction).toBeDefined()

    act(() => {
      cancelArchivingVersionAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.cancelApproved' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.closeApproved' })).toBeInTheDocument()
  })

  it('ARCHIVING with ESERVICE scope: cancelArchivingEservice as primary, only suspend in header', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['suspendVersion'])
  })

  it('delegate with pending e-service archiving request: shows cancelArchivingEservice as primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.menuActions.map((action) => action.label)).not.toContain(
      'archiveEservice'
    )
  })

  it('if theres a pending e-service archiving request, delegate opens the cancel dialog with its correct action buttons', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    act(() => {
      result.current.primaryAction?.action()
    })

    expect(
      screen.getByRole('button', { name: 'actions.keepArchivingDelegate' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'actions.cancelArchivingDelegate' })
    ).toBeInTheDocument()
  })

  it('delegate cannot open a new e-service archiving request while another archiving request is in progress', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        descriptorId: 'different-descriptor-id',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    const archiveEserviceAction = result.current.menuActions.find(
      (action) => action.label === 'archiveEservice'
    )

    expect(archiveEserviceAction).toBeDefined()

    act(() => {
      archiveEserviceAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.goBack' })).toBeInTheDocument()
  })

  it('delegate e-service request uses approved cancel-dialog variant when state is ARCHIVING', async () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE', archivableOn: '2026-12-20T00:00:00.000Z' },
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    act(() => {
      result.current.primaryAction?.action()
    })

    expect(screen.getByRole('button', { name: 'actions.cancelApproved' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.closeApproved' })).toBeInTheDocument()
  })

  it('delegate with rejected delegated e-service archiving request: does not force cancelArchivingEservice as primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'Comune di Roma' },
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      delegatedArchivingRequest: {
        requestedAt: '2026-12-01T00:00:00.000Z',
        rejectedAt: '2026-12-02T00:00:00.000Z',
        requesterId: 'requester-id',
        gracePeriodDays: 30,
        archivingReason: 'Motivo archiviazione',
      },
    })

    expect(result.current.primaryAction).toBeUndefined()
  })

  it('ARCHIVING_SUSPENDED with DESCRIPTOR scope: reactivate and cancelArchivingVersion in header', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'cancelArchivingVersion',
    ])
  })

  it('ARCHIVING_SUSPENDED with ESERVICE scope: cancelArchivingEservice as primary, only reactivate in header', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['reactivateVersion'])
  })

  it('ARCHIVING_SUSPENDED with DESCRIPTOR scope (DELEGATOR): cancelArchivingVersion in header', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: {
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
        delegate: {
          id: 'delegate-id',
          name: 'delegate-name',
        },
      },
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['cancelArchivingVersion'])
  })

  it('ARCHIVING_SUSPENDED with ESERVICE scope (DELEGATOR): cancelArchivingEservice as primary', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: {
        delegator: {
          id: 'organizationId',
          name: 'delegator-name',
        },
        delegate: {
          id: 'delegate-id',
          name: 'delegate-name',
        },
      },
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
  })

  it('SUSPENDED with detailsPage + DELEGATOR: no header actions, cloneEservice and viewAllVersions in the menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock)

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toEqual([])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED with DESCRIPTOR scope + DELEGATOR + active descriptor: no actions at all', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })

    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: true,
    })

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toEqual([])
    expect(result.current.menuActions).toEqual([])
  })

  it('ARCHIVING DESCRIPTOR: header has suspend+cancelArchivingVersion, menu has createNewVersion+clone+archiveEservice+viewAllVersions', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED DESCRIPTOR: same 4-item menu as ARCHIVING', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING ESERVICE: menu is reduced to clone+viewAllVersions (no archive/new-version while the whole e-service is archiving)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED ESERVICE: menu is reduced to clone+viewAllVersions (same as ARCHIVING ESERVICE)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING + DESCRIPTOR + isActiveDescriptor=true: unreachable per SRS, layout is empty (defensive)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: true,
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('ARCHIVING_SUSPENDED + DESCRIPTOR + isActiveDescriptor=true: unreachable per SRS, layout is empty (defensive)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: true,
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('DEPRECATED with isEServiceBeingArchived=true: menu collapses, no createNewVersion and no archiveEservice', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      isEServiceBeingArchived: true,
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING + DESCRIPTOR (non-active) with isEServiceBeingArchived=true: cancelArchivingEservice as primary, header keeps cancelArchivingVersion, menu collapses', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: false,
      isEServiceBeingArchived: true,
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'cancelArchivingVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED + DESCRIPTOR (non-active) with isEServiceBeingArchived=true: cancelArchivingEservice as primary, header keeps cancelArchivingVersion, menu collapses', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: false,
      isEServiceBeingArchived: true,
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'cancelArchivingVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })
})

describe('useGetProviderEServiceActions slot split with an existing version draft (where=detailsPage, admin happy path)', () => {
  beforeEach(() => {
    mockUseJwt({ isAdmin: true })
  })

  it('PUBLISHED + draft: stays in happy path, manageDraft replaces createNewVersion in header, menu unchanged', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      draftDescriptor: { id: 'draft-1', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'manageDraft',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('DEPRECATED + draft: header keeps suspend+archiveVersion, manageDraft replaces createNewVersion in menu (4 items, no deleteDraft)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      draftDescriptor: { id: 'draft-1', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'archiveVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'manageDraft',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('SUSPENDED on the active descriptor + draft: manageDraft replaces createNewVersion in header', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      draftDescriptor: { id: 'draft-1', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { isActiveDescriptor: true })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'manageDraft',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('SUSPENDED + delegator on details page: no action buttons, cloneEservice and viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'delegate-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock)

    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVED with a newer descriptor (e-service still active) + draft: manageDraft replaces createNewVersion in the menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      draftDescriptor: { id: 'draft-1', state: 'DRAFT', version: '2' },
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { latestDescriptorId: 'newer-id' })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['viewLatestVersion'])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'manageDraft',
      'cloneEservice',
      'archiveEservice',
      'viewAllVersions',
    ])
  })
})

describe('useGetProviderEServiceActions slot split bypass (preserve legacy behavior)', () => {
  beforeEach(() => {
    mockUseJwt({ isAdmin: true })
  })

  it('PUBLISHED + delegator: no slot split, cloneEservice and viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('PUBLISHED + delegate: no slot split, cloneEservice stays hidden', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegate: { id: 'organizationId', name: 'delegate-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.menuActions.map((a) => a.label)).not.toContain('cloneEservice')
  })

  it('ARCHIVING + delegator: cloneEservice and viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED + delegator: cloneEservice and viewAllVersions in menu', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING + api operator delegator: cloneEservice and viewAllVersions in menu', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING_SUSPENDED + api operator delegator: cloneEservice and viewAllVersions in menu', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING_SUSPENDED', version: '1' },
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'cloneEservice',
      'viewAllVersions',
    ])
  })
})

describe('useGetProviderEServiceActions slot split — template instance (where=detailsPage, non-delegated)', () => {
  beforeEach(() => {
    mockUseJwt({ isAdmin: true })
  })

  it('PUBLISHED: enters the slot split; suspend+createNewVersion in header, archiveEservice+viewAllVersions in menu, no cloneEservice (S1)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'createNewVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('SUSPENDED active single version: archiveEservice now appears in the menu (the reported bug fix) (S5/QA1)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      isActiveDescriptor: true,
      hasMultipleVersions: false,
    })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'createNewVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual(['archiveEservice'])
  })

  it('DEPRECATED: archiveVersion in header, menu keeps createNewVersion+archiveEservice, no cloneEservice (S3/QA2)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'archiveVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('SUSPENDED non-active: reactivate+archiveVersion in header (S4/QA3)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'SUSPENDED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { isActiveDescriptor: false })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'reactivateVersion',
      'archiveVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVED with a newer descriptor: viewLatestVersion in header, menu keeps createNewVersion+archiveEservice (S6)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, { latestDescriptorId: 'newer-id' })
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['viewLatestVersion'])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'createNewVersion',
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('ARCHIVING with ESERVICE scope: cancelArchivingEservice primary, reduced menu without cloneEservice (S7)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'ESERVICE' },
    })
    expect(result.current.primaryAction?.label).toBe('cancelArchivingEservice')
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual(['suspendVersion'])
    expect(result.current.menuActions.map((a) => a.label)).toEqual(['viewAllVersions'])
  })

  it('archiving-collapsed menus never expose "Aggiorna istanza", even when a new template version is available (S7b)', () => {
    const eserviceArchiving = renderDetailsPageHook(
      createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
        isTemplateInstance: true,
        isNewTemplateVersionAvailable: true,
        delegation: undefined,
      }),
      { archivingSchedule: { scope: 'ESERVICE' } }
    )
    expect(eserviceArchiving.result.current.menuActions.map((a) => a.label)).toEqual([
      'viewAllVersions',
    ])

    const eserviceBeingArchived = renderDetailsPageHook(
      createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state: 'DEPRECATED', version: '1' },
        isTemplateInstance: true,
        isNewTemplateVersionAvailable: true,
        delegation: undefined,
      }),
      { isEServiceBeingArchived: true }
    )
    expect(eserviceBeingArchived.result.current.menuActions.map((a) => a.label)).not.toContain(
      'updateInstance'
    )
  })

  it('E10 (ARCHIVING + DESCRIPTOR + isActiveDescriptor=true): still empty (impossible state), same as classic (S11)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'ARCHIVING', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock, {
      archivingSchedule: { scope: 'DESCRIPTOR' },
      isActiveDescriptor: true,
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions).toHaveLength(0)
  })

  it('"Aggiorna istanza" (updateInstance) is in the menu only when a new template version is available (S14)', () => {
    const withUpgrade = renderDetailsPageHook(
      createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
        isTemplateInstance: true,
        isNewTemplateVersionAvailable: true,
        delegation: undefined,
      })
    )
    expect(withUpgrade.result.current.menuActions.map((a) => a.label)).toEqual([
      'updateInstance',
      'archiveEservice',
      'viewAllVersions',
    ])

    const withoutUpgrade = renderDetailsPageHook(
      createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
        isTemplateInstance: true,
        isNewTemplateVersionAvailable: false,
        delegation: undefined,
      })
    )
    expect(withoutUpgrade.result.current.menuActions.map((a) => a.label)).not.toContain(
      'updateInstance'
    )
  })

  it.each(['PUBLISHED', 'DEPRECATED', 'SUSPENDED', 'ARCHIVED'] as const)(
    'never exposes "Duplica e-service" (cloneEservice) — %s (S13)',
    (state) => {
      const descriptorMock = createMockEServiceProvider({
        activeDescriptor: { id: 'test-1', state, version: '1' },
        isTemplateInstance: true,
        delegation: undefined,
      })
      const { result } = renderDetailsPageHook(descriptorMock, { latestDescriptorId: 'newer-id' })
      const labels = [
        result.current.primaryAction?.label,
        ...result.current.headerInfoActions.map((a) => a.label),
        ...result.current.menuActions.map((a) => a.label),
      ]
      expect(labels).not.toContain('cloneEservice')
    }
  )

  it('operatorAPI (non-delegated) gets the same slot split as admin (S17)', () => {
    mockUseJwt({ isAdmin: false, isOperatorAPI: true })
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.headerInfoActions.map((a) => a.label)).toEqual([
      'suspendVersion',
      'createNewVersion',
    ])
    expect(result.current.menuActions.map((a) => a.label)).toEqual([
      'archiveEservice',
      'viewAllVersions',
    ])
  })

  it('delegated template instance stays out of the slot split (no archive actions) (S15)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      isTemplateInstance: true,
      delegation: createMockDelegationWithCompactTenants({
        delegator: { id: 'organizationId', name: 'delegator-name' },
      }),
    })
    const { result } = renderDetailsPageHook(descriptorMock)
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    expect(result.current.menuActions.map((a) => a.label)).not.toContain('archiveEservice')
  })

  it('table-row context stays out of the slot split (flat template menu, no archive) (S16)', () => {
    const descriptorMock = createMockEServiceProvider({
      activeDescriptor: { id: 'test-1', state: 'PUBLISHED', version: '1' },
      isTemplateInstance: true,
      delegation: undefined,
    })
    const { result } = renderUseGetProviderEServiceTableActionsHook(descriptorMock, {
      where: 'tableRow',
    })
    expect(result.current.primaryAction).toBeUndefined()
    expect(result.current.headerInfoActions).toHaveLength(0)
    const labels = result.current.menuActions.map((a) => a.label)
    expect(labels).not.toContain('archiveEservice')
    expect(labels).not.toContain('archiveVersion')
  })
})
