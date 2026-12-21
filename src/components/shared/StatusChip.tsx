import React from 'react'
import { Skeleton, Stack } from '@mui/material'
import { MIChip, type MIChipProps } from '@pagopa/mui-italia'
import omit from 'lodash/omit'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { match } from 'ts-pattern'
import { isDescriptorPendingArchiving } from '@/utils/eservice.utils'
import type {
  Agreement,
  AgreementListEntry,
  AgreementState,
  DelegationState,
  EServiceDescriptorState,
  EServiceTemplateVersionState,
  Purpose,
  PurposeTemplateState,
  PurposeVersionState,
  RiskAnalysisSigningState,
} from '@/api/api.generatedTypes'

type MIChipColor = NonNullable<Extract<MIChipProps, { onDelete?: never }>['color']>
type StandardMIChipProps = Extract<MIChipProps, { onDelete?: never }>

const CHIP_COLORS_E_SERVICE: Record<EServiceDescriptorState, MIChipColor> = {
  PUBLISHED: 'success',
  DRAFT: 'info',
  SUSPENDED: 'error',
  ARCHIVED: 'info',
  DEPRECATED: 'warning',
  WAITING_FOR_APPROVAL: 'warning',
  ARCHIVING: 'warning',
  ARCHIVING_SUSPENDED: 'error',
}

const CHIP_COLORS_DESCRIPTOR: Record<EServiceDescriptorState, MIChipColor> = {
  PUBLISHED: 'success',
  DRAFT: 'info',
  SUSPENDED: 'error',
  ARCHIVED: 'default',
  DEPRECATED: 'warning',
  WAITING_FOR_APPROVAL: 'warning',
  ARCHIVING: 'warning',
  ARCHIVING_SUSPENDED: 'error',
}

const CHIP_COLORS_AGREEMENT: Record<AgreementState, MIChipColor> = {
  ACTIVE: 'success',
  SUSPENDED: 'error',
  PENDING: 'warning',
  ARCHIVED: 'info',
  DRAFT: 'info',
  REJECTED: 'error',
  MISSING_CERTIFIED_ATTRIBUTES: 'error',
}

const CHIP_COLORS_PURPOSE: Record<PurposeVersionState, MIChipColor> = {
  DRAFT: 'info',
  ACTIVE: 'success',
  SUSPENDED: 'error',
  WAITING_FOR_APPROVAL: 'warning',
  ARCHIVED: 'info',
  REJECTED: 'error',
}

const CHIP_COLORS_RISK_ANALYSIS: Record<Exclude<RiskAnalysisSigningState, 'DRAFT'>, MIChipColor> = {
  ASSIGNED: 'warning',
  SUBMITTED: 'warning',
  SIGNED: 'success',
  REJECTED: 'error',
}

const CHIP_COLORS_DELEGATION: Record<DelegationState, MIChipColor> = {
  ACTIVE: 'success',
  REJECTED: 'error',
  REVOKED: 'error',
  WAITING_FOR_APPROVAL: 'warning',
}

const CHIP_COLORS_E_SERVICE_TEMPLATE: Record<EServiceTemplateVersionState, MIChipColor> = {
  PUBLISHED: 'success',
  DRAFT: 'info',
  SUSPENDED: 'error',
  DEPRECATED: 'warning',
}

const CHIP_COLORS_PURPOSE_TEMPLATE: Record<PurposeTemplateState, MIChipColor> = {
  PUBLISHED: 'success',
  DRAFT: 'info',
  SUSPENDED: 'error',
  ARCHIVED: 'warning',
}

const chipColors = {
  eservice: CHIP_COLORS_E_SERVICE,
  descriptor: CHIP_COLORS_DESCRIPTOR,
  agreement: CHIP_COLORS_AGREEMENT,
  agreementState: CHIP_COLORS_AGREEMENT,
  purpose: CHIP_COLORS_PURPOSE,
  delegation: CHIP_COLORS_DELEGATION,
  eserviceTemplate: CHIP_COLORS_E_SERVICE_TEMPLATE,
  purposeTemplate: CHIP_COLORS_PURPOSE_TEMPLATE,
  riskAnalysis: CHIP_COLORS_RISK_ANALYSIS,
  riskAnalysisList: {
    ...CHIP_COLORS_RISK_ANALYSIS,
    SUBMITTED: 'info',
  },
} as const

type StatusChipProps = Omit<StandardMIChipProps, 'color' | 'label' | 'size'> &
  (
    | {
        for: 'eservice'
        state: EServiceDescriptorState
        isDraftToCorrect?: boolean
      }
    | {
        for: 'descriptor'
        state: EServiceDescriptorState
        isActiveDescriptor?: boolean
      }
    | {
        for: 'agreement'
        agreement: Agreement | AgreementListEntry
      }
    | {
        for: 'agreementState'
        state: AgreementState
        waitingForApprovalLabel?: string
      }
    | {
        for: 'purpose'
        purpose: Purpose
      }
    | {
        for: 'purposeState'
        state: PurposeVersionState
        suspendedByConsumer?: boolean
        suspendedByProducer?: boolean
        waitingForApprovalLabel?: string
      }
    | {
        for: 'delegation'
        state: DelegationState
      }
    | {
        for: 'eserviceTemplate'
        state: EServiceTemplateVersionState
      }
    | {
        for: 'purposeTemplate'
        state: PurposeTemplateState
      }
    | {
        for: 'riskAnalysis'
        state: Exclude<RiskAnalysisSigningState, 'DRAFT'>
      }
    | {
        for: 'riskAnalysisList'
        state: Exclude<RiskAnalysisSigningState, 'DRAFT'>
      }
  )

function getAgreementChipState(
  item: Agreement | AgreementListEntry,
  t: TFunction<'common'>
): Array<{ label: string; color: MIChipColor }> {
  const result: Array<{ label: string }> = []

  const isSuspended = item.state === 'SUSPENDED'

  if (!isSuspended) {
    result.push({ label: t(`status.agreement.${item.state}`) })
  }

  if (isSuspended) {
    if (item.suspendedByPlatform) {
      result.push({ label: t('status.agreement.frontendStatus.suspendedByPlatform') })
    }

    if (item.suspendedByProducer) {
      result.push({ label: t('status.agreement.frontendStatus.suspendedByProducer') })
    }

    if (item.suspendedByConsumer) {
      result.push({ label: t('status.agreement.frontendStatus.suspendedByConsumer') })
    }
  }

  return result.map((r) => ({
    ...r,
    color: CHIP_COLORS_AGREEMENT[item.state],
  }))
}

export const StatusChip: React.FC<StatusChipProps> = (props) => {
  const { t } = useTranslation('common')

  // Extra MIChip props (sx, onClick, …) are forwarded for the single-chip variants;
  // the discriminant and variant-specific fields are stripped out.
  const chipProps = omit(props, [
    'for',
    'state',
    'agreement',
    'purpose',
    'isActiveDescriptor',
    'isDraftToCorrect',
    'attributeKey',
    'suspendedByConsumer',
    'suspendedByProducer',
    'waitingForApprovalLabel',
  ])

  return match(props)
    .with({ for: 'agreementState' }, ({ state, waitingForApprovalLabel }) => (
      <MIChip
        label={
          state === 'PENDING' && waitingForApprovalLabel
            ? waitingForApprovalLabel
            : t(`status.agreement.${state}`)
        }
        color={chipColors.agreementState[state]}
        {...chipProps}
      />
    ))
    .with({ for: 'agreement' }, ({ agreement }) => (
      <Stack direction="row" spacing={1}>
        {getAgreementChipState(agreement, t).map(({ label, color }, i) => (
          <MIChip key={i} label={label} color={color} />
        ))}
      </Stack>
    ))
    .with({ for: 'purpose' }, ({ purpose }) => <PurposeStatusChip purpose={purpose} />)
    .with(
      { for: 'purposeState' },
      ({ state, suspendedByConsumer, suspendedByProducer, waitingForApprovalLabel }) => {
        const suspendedLabels =
          state === 'SUSPENDED'
            ? [
                suspendedByProducer && t('status.agreement.frontendStatus.suspendedByProducer'),
                suspendedByConsumer && t('status.agreement.frontendStatus.suspendedByConsumer'),
              ].filter((label): label is string => Boolean(label))
            : []
        const defaultLabel =
          state === 'WAITING_FOR_APPROVAL' && waitingForApprovalLabel
            ? waitingForApprovalLabel
            : t(`status.purpose.${state}`)
        const labels = suspendedLabels.length > 0 ? suspendedLabels : [defaultLabel]
        return (
          <Stack component="span" direction="row" spacing={1}>
            {labels.map((label) => (
              <MIChip key={label} label={label} color={chipColors.purpose[state]} {...chipProps} />
            ))}
          </Stack>
        )
      }
    )
    .with({ for: 'eservice' }, (p) => {
      const remappedState: EServiceDescriptorState = match(p.state)
        .with('ARCHIVING', () => 'PUBLISHED' as const)
        .with('ARCHIVING_SUSPENDED', () => 'SUSPENDED' as const)
        .otherwise((state) => state)

      const color = p.isDraftToCorrect ? 'warning' : chipColors.eservice[remappedState]
      const label = p.isDraftToCorrect
        ? t('status.eservice.DRAFT_TO_CORRECT')
        : t(`status.eservice.${remappedState}`)

      return <MIChip label={label} color={color} {...chipProps} />
    })
    .with({ for: 'descriptor' }, (p) => {
      const isActiveDescriptorBeingArchived =
        p.isActiveDescriptor && isDescriptorPendingArchiving(p.state)

      const remappedState: EServiceDescriptorState = match({
        state: p.state,
        isActiveDescriptorBeingArchived,
      })
        .with({ isActiveDescriptorBeingArchived: false }, ({ state }) => state)
        .with({ state: 'ARCHIVING' }, () => 'PUBLISHED' as const)
        .otherwise(() => 'SUSPENDED' as const)

      return (
        <MIChip
          label={t(`status.descriptor.${remappedState}`)}
          color={chipColors.descriptor[remappedState]}
          {...chipProps}
        />
      )
    })
    .with({ for: 'delegation' }, (p) => (
      <MIChip
        label={t(`status.delegation.${p.state}`)}
        color={chipColors.delegation[p.state]}
        {...chipProps}
      />
    ))
    .with({ for: 'eserviceTemplate' }, (p) => (
      <MIChip
        label={t(`status.eserviceTemplate.${p.state}`)}
        color={chipColors.eserviceTemplate[p.state]}
        {...chipProps}
      />
    ))
    .with({ for: 'purposeTemplate' }, (p) => (
      <MIChip
        label={t(`status.purposeTemplate.${p.state}`)}
        color={chipColors.purposeTemplate[p.state]}
        {...chipProps}
      />
    ))
    .with({ for: 'riskAnalysis' }, (p) => (
      <MIChip
        label={t(`status.riskAnalysis.${p.state}`)}
        color={chipColors.riskAnalysis[p.state]}
        {...chipProps}
      />
    ))
    .with({ for: 'riskAnalysisList' }, (p) => (
      <MIChip
        label={t(`status.riskAnalysisList.${p.state}`)}
        color={chipColors.riskAnalysisList[p.state]}
        {...chipProps}
      />
    ))
    .exhaustive()
}

const PurposeStatusChip: React.FC<{ purpose: Purpose }> = ({ purpose }) => {
  const { t } = useTranslation('common')

  const currentVersionState = purpose.currentVersion?.state ?? 'DRAFT'

  const waitingForApprovalVersionState =
    purpose.waitingForApprovalVersion?.state ?? 'WAITING_FOR_APPROVAL'

  const rejectedVersionState = purpose.rejectedVersion?.state ?? 'REJECTED'

  return (
    <Stack direction="row" spacing={1}>
      {purpose.currentVersion && (
        <MIChip
          label={t(`status.purpose.${currentVersionState}`)}
          color={chipColors['purpose'][currentVersionState]}
        />
      )}
      {purpose.waitingForApprovalVersion && !purpose.currentVersion && (
        <MIChip
          label={t(`status.purpose.${waitingForApprovalVersionState}`)}
          color={chipColors['purpose'][waitingForApprovalVersionState]}
        />
      )}
      {purpose.rejectedVersion && !purpose.currentVersion && (
        <MIChip
          label={t(`status.purpose.${rejectedVersionState}`)}
          color={chipColors['purpose'][rejectedVersionState]}
        />
      )}
    </Stack>
  )
}

export const StatusChipSkeleton: React.FC = () => {
  return <Skeleton sx={{ borderRadius: 999 }} variant="rectangular" height={23} width={54} />
}
