import { EServiceQueries } from '@/api/eservice'
import { usePagination } from '@/hooks/usePagination'
import { Stack } from '@mui/material'
import { MIPagination } from '@pagopa/mui-italia'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import React from 'react'
import { EServiceCatalogGrid, EServiceCatalogGridSkeleton } from './components'
import type { CatalogFilterPayload } from '@/api/api.generatedTypes'
import EmptyStateBanner from './components/EmptyStateBanner'
import { useTranslation } from 'react-i18next'
import { match, P } from 'ts-pattern'
import UseCasesSection from './components/UseCasesSection'

type FeaturedTabProps = {
  onGoToCatalog: () => void
}

type EmptyStateKey = 'eservices.error' | 'eservices.noResults' | 'useCases' | 'eservicesAndUseCases'

const FeaturedTab: React.FC<FeaturedTabProps> = ({ onGoToCatalog }) => {
  const { t } = useTranslation('eservice', { keyPrefix: 'featuredList' })
  const { paginationParams, paginationProps, getTotalPageCount } = usePagination({
    limit: 6,
    limitOptions: [6],
    scrollOnPageChange: false,
  })

  const { data, isError, isPending } = useQuery({
    ...EServiceQueries.getFeaturedEServicesCatalog(),
    placeholderData: keepPreviousData,
    throwOnError: false,
  })

  const {
    data: useCases,
    isError: isUseCasesError,
    isPending: isUseCasesPending,
  } = useQuery({
    ...EServiceQueries.getCatalogUseCases(),
    placeholderData: keepPreviousData,
    throwOnError: false,
  })

  const eservicesEmptyState =
    isError && !data ? 'error' : data && data.length === 0 ? 'noResults' : undefined

  const useCasesEmptyState = !useCases || useCases.length === 0 || isUseCasesError

  // Avoid flashing the empty state banner until both queries have settled
  const isLoading = isPending || isUseCasesPending

  const emptyState = match([eservicesEmptyState, useCasesEmptyState] as const)
    .returnType<EmptyStateKey | undefined>()
    .with([P.not(undefined), true], () => 'eservicesAndUseCases')
    .with(['error', false], () => 'eservices.error')
    .with(['noResults', false], () => 'eservices.noResults')
    .with([undefined, true], () => 'useCases')
    .with([undefined, false], () => undefined)
    .exhaustive()
  const visibleEmptyState = isLoading ? undefined : emptyState

  return (
    <Stack gap={6}>
      {visibleEmptyState && (
        <EmptyStateBanner
          title={t(`emptyStateBanner.${visibleEmptyState}.title`)}
          description={t(`emptyStateBanner.${visibleEmptyState}.description`)}
          onGoToCatalog={eservicesEmptyState ? onGoToCatalog : undefined}
        />
      )}

      <Stack gap={3}>
        {!eservicesEmptyState && <EServiceCatalogWrapper params={paginationParams} />}

        {data && data.length !== 0 && (
          <MIPagination
            page={paginationProps.page}
            count={getTotalPageCount(data?.length)}
            onChange={(_, page) => paginationProps.onPageChange(page)}
          />
        )}
      </Stack>

      {!useCasesEmptyState && <UseCasesSection useCases={useCases} />}
    </Stack>
  )
}

const EServiceCatalogWrapper: React.FC<{
  params: Pick<CatalogFilterPayload, 'offset' | 'limit'>
}> = ({ params: { offset, limit } }) => {
  const { data, isFetching } = useQuery({
    ...EServiceQueries.getFeaturedEServicesCatalog(),
    throwOnError: false,
  })

  if (!data && isFetching) return <EServiceCatalogGridSkeleton />
  return <EServiceCatalogGrid catalog={data?.slice(offset, offset + limit)} />
}

export default FeaturedTab
