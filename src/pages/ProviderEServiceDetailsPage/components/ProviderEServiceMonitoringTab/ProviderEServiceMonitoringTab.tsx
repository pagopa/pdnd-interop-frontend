import { Box, Stack, useTheme } from '@mui/material'
import { MIButton } from '@pagopa/mui-italia'
import { useId } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Trans, useTranslation } from 'react-i18next'
import { AuthHooks } from '@/api/auth'
import { ProducerQueries } from '@/api/producer'
import type { ProducerEServiceMonitoring } from '@/api/api.generatedTypes'
import { SectionContainer } from '@/components/layout/containers'
import type {
  CardDashboardAction,
  CardDashboardStatus,
} from '@/components/shared/CardDashboard/CardDashboard'
import { routes, useNavigate, useParams } from '@/router'
import { MonitoringCardsGrid, type MonitoringCard } from './MonitoringCardsGrid'
import { MonitoringSectionHeader } from './MonitoringSectionHeader'
import { ProviderEServiceMonitoringArchivingTable } from './ProviderEServiceMonitoringArchivingTable'
import { ProviderEServiceMonitoringConsumersTable } from './ProviderEServiceMonitoringConsumersTable'
import ArrowForward from '@mui/icons-material/ArrowForward'

/**
 * "Monitoraggio" tab of the classic provider e-service details page. Every block owns its query
 * and its loading / error / empty state; query keys include the selected e-service/descriptor.
 */
export function ProviderEServiceMonitoringTab({
  eserviceName,
  dailyCallsPerConsumer,
}: Readonly<{ eserviceName?: string; dailyCallsPerConsumer?: number }>) {
  const { eserviceId, descriptorId } = useParams<'PROVIDE_ESERVICE_MANAGE'>()
  const { t, i18n } = useTranslation('eservice', { keyPrefix: 'read.monitoring' })
  const theme = useTheme()
  const navigate = useNavigate()
  const { currentRoles } = AuthHooks.useJwt()
  const consumersTitleId = useId()
  const archivingTitleId = useId()
  const consumptionTitleId = useId()
  const versionsTitleId = useId()
  const viewAllDescriptionId = useId()
  const locale = i18n.language === 'en' ? 'en-US' : 'it-IT'
  const numberFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })

  const monitoringQuery = useQuery({
    ...ProducerQueries.getEServiceMonitoring({ eserviceId, descriptorId }),
    refetchInterval: 60_000,
  })
  const monitoring = monitoringQuery.data

  const { data, isPending, isFetching, isError, refetch } = useQuery({
    ...ProducerQueries.getEServiceMonitoringSaturation({
      eserviceId,
      descriptorId,
    }),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
    // Handled inline below with an explicit retry instead of the route-level error boundary.
    throwOnError: false,
  })

  const canViewAgreements = routes.PROVIDE_AGREEMENT_LIST.authLevels.some((role) =>
    currentRoles.includes(role)
  )

  const canViewPurposes = routes.PROVIDE_PURPOSE_LIST.authLevels.some((role) =>
    currentRoles.includes(role)
  )

  const waitingPurposesAction = (text: string): CardDashboardAction => ({
    type: 'link',
    text,
    action: () =>
      navigate('PROVIDE_PURPOSE_LIST', {
        urlParams: {
          eservicesIds: eserviceId,
          states: 'WAITING_FOR_APPROVAL',
        },
      }),
  })

  const buildConsumptionCards = (data: ProducerEServiceMonitoring): MonitoringCard[] => [
    {
      id: 'consumption',
      heading: t('consumption.consumptionCard.heading'),
      subtitle: t('consumption.consumptionCard.description'),
      locale,
      content: {
        kind: 'consumption',
        used: data.approvedDailyCalls,
        limit: data.dailyCallsTotal,
        percentage: data.percentage,
        unitLabel: t('consumption.consumptionCard.unit'),
      },
    },
    {
      id: 'newPurposes',
      heading: t('consumption.newPurposesCard.heading'),
      locale,
      content:
        data.waitingForApprovalNewPurposes === 0
          ? {
              kind: 'empty',
              message: t('consumption.newPurposesCard.empty'),
              icon: 'success',
              secondaryMetric:
                dailyCallsPerConsumer !== undefined
                  ? {
                      heading: t('consumption.newPurposesCard.thresholdHeading'),
                      value: dailyCallsPerConsumer,
                      label: t('consumption.newPurposesCard.thresholdUnit', {
                        count: dailyCallsPerConsumer,
                      }),
                    }
                  : undefined,
            }
          : {
              kind: 'metric',
              metric: {
                value: data.waitingForApprovalNewPurposes,
                label: t('consumption.newPurposesCard.unit'),
              },
            },
      action:
        data.waitingForApprovalNewPurposes > 0 && canViewPurposes
          ? waitingPurposesAction(t('consumption.newPurposesCard.action'))
          : undefined,
    },
    {
      id: 'quotaChanges',
      heading: t('consumption.quotaChangesCard.heading'),
      locale,
      content:
        data.waitingForApprovalQuotaChanges === 0
          ? { kind: 'empty', message: t('consumption.quotaChangesCard.empty') }
          : {
              kind: 'metric',
              metric: {
                value: data.waitingForApprovalQuotaChanges,
                label:
                  data.waitingForApprovalQuotaChanges === 1
                    ? t('consumption.quotaChangesCard.unitSingular')
                    : t('consumption.quotaChangesCard.unit'),
              },
            },
      action:
        data.waitingForApprovalQuotaChanges > 0 && canViewPurposes
          ? waitingPurposesAction(t('consumption.quotaChangesCard.action'))
          : undefined,
    },
  ]

  const buildVersionsCards = (data: ProducerEServiceMonitoring): MonitoringCard[] => {
    const { consumersByKind, consumersByVersion } = data
    const [latest, second, third] = consumersByVersion.versions
    const statuses: CardDashboardStatus[] = []
    if (latest) {
      statuses.push({
        id: 'latestVersion',
        label: t('versions.byVersionCard.latestVersion'),
        count: latest.consumersCount,
        color: theme.colors.turquoise[600],
      })
    }
    if (second) {
      statuses.push({
        id: 'secondVersion',
        label: t('versions.byVersionCard.version', { version: second.version }),
        count: second.consumersCount,
        color: theme.colors.blue[500],
      })
    }
    if (consumersByVersion.olderVersionsConsumersCount != null) {
      statuses.push({
        id: 'olderVersions',
        label: t('versions.byVersionCard.olderVersions'),
        count: consumersByVersion.olderVersionsConsumersCount,
        color: theme.colors.warning[500],
      })
    } else if (third) {
      statuses.push({
        id: 'thirdVersion',
        label: t('versions.byVersionCard.version', { version: third.version }),
        count: third.consumersCount,
        color: theme.colors.warning[500],
      })
    }

    return [
      {
        id: 'byVersion',
        heading: t('versions.byVersionCard.heading'),
        locale,
        content: {
          kind: 'status',
          statuses: statuses.map((status) => ({
            ...status,
            countLabel: t('versions.byVersionCard.consumersCount', {
              count: status.count,
              formattedCount: numberFormatter.format(status.count),
            }),
          })),
          total: consumersByVersion.total,
          totalLabel: t(
            consumersByVersion.total === 0
              ? 'versions.byVersionCard.zeroLabel'
              : 'versions.byVersionCard.totalLabel'
          ),
        },
        footer:
          consumersByVersion.total > 0 && consumersByVersion.medianUpgradeDays !== undefined ? (
            <span style={{ fontSize: '0.875rem' }}>
              <Trans
                ns="eservice"
                i18nKey="read.monitoring.versions.byVersionCard.medianUpgradeDays"
                count={consumersByVersion.medianUpgradeDays}
                values={{
                  formattedCount: numberFormatter.format(consumersByVersion.medianUpgradeDays),
                }}
                components={{
                  strong: (
                    <strong style={{ color: theme.palette.text.primary, fontSize: 'inherit' }} />
                  ),
                }}
              />
            </span>
          ) : undefined,
      },
      {
        id: 'byKind',
        heading: t('versions.byKindCard.heading'),
        locale,
        content: {
          kind: 'metrics',
          labelFontSize: '0.875rem',
          metrics: [
            {
              id: 'pa',
              value: consumersByKind.pa,
              label: t('versions.byKindCard.pa'),
              labelStyle: 'category',
            },
            {
              id: 'gspScp',
              value: consumersByKind.gspScp,
              label: t('versions.byKindCard.gspScp'),
              labelStyle: 'category',
            },
            {
              id: 'private',
              value: consumersByKind.private,
              label: t('versions.byKindCard.private'),
              labelStyle: 'category',
            },
          ],
        },
      },
      {
        id: 'pendingAgreements',
        heading: t('versions.pendingAgreementsCard.heading'),
        locale,
        content:
          data.pendingAgreements === 0
            ? {
                kind: 'empty',
                message: t('versions.pendingAgreementsCard.empty'),
                icon: 'success',
              }
            : {
                kind: 'metric',
                metric: {
                  value: data.pendingAgreements,
                  label:
                    data.pendingAgreements === 1
                      ? t('versions.pendingAgreementsCard.unit_one')
                      : t('versions.pendingAgreementsCard.unit'),
                },
              },
        action:
          data.pendingAgreements > 0 && canViewAgreements && eserviceName
            ? {
                type: 'link',
                text: t('versions.pendingAgreementsCard.action'),
                action: () =>
                  navigate('PROVIDE_AGREEMENT_LIST', {
                    urlParams: {
                      eservicesIds: eserviceId,
                      states: 'PENDING',
                    },
                  }),
              }
            : undefined,
      },
    ]
  }

  const cardsGridState = {
    isPending: monitoringQuery.isPending,
    isError: monitoringQuery.isError,
    isFetching: monitoringQuery.isFetching,
    onRetry: () => void monitoringQuery.refetch(),
  }

  return (
    <Box>
      <Box component="section" aria-labelledby={consumptionTitleId}>
        {/* TODO: Implement monitoring export and restore this action on the header, along with
            the UploadFileOutlinedIcon import from '@mui/icons-material/UploadFileOutlined'.
           action={
             <MIButton
               type="button"
               variant="outlined"
               size="small"
               startIcon={<UploadFileOutlinedIcon />}
               disabled
             >
               {t('consumption.export')}
             </MIButton>
           }
         */}
        <MonitoringSectionHeader
          id={consumptionTitleId}
          title={t('consumption.title')}
          description={t('consumption.description')}
          descriptionTypographyProps={{ sx: { fontSize: '1rem' } }}
        />
        <MonitoringCardsGrid
          cards={monitoring ? buildConsumptionCards(monitoring) : undefined}
          {...cardsGridState}
        />
        <SectionContainer
          sx={{ mt: 3, boxShadow: '0px 4px 16px 0px #0E0F131A' }}
          title={t('consumers.title')}
          description={t('consumers.description')}
          aria-labelledby={consumersTitleId}
          titleTypographyProps={{
            id: consumersTitleId,
            // Explicitly override h6 at both breakpoints; its theme size changes at `sm`.
            sx: { fontSize: { xs: '1.125rem', sm: '1.125rem' } },
          }}
        >
          <ProviderEServiceMonitoringConsumersTable
            eserviceId={eserviceId}
            descriptorId={descriptorId}
            consumersData={data}
            isLoading={isPending}
            isFetching={isFetching}
            isError={isError}
            onRetry={() => refetch()}
          />
          {data && data.pagination.totalCount !== 0 && (
            <Stack spacing={0.5} alignItems="flex-start" sx={{ mt: 2 }}>
              <MIButton
                type="button"
                variant="text"
                color="primary"
                endIcon={<ArrowForward />}
                aria-describedby={viewAllDescriptionId}
                onClick={() =>
                  navigate('PROVIDE_ESERVICE_MONITORING_CONSUMERS', {
                    params: { eserviceId, descriptorId },
                  })
                }
              >
                {t('consumers.viewAll')}
              </MIButton>
            </Stack>
          )}
        </SectionContainer>
      </Box>
      <Box component="section" aria-labelledby={versionsTitleId} sx={{ mt: 3 }}>
        <MonitoringSectionHeader
          id={versionsTitleId}
          title={t('versions.title')}
          description={t('versions.description')}
        />
        <MonitoringCardsGrid
          cards={monitoring ? buildVersionsCards(monitoring) : undefined}
          {...cardsGridState}
        />
        <SectionContainer
          sx={{ mt: 3, boxShadow: '0px 4px 16px 0px #0E0F131A' }}
          title={t('archiving.title')}
          description={t('archiving.description')}
          aria-labelledby={archivingTitleId}
          titleTypographyProps={{
            id: archivingTitleId,
            // Explicitly override h6 at both breakpoints; its theme size changes at `sm`.
            sx: { fontSize: { xs: '1.125rem', sm: '1.125rem' } },
          }}
        >
          <ProviderEServiceMonitoringArchivingTable eserviceId={eserviceId} />
        </SectionContainer>
      </Box>
    </Box>
  )
}
