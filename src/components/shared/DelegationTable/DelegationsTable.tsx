import React from 'react'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Stack } from '@mui/material'
import { MITable, type MITableColumn } from '@pagopa/mui-italia'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { match } from 'ts-pattern'
import type { CompactDelegation, GetDelegationsParams } from '@/api/api.generatedTypes'
import { DelegationQueries } from '@/api/delegation'
import { NoItemResults } from '@/components/shared/NoItemResults/NoItemResults'
import { NotificationBadgeDot } from '@/components/shared/NotificationBadgeDot/NotificationBadgeDot'
import { StatusChip } from '@/components/shared/StatusChip'
import { PREFETCH_STALE_TIME } from '@/config/constants'
import { Link } from '@/router'
import type { DelegationType } from '@/types/party.types'
import { TruncatedText } from '../TruncatedText'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'
import { AuthHooks } from '@/api/auth'
import { usePagination } from '@/hooks/usePagination'

type DelegationsTableProps = {
  delegationType: DelegationType
}

export const DelegationsTable: React.FC<DelegationsTableProps> = ({ delegationType }) => {
  const { t } = useTranslation('party', { keyPrefix: 'delegations' })
  const { t: tList } = useTranslation('party', { keyPrefix: 'delegations.list' })
  const { t: tHead } = useTranslation('common', { keyPrefix: 'table.headData' })
  const { t: tCommon } = useTranslation('common')
  const queryClient = useQueryClient()
  const { jwt } = AuthHooks.useJwt()

  const columns: Array<MITableColumn<CompactDelegation>> = [
    {
      id: 'eservice',
      header: tHead('eserviceName'),
      renderCell: (delegation) => (
        <Stack direction="row" alignItems="center">
          {delegation.hasUnreadNotifications && <NotificationBadgeDot />}
          {delegation.eservice?.name ?? '-'}
        </Stack>
      ),
      maxWidth: '23.5rem',
    },
    {
      id: 'kind',
      header: tHead('delegationKind'),
      renderCell: (delegation) =>
        match(delegation.kind)
          .with('DELEGATED_PRODUCER', () => tList('delegationKind.producer'))
          .with('DELEGATED_CONSUMER', () => tList('delegationKind.consumer'))
          .exhaustive(),
      maxWidth: '13.625rem',
    },
    {
      id: 'tenant',
      header: tHead(delegationType === 'DELEGATION_RECEIVED' ? 'delegatorName' : 'delegateName'),
      renderCell: (delegation) => {
        const tenant =
          delegationType === 'DELEGATION_RECEIVED' ? delegation.delegator : delegation.delegate
        const formattedTenantName = formatHierarchyWithoutParentRoot(tenant, tenant.parentTenants)

        const rootName = getRootTenantFromHierarchy(tenant.parentTenants)

        return (
          <Stack spacing={0.5}>
            <TruncatedText variant="body2">{formattedTenantName}</TruncatedText>
            <TruncatedText variant="caption" color="text.secondary">
              {rootName}
            </TruncatedText>
          </Stack>
        )
      },
      maxWidth: '17rem',
    },
    {
      id: 'status',
      header: tHead('status'),
      renderCell: (delegation) => <StatusChip for="delegation" state={delegation.state} />,
    },
    {
      id: 'details',
      header: '',
      isAction: true,
      renderCell: (delegation) => {
        const handlePrefetch = () => {
          queryClient.prefetchQuery({
            ...DelegationQueries.getSingle({ delegationId: delegation.id }),
            staleTime: PREFETCH_STALE_TIME,
          })
        }

        const tenant =
          delegationType === 'DELEGATION_RECEIVED' ? delegation.delegator : delegation.delegate

        return (
          <Link
            as="button"
            onPointerEnter={handlePrefetch}
            onFocusVisible={handlePrefetch}
            variant="naked"
            size="small"
            to="DELEGATION_DETAILS"
            params={{ delegationId: delegation.id }}
            aria-label={`${tCommon('actions.inspect')}: ${delegation.eservice?.name ?? '-'} - ${tenant.name}`}
          >
            <ChevronRightIcon />
          </Link>
        )
      },
    },
  ]

  const tableLabel = t(
    delegationType === 'DELEGATION_RECEIVED'
      ? 'tabs.delegationsReceived'
      : 'tabs.delegationsGranted'
  )

  const currentUserOrganizationId = jwt?.organizationId

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination()

  const defaultGrantedParams: Pick<GetDelegationsParams, 'delegatorIds'> = {
    delegatorIds: [currentUserOrganizationId as string],
  }

  const defaultReceivedParams: Pick<GetDelegationsParams, 'delegateIds'> = {
    delegateIds: [jwt?.organizationId as string],
  }

  const defaultParams = match(delegationType)
    .with('DELEGATION_GRANTED', () => defaultGrantedParams)
    .with('DELEGATION_RECEIVED', () => defaultReceivedParams)
    .exhaustive()

  const queryParams: GetDelegationsParams = {
    ...paginationParams,
    ...defaultParams,
  }

  const { data, isLoading } = useQuery({
    ...DelegationQueries.getList(queryParams),
  })

  const delegations = data?.results ?? []

  if (!isLoading && delegations.length === 0) {
    return <NoItemResults>{t('list.noDelegationsLabel')}</NoItemResults>
  }

  return (
    <MITable
      columns={columns}
      rows={delegations}
      isLoading={isLoading}
      getRowId={(delegation) => delegation.id}
      desktopTableProps={{ 'aria-label': tableLabel }}
      mobileTableProps={{ 'aria-label': tableLabel }}
      pagination={{
        page: paginationProps.page,
        itemsPerPageOptions: paginationProps.itemsPerPageOptions,
        count: getTotalPageCount(data?.pagination.totalCount),
        onChange: (_, page) => paginationProps.onPageChange(page),
      }}
    />
  )
}
