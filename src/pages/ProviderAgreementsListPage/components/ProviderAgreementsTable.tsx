import type { AgreementListEntry } from '@/api/api.generatedTypes'
import { AgreementQueries } from '@/api/agreement'
import { ByDelegationChip } from '@/components/shared/ByDelegationChip'
import { NoItemResults } from '@/components/shared/NoItemResults/NoItemResults'
import { NotificationBadgeDot } from '@/components/shared/NotificationBadgeDot/NotificationBadgeDot'
import { StatusChip } from '@/components/shared/StatusChip'
import { PREFETCH_STALE_TIME } from '@/config/constants'
import { Link } from '@/router'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Stack, Tooltip, Typography, type TypographyProps } from '@mui/material'
import { type MIPaginationProps, MITable, type MITableColumn } from '@pagopa/mui-italia'
import { useQueryClient } from '@tanstack/react-query'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'

type ProviderAgreementsProps = {
  agreements: Array<AgreementListEntry>
  isLoading?: boolean
  pagination?: MIPaginationProps
}

const TruncatedText: React.FC<
  Pick<TypographyProps, 'variant' | 'color'> & { children: string | undefined }
> = ({ children, variant, color }) => {
  const [isTruncated, setIsTruncated] = React.useState(false)

  // Check if the text is truncated so it can show the tooltip
  const checkOverflow = (event: React.SyntheticEvent<HTMLElement>) => {
    const element = event.currentTarget
    setIsTruncated(element.scrollWidth > element.clientWidth)
  }

  return (
    <Tooltip title={isTruncated ? children : ''} describeChild arrow placement="top">
      <Typography
        variant={variant}
        color={color}
        noWrap
        tabIndex={children ? 0 : undefined}
        onMouseEnter={checkOverflow}
        onFocus={checkOverflow}
        onTouchStart={checkOverflow}
      >
        {children}
      </Typography>
    </Tooltip>
  )
}

export const ProviderAgreementsTable: React.FC<ProviderAgreementsProps> = ({
  agreements,
  isLoading = false,
  pagination,
}) => {
  const { t: tCommon } = useTranslation('common', { keyPrefix: 'table.headData' })
  const { t: tActions } = useTranslation('common', { keyPrefix: 'actions' })
  const { t } = useTranslation('agreement', { keyPrefix: 'list' })
  const { t: tTable } = useTranslation('shared-components', { keyPrefix: 'table' })
  const queryClient = useQueryClient()

  const columns: Array<MITableColumn<AgreementListEntry>> = [
    {
      id: 'eservice',
      header: tCommon('eserviceName'),
      maxWidth: '23.5rem',
      renderCell: (agreement) => (
        <Stack direction="row" alignItems="center">
          {agreement.hasUnreadNotifications && <NotificationBadgeDot />}
          {t('eserviceName', {
            name: agreement.eservice.name,
            version: agreement.descriptor.version,
          })}
          {agreement.delegation && <ByDelegationChip />}
        </Stack>
      ),
    },
    {
      id: 'consumer',
      header: tCommon('subscriberName'),
      maxWidth: '13.625rem',
      renderCell: (agreement) => {
        const consumerName = formatHierarchyWithoutParentRoot(
          agreement.consumer,
          agreement.consumer.parentTenants
        )
        const rootName = getRootTenantFromHierarchy(agreement.consumer.parentTenants)

        return (
          <Stack spacing={0.5}>
            <TruncatedText variant="body2">{consumerName}</TruncatedText>
            <TruncatedText variant="caption" color="text.secondary">
              {rootName}
            </TruncatedText>
          </Stack>
        )
      },
    },
    {
      id: 'status',
      header: tCommon('agreementStatus'),
      renderCell: (agreement) => <StatusChip for="agreement" agreement={agreement} />,
    },
    {
      id: 'details',
      header: '',
      isAction: true,
      renderCell: (agreement) => {
        const handlePrefetch = () => {
          queryClient.prefetchQuery({
            ...AgreementQueries.getSingle(agreement.id),
            staleTime: PREFETCH_STALE_TIME,
          })
        }

        return (
          <Link
            as="button"
            variant="naked"
            size="small"
            to="PROVIDE_AGREEMENT_READ"
            params={{ agreementId: agreement.id }}
            onPointerEnter={handlePrefetch}
            onFocusVisible={handlePrefetch}
            aria-label={tActions('inspect')}
          >
            <ChevronRightIcon />
          </Link>
        )
      },
    },
  ]

  if (!isLoading && agreements.length === 0) {
    return <NoItemResults>{tTable('noDataLabel')}</NoItemResults>
  }

  return (
    <MITable
      columns={columns}
      rows={agreements}
      getRowId={(agreement) => agreement.id}
      isLoading={isLoading}
      pagination={pagination}
      desktopTableProps={{ 'aria-labelledby': 'page-title' }}
      mobileTableProps={{ 'aria-labelledby': 'page-title' }}
    />
  )
}
