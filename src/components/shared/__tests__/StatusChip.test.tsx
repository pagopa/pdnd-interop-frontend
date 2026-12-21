import { screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { theme } from '@pagopa/interop-fe-commons'
import { StatusChip } from '../StatusChip'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import type { AgreementState, RiskAnalysisSigningState } from '@/api/api.generatedTypes'
import { createMockPurpose } from '@/../__mocks__/data/purpose.mocks'
import { createMockAgreement } from '@/../__mocks__/data/agreement.mocks'

const chipBackgroundColors = {
  Success: theme.colors.success[100],
  Error: theme.colors.error[100],
  Warning: theme.colors.warning[100],
  Info: theme.colors.info[100],
}

const expectChipColor = (chip: Element | null, color: keyof typeof chipBackgroundColors) => {
  expect(chip).toHaveStyle({ backgroundColor: chipBackgroundColors[color] })
}

describe('StatusChip', () => {
  it.each<[AgreementState, keyof typeof chipBackgroundColors]>([
    ['ACTIVE', 'Success'],
    ['SUSPENDED', 'Error'],
    ['PENDING', 'Warning'],
    ['ARCHIVED', 'Info'],
    ['DRAFT', 'Info'],
    ['REJECTED', 'Error'],
    ['MISSING_CERTIFIED_ATTRIBUTES', 'Error'],
  ])('renders the generic agreementState label and color for %s', (state, color) => {
    renderWithApplicationContext(<StatusChip for="agreementState" state={state} />, {})

    const chip = screen.getByText(`status.agreement.${state}`).closest('.MuiChip-root')
    expectChipColor(chip, color)
    expect(screen.queryByText(/status.agreement.frontendStatus/)).not.toBeInTheDocument()
  })

  it('keeps suspension reasons for full agreements instead of the generic state label', () => {
    const agreement = createMockAgreement({
      state: 'SUSPENDED',
      suspendedByPlatform: true,
      suspendedByProducer: true,
      suspendedByConsumer: true,
    })
    renderWithApplicationContext(<StatusChip for="agreement" agreement={agreement} />, {})

    for (const reason of ['suspendedByPlatform', 'suspendedByProducer', 'suspendedByConsumer']) {
      expect(
        screen.getByText(`status.agreement.frontendStatus.${reason}`).closest('.MuiChip-root')
      ).toHaveStyle({ backgroundColor: theme.colors.error[100] })
    }
    expect(screen.queryByText('status.agreement.SUSPENDED')).not.toBeInTheDocument()
  })

  it('keeps a full suspended agreement without reasons empty, unlike agreementState', () => {
    const agreement = createMockAgreement({
      state: 'SUSPENDED',
      suspendedByPlatform: false,
      suspendedByProducer: false,
      suspendedByConsumer: false,
    })
    const { container } = renderWithApplicationContext(
      <StatusChip for="agreement" agreement={agreement} />,
      {}
    )
    expect(container.querySelector('.MuiChip-root')).not.toBeInTheDocument()
  })

  // The risk analysis chip routes the state to its label key (i18n returns the key
  // as text in tests) and to its color through the shared data-driven arm, so both
  // the label namespace and the resolved `MuiChip-color*` class are asserted.
  it.each<[Exclude<RiskAnalysisSigningState, 'DRAFT'>, keyof typeof chipBackgroundColors]>([
    ['ASSIGNED', 'Warning'],
    ['SUBMITTED', 'Warning'],
    ['SIGNED', 'Success'],
    ['REJECTED', 'Error'],
  ])('renders the risk analysis label and color for state %s', (state, colorClass) => {
    renderWithApplicationContext(<StatusChip for="riskAnalysis" state={state} />, {})

    const chip = screen.getByText(`status.riskAnalysis.${state}`).closest('.MuiChip-root')
    expect(chip).toBeInTheDocument()
    expectChipColor(chip, colorClass)
  })
  it.each<
    [
      Exclude<RiskAnalysisSigningState, 'DRAFT' | 'SIGNED' | 'REJECTED'>,
      keyof typeof chipBackgroundColors,
    ]
  >([
    ['ASSIGNED', 'Warning'],
    ['SUBMITTED', 'Info'],
  ])('renders the risk analysis list label and color for state %s', (state, colorClass) => {
    renderWithApplicationContext(<StatusChip for="riskAnalysisList" state={state} />, {})

    const chip = screen.getByText(`status.riskAnalysisList.${state}`).closest('.MuiChip-root')
    expect(chip).toBeInTheDocument()
    expectChipColor(chip, colorClass)
  })

  // The "simple" variants all share the same data-driven path: the label key is
  // `status.<for>.<state>` and the color is looked up by the `for` discriminant.
  // States are chosen so each resolves to a distinct color, exercising the
  // `colorsByState[p.state]` lookup (not just the label namespace).
  it('renders label and color for every simple variant from its `for` namespace', () => {
    renderWithApplicationContext(
      <>
        <StatusChip for="delegation" state="ACTIVE" />
        <StatusChip for="eserviceTemplate" state="DRAFT" />
        <StatusChip for="purposeTemplate" state="SUSPENDED" />
      </>,
      {}
    )

    const chipOf = (label: string) => screen.getByText(label).closest('.MuiChip-root')

    expectChipColor(chipOf('status.delegation.ACTIVE'), 'Success')
    expectChipColor(chipOf('status.eserviceTemplate.DRAFT'), 'Info')
    expectChipColor(chipOf('status.purposeTemplate.SUSPENDED'), 'Error')
  })

  it('renders the descriptor label for a plain state', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="descriptor" state="PUBLISHED" isActiveDescriptor={false} />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.descriptor.PUBLISHED')
  })

  it('masks an active descriptor pending archiving as PUBLISHED', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="descriptor" state="ARCHIVING" isActiveDescriptor />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.descriptor.PUBLISHED')
  })

  it('masks an active descriptor pending archiving-suspended as SUSPENDED', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="descriptor" state="ARCHIVING_SUSPENDED" isActiveDescriptor />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.descriptor.SUSPENDED')
  })

  it('renders the DRAFT_TO_CORRECT label when isDraftToCorrect is set', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="eservice" state="DRAFT" isDraftToCorrect />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.eservice.DRAFT_TO_CORRECT')
  })

  it('renders the current version status for a purpose', () => {
    const purpose = createMockPurpose({ currentVersion: { state: 'ACTIVE' } })
    renderWithApplicationContext(<StatusChip for="purpose" purpose={purpose} />, {})

    expect(screen.getByText('status.purpose.ACTIVE')).toBeInTheDocument()
  })

  it('renders the state label for a non-suspended agreement', () => {
    const agreement = createMockAgreement({ state: 'ACTIVE' })
    renderWithApplicationContext(<StatusChip for="agreement" agreement={agreement} />, {})

    expect(screen.getByText('status.agreement.ACTIVE')).toBeInTheDocument()
  })

  it('masks ARCHIVING as the active (PUBLISHED) status', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="eservice" state="ARCHIVING" />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.eservice.PUBLISHED')
  })

  it('masks ARCHIVING_SUSPENDED as the suspended status', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="eservice" state="ARCHIVING_SUSPENDED" />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.eservice.SUSPENDED')
  })

  it('leaves non-archiving states unchanged', () => {
    const { baseElement } = renderWithApplicationContext(
      <StatusChip for="eservice" state="DEPRECATED" />,
      {}
    )
    expect(baseElement).toHaveTextContent('status.eservice.DEPRECATED')
  })

  describe('purposeState', () => {
    it('renders the plain purpose state label when not suspended', () => {
      renderWithApplicationContext(<StatusChip for="purposeState" state="ACTIVE" />, {})
      expect(screen.getByText('status.purpose.ACTIVE')).toBeInTheDocument()
    })

    it('ignores suspension flags when the state is not SUSPENDED', () => {
      renderWithApplicationContext(
        <StatusChip for="purposeState" state="ACTIVE" suspendedByConsumer suspendedByProducer />,
        {}
      )
      expect(screen.getByText('status.purpose.ACTIVE')).toBeInTheDocument()
      expect(
        screen.queryByText('status.agreement.frontendStatus.suspendedByProducer')
      ).not.toBeInTheDocument()
    })

    it('falls back to the purpose label when SUSPENDED without reasons', () => {
      renderWithApplicationContext(<StatusChip for="purposeState" state="SUSPENDED" />, {})
      expect(screen.getByText('status.purpose.SUSPENDED')).toBeInTheDocument()
    })

    it('renders only the producer chip when suspended by producer', () => {
      renderWithApplicationContext(
        <StatusChip for="purposeState" state="SUSPENDED" suspendedByProducer />,
        {}
      )
      expect(
        screen.getByText('status.agreement.frontendStatus.suspendedByProducer')
      ).toBeInTheDocument()
      expect(
        screen.queryByText('status.agreement.frontendStatus.suspendedByConsumer')
      ).not.toBeInTheDocument()
      expect(screen.queryByText('status.purpose.SUSPENDED')).not.toBeInTheDocument()
    })

    it('renders only the consumer chip when suspended by consumer', () => {
      renderWithApplicationContext(
        <StatusChip for="purposeState" state="SUSPENDED" suspendedByConsumer />,
        {}
      )
      expect(
        screen.getByText('status.agreement.frontendStatus.suspendedByConsumer')
      ).toBeInTheDocument()
      expect(
        screen.queryByText('status.agreement.frontendStatus.suspendedByProducer')
      ).not.toBeInTheDocument()
    })

    it('renders both chips, producer first, when suspended by both', () => {
      renderWithApplicationContext(
        <StatusChip for="purposeState" state="SUSPENDED" suspendedByConsumer suspendedByProducer />,
        {}
      )
      const chips = screen.getAllByText(/status\.agreement\.frontendStatus\./)
      expect(chips.map((c) => c.textContent)).toEqual([
        'status.agreement.frontendStatus.suspendedByProducer',
        'status.agreement.frontendStatus.suspendedByConsumer',
      ])
    })
  })
})
