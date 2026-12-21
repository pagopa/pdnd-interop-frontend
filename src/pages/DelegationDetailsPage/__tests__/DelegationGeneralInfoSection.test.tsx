import React from 'react'
import { queryClient } from '@/config/query-client'
import { createMockDelegation } from '../../../../__mocks__/data/delegation.mocks'
import {
  mockUseGetActiveUserParty,
  mockUseJwt,
  renderWithApplicationContext,
} from '@/utils/testing.utils'
import { DelegationGeneralInfoSection } from '../components/DelegationGeneralInfoSection'
import { fireEvent, waitFor } from '@testing-library/react'
import type * as DelegationApi from '@/api/delegation'
import { DelegationQueries } from '@/api/delegation'
const delegationId = 'delegation-id-123'

mockUseGetActiveUserParty()
mockUseJwt()

vi.mock('react-i18next', () => ({
  useTranslation: (namespace: string, options?: { keyPrefix?: string }) => {
    return {
      t: (key: string, params?: Record<string, unknown>) => {
        if (params) {
          let translation = ''

          Object.entries(params).forEach(([_paramKey, value]) => {
            translation += `${value}`
          })

          return translation
        } else {
          const keyPrefix = options?.keyPrefix || ''
          const fullKey = keyPrefix ? `${keyPrefix}.${key}` : key
          return `${namespace}.${fullKey}`
        }
      },
      i18n: {
        language: 'it',
        changeLanguage: vi.fn(),
      },
    }
  },
}))

vi.mock('@pagopa/interop-fe-commons', async () => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const actual = await vi.importActual<typeof import('@pagopa/interop-fe-commons')>(
    '@pagopa/interop-fe-commons'
  )

  return {
    ...actual,
    InformationContainer: ({ label, content }: { label: string; content: string }) => (
      <div>
        <span data-testid="label">{label}</span>
        <span data-testid="content">{content}</span>
      </div>
    ),
  }
})

const mockDownloadSignedContract = vi.fn()

vi.mock('@/api/delegation', async () => {
  const actual = await vi.importActual<typeof DelegationApi>('@/api/delegation')

  return {
    ...actual,
    DelegationDownloads: {
      useDownloadSignedDelegationContract: () => mockDownloadSignedContract,
    },
  }
})

afterEach(() => {
  vi.clearAllMocks()
  queryClient.clear()
})

function renderSection(
  delegation = createMockDelegation({
    activationSignedContract: {
      id: 'contract-signed-id-123',
      prettyName: 'Delegation Contract Signed',
    },
  })
) {
  queryClient.setQueryData(DelegationQueries.getSingle({ delegationId }).queryKey, delegation)

  return renderWithApplicationContext(
    <React.Suspense fallback={<div>Loading delegation information</div>}>
      <DelegationGeneralInfoSection delegationId={delegationId} />
    </React.Suspense>,
    {
      withReactQueryContext: true,
      withRouterContext: true,
    }
  )
}

describe('DelegationGeneralInfoSection', () => {
  it('renders the general information without the delegation state', async () => {
    const screen = renderSection()

    expect(
      await screen.findByText('party.delegations.details.generalInfoSection.title')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('party.delegations.details.generalInfoSection.delegationStateField.label')
    ).not.toBeInTheDocument()
  })

  it('should download signed delegation document when clicking download button', async () => {
    const screen = renderSection()

    await waitFor(() => {
      const button = screen.getByRole('button', {
        name: /party.delegations.details.generalInfoSection.downloadContractAction.label/i,
      })
      fireEvent.click(button)
      expect(mockDownloadSignedContract).toHaveBeenCalled()
    })
  })

  it('should download signed revocation document using the signed contract endpoint', async () => {
    const delegation = createMockDelegation({
      state: 'REVOKED',
      activationSignedContract: {
        id: 'contract-signed-id-123',
        prettyName: 'Delegation Contract Signed',
      },
      revocationSignedContract: {
        id: 'revocation-signed-id-123',
        prettyName: 'Revocation Contract Signed',
      },
    })

    const screen = renderSection(delegation)

    const button = await screen.findByRole('button', {
      name: /party.delegations.details.generalInfoSection.downloadRevokedContractAction.label/i,
    })
    fireEvent.click(button)

    expect(mockDownloadSignedContract).toHaveBeenCalledWith(
      { delegationId, contractId: 'revocation-signed-id-123' },
      'Revocation Contract Signed.pdf'
    )
  })
})
