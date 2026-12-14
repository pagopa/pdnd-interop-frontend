import type {
  CatalogEServiceTemplate,
  CompactCatalogEService,
  DelegationKind,
  ProducerEService,
} from '@/api/api.generatedTypes'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import { EServiceQueries } from '@/api/eservice'
import { useQuery } from '@tanstack/react-query'
import { match } from 'ts-pattern'
import { RHFNewAutocompleteSingle } from '@/components/shared/react-hook-form-inputs'

type DelegationCreateEServiceAutocompleteProps = {
  delegationKind: DelegationKind
}

export const DelegationCreateEServiceAutocomplete: React.FC<
  DelegationCreateEServiceAutocompleteProps
> = ({ delegationKind }) => {
  const { t } = useTranslation('party')

  const [eserviceAutocompleteTextInput, setEserviceAutocompleteTextInput] =
    useAutocompleteTextInput()

  const formatAutocompleteOptionLabel = React.useCallback(
    (eservice: CompactCatalogEService | ProducerEService | CatalogEServiceTemplate) => {
      return match(delegationKind)
        .with('DELEGATED_CONSUMER', () => {
          if (!('producer' in eservice)) return eservice.name
          return `${eservice.name} ${t('delegations.create.eserviceField.eserviceNameLabel')} ${
            eservice.producer.name
          }`
        })
        .with('DELEGATED_PRODUCER', () => {
          return eservice.name
        })
        .exhaustive()
    },
    [delegationKind, t]
  )

  const { data: producerEservice = [], isLoading: isLoadingProducerEservices } = useQuery({
    ...EServiceQueries.getProviderList({
      q: eserviceAutocompleteTextInput,
      limit: 50,
      offset: 0,
      delegated: false,
      personalData: 'DEFINED',
      // cant delegate an e-service that is in ARCHIVED state, so we don't need to show it in the autocomplete
      states: [
        'PUBLISHED',
        'DEPRECATED',
        'DRAFT',
        'SUSPENDED',
        'WAITING_FOR_APPROVAL',
        'ARCHIVING',
        'ARCHIVING_SUSPENDED',
      ],
    }),
    enabled: delegationKind === 'DELEGATED_PRODUCER',
    select: (d) => d.results ?? [],
  })

  const { data: catalogEservices = [], isLoading: isLoadingCatalogEservices } = useQuery({
    ...EServiceQueries.getCompactCatalogList({
      q: eserviceAutocompleteTextInput,
      // e-service might also be on 'DEPRECATED' state
      states: ['PUBLISHED'],
      limit: 50,
      offset: 0,
      isConsumerDelegable: true,
    }),
    enabled: delegationKind === 'DELEGATED_CONSUMER',
    select: (d) => d.results ?? [],
  })

  const eservices = delegationKind === 'DELEGATED_CONSUMER' ? catalogEservices : producerEservice

  const autocompleteOptions = eservices.map((eservice) => ({
    label: formatAutocompleteOptionLabel(eservice),
    value: eservice.id,
  }))

  const delegationKindTKey = delegationKind === 'DELEGATED_CONSUMER' ? 'consumer' : 'producer'

  return (
    <RHFNewAutocompleteSingle
      sx={{ my: 0 }}
      loading={isLoadingCatalogEservices || isLoadingProducerEservices}
      name="eserviceId"
      label={t('delegations.create.eserviceField.label')}
      infoLabel={t(`delegations.create.eserviceField.infoLabelAutocomplete.${delegationKindTKey}`)}
      options={autocompleteOptions}
      onInputChange={(value, reason) =>
        setEserviceAutocompleteTextInput(reason === 'selectOption' ? '' : value)
      }
      rules={{ required: true }}
    />
  )
}
