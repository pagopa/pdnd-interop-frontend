import React from 'react'
import type { CatalogEServiceDescriptor } from '@/api/api.generatedTypes'
import { Stack } from '@mui/material'
import { MIAlert as Alert, type MIAlertProps as AlertProps } from '@pagopa/mui-italia'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { AuthHooks } from '@/api/auth'
import { useQuery } from '@tanstack/react-query'
import { DelegationQueries } from '@/api/delegation'
import { useParams } from '@/router'
import { AttributeQueries } from '@/api/attribute'
import { hasAllDescriptorAttributes } from '@/utils/attribute.utils'
import { AgreementQueries } from '@/api/agreement'
import { formatDateStringNumeric } from '@/utils/format.utils'
import { match, P } from 'ts-pattern'

type AlertItem = Omit<AlertProps, 'children'> & { id: string }

type ConsumerEServiceDetailsAlertsProps = {
  descriptor: CatalogEServiceDescriptor | undefined
  updateTab?: (tab: string) => void
}

export const ConsumerEServiceDetailsAlerts: React.FC<ConsumerEServiceDetailsAlertsProps> = ({
  descriptor,
  updateTab,
}) => {
  const { t } = useTranslation('eservice', { keyPrefix: 'consumer.detail.alerts' })
  const { isReviewer, jwt } = AuthHooks.useJwt()
  const { eserviceId } = useParams<'SUBSCRIBE_CATALOG_VIEW'>()

  const tenantId = jwt?.organizationId

  /*
   * DELEGATORS DATA: Delegators that have delegated to the current user organization for the current eService
   * */

  const { data: delegators } = useQuery({
    ...DelegationQueries.getConsumerDelegators({
      limit: 50,
      offset: 0,
      eserviceIds: [eserviceId],
    }),
    enabled: Boolean(tenantId) && !isReviewer,
    select: ({ results }) => results ?? [],
  })

  /*
   * TENANT ATTRIBUTES DATA: Attributes that the current user organization owns
   * */

  const { data: certified } = useQuery({
    ...AttributeQueries.getPartyCertifiedList(tenantId),
  })

  /*
   * ESERVICE AGREEMENTS (OWN/ DELEGATED) DATA
   * */

  // The main problem is that the agreements are limited to 50 in this case
  const { data: agreements } = useQuery({
    ...AgreementQueries.getConsumerAgreementsList({
      limit: 50,
      offset: 0,
      states: [],
      eservicesIds: [eserviceId],
    }),
    enabled: Boolean(jwt?.organizationId) && !isReviewer,
    select: ({ results }) => results ?? [],
  })

  if (!descriptor) return null

  const isAsyncExchange = descriptor.eservice.asyncExchange === true
  const isMissingProducerKeychain =
    isAsyncExchange && descriptor.eservice.hasProducerKeychain === false
  const isMissingProducerKeychainKeys =
    isAsyncExchange &&
    descriptor.eservice.hasProducerKeychain === true &&
    descriptor.eservice.hasProducerKeychainKeys === false

  const isMine = descriptor.eservice.producer.id === tenantId

  let hasAllCertifiedAttributes = true

  if (
    !isMine &&
    descriptor &&
    descriptor.state === 'PUBLISHED' &&
    certified &&
    delegators?.length === 0
  ) {
    hasAllCertifiedAttributes = hasAllDescriptorAttributes(
      'certified',
      certified.attributes,
      descriptor?.attributes.certified
    )
  }

  const alerts: AlertItem[] = []

  if (descriptor.state === 'PUBLISHED' && !hasAllCertifiedAttributes) {
    alerts.push({
      id: 'missing-certified-attribute',
      severity: 'error',
      content: t('missingCertifiedAttribute.content'),
      action: {
        label: t('missingCertifiedAttribute.action'),
        onClick: () => updateTab?.('entryRequirements'),
      },
    })
  }

  const currentDescriptorAgreements =
    agreements?.filter(
      (agreement) =>
        agreement.descriptor.id === descriptor.id &&
        ['ACTIVE', 'SUSPENDED'].includes(agreement.state)
    ) ?? []

  alerts.push(...getLifecycleAlerts(descriptor, currentDescriptorAgreements?.length > 0, t))

  if (isMissingProducerKeychain) {
    alerts.push({
      id: 'missing-producer-keychain',
      severity: 'warning',
      content: t('missingProducerKeychain'),
    })
  }

  if (isMissingProducerKeychainKeys) {
    alerts.push({
      id: 'missing-producer-keychain-keys',
      severity: 'warning',
      content: t('missingProducerKeychainKeys'),
    })
  }

  if (alerts.length === 0) return null

  return (
    <Stack spacing={2} sx={{ mb: 3 }}>
      {alerts.map((alert) => (
        <Alert key={alert.id} severity={alert.severity} action={alert.action}>
          {alert.content}
        </Alert>
      ))}
    </Stack>
  )
}

function getLifecycleAlerts(
  descriptor: CatalogEServiceDescriptor,
  hasActiveOrSuspendedAgreement: boolean,
  t: TFunction<'eservice', 'consumer.detail.alerts'>
): AlertItem[] {
  const scheduledDate = descriptor.archivingSchedule?.archivableOn
  const formattedDate = scheduledDate ? formatDateStringNumeric(scheduledDate) : undefined
  const scope = descriptor.archivingSchedule?.scope

  return match({
    state: descriptor.state,
    formattedDate,
    scope,
    hasAgreements: hasActiveOrSuspendedAgreement,
  })
    .with(
      { state: 'DEPRECATED', formattedDate: P.string, scope: 'DESCRIPTOR', hasAgreements: true },
      ({ formattedDate }) =>
        [
          {
            id: 'deprecated-archiving-descriptor-agreements',
            severity: 'warning',
            content: t('deprecatedArchivingDescriptorWithAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'DEPRECATED', formattedDate: P.string, scope: 'DESCRIPTOR', hasAgreements: false },
      ({ formattedDate }) =>
        [
          {
            id: 'deprecated-archiving-descriptor-no-agreements',
            severity: 'error',
            content: t('deprecatedArchivingDescriptorWithoutAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'DEPRECATED', formattedDate: P.string, scope: 'ESERVICE', hasAgreements: true },
      ({ formattedDate }) =>
        [
          {
            id: 'deprecated-archiving-eservice-agreements',
            severity: 'error',
            content: t('deprecatedArchivingEServiceWithAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'DEPRECATED', formattedDate: P.string, scope: 'ESERVICE', hasAgreements: false },
      ({ formattedDate }) =>
        [
          {
            id: 'deprecated-archiving-eservice-no-agreements',
            severity: 'error',
            content: t('deprecatedArchivingEServiceWithoutAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'DEPRECATED' },
      () =>
        [
          {
            id: 'deprecated',
            severity: 'warning',
            content: t('deprecated'),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'SUSPENDED', hasAgreements: true },
      () =>
        [
          {
            id: 'suspended-agreements',
            severity: 'error',
            content: t('suspendedWithAgreements'),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'SUSPENDED', hasAgreements: false },
      () =>
        [
          {
            id: 'suspended',
            severity: 'error',
            content: t('suspended'),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'ARCHIVING', formattedDate: P.string, scope: 'DESCRIPTOR', hasAgreements: true },
      ({ formattedDate }) =>
        [
          {
            id: 'archiving-descriptor-agreements',
            severity: 'warning',
            content: t('deprecatedArchivingDescriptorWithAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'ARCHIVING', formattedDate: P.string, scope: 'DESCRIPTOR', hasAgreements: false },
      ({ formattedDate }) =>
        [
          {
            id: 'archiving-descriptor-no-agreements',
            severity: 'error',
            content: t('deprecatedArchivingDescriptorWithoutAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'ARCHIVING', formattedDate: P.string, scope: 'ESERVICE', hasAgreements: true },
      ({ formattedDate }) =>
        [
          {
            id: 'archiving-eservice-agreements',
            severity: 'error',
            content: t('archivingEServiceWithAgreements', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .with(
      { state: 'ARCHIVING', formattedDate: P.string, scope: 'ESERVICE', hasAgreements: false },
      ({ formattedDate }) =>
        [
          {
            id: 'archiving-eservice-no-agreements',
            severity: 'error',
            content: t('archivingEService', { date: formattedDate }),
          },
        ] as AlertItem[]
    )
    .otherwise(() => [])
}
