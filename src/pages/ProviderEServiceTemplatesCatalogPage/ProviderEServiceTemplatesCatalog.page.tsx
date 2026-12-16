import React from 'react'
import { PageContainer } from '@/components/layout/containers'
import { EServiceTemplateQueries } from '@/api/eserviceTemplate'
import { useTranslation } from 'react-i18next'
import { EServiceTemplateCatalogGrid } from './components'
import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import { EServiceCatalogGridSkeleton } from '../ConsumerEServiceCatalogPage/components'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { GetEServiceTemplatesCatalogParams } from '@/api/api.generatedTypes'
import { useFilters } from '@/hooks/useFilters'
import { usePagination } from '@/hooks/usePagination'
import { FiltersSection } from '@/components/shared/Filters/FiltersSection'
import { MIPagination as Pagination } from '@pagopa/mui-italia'
import { Stack } from '@mui/material'

const ProviderEServiceTemplatesCatalogPage: React.FC = () => {
  const { t } = useTranslation('pages', { keyPrefix: 'providerEServiceTemplatesCatalog' })
  const { t: tEServiceTemplate } = useTranslation('eserviceTemplate', { keyPrefix: 'list.filters' })

  const [
    eserviceTemplateProducersAutocompleteInput,
    setEServiceTemplateProducersAutocompleteInput,
  ] = useAutocompleteTextInput()

  const { data: templateProducersOptions = [] } = useQuery({
    ...EServiceTemplateQueries.getProducersEServiceTemplateList({
      offset: 0,
      limit: 50,
      q: eserviceTemplateProducersAutocompleteInput
        ? eserviceTemplateProducersAutocompleteInput
        : undefined,
    }),
    placeholderData: keepPreviousData,
    select: (data) => data.results,
  })

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination({
    limit: 9,
    limitOptions: [9, 12, 15, 18, 21],
  })

  const { filters, ...handlers } = useFilters<
    Omit<GetEServiceTemplatesCatalogParams, 'limit' | 'offset'>
  >([
    {
      name: 'q',
      label: tEServiceTemplate('nameField.label'),
      type: 'freetext',
    },
    {
      name: 'creatorsIds',
      label: tEServiceTemplate('eserviceTemplateProviderField.label'),
      type: 'autocomplete-tenant-multiple',
      options: templateProducersOptions,
      onTextInputChange: setEServiceTemplateProducersAutocompleteInput,
    },
  ])
  const queryParams = { ...paginationParams, ...filters }

  const { data } = useQuery({
    ...EServiceTemplateQueries.getProviderEServiceTemplatesCatalogList(queryParams),
    placeholderData: keepPreviousData,
  })

  return (
    <PageContainer title={t('title')} description={t('description')}>
      <FiltersSection filters={filters} {...handlers} results={data?.pagination.totalCount} />
      <Stack gap={3}>
        <ProviderEServiceTemplatesCatalogWrapper params={queryParams} />
        {data && data.pagination.totalCount !== 0 && (
          <Pagination
            page={paginationProps.page}
            itemsPerPageOptions={paginationProps.itemsPerPageOptions}
            count={getTotalPageCount(data?.pagination.totalCount)}
            onChange={(_, page) => paginationProps.onPageChange(page)}
          />
        )}
      </Stack>
    </PageContainer>
  )
}

const ProviderEServiceTemplatesCatalogWrapper: React.FC<{
  params: { limit: number; offset: number }
}> = ({ params }) => {
  const { data, isFetching } = useQuery(
    EServiceTemplateQueries.getProviderEServiceTemplatesCatalogList(params)
  )

  if (!data && isFetching) return <EServiceCatalogGridSkeleton />

  return <EServiceTemplateCatalogGrid eservicesTemplateList={data?.results ?? []} />
}

export default ProviderEServiceTemplatesCatalogPage
