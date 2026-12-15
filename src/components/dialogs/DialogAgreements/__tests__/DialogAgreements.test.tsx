import { rest } from 'msw'
import { setupServer } from 'msw/node'
import userEvent from '@testing-library/user-event'
import { screen, within } from '@testing-library/react'
import { beforeAll, afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Agreement, AgreementPayload, CreatedResource } from '@/api/api.generatedTypes'
import type * as Stores from '@/stores'
import { BACKEND_FOR_FRONTEND_URL } from '@/config/env'
import { queryClient } from '@/config/query-client'
import { createMockAgreement } from '@/../__mocks__/data/agreement.mocks'
import { createMockEServiceDescriptorCatalog } from '@/../__mocks__/data/eservice.mocks'
import { DialogCreateAgreement } from '../DialogCreateAgreement'
import { DialogConfirmCreateAgreement } from '../DialogConfirmCreateAgreement'
import { DialogConfirmUpdateAgreement } from '../DialogConfirmUpdateAgreement'
import { DialogEditAgreement } from '../DialogEditAgreement'
import { DialogInspectAgreement } from '../DialogInspectAgreement'
import { DialogUpdateAgreement } from '../DialogUpdateAgreement'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'

type MutationOptions<T> = {
  onSuccess: (data: T) => void
}

const {
  closeDialogMock,
  openDialogMock,
  navigateMock,
  createDraftMock,
  submitToOwnEServiceMock,
  upgradeAgreementMock,
} = vi.hoisted(() => ({
  closeDialogMock: vi.fn(),
  openDialogMock: vi.fn(),
  navigateMock: vi.fn(),
  createDraftMock:
    vi.fn<
      (
        payload: { eserviceName: string; eserviceVersion: string | undefined } & AgreementPayload,
        options: MutationOptions<CreatedResource>
      ) => void
    >(),
  submitToOwnEServiceMock:
    vi.fn<(payload: AgreementPayload, options: MutationOptions<CreatedResource>) => void>(),
  upgradeAgreementMock:
    vi.fn<(payload: { agreementId: string }, options: MutationOptions<Agreement>) => void>(),
}))

vi.mock('@/router', () => ({
  useNavigate: () => navigateMock,
  useParams: () => ({ eserviceId: 'eservice-id', descriptorId: 'descriptor-id' }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))

vi.mock('@/stores', async () => {
  const actual = await vi.importActual<typeof Stores>('@/stores')
  return {
    ...actual,
    useDialog: () => ({ closeDialog: closeDialogMock, openDialog: openDialogMock }),
  }
})

vi.mock('@/api/agreement', () => ({
  AgreementMutations: {
    useCreateDraft: () => ({ mutate: createDraftMock }),
    useSubmitToOwnEService: () => ({ mutate: submitToOwnEServiceMock }),
    useUpgrade: () => ({ mutate: upgradeAgreementMock }),
  },
}))

const descriptor = createMockEServiceDescriptorCatalog({
  id: 'descriptor-id',
  eservice: {
    id: 'eservice-id',
    name: 'E-service name',
    producer: { id: 'producer-id', name: 'Producer' },
    activeDescriptor: {
      id: 'active-descriptor-id',
      state: 'PUBLISHED',
      version: '2',
      audience: [],
    },
  },
})

const consumers = [
  { id: 'organizationId', name: 'Consumer' },
  { id: 'producer-id', name: 'Producer' },
]

const agreements = [
  { id: 'agreement-id', consumerId: 'organizationId', descriptorId: 'descriptor-id' },
]

const server = setupServer(
  rest.get(
    `${BACKEND_FOR_FRONTEND_URL}/catalog/eservices/:eserviceId/descriptor/:descriptorId`,
    (_, res, ctx) => res(ctx.json(descriptor))
  ),
  rest.get(`${BACKEND_FOR_FRONTEND_URL}/delegations`, (_, res, ctx) =>
    res(ctx.json({ results: [] }))
  ),
  rest.get(
    `${BACKEND_FOR_FRONTEND_URL}/tenants/:tenantId/eservices/:eserviceId/descriptors/:descriptorId/certifiedAttributes/validate`,
    (_, res, ctx) => res(ctx.json({ hasCertifiedAttributes: true }))
  )
)

function renderDialog(ui: React.ReactElement) {
  return renderWithApplicationContext(ui, {
    withReactQueryContext: true,
    withRouterContext: true,
  })
}

async function selectConsumer(name = 'Consumer') {
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox'))
  await user.click(await screen.findByRole('option', { name }))
  return user
}

beforeAll(() => server.listen())

beforeEach(() => {
  mockUseJwt()
  createDraftMock.mockImplementation((_payload, options) =>
    options.onSuccess({ id: 'created-agreement-id' })
  )
  submitToOwnEServiceMock.mockImplementation((_payload, options) =>
    options.onSuccess({ id: 'submitted-agreement-id' })
  )
  upgradeAgreementMock.mockImplementation((_payload, options) =>
    options.onSuccess(createMockAgreement({ id: 'upgraded-agreement-id', state: 'DRAFT' }))
  )
})

afterEach(() => {
  server.resetHandlers()
  queryClient.clear()
  vi.clearAllMocks()
})

afterAll(() => server.close())

describe('DialogCreateAgreement', () => {
  it('creates a draft and navigates to its edit page for the selected consumer', async () => {
    renderDialog(
      <DialogCreateAgreement
        type="createAgreement"
        consumers={consumers}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    const confirmButton = screen.getByRole('button', { name: 'actions.confirm' })
    expect(confirmButton).toBeDisabled()

    const user = await selectConsumer()
    expect(confirmButton).toBeEnabled()
    await user.click(confirmButton)

    expect(createDraftMock).toHaveBeenCalledWith(
      {
        eserviceName: 'E-service name',
        eserviceId: 'eservice-id',
        eserviceVersion: '1',
        descriptorId: 'descriptor-id',
        delegationId: undefined,
      },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    )
    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_EDIT', {
      params: { agreementId: 'created-agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
  })

  it('submits directly when the consumer is the producer', async () => {
    mockUseJwt({ jwt: { organizationId: 'producer-id' } })
    renderDialog(
      <DialogCreateAgreement
        type="createAgreement"
        consumers={consumers}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    const user = await selectConsumer('Producer')
    await user.click(screen.getByRole('button', { name: 'actions.confirm' }))

    expect(submitToOwnEServiceMock).toHaveBeenCalledWith(
      {
        eserviceId: 'eservice-id',
        descriptorId: 'descriptor-id',
        delegationId: undefined,
      },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    )
    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_READ', {
      params: { agreementId: 'submitted-agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
    expect(createDraftMock).not.toHaveBeenCalled()
  })

  it('uses the subscribe-specific label for the consumer selector', () => {
    renderDialog(
      <DialogCreateAgreement
        type="createAgreement"
        consumers={consumers}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    expect(screen.getByRole('combobox', { name: /fields\.consumer\.label/ })).toBeInTheDocument()
  })

  it('shows an informative alert and keeps confirm enabled when the delegator has the certified attributes', async () => {
    server.use(
      rest.get(`${BACKEND_FOR_FRONTEND_URL}/delegations`, (_, res, ctx) =>
        res(ctx.json({ results: [{ id: 'delegation-id' }] }))
      )
    )
    renderDialog(
      <DialogCreateAgreement
        type="createAgreement"
        consumers={[...consumers, { id: 'delegator-id', name: 'Delegator' }]}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    await selectConsumer('Delegator')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('alerts.delegated')
    // MIAlert does not expose the severity as a role/class: the icon is the only observable marker
    expect(within(alert).getByTestId('InfoRoundedIcon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.confirm' })).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: 'actions.confirmMissingAttributes' })
    ).not.toBeInTheDocument()
  })

  it('uses the confirm label only when a delegator lacks the required certified attributes', async () => {
    server.use(
      rest.get(`${BACKEND_FOR_FRONTEND_URL}/delegations`, (_, res, ctx) =>
        res(ctx.json({ results: [{ id: 'delegation-id' }] }))
      ),
      rest.get(
        `${BACKEND_FOR_FRONTEND_URL}/tenants/:tenantId/eservices/:eserviceId/descriptors/:descriptorId/certifiedAttributes/validate`,
        (_, res, ctx) => res(ctx.json({ hasCertifiedAttributes: false }))
      )
    )
    renderDialog(
      <DialogCreateAgreement
        type="createAgreement"
        consumers={[...consumers, { id: 'delegator-id', name: 'Delegator' }]}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    expect(screen.getByRole('button', { name: 'actions.confirm' })).toBeInTheDocument()

    await selectConsumer('Delegator')

    expect(await screen.findByRole('alert')).toHaveTextContent('alerts.missingAttributesDelegated')
    expect(
      screen.getByRole('button', { name: 'actions.confirmMissingAttributes' })
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'actions.confirm' })).not.toBeInTheDocument()
  })

  describe('when the consumer lacks the required certified attributes', () => {
    beforeEach(() => {
      server.use(
        rest.get(
          `${BACKEND_FOR_FRONTEND_URL}/tenants/:tenantId/eservices/:eserviceId/descriptors/:descriptorId/certifiedAttributes/validate`,
          (_, res, ctx) => res(ctx.json({ hasCertifiedAttributes: false }))
        )
      )
    })

    it('shows an informative alert and keeps confirm enabled without errors before the click', async () => {
      renderDialog(
        <DialogCreateAgreement
          type="createAgreement"
          consumers={consumers}
          eserviceId="eservice-id"
          descriptorId="descriptor-id"
        />
      )

      await selectConsumer()

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('alerts.missingAttributes')
      expect(within(alert).getByTestId('InfoRoundedIcon')).toBeInTheDocument()
      expect(within(alert).queryByTestId('ReportRoundedIcon')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'actions.confirm' })).toBeEnabled()
      expect(
        screen.queryByRole('button', { name: 'actions.confirmMissingAttributes' })
      ).not.toBeInTheDocument()
      expect(screen.queryByText('error')).not.toBeInTheDocument()
    })

    it('shows the field error and does not call the API when confirm is clicked', async () => {
      renderDialog(
        <DialogCreateAgreement
          type="createAgreement"
          consumers={consumers}
          eserviceId="eservice-id"
          descriptorId="descriptor-id"
        />
      )

      const user = await selectConsumer()
      await screen.findByRole('alert')
      const primaryBackground = getComputedStyle(
        screen.getByRole('button', { name: 'actions.confirm' })
      ).backgroundColor
      await user.click(screen.getByRole('button', { name: 'actions.confirm' }))

      expect(await screen.findByText('error')).toBeInTheDocument()
      // MIButton applies the color through sx (no MUI color class): compare the computed style
      expect(
        getComputedStyle(screen.getByRole('button', { name: 'actions.confirm' })).backgroundColor
      ).not.toBe(primaryBackground)
      expect(createDraftMock).not.toHaveBeenCalled()
      expect(submitToOwnEServiceMock).not.toHaveBeenCalled()
      expect(closeDialogMock).not.toHaveBeenCalled()
    })
  })
})

describe('DialogConfirmCreateAgreement', () => {
  it('creates a draft and navigates to its edit page when confirmed', async () => {
    renderDialog(
      <DialogConfirmCreateAgreement
        type="confirmCreateAgreement"
        consumerId="organizationId"
        producerId="producer-id"
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    await userEvent.setup().click(screen.getByRole('button', { name: 'actions.confirm' }))

    expect(createDraftMock).toHaveBeenCalledWith(
      {
        eserviceId: 'eservice-id',
        descriptorId: 'descriptor-id',
        eserviceName: '',
        eserviceVersion: '',
      },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    )
    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_EDIT', {
      params: { agreementId: 'created-agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
    expect(submitToOwnEServiceMock).not.toHaveBeenCalled()
  })

  it('submits directly and navigates to read mode when the consumer is the producer', async () => {
    renderDialog(
      <DialogConfirmCreateAgreement
        type="confirmCreateAgreement"
        consumerId="producer-id"
        producerId="producer-id"
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    await userEvent.setup().click(screen.getByRole('button', { name: 'actions.confirm' }))

    expect(submitToOwnEServiceMock).toHaveBeenCalledWith(
      {
        eserviceId: 'eservice-id',
        descriptorId: 'descriptor-id',
      },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    )
    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_READ', {
      params: { agreementId: 'submitted-agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
    expect(createDraftMock).not.toHaveBeenCalled()
  })
})

describe('DialogEditAgreement', () => {
  it('opens the selected consumer agreement in edit mode and closes the dialog', async () => {
    renderDialog(
      <DialogEditAgreement type="editAgreement" consumers={consumers} agreements={agreements} />
    )

    const confirmButton = screen.getByRole('button', { name: 'actions.confirm' })
    expect(confirmButton).toBeDisabled()

    const user = await selectConsumer()
    expect(confirmButton).toBeEnabled()
    expect(screen.getByRole('combobox')).toHaveValue('Consumer')
    await user.click(confirmButton)

    expect(closeDialogMock).toHaveBeenCalledOnce()
    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_EDIT', {
      params: { agreementId: 'agreement-id' },
    })
  })
})

describe('DialogInspectAgreement', () => {
  it('opens the selected consumer agreement in read mode and closes the dialog', async () => {
    renderDialog(
      <DialogInspectAgreement
        type="inspectAgreement"
        consumers={consumers}
        agreements={agreements}
      />
    )

    const confirmButton = screen.getByRole('button', { name: 'actions.confirm' })
    expect(confirmButton).toBeDisabled()

    const user = await selectConsumer()
    expect(confirmButton).toBeEnabled()
    await user.click(confirmButton)

    expect(navigateMock).toHaveBeenCalledWith('SUBSCRIBE_AGREEMENT_READ', {
      params: { agreementId: 'agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
  })
})

describe('DialogConfirmUpdateAgreement', () => {
  it.each([
    { state: 'DRAFT' as const, route: 'SUBSCRIBE_AGREEMENT_EDIT' },
    { state: 'ACTIVE' as const, route: 'SUBSCRIBE_AGREEMENT_READ' },
  ])('routes to $route after the upgrade returns $state', async ({ state, route }) => {
    upgradeAgreementMock.mockImplementation((_payload, options) =>
      options.onSuccess(createMockAgreement({ id: 'upgraded-agreement-id', state }))
    )
    renderDialog(
      <DialogConfirmUpdateAgreement
        type="confirmUpdateAgreement"
        agreement={agreements[0]}
        descriptor={descriptor}
      />
    )

    const user = userEvent.setup()
    const checkboxes = screen.getAllByRole('checkbox')
    const confirmButton = screen.getByRole('button', { name: 'actions.upgrade' })

    expect(checkboxes).toHaveLength(3)
    await user.click(confirmButton)
    expect(upgradeAgreementMock).not.toHaveBeenCalled()

    for (const checkbox of checkboxes) {
      await user.click(checkbox)
    }
    await user.click(confirmButton)

    expect(upgradeAgreementMock).toHaveBeenCalledWith(
      { agreementId: 'agreement-id' },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    )
    expect(navigateMock).toHaveBeenCalledWith(route, {
      params: { agreementId: 'upgraded-agreement-id' },
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
  })
})

describe('DialogUpdateAgreement', () => {
  it('opens the confirmation dialog for the selected consumer', async () => {
    renderDialog(
      <DialogUpdateAgreement
        type="updateAgreement"
        consumers={consumers}
        agreements={agreements}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    const user = await selectConsumer()
    const confirmButton = await screen.findByRole('button', { name: 'actions.confirm' })
    expect(confirmButton).toBeEnabled()
    await user.click(confirmButton)

    expect(openDialogMock).toHaveBeenCalledWith({
      type: 'confirmUpdateAgreement',
      agreement: agreements[0],
      descriptor,
    })
    expect(closeDialogMock).toHaveBeenCalledOnce()
    expect(upgradeAgreementMock).not.toHaveBeenCalled()
  })

  it('disables the upgrade when the consumer lacks required certified attributes', async () => {
    server.use(
      rest.get(
        `${BACKEND_FOR_FRONTEND_URL}/tenants/:tenantId/eservices/:eserviceId/descriptors/:descriptorId/certifiedAttributes/validate`,
        (_, res, ctx) => res(ctx.json({ hasCertifiedAttributes: false }))
      )
    )
    renderDialog(
      <DialogUpdateAgreement
        type="updateAgreement"
        consumers={consumers}
        agreements={agreements}
        eserviceId="eservice-id"
        descriptorId="descriptor-id"
      />
    )

    await selectConsumer()

    expect(await screen.findByText('alerts.missingAttributes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'actions.confirm' })).toBeDisabled()
    expect(upgradeAgreementMock).not.toHaveBeenCalled()
  })
})
