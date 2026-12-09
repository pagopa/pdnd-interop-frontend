import React from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { AttributesContainer } from './AttributesContainer'
import { EmptyAttributesAlert } from './EmptyAttributesAlert'
import { Link, Stack } from '@mui/material'
import { AttributeContainer, AttributeContainerSkeleton } from '@/components/layout/containers'
import { attributesHelpLink } from '@/config/constants'
import { isAttributeRevoked } from '@/utils/attribute.utils'
import { TenantHooks } from '@/api/tenant'
import { match } from 'ts-pattern'

export const CertifiedAttributes = () => {
  const { t: tAttribute } = useTranslation('attribute', { keyPrefix: 'certified' })

  return (
    <AttributesContainer
      title={tAttribute('label')}
      description={
        <Trans
          components={{ 1: <Link underline="hover" href={attributesHelpLink} target="_blank" /> }}
        >
          {tAttribute('description')}
        </Trans>
      }
    >
      <React.Suspense fallback={<CertifiedAttributesListSkeleton />}>
        <CertifiedAttributesList />
      </React.Suspense>
    </AttributesContainer>
  )
}

const CertifiedAttributesList: React.FC = () => {
  const { t } = useTranslation('attribute', { keyPrefix: 'group.manage' })

  const { data: activeTenant } = TenantHooks.useGetActiveUserParty()
  const certifiedAttributes = activeTenant.attributes.certified
  if (certifiedAttributes.length === 0) {
    return <EmptyAttributesAlert type="certified" />
  }

  return (
    <Stack sx={{ listStyleType: 'none', pl: 0 }} component="ul" spacing={1}>
      {certifiedAttributes.map((attribute) => {
        const isRevoked = isAttributeRevoked('certified', attribute)

        const chip = match({
          isRevoked,
          isPropagationEnabled: attribute.subunitPropagationEnabled,
          isTenantRoot: !activeTenant.subUnitType,
        })
          .returnType<{ label: string; tooltip?: string } | undefined>()
          .with({ isRevoked: true }, () => ({
            label: t('revokedByCertifier'),
          }))
          .with({ isRevoked: false, isPropagationEnabled: false }, () => undefined)
          .with({ isRevoked: false, isPropagationEnabled: undefined }, () => undefined)
          .with({ isRevoked: false, isPropagationEnabled: true, isTenantRoot: true }, () => ({
            label: t('propagated'),
            tooltip: t('propagationEnabledRootTooltip'),
          }))
          .with({ isRevoked: false, isPropagationEnabled: true, isTenantRoot: false }, () => ({
            label: t('propagated'),
            tooltip: t('propagationEnabledSubUnitTooltip'),
          }))
          .exhaustive()

        return (
          <li key={attribute.id}>
            <AttributeContainer
              checked={!isRevoked}
              attribute={attribute}
              chipLabel={chip?.label}
              chipTooltip={chip?.tooltip}
            />
          </li>
        )
      })}
    </Stack>
  )
}

const CertifiedAttributesListSkeleton: React.FC = () => {
  return (
    <Stack spacing={1}>
      <AttributeContainerSkeleton checked />
      <AttributeContainerSkeleton checked />
      <AttributeContainerSkeleton checked />
    </Stack>
  )
}
