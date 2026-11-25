import { Alert, Stack } from '@mui/material'
import { InformationContainer } from '@pagopa/interop-fe-commons'
import React from 'react'
import { Link } from '@/router'
import { SectionContainer } from '@/components/layout/containers'
import { useTranslation } from 'react-i18next'
import { PurposeQueries } from '@/api/purpose'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useGetPurposeInfoAlert } from '@/hooks/useGetPurposeInfoAlert'
import { AuthHooks } from '@/api/auth'
import { formatDateStringNumeric } from '@/utils/format.utils'
import type { Purpose } from '@/api/api.generatedTypes'
import { formatTenantHierarchy } from '@/utils/tenant.utils'

type ConsumerPurposeSummaryGeneralInformationAccordionProps =
  | { purposeId: string }
  | { purpose: Purpose }

export const ConsumerPurposeSummaryGeneralInformationAccordion: React.FC<
  ConsumerPurposeSummaryGeneralInformationAccordionProps
> = (props) => {
  if ('purpose' in props) return <GeneralInformationSummary purpose={props.purpose} />
  return <GeneralInformationSummaryQuery purposeId={props.purposeId} />
}

const GeneralInformationSummaryQuery: React.FC<{ purposeId: string }> = ({ purposeId }) => {
  const { data: purpose } = useSuspenseQuery(PurposeQueries.getSingle(purposeId))
  return <GeneralInformationSummary purpose={purpose} />
}

const GeneralInformationSummary: React.FC<{ purpose: Purpose }> = ({ purpose }) => {
  const { jwt, isReviewer } = AuthHooks.useJwt()

  const { data: remainingDailyCalls } = useQuery({
    ...PurposeQueries.getRemainingDailyCalls({ purposeId: purpose.id }),
    enabled: !isReviewer,
  })

  const { t } = useTranslation('purpose', { keyPrefix: 'summary.generalInformationSection' })
  const { t: tCommon } = useTranslation('common')

  const generalInfoAlertProps = useGetPurposeInfoAlert({
    dailyCalls: purpose.currentVersion?.dailyCalls,
    dailyCallsPerConsumer: purpose.dailyCallsPerConsumer,
    dailyCallsTotal: purpose.dailyCallsTotal,
    remainingDailyCallsPerConsumer: remainingDailyCalls?.remainingDailyCallsPerConsumer,
    remainingDailyCallsTotal: remainingDailyCalls?.remainingDailyCallsTotal,
    keyPrefix: 'summary.alerts',
    showFallback: false,
  })

  const loggedReviewer = purpose?.reviewerWorkflow?.reviewers?.find((r) => r.userId === jwt?.uid)
  const assignmentDate = loggedReviewer?.sentToReviewerAt
    ? formatDateStringNumeric(loggedReviewer.sentToReviewerAt)
    : '-'
  const reviewers = purpose.reviewerWorkflow?.reviewers ?? []
  // An assigned reviewer may no longer be resolvable (role revoked on SelfCare, left the
  // organization, or a different tenant in a delegation): fall back to a placeholder
  // instead of rendering a blank value.
  const reviewerNames = reviewers
    .map((reviewer) => `${reviewer.name} ${reviewer.familyName}`.trim())
    .map((name) => name || tCommon('reviewerUnknown'))

  return (
    <Stack spacing={2}>
      <InformationContainer content={purpose.title} direction="row" label={t('name.label')} />
      <InformationContainer
        content={purpose.description}
        direction="row"
        label={t('description.label')}
      />
      <InformationContainer
        content={
          <Link
            to="SUBSCRIBE_CATALOG_VIEW"
            params={{
              eserviceId: purpose.eservice.id,
              descriptorId: purpose.eservice.descriptor.id,
            }}
            target="_blank"
          >
            {t('eservice.value', {
              name: purpose.eservice.name,
            })}
          </Link>
        }
        direction="row"
        label={t('eservice.label')}
      />
      <InformationContainer
        content={formatTenantHierarchy(
          purpose.eservice.producer.name,
          purpose.eservice.producer.parentTenants
        )}
        direction="row"
        label={t('producer.label')}
      />
      <SectionContainer innerSection sx={{ pt: 4 }} title={t('loadEstimationSection.title')}>
        <Stack spacing={2}>
          <InformationContainer
            content={t('loadEstimationSection.dailyCalls.value', {
              value: purpose.currentVersion?.dailyCalls,
            })}
            direction="row"
            label={t('loadEstimationSection.dailyCalls.label')}
          />
          <InformationContainer
            content={t('loadEstimationSection.dailyCallsPerConsumer.value', {
              value: purpose.dailyCallsPerConsumer,
            })}
            direction="row"
            label={t('loadEstimationSection.dailyCallsPerConsumer.label')}
          />
          <InformationContainer
            content={t('loadEstimationSection.dailyCallsTotal.value', {
              value: purpose.dailyCallsTotal,
            })}
            direction="row"
            label={t('loadEstimationSection.dailyCallsTotal.label')}
          />
          {generalInfoAlertProps && <Alert sx={{ mt: 3 }} {...generalInfoAlertProps} />}
        </Stack>
      </SectionContainer>
      {isReviewer && (
        <SectionContainer innerSection sx={{ pt: 4 }} title={t('assignmentSection.label')}>
          <Stack spacing={2}>
            <InformationContainer
              label={t('assignmentSection.assignmentDate.label')}
              content={assignmentDate}
            />
            <InformationContainer
              label={t('assignmentSection.reviewers.label')}
              content={reviewerNames.join(', ') || '-'}
            />
          </Stack>
        </SectionContainer>
      )}
    </Stack>
  )
}
