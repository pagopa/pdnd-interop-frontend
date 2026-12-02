import { EServiceQueries } from '@/api/eservice'
import { PurposeQueries } from '@/api/purpose'
import { PageContainer } from '@/components/layout/containers'
import { useNavigate } from '@/router'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import { useFilters } from '@/hooks/useFilters'
import { FiltersSection } from '@/components/shared/Filters/FiltersSection'
import { usePagination } from '@/hooks/usePagination'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ConsumerPurposesTable } from './components'
import type { GetConsumerPurposesParams } from '@/api/api.generatedTypes'
import { AuthHooks } from '@/api/auth'
import type { ActionItemButton } from '@/types/common.types'
import PlusOneIcon from '@mui/icons-material/PlusOne'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { DelegationQueries } from '@/api/delegation'

const ConsumerPurposesListPage: React.FC = () => {
  const { t } = useTranslation('pages', { keyPrefix: 'consumerPurposesList' })
  const { t: tPurpose } = useTranslation('purpose', { keyPrefix: 'list' })
  const { t: tCommon } = useTranslation('common')
  const { jwt, isAdmin } = AuthHooks.useJwt()
  const navigate = useNavigate()

  const [eserviceAutocompleteText, setEServiceAutocompleteInputChange] =
    useAutocompleteTextInput('')
  const [producersAutocompleteText, setProducersAutocompleteInputChange] =
    useAutocompleteTextInput('')

  const { data: producersOptions = [] } = useQuery({
    ...EServiceQueries.getProducers({ offset: 0, limit: 50, q: producersAutocompleteText }),
    placeholderData: keepPreviousData,
    select: ({ results }) =>
      results.map((o) => ({
        label: o.name,
        value: o.id,
      })),
  })

  const { data: eservicesOptions = [] } = useQuery({
    ...EServiceQueries.getCompactCatalogList({ offset: 0, limit: 50, q: eserviceAutocompleteText }),
    placeholderData: keepPreviousData,
    select: ({ results }) =>
      results.map((o) => ({
        label: o.name,
        value: o.id,
      })),
  })

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination()
  const { filters, ...filtersHandlers } = useFilters<
    Omit<GetConsumerPurposesParams, 'limit' | 'offset'>
  >([
    { name: 'q', label: tPurpose('filters.nameField.label'), type: 'freetext' },
    {
      name: 'eservicesIds',
      label: tPurpose('filters.eserviceField.label'),
      type: 'autocomplete-multiple',
      options: eservicesOptions,
      onTextInputChange: setEServiceAutocompleteInputChange,
    },
    {
      name: 'producersIds',
      label: tPurpose('filters.providerField.label'),
      type: 'autocomplete-multiple',
      options: producersOptions,
      onTextInputChange: setProducersAutocompleteInputChange,
    },
    {
      name: 'states',
      label: tPurpose('filters.statusField.label'),
      type: 'autocomplete-multiple',
      options: [
        { label: tPurpose('filters.statusField.optionLabels.ACTIVE'), value: 'ACTIVE' },
        {
          label: tPurpose('filters.statusField.optionLabels.WAITING_FOR_APPROVAL'),
          value: 'WAITING_FOR_APPROVAL',
        },
        { label: tPurpose('filters.statusField.optionLabels.SUSPENDED'), value: 'SUSPENDED' },
        { label: tPurpose('filters.statusField.optionLabels.ARCHIVED'), value: 'ARCHIVED' },
        { label: tPurpose('filters.statusField.optionLabels.REJECTED'), value: 'REJECTED' },
      ],
    },
  ])

  const filtersParams: Omit<GetConsumerPurposesParams, 'limit' | 'offset'> = {
    q: filters.q || undefined,
    eservicesIds: filters.eservicesIds?.length ? filters.eservicesIds : undefined,
    producersIds: filters.producersIds?.length ? filters.producersIds : undefined,
    states: filters.states?.length ? filters.states : undefined,
  }

  const params = {
    ...filtersParams,
    ...paginationParams,
    consumersIds: [jwt?.organizationId] as Array<string>,
  }

  const { data: hasActiveEServices } = useQuery({
    ...EServiceQueries.getCompactCatalogList({
      agreementStates: ['ACTIVE'],
      states: ['PUBLISHED'],
      limit: 1,
      offset: 0,
    }),
    select: (activeEServices) => activeEServices.results.length > 0,
  })

  const { data: hasDelegatedEServices = [] } = useQuery({
    ...DelegationQueries.getConsumerDelegatorsWithAgreements({ limit: 1, offset: 0 }),
    select: (delegatorsWithAgreements) => delegatorsWithAgreements.results.length > 0,
  })

  const topSideActions: Array<ActionItemButton> = [
    {
      action: () => navigate('SUBSCRIBE_PURPOSE_CREATE'),
      label: tCommon('createNewBtn'),
      icon: PlusOneIcon,
      variant: 'contained',
      disabled: !hasActiveEServices && !hasDelegatedEServices,
      tooltip:
        !hasActiveEServices && !hasDelegatedEServices
          ? tPurpose('cantCreatePurposeTooltip')
          : undefined,
    },
  ]

  const { data, isFetching } = useQuery({
    ...PurposeQueries.getConsumersList(params),
    enabled: Boolean(jwt?.organizationId),
  })

  const isLoading = !data && isFetching
  const totalCount = data?.pagination.totalCount ?? 0

  return (
    <PageContainer
      title={t('title')}
      description={t('description')}
      topSideActions={isAdmin ? topSideActions : undefined}
    >
      <FiltersSection
        filters={filters}
        results={totalCount}
        {...filtersHandlers}
        submitButtonVariant="outlined"
      />
      <ConsumerPurposesTable
        purposes={data?.results ?? []}
        isLoading={isLoading}
        totalCount={totalCount}
        pagination={{
          page: paginationProps.page,
          itemsPerPageOptions: paginationProps.itemsPerPageOptions,
          count: getTotalPageCount(totalCount),
          onChange: (_, page) => paginationProps.onPageChange(page),
        }}
      />
    </PageContainer>
  )
}

export default ConsumerPurposesListPage
