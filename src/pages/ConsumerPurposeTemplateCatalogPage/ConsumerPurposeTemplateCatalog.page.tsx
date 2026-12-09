import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import { FiltersSection } from '@/components/shared/Filters/FiltersSection'
import { useFilters } from '@/hooks/useFilters'
import { usePagination } from '@/hooks/usePagination'
import { MIPagination } from '@pagopa/mui-italia'
import type { FilterFields } from '@/types/filters.types'
import type {
  CompactCatalogEService,
  GetCatalogPurposeTemplatesParams,
} from '@/api/api.generatedTypes'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PurposeTemplateQueries } from '@/api/purposeTemplate/purposeTemplate.queries'
import {
  PurposeTemplateCatalogGrid,
  PurposeTemplateCatalogGridSkeleton,
} from './components/PurposeTemplateCatalogGrid'
import { EServiceQueries } from '@/api/eservice'
import { NewPageContainer } from '@/components/layout/containers/NewPageContainer'
import { Stack } from '@mui/material'

type PurposeTemplateFilters = Omit<GetCatalogPurposeTemplatesParams, 'limit' | 'offset'>

const ConsumerPurposeTemplateCatalogPage: React.FC = () => {
  const { t } = useTranslation('pages', { keyPrefix: 'consumerPurposeTemplatesCatalog' })
  const { t: tPurposeTemplate } = useTranslation('purposeTemplate', { keyPrefix: 'list.filters' })

  const [purposeTemplateCreatorsAutocompleteInput, setPurposeTemplateCreatorsAutocompleteInput] =
    useAutocompleteTextInput()

  const [eservicesAutocompleteInput, setEServicesAutocompleteInput] = useAutocompleteTextInput()

  const { data: templateCreatorsOptions = [] } = useQuery({
    ...PurposeTemplateQueries.getPublishedPurposeTemplateCreators({
      q: purposeTemplateCreatorsAutocompleteInput,
      offset: 0,
      limit: 50,
    }),
    placeholderData: keepPreviousData,
    select: (response) =>
      response.data.results.map((creator) => ({
        label: creator.name,
        value: creator.id,
      })),
  })

  const { data: eservicesOptions = [] } = useQuery({
    ...EServiceQueries.getCompactCatalogList({
      q: eservicesAutocompleteInput,
      states: ['PUBLISHED'],
      limit: 50,
      offset: 0,
    }),
    placeholderData: keepPreviousData,
    select: ({ results }) =>
      results.map((eservice: CompactCatalogEService) => ({
        label: eservice.name,
        value: eservice.id,
      })),
  })

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination({
    limit: 6,
    limitOptions: [6, 9, 12, 15, 18, 21],
  })
  const fields: FilterFields<keyof PurposeTemplateFilters> = [
    {
      name: 'q',
      label: tPurposeTemplate('nameField.label'),
      type: 'freetext',
    },
    {
      name: 'creatorIds',
      label: tPurposeTemplate('creatorField.label'),
      type: 'autocomplete-multiple',
      options: templateCreatorsOptions,
      onTextInputChange: setPurposeTemplateCreatorsAutocompleteInput,
    },
    {
      name: 'eserviceIds',
      label: tPurposeTemplate('eserviceField.label'),
      type: 'autocomplete-multiple',
      options: eservicesOptions,
      onTextInputChange: setEServicesAutocompleteInput,
    },
    {
      name: 'targetTenantKind',
      label: tPurposeTemplate('targetTenantKindField.label'),
      type: 'autocomplete-single',
      options: [
        { label: tPurposeTemplate('targetTenantKindField.values.labelPA'), value: 'PA' },
        { label: tPurposeTemplate('targetTenantKindField.values.labelNotPA'), value: 'PRIVATE' },
      ],
    },
  ]
  const { filters, ...filtersHandlers } = useFilters<PurposeTemplateFilters>(fields)

  const queryParams: GetCatalogPurposeTemplatesParams = {
    ...paginationParams,
    q: filters.q || undefined,
    creatorIds: filters.creatorIds?.length ? filters.creatorIds : undefined,
    eserviceIds: filters.eserviceIds?.length ? filters.eserviceIds : undefined,
    targetTenantKind: filters.targetTenantKind || undefined,
  }

  const { data } = useQuery({
    ...PurposeTemplateQueries.getCatalogPurposeTemplates(queryParams),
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
      <Stack gap={3}>
        <PurposeTemplateCatalogWrapper params={queryParams} />
        {data && data.pagination.totalCount !== 0 && (
          <MIPagination
            page={paginationProps.page}
            itemsPerPageOptions={paginationProps.itemsPerPageOptions}
            count={getTotalPageCount(data.pagination.totalCount)}
            onChange={(_, page) => paginationProps.onPageChange(page)}
          />
        )}
      </Stack>
    </NewPageContainer>
  )
}

const PurposeTemplateCatalogWrapper: React.FC<{ params: GetCatalogPurposeTemplatesParams }> = ({
  params,
}) => {
  const { data, isFetching } = useQuery(PurposeTemplateQueries.getCatalogPurposeTemplates(params))

  if (!data && isFetching) return <PurposeTemplateCatalogGridSkeleton />
  return <PurposeTemplateCatalogGrid purposeTemplates={data?.results} />
}

export default ConsumerPurposeTemplateCatalogPage
