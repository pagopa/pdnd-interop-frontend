import { AgreementQueries } from '@/api/agreement'
import type { GetProducerAgreementsParams } from '@/api/api.generatedTypes'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ProviderAgreementsTable } from './components'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { usePagination } from '@/hooks/usePagination'
import { NewPageContainer } from '@/components/layout/containers/NewPageContainer'
import { FiltersSection } from '@/components/shared/Filters/FiltersSection'
import { useFilters } from '@/hooks/useFilters'
import type { FilterFields } from '@/types/filters.types'

type AgreementFilters = Omit<GetProducerAgreementsParams, 'limit' | 'offset'>

const ProviderAgreementsListPage: React.FC = () => {
  const { t } = useTranslation('pages', { keyPrefix: 'providerAgreementsList' })
  const { t: tAgreement } = useTranslation('agreement', { keyPrefix: 'list.filters' })

  const [consumersAutocompleteInput, setConsumersAutocompleteInput] = useAutocompleteTextInput()
  const [eservicesAutocompleteInput, setEServicesAutocompleteInput] = useAutocompleteTextInput()

  const { data: consumersOptions = [] } = useQuery({
    ...AgreementQueries.getConsumers({ offset: 0, limit: 50, q: consumersAutocompleteInput }),
    placeholderData: keepPreviousData,
    select: ({ results }) =>
      results.map((o) => ({
        label: o.name,
        value: o.id,
      })),
  })

  const { data: eservicesOptions = [] } = useQuery({
    ...AgreementQueries.getProducerEServiceList({
      offset: 0,
      limit: 50,
      q: eservicesAutocompleteInput,
    }),
    placeholderData: keepPreviousData,
    select: ({ results }) =>
      results.map((o) => ({
        label: o.name,
        value: o.id,
      })),
  })

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination()
  const fields: FilterFields<keyof AgreementFilters> = [
    {
      name: 'eservicesIds',
      label: tAgreement('eserviceField.label'),
      type: 'autocomplete-multiple',
      options: eservicesOptions,
      onTextInputChange: setEServicesAutocompleteInput,
    },
    {
      name: 'consumersIds',
      label: tAgreement('consumerField.label'),
      type: 'autocomplete-multiple',
      options: consumersOptions,
      onTextInputChange: setConsumersAutocompleteInput,
    },
    {
      name: 'states',
      label: tAgreement('statusField.label'),
      type: 'autocomplete-multiple',
      options: [
        { label: tAgreement('statusField.optionLabels.ARCHIVED'), value: 'ARCHIVED' },
        { label: tAgreement('statusField.optionLabels.ACTIVE'), value: 'ACTIVE' },
        { label: tAgreement('statusField.optionLabels.PENDING'), value: 'PENDING' },
        { label: tAgreement('statusField.optionLabels.REJECTED'), value: 'REJECTED' },
        { label: tAgreement('statusField.optionLabels.SUSPENDED'), value: 'SUSPENDED' },
      ],
    },
  ]
  const { filters, ...filtersHandlers } = useFilters<AgreementFilters>(fields)

  const filtersParams = useMemo(() => {
    const mappedFilters: AgreementFilters = {}
    Object.entries(filters).forEach(([key, value]) => {
      if (key === 'states' && (value === null || (Array.isArray(value) && value.length === 0))) {
        mappedFilters[key] = ['ACTIVE', 'ARCHIVED', 'PENDING', 'SUSPENDED', 'REJECTED']
        return
      }

      if (
        value === null ||
        value === false ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      ) {
        mappedFilters[key as keyof AgreementFilters] = undefined
        return
      }

      mappedFilters[key as keyof AgreementFilters] = value as never
    })

    return mappedFilters
  }, [filters])

  const params: GetProducerAgreementsParams = {
    ...paginationParams,
    ...filtersParams,
  }
  const { data, isLoading } = useQuery({
    ...AgreementQueries.getProducerAgreementsList(params),
    placeholderData: keepPreviousData,
  })

  return (
    <NewPageContainer title={t('title')} description={t('description')}>
      <FiltersSection
        filters={filters}
        {...filtersHandlers}
        results={data?.pagination.totalCount}
        submitButtonVariant="outlined"
      />
      <ProviderAgreementsTable
        agreements={data?.results ?? []}
        isLoading={isLoading}
        pagination={{
          page: paginationProps.page,
          itemsPerPageOptions: paginationProps.itemsPerPageOptions,
          count: getTotalPageCount(data?.pagination.totalCount),
          onChange: (_, page) => paginationProps.onPageChange(page),
        }}
      />
    </NewPageContainer>
  )
}

export default ProviderAgreementsListPage
