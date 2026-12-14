import type { DelegationKind } from '@/api/api.generatedTypes'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import { TenantQueries } from '@/api/tenant'
import { useQuery } from '@tanstack/react-query'
import { RHFTenantAutoCompleteField } from '@/components/shared/react-hook-form-inputs'
import { AuthHooks } from '@/api/auth'

type DelegationCreateTenantAutocompleteProps = {
  delegationKind: DelegationKind
}

export const DelegationCreateTenantAutocomplete: React.FC<
  DelegationCreateTenantAutocompleteProps
> = ({ delegationKind }) => {
  const { t } = useTranslation('party')
  const { jwt } = AuthHooks.useJwt()

  const currentUserOrganizationId = jwt?.organizationId

  const [tenantAutocompleteTextInput, setTenantAutocompleteTextInput] = useAutocompleteTextInput()

  const { data: delegates = [], isLoading: isLoadingDelegates } = useQuery({
    ...TenantQueries.getTenants({
      name: tenantAutocompleteTextInput,
      limit: 50,
      features: [delegationKind],
    }),
    select: (d) => (d.results ?? []).filter((d) => d.id !== currentUserOrganizationId),
  })

  return (
    <RHFTenantAutoCompleteField
      sx={{ my: 0 }}
      loading={isLoadingDelegates}
      name="delegateId"
      label={
        delegationKind === 'DELEGATED_CONSUMER'
          ? t(`delegations.create.delegateField.consumer.label`)
          : t(`delegations.create.delegateField.provider.label`)
      }
      infoLabel={
        delegationKind === 'DELEGATED_CONSUMER'
          ? t('delegations.create.delegateField.consumer.infoLabel')
          : t('delegations.create.delegateField.provider.infoLabel')
      }
      options={delegates}
      multiple={false}
      onInputChange={(value, reason) => {
        setTenantAutocompleteTextInput(reason === 'selectOption' ? '' : value)
      }}
      rules={{ required: true }}
    />
  )
}
