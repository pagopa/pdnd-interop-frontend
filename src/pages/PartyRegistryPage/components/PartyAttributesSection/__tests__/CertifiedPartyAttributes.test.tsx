import type { StandardCertifiedTenantAttribute } from '@/api/api.generatedTypes'
import { queryClient } from '@/config/query-client'
import { mockUseGetActiveUserParty, renderWithApplicationContext } from '@/utils/testing.utils'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CertifiedAttributes } from '../CertifiedPartyAttributes'

const certifiedAttribute: StandardCertifiedTenantAttribute = {
  id: 'certified-attribute-id',
  name: 'Certified attribute',
  description: 'Certified attribute description',
  assignmentTimestamp: '2025-01-01T00:00:00.000Z',
  kind: 'CERTIFIED',
}

describe('CertifiedAttributes', () => {
  beforeEach(() => {
    queryClient.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    queryClient.clear()
  })

  const renderAttribute = (
    attribute: StandardCertifiedTenantAttribute,
    subUnitType?: 'AOO' | 'UO'
  ) => {
    mockUseGetActiveUserParty({
      data: {
        subUnitType,
        attributes: { certified: [attribute] },
      },
    })

    return renderWithApplicationContext(<CertifiedAttributes />, { withReactQueryContext: true })
  }

  it('shows the propagation label for a revoked attribute when propagation is enabled', async () => {
    const user = userEvent.setup()
    renderAttribute(
      {
        ...certifiedAttribute,
        revocationTimestamp: '2025-02-01T00:00:00.000Z',
        subunitPropagationEnabled: true,
      },
      undefined
    )

    const chip = screen.getByText('propagated')
    expect(chip).toBeVisible()
    await user.hover(chip)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('propagationEnabledRootTooltip')
  })

  it.each([false, undefined])(
    'does not show a chip when propagation is %s',
    (subunitPropagationEnabled) => {
      renderAttribute({ ...certifiedAttribute, subunitPropagationEnabled })

      expect(screen.queryByText('propagated')).not.toBeInTheDocument()
    }
  )

  it('shows the root propagation label for a root tenant', async () => {
    const user = userEvent.setup()
    renderAttribute({ ...certifiedAttribute, subunitPropagationEnabled: true })

    const chip = screen.getByText('propagated')
    expect(chip).toBeVisible()
    await user.hover(chip)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('propagationEnabledRootTooltip')
  })

  it.each(['AOO', 'UO'] as const)(
    'shows the AOO/UO propagation label for a %s tenant',
    async (subUnitType) => {
      const user = userEvent.setup()
      renderAttribute({ ...certifiedAttribute, subunitPropagationEnabled: true }, subUnitType)

      const chip = screen.getByText('propagated')
      expect(chip).toBeVisible()
      await user.hover(chip)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'propagationEnabledSubUnitTooltip'
      )
    }
  )
})
