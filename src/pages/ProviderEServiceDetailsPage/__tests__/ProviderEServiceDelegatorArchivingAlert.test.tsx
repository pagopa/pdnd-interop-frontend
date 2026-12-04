import { afterAll, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useDialogStore } from '@/stores'

import type { ProducerEServiceDescriptor } from '@/api/api.generatedTypes'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { createMockEServiceDescriptorProvider } from '@/../__mocks__/data/eservice.mocks'
import { ProviderEServiceDelegatorArchivingAlert } from '../components/ProviderEServiceDelegatorArchivingAlert'
import * as router from '@/router'

const mockFn = vi.fn()

vi.spyOn(router, 'useNavigate').mockReturnValue(mockFn)

mockUseJwt({
  jwt: {
    organizationId: 'delegator-id',
  },
})

const renderAlerts = (descriptor: ProducerEServiceDescriptor | undefined) =>
  renderWithApplicationContext(
    <ProviderEServiceDelegatorArchivingAlert descriptor={descriptor} />,
    {
      withReactQueryContext: true,
      withRouterContext: true,
    }
  )

afterAll(() => {
  vi.clearAllMocks()
})

describe('ProviderEServiceArchivingAlert', () => {
  it('renders nothing when descriptor is undefined', () => {
    const { container } = renderAlerts(undefined)
    expect(container).toBeEmptyDOMElement()
  })

  it('should not render this alert when the descriptor state === PUBLISHED', () => {
    const { container } = renderAlerts(createMockEServiceDescriptorProvider({ state: 'PUBLISHED' }))
    expect(container).toBeEmptyDOMElement()
  })

  it('should render warning alert when a delegated entity create an archiving request for the whole eservice', () => {
    const descriptor = createMockEServiceDescriptorProvider({
      delegation: {
        delegator: {
          id: 'delegator-id',
          name: 'delegator-name',
        },
        delegate: {
          name: 'delegate-name',
        },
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

    expect(screen.getByText('alert.delegatorEServiceArchivingRequest')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardWarning/)
  })

  it('should render warning alert when a delegated entity create an archiving request for the eservice version selected by the delegator', () => {
    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      delegation: {
        delegator: {
          id: 'delegator-id',
          name: 'delegator-name',
        },
        delegate: {
          name: 'delegate-name',
        },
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

    expect(screen.getByText('alert.delegatorDescriptorArchivingRequest')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardWarning/)
  })

  it('should render warning alert when a delegated entity create an archiving request for an obsolete eservice version', () => {
    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      delegation: {
        delegator: {
          id: 'delegator-id',
          name: 'delegator-name',
        },
        delegate: {
          name: 'delegate-name',
        },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-2',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })

    renderAlerts(descriptor)

    expect(
      screen.getByText('alert.delegatorDeprecatedDescriptorArchivingRequest')
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass(/MuiAlert-standardWarning/)
  })

  it('should not render when the descriptor is ARCHIVED and the request targets the current descriptor', () => {
    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      state: 'ARCHIVED',
      delegation: {
        delegator: {
          id: 'delegator-id',
          name: 'delegator-name',
        },
        delegate: {
          name: 'delegate-name',
        },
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

    const { container } = renderAlerts(descriptor)

    expect(container).toBeEmptyDOMElement()
  })

  it('rejecting an archiving request opens the dialog with the delegate name followed by its parent tenants', async () => {
    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      delegation: {
        delegator: { id: 'delegator-id', name: 'delegator-name' },
        delegate: {
          id: 'delegate-id',
          name: 'Ufficio permessi ZTL',
          subUnitType: 'UO',
          parentTenants: [
            { id: 'aoo-id', name: 'Direzione Mobilità', subUnitType: 'AOO' },
            { id: 'comune-id', name: 'Comune di Milano' },
          ],
        },
      },
      eservice: {
        id: 'eservice-id',
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })
    const user = userEvent.setup()

    renderAlerts(descriptor)
    await user.click(screen.getByRole('button', { name: 'alert.delegatorArchivingRequestAction' }))
    await user.click(
      screen.getByRole('button', {
        name: 'drawers.delegatedEServiceDescriptorArchivingRequestDrawer.rejectAction',
      })
    )

    expect(useDialogStore.getState().dialog).toMatchObject({
      type: 'delegatorRejectArchiving',
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id-1',
      delegatedName: 'Ufficio permessi ZTL - Direzione Mobilità - Comune di Milano',
    })
  })

  it('rejecting an archiving request opens the dialog with only the delegate name when it has no parent tenants', async () => {
    const descriptor = createMockEServiceDescriptorProvider({
      delegation: {
        delegator: { id: 'delegator-id', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
        },
      },
    })
    const user = userEvent.setup()

    renderAlerts(descriptor)
    await user.click(screen.getByRole('button', { name: 'alert.delegatorArchivingRequestAction' }))
    await user.click(
      screen.getByRole('button', {
        name: 'drawers.delegatedEServiceArchivingRequestDrawer.rejectAction',
      })
    )

    expect(useDialogStore.getState().dialog).toMatchObject({
      type: 'delegatorRejectArchiving',
      delegatedName: 'Comune di Roma',
    })
  })

  it('confirming an archiving request opens the dialog with the delegate name followed by its parent tenants', async () => {
    const descriptor = createMockEServiceDescriptorProvider({
      id: 'descriptor-id-1',
      delegation: {
        delegator: { id: 'delegator-id', name: 'delegator-name' },
        delegate: {
          id: 'delegate-id',
          name: 'Ufficio permessi ZTL',
          subUnitType: 'UO',
          parentTenants: [
            { id: 'aoo-id', name: 'Direzione Mobilità', subUnitType: 'AOO' },
            { id: 'comune-id', name: 'Comune di Milano' },
          ],
        },
      },
      eservice: {
        id: 'eservice-id',
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          descriptorId: 'descriptor-id-1',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
          archivingReason: 'Motivo archiviazione',
        },
      },
    })
    const user = userEvent.setup()

    renderAlerts(descriptor)
    await user.click(screen.getByRole('button', { name: 'alert.delegatorArchivingRequestAction' }))
    await user.click(
      screen.getByRole('button', {
        name: 'drawers.delegatedEServiceDescriptorArchivingRequestDrawer.archiveAction',
      })
    )

    expect(useDialogStore.getState().dialog).toMatchObject({
      type: 'delegatorConfirmArchiving',
      eserviceId: 'eservice-id',
      descriptorId: 'descriptor-id-1',
      delegatedName: 'Ufficio permessi ZTL - Direzione Mobilità - Comune di Milano',
      gracePeriodDays: 30,
    })
  })

  it('confirming an archiving request opens the dialog with only the delegate name when it has no parent tenants', async () => {
    const descriptor = createMockEServiceDescriptorProvider({
      delegation: {
        delegator: { id: 'delegator-id', name: 'delegator-name' },
        delegate: { id: 'delegate-id', name: 'Comune di Roma' },
      },
      eservice: {
        delegatedArchivingRequest: {
          requestedAt: '2026-12-01T00:00:00.000Z',
          requesterId: 'requester-id',
          gracePeriodDays: 30,
        },
      },
    })
    const user = userEvent.setup()

    renderAlerts(descriptor)
    await user.click(screen.getByRole('button', { name: 'alert.delegatorArchivingRequestAction' }))
    await user.click(
      screen.getByRole('button', {
        name: 'drawers.delegatedEServiceArchivingRequestDrawer.archiveAction',
      })
    )

    expect(useDialogStore.getState().dialog).toMatchObject({
      type: 'delegatorConfirmArchiving',
      delegatedName: 'Comune di Roma',
    })
  })
})
