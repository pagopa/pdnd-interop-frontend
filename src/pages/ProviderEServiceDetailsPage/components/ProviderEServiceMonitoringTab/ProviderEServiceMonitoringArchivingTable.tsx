import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Box, Typography } from '@mui/material'
import { MIAlert, MIIconButton, MITable, type MITableColumn } from '@pagopa/mui-italia'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ProducerQueries } from '@/api/producer'
import type { MonitoringArchivingRow } from '@/api/api.generatedTypes'
import { ArchivingDateCell } from '@/components/shared/ArchivingDateCell'
import { EmptyTableState } from '@/components/shared/EmptyTableState/EmptyTableState'
import { useNavigate } from '@/router'
import { usePagination } from '@/hooks/usePagination'
import { formatThousands } from '@/utils/format.utils'

const ARCHIVING_PAGE_SIZE = 50
type ProviderEServiceMonitoringArchivingTableProps = {
  eserviceId: string
}

/** Versions of the e-service being archived, preserving backend order. */
export function ProviderEServiceMonitoringArchivingTable({
  eserviceId,
}: Readonly<ProviderEServiceMonitoringArchivingTableProps>) {
  const { t } = useTranslation('eservice', { keyPrefix: 'read.monitoring.archiving' })
  const navigate = useNavigate()
  const { paginationParams, paginationProps, getTotalPageCount } = usePagination({
    limit: ARCHIVING_PAGE_SIZE,
    limitOptions: [ARCHIVING_PAGE_SIZE],
  })
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    ...ProducerQueries.getEServiceMonitoringArchiving({ eserviceId, ...paginationParams }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  })

  const getVersionLabel = (row: MonitoringArchivingRow) =>
    row.version ? t('version', { version: row.version }) : ''

  const columns: MITableColumn<MonitoringArchivingRow>[] = [
    {
      id: 'version',
      header: t('columns.version'),
      renderCell: (row) => (
        <Typography component="span" variant="body2" fontWeight={600}>
          {getVersionLabel(row)}
        </Typography>
      ),
    },
    {
      id: 'consumers',
      header: t('columns.consumers'),
      renderCell: (row) => formatThousands(row.consumersCount),
    },
    {
      id: 'archivableOn',
      header: t('columns.archivableOn'),
      renderCell: (row) => <ArchivingDateCell archivableOn={row.archivableOn} />,
    },
    {
      id: 'actions',
      header: t('columns.actions'),
      isAction: true,
      renderCell: (row) => {
        const { descriptorId, version } = { ...row }
        return (
          <MIIconButton
            aria-label={
              version
                ? t('viewConsumersAriaLabel', { version: getVersionLabel(row) })
                : t('viewConsumersUnnumberedAriaLabel')
            }
            disabled={!descriptorId}
            onClick={
              descriptorId
                ? () =>
                    navigate('PROVIDE_ESERVICE_MONITORING_ARCHIVING_VERSIONS_CONSUMERS', {
                      params: { eserviceId, descriptorId },
                    })
                : undefined
            }
          >
            <ChevronRightIcon />
          </MIIconButton>
        )
      },
    },
  ]

  if (isError) {
    return (
      <MIAlert
        variant="default"
        severity="error"
        sx={{ mt: 3 }}
        action={{ label: t('retry'), onClick: () => refetch(), disabled: isFetching }}
      >
        {t('loadError')}
      </MIAlert>
    )
  }

  return (
    <Box
      sx={{ mt: 3 }}
      aria-busy={isFetching}
      role={isPending ? 'status' : undefined}
      aria-label={isPending ? t('loading') : undefined}
    >
      {!isPending && data?.pagination.totalCount === 0 ? (
        <EmptyTableState message={t('empty')} />
      ) : (
        <MITable
          columns={columns}
          rows={data?.results ?? []}
          isLoading={isPending}
          getRowId={(row, index) => `${row.descriptorId ?? 'eservice'}-${index}`}
          desktopTableProps={{ 'aria-label': t('title'), 'aria-busy': isFetching }}
          mobileTableProps={{ 'aria-label': t('title'), 'aria-busy': isFetching }}
          pagination={
            data && data.pagination.totalCount > 10 // Show pagination only if there are more than 10 items
              ? {
                  page: paginationProps.page,
                  count: getTotalPageCount(data.pagination.totalCount),
                  onChange: (_, page) => paginationProps.onPageChange(page),
                }
              : undefined
          }
        />
      )}
    </Box>
  )
}
