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
        const revokedChipLabel = isRevoked ? t('revokedByCertifier') : undefined

        const propagationInfo = match({
          isPropagationEnabled: attribute.subunitPropagationEnabled,
          isTenantRoot: !activeTenant.subUnitType,
        })
          .returnType<{ isChip: boolean; tooltip: string } | undefined>()
          .with({ isPropagationEnabled: false }, () => undefined)
          .with({ isPropagationEnabled: undefined }, () => undefined)
          .with({ isPropagationEnabled: true, isTenantRoot: true }, () => ({
            isChip: false,
            tooltip: t('propagationEnabledRootTooltip'),
          }))
          .with({ isPropagationEnabled: true, isTenantRoot: false }, () => ({
            isChip: true,
            tooltip: t('propagationEnabledSubUnitTooltip'),
          }))
          .exhaustive()

        return (
          <li key={attribute.id}>
            <AttributeContainer
              checked={!isRevoked}
              attribute={attribute}
              chipLabel={revokedChipLabel}
              propagationInfo={propagationInfo}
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
