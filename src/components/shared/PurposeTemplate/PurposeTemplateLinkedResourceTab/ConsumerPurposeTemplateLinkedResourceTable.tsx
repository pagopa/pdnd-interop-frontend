import { useAutocompleteTextInput } from '@pagopa/interop-fe-commons'
import React from 'react'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Alert, Stack } from '@mui/material'
import { MITable, type MITableColumn } from '@pagopa/mui-italia'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { match } from 'ts-pattern'
import { PurposeTemplateQueries } from '@/api/purposeTemplate/purposeTemplate.queries'
import { EServiceQueries } from '@/api/eservice'
import { Link } from '@/router'
import { NoItemResults } from '@/components/shared/NoItemResults/NoItemResults'
import { FiltersSection } from '@/components/shared/Filters/FiltersSection'
import { useFilters } from '@/hooks/useFilters'
import { NotFoundError } from '@/utils/errors.utils'
import { viewLinkableResource } from '@/utils/purposeTemplate.utils'
import type {
  GetPurposeTemplateLinkableResourcesParams,
  LinkableResource,
  PurposeTemplateWithCompactCreator,
} from '@/api/api.generatedTypes'
import { usePagination } from '@/hooks/usePagination'
import type { FilterFields } from '@/types/filters.types'
import { TruncatedText } from '../../TruncatedText'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'

type ConsumerPurposeTemplateLinkedResourceTableProps = {
  purposeTemplate: PurposeTemplateWithCompactCreator
}

type LinkedResourceFilters = Omit<
  GetPurposeTemplateLinkableResourcesParams,
  'limit' | 'offset' | 'purposeTemplateId'
>

export const ConsumerPurposeTemplateLinkedResourceTable: React.FC<
  ConsumerPurposeTemplateLinkedResourceTableProps
> = ({ purposeTemplate }) => {
  const { t } = useTranslation('purposeTemplate', { keyPrefix: 'read.linkedResourcesTab' })
  const { t: tTable } = useTranslation('shared-components', { keyPrefix: 'table' })
  const { t: tCommon } = useTranslation('common')

  const columns: Array<MITableColumn<LinkableResource>> = [
    {
      id: 'name',
      header: t('linkedResourceName'),
      renderCell: (resource) => viewLinkableResource(resource).name,
    },
    {
      id: 'kind',
      header: t('linkedResourceKind'),
      renderCell: (resource) =>
        viewLinkableResource(resource).kind === 'ESERVICE'
          ? t('kind.eservice')
          : t('kind.eserviceTemplate'),
      maxWidth: '13rem',
    },
    {
      id: 'provider',
      header: t('linkedResourceProviderName'),
      renderCell: (resource) => {
        const publisher = viewLinkableResource(resource).publisher
        const rootTenantName = getRootTenantFromHierarchy(publisher.parentTenants)

        return (
          <Stack spacing={0.5}>
            <TruncatedText variant="body2">
              {formatHierarchyWithoutParentRoot(
                { name: publisher.name, subUnitType: publisher.subUnitType },
                publisher.parentTenants
              )}
            </TruncatedText>
            {rootTenantName && (
              <TruncatedText variant="caption" color="text.secondary">
                {rootTenantName}
              </TruncatedText>
            )}
          </Stack>
        )
      },
      maxWidth: '25rem',
    },
    {
      id: 'details',
      header: '',
      isAction: true,
      renderCell: (resource) => {
        const view = viewLinkableResource(resource)
        const ariaLabel = `${tCommon('actions.inspect')} ${view.name}`

        return match(resource)
          .with({ resourceKind: 'ESERVICE' }, (r) => (
            <Link
              as="button"
              to="SUBSCRIBE_CATALOG_VIEW"
              params={{
                eserviceId: r.eservice.id,
                descriptorId: r.descriptor.id,
              }}
              variant="naked"
              size="small"
              aria-label={ariaLabel}
            >
              <ChevronRightIcon />
            </Link>
          ))
          .with({ resourceKind: 'ESERVICE_TEMPLATE' }, (r) => (
            <Link
              as="button"
              to="SUBSCRIBE_ESERVICE_TEMPLATE_DETAILS"
              params={{
                eServiceTemplateId: r.eserviceTemplate.id,
                eServiceTemplateVersionId: r.eserviceTemplateVersion.id,
              }}
              variant="naked"
              size="small"
              aria-label={ariaLabel}
            >
              <ChevronRightIcon />
            </Link>
          ))
          .exhaustive()
      },
    },
  ]

  const [producersAutocompleteInput, setProducersAutocompleteInput] = useAutocompleteTextInput()

  const { data: producersOptions = [] } = useQuery({
    ...EServiceQueries.getProducers({ offset: 0, limit: 50, q: producersAutocompleteInput }),
    placeholderData: keepPreviousData,
    select: (data) =>
      data.results.map((o) => ({
        label: o.name,
        value: o.id,
      })),
  })

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination()

  const fields: FilterFields<keyof LinkedResourceFilters> = [
    { name: 'q', label: t('filters.resourceField.label'), type: 'freetext' },
    {
      name: 'publisherIds',
      label: t('filters.providerField.label'),
      type: 'autocomplete-multiple',
      options: producersOptions,
      onTextInputChange: setProducersAutocompleteInput,
    },
  ]
  const { filters, ...filtersHandlers } = useFilters<LinkedResourceFilters>(fields)

  const queryParams: Omit<GetPurposeTemplateLinkableResourcesParams, 'purposeTemplateId'> = {
    ...paginationParams,
    q: filters.q ?? undefined,
    publisherIds: filters.publisherIds?.length ? filters.publisherIds : undefined,
  }

  const {
    data: linkableResources,
    error,
    isLoading,
  } = useQuery({
    ...PurposeTemplateQueries.getLinkableResources(purposeTemplate.id, queryParams),
    placeholderData: keepPreviousData,
  })

  if (error instanceof NotFoundError) {
    return <Alert severity="warning">{t('orphanLinkedResources')}</Alert>
  }

  const results = linkableResources?.results ?? []

  if (!isLoading && results.length === 0) {
    return (
      <>
        <FiltersSection
          filters={filters}
          {...filtersHandlers}
          results={linkableResources?.pagination.totalCount}
        />
        <NoItemResults>{tTable('noDataLabel')}</NoItemResults>
      </>
    )
  }

  return (
    <>
      <FiltersSection
        filters={filters}
        {...filtersHandlers}
        results={linkableResources?.pagination.totalCount}
        submitButtonVariant="outlined"
      />
      <MITable
        columns={columns}
        rows={results}
        getRowId={(resource) => {
          const view = viewLinkableResource(resource)
          return `${view.kind}:${view.id}`
        }}
        isLoading={isLoading}
        pagination={{
          page: paginationProps.page,
          count: getTotalPageCount(linkableResources?.pagination.totalCount),
          onChange: (_, page) => paginationProps.onPageChange(page),
          itemsPerPageOptions: paginationProps.itemsPerPageOptions,
        }}
        desktopTableProps={{ 'aria-label': t('title') }}
        mobileTableProps={{ 'aria-label': t('title') }}
      />
    </>
  )
}
