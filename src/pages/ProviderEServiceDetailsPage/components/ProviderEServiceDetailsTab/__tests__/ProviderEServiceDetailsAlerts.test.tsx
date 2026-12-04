import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type * as ReactI18next from 'react-i18next'
import { ProviderEServiceDetailsAlerts } from '../ProviderEServiceDetailsAlerts'
import type {
  DelegatedArchivingRequest,
  ProducerEServiceDescriptor,
} from '@/api/api.generatedTypes'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import {
  createMockEServiceDescriptorProvider,
  createMockEServiceDescriptorProviderAsync,
} from '@/../__mocks__/data/eservice.mocks'

// Exposes the interpolated delegator name, which the default i18n mock drops
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactI18next>()),
  useTranslation: () => ({
    t: (key: string, options?: { name?: string }) =>
      options?.name ? `${key} (${options.name})` : key,
    i18n: { language: 'it' },
  }),
}))

const renderAlerts = (
  descriptor: ProducerEServiceDescriptor | undefined,
  onViewKeychains?: VoidFunction
) =>
  renderWithApplicationContext(
    <ProviderEServiceDetailsAlerts descriptor={descriptor} onViewKeychains={onViewKeychains} />,
    {
      withRouterContext: true,
    }
  )

describe('ProviderEServiceDetailsAlerts', () => {
  beforeEach(() => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })
  })

  it('renders nothing when descriptor is undefined', () => {
    const { container } = renderAlerts(undefined)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when the descriptor state has no matching alert spec (PUBLISHED)', () => {
    const { container } = renderAlerts(createMockEServiceDescriptorProvider({ state: 'PUBLISHED' }))
    expect(container).toBeEmptyDOMElement()
  })

  it('renders an alert with error severity when state is SUSPENDED', () => {
    renderAlerts(createMockEServiceDescriptorProvider({ state: 'SUSPENDED' }))
    const alert = screen.getByRole('alert')
    expect(alert).toBeInTheDocument()
    expect(alert).toHaveClass(/MuiAlert-standardError/)
  })

  it('renders an alert with info severity when state is ARCHIVED + scope ESERVICE', () => {
    renderAlerts(
      createMockEServiceDescriptorProvider({
        state: 'ARCHIVED',
        archivingSchedule: { scope: 'ESERVICE' },
        archivedAt: '2026-12-01T00:00:00.000Z',
      })
    )
    const alert = screen.getByRole('alert')
    expect(alert).toBeInTheDocument()
    expect(alert).toHaveClass(/MuiAlert-standardInfo/)
  })

  it('hides delegated archiving request alerts but keeps the archived status alert when state is ARCHIVED and the request targets the current descriptor', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'ARCHIVED',
      archivingSchedule: { scope: 'ESERVICE' },
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText('delegatedDescriptorArchivingRequest')).not.toBeInTheDocument()
    expect(
      screen.queryByText('delegatedDescriptorArchivingRequestRejected')
    ).not.toBeInTheDocument()
    expect(screen.queryByText('delegatedEServiceArchivingRequest')).not.toBeInTheDocument()
    expect(screen.queryByText('delegatedEServiceArchivingRequestRejected')).not.toBeInTheDocument()
    expect(screen.queryByText('archivingDescriptor')).not.toBeInTheDocument()
    expect(screen.queryByText('archivingEService')).not.toBeInTheDocument()
  })

  it('keeps delegated e-service archiving alerts when state is ARCHIVED but the request does not target the current descriptor', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'ARCHIVED',
      archivingSchedule: { scope: 'ESERVICE' },
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('delegatedEServiceArchivingRequest')).toBeInTheDocument()
  })

  it('renders delegated archiving request info alert when latest request is not rejected', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('delegatedDescriptorArchivingRequest')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardInfo/)
  })

  it('renders delegated archiving request rejection error alert using latest request and opens drawer with rejection reason', async () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-02T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          rejectedAt: '2026-12-02T00:00:00.000Z',
          rejectionReason: 'Motivazione di rifiuto',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('delegatedDescriptorArchivingRequestRejected')).toBeInTheDocument()
    expect(screen.queryByText('delegatedDescriptorArchivingRequest')).not.toBeInTheDocument()
    const actionButton = screen.getByRole('button', {
      name: 'delegatedDescriptorArchivingRequestRejectedAction',
    })
    expect(actionButton).toBeInTheDocument()

    await userEvent.click(actionButton)

    expect(
      screen.getByText('delegatedDescriptorArchivingRequestRejectedDrawerTitle')
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'delegatedDescriptorArchivingRequestRejectedDrawerSubtitle (Comune di Milano)'
      )
    ).toBeInTheDocument()
    expect(screen.getByText('Motivazione di rifiuto')).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'delegatedDescriptorArchivingRequestRejectedDrawerAction',
      })
    )

    await waitFor(() => {
      expect(
        screen.queryByText('delegatedDescriptorArchivingRequestRejectedDrawerTitle')
      ).not.toBeInTheDocument()
    })
  })

  it('does not render delegated e-service archiving alerts when the user is not the delegate', () => {
    mockUseJwt({ jwt: { organizationId: 'different-organization-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.queryByText('delegatedEServiceArchivingRequest')).not.toBeInTheDocument()
    expect(screen.queryByText('delegatedEServiceArchivingRequestRejected')).not.toBeInTheDocument()
    expect(screen.queryByText('archivingEService')).not.toBeInTheDocument()
  })

  it('does not render delegated descriptor archiving alerts when the user is not the delegate', () => {
    mockUseJwt({ jwt: { organizationId: 'different-organization-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.queryByText('delegatedDescriptorArchivingRequest')).not.toBeInTheDocument()
    expect(
      screen.queryByText('delegatedDescriptorArchivingRequestRejected')
    ).not.toBeInTheDocument()
    expect(screen.queryByText('archivingDescriptor')).not.toBeInTheDocument()
  })

  it('renders delegated descriptor archiving accepted alert when the descriptor is being archived', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'ARCHIVING',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      archivingSchedule: { scope: 'DESCRIPTOR', archivableOn: '2026-12-20T00:00:00.000Z' },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          acceptedAt: '2026-12-02T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('archivingDescriptor')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardInfo/)
  })

  it('renders delegated e-service archiving request info alert when latest request is pending', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('delegatedEServiceArchivingRequest')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardInfo/)
  })

  it('renders delegated e-service archiving info alert when descriptor is in ARCHIVING', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      state: 'ARCHIVING',
      archivingSchedule: { scope: 'ESERVICE', archivableOn: '2026-12-20T00:00:00.000Z' },
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('archivingEService')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardInfo/)
  })

  it('does not duplicate e-service archiving info alert when descriptor already has archiving alert', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      state: 'ARCHIVING',
      archivingSchedule: { scope: 'ESERVICE', archivableOn: '2026-12-20T00:00:00.000Z' },
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          acceptedAt: '2026-12-02T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getAllByText('archivingEService')).toHaveLength(1)
  })

  it('renders delegated e-service archiving request rejection error alert and opens drawer with rejection reason', async () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })

    const descriptor = createMockEServiceDescriptorProvider({
      state: 'PUBLISHED',
      delegation: {
        delegator: { id: 'delegator-id', name: 'Comune di Milano' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-02T00:00:00.000Z',
          rejectedAt: '2026-12-03T00:00:00.000Z',
          rejectionReason: 'Motivazione di rifiuto e-service',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(screen.getByText('delegatedEServiceArchivingRequestRejected')).toBeInTheDocument()
    const actionButton = screen.getByRole('button', {
      name: 'delegatedEServiceArchivingRequestRejectedAction',
    })

    await userEvent.click(actionButton)

    expect(
      screen.getByText('delegatedEServiceArchivingRequestRejectedDrawerTitle')
    ).toBeInTheDocument()
    expect(screen.getByText('Motivazione di rifiuto e-service')).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'delegatedEServiceArchivingRequestRejectedDrawerAction',
      })
    )

    await waitFor(() => {
      expect(
        screen.queryByText('delegatedEServiceArchivingRequestRejectedDrawerTitle')
      ).not.toBeInTheDocument()
    })
  })

  it('renders an alert with error severity when state is ARCHIVING_SUSPENDED + scope DESCRIPTOR', () => {
    renderAlerts(
      createMockEServiceDescriptorProvider({
        state: 'ARCHIVING_SUSPENDED',
        archivingSchedule: { scope: 'DESCRIPTOR', archivableOn: '2026-12-01T00:00:00.000Z' },
      })
    )
    const alert = screen.getByRole('alert')
    expect(alert).toBeInTheDocument()
    expect(alert).toHaveClass(/MuiAlert-standardError/)
  })

  it('shows a warning when an async eservice has no associated producer keychain', () => {
    renderAlerts(
      createMockEServiceDescriptorProviderAsync({
        eservice: {
          hasProducerKeychain: false,
          hasProducerKeychainKeys: false,
        },
      })
    )
    expect(screen.getByText('providerMissingProducerKeychain')).toBeInTheDocument()
    expect(screen.queryByText('providerMissingProducerKeychainKeys')).not.toBeInTheDocument()
  })

  it('shows a warning when an async eservice has an associated producer keychain without keys', () => {
    renderAlerts(
      createMockEServiceDescriptorProviderAsync({
        eservice: {
          hasProducerKeychain: true,
          hasProducerKeychainKeys: false,
        },
      })
    )
    expect(screen.getByText('providerMissingProducerKeychainKeys')).toBeInTheDocument()
    expect(screen.queryByText('providerMissingProducerKeychain')).not.toBeInTheDocument()
  })

  it('calls the keychains tab action from producer keychain alerts', async () => {
    const onViewKeychains = vi.fn()
    renderAlerts(
      createMockEServiceDescriptorProviderAsync({
        eservice: {
          hasProducerKeychain: true,
          hasProducerKeychainKeys: false,
        },
      }),
      onViewKeychains
    )

    await userEvent.click(screen.getByRole('button', { name: 'viewProducerKeychains' }))

    expect(onViewKeychains).toHaveBeenCalledTimes(1)
  })

  it('does not show producer keychain warnings when an async eservice has a keychain with keys', () => {
    renderAlerts(
      createMockEServiceDescriptorProviderAsync({
        eservice: {
          hasProducerKeychain: true,
          hasProducerKeychainKeys: true,
        },
      })
    )
    expect(screen.queryByText('providerMissingProducerKeychain')).not.toBeInTheDocument()
    expect(screen.queryByText('providerMissingProducerKeychainKeys')).not.toBeInTheDocument()
  })

  it('does not show producer keychain warnings for sync eservices', () => {
    renderAlerts(
      createMockEServiceDescriptorProvider({
        eservice: {
          asyncExchange: false,
          hasProducerKeychain: false,
          hasProducerKeychainKeys: false,
        },
      })
    )
    expect(screen.queryByText('providerMissingProducerKeychain')).not.toBeInTheDocument()
    expect(screen.queryByText('providerMissingProducerKeychainKeys')).not.toBeInTheDocument()
  })
})

const rejectedRequest: DelegatedArchivingRequest = {
  requestedAt: '2026-12-02T00:00:00.000Z',
  rejectedAt: '2026-12-02T00:00:00.000Z',
  rejectionReason: 'Motivazione di rifiuto',
  requesterId: 'requester-id',
  gracePeriodDays: 30,
  archivingReason: 'Motivo archiviazione',
}

const createDescriptor = (
  delegator: NonNullable<ProducerEServiceDescriptor['delegation']>['delegator'],
  descriptorId?: string
) =>
  createMockEServiceDescriptorProvider({
    id: 'descriptor-id-1',
    state: 'PUBLISHED',
    delegation: {
      delegator,
      delegate: { id: 'delegate-id', name: 'Comune di Roma' },
    },
    eservice: {
      delegatedArchivingRequest: { ...rejectedRequest, ...(descriptorId ? { descriptorId } : {}) },
    },
  })

const openRejectionDrawer = async (descriptor: ProducerEServiceDescriptor, action: string) => {
  renderWithApplicationContext(<ProviderEServiceDetailsAlerts descriptor={descriptor} />, {
    withRouterContext: true,
  })
  await userEvent.click(screen.getByRole('button', { name: action }))
}

describe('ProviderEServiceDetailsAlerts delegator name', () => {
  beforeEach(() => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })
  })

  it.each([
    {
      scope: 'version',
      descriptorId: 'descriptor-id-1',
      action: 'delegatedDescriptorArchivingRequestRejectedAction',
      subtitle: 'delegatedDescriptorArchivingRequestRejectedDrawerSubtitle',
    },
    {
      scope: 'e-service',
      descriptorId: undefined,
      action: 'delegatedEServiceArchivingRequestRejectedAction',
      subtitle: 'delegatedEServiceArchivingRequestRejectedDrawerSubtitle',
    },
  ])(
    'shows the delegator hierarchy in the $scope rejection drawer subtitle',
    async ({ descriptorId, action, subtitle }) => {
      await openRejectionDrawer(
        createDescriptor(
          {
            id: 'delegator-id',
            name: 'Ufficio permessi ZTL',
            subUnitType: 'UO',
            parentTenants: [
              { id: 'aoo-id', name: 'Direzione Mobilità', subUnitType: 'AOO' },
              { id: 'comune-id', name: 'Comune di Milano' },
            ],
          },
          descriptorId
        ),
        action
      )

      expect(
        screen.getByText(
          `${subtitle} (Ufficio permessi ZTL - Direzione Mobilità - Comune di Milano)`
        )
      ).toBeInTheDocument()
    }
  )

  it('shows only the delegator name in the drawer subtitle when it has no parent tenants', async () => {
    await openRejectionDrawer(
      createDescriptor({ id: 'delegator-id', name: 'Comune di Milano' }, 'descriptor-id-1'),
      'delegatedDescriptorArchivingRequestRejectedAction'
    )

    expect(
      screen.getByText(
        'delegatedDescriptorArchivingRequestRejectedDrawerSubtitle (Comune di Milano)'
      )
    ).toBeInTheDocument()
  })
})
