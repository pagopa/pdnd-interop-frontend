import React from 'react'
import { Box, Stack, Tooltip, Typography } from '@mui/material'
import { MIChip } from '@pagopa/mui-italia'
import { useTranslation } from 'react-i18next'
import type { ProducerEServiceMonitoringConsumerPurposes } from '@/api/api.generatedTypes'
import { formatThousands } from '@/utils/format.utils'
import {
  getPercentageChipColor,
  type ConsumerEServiceDetailOrigin,
} from '../consumerEServiceDetail.utils'

type ConsumerEServiceSummaryProps = {
  data: ProducerEServiceMonitoringConsumerPurposes
  consumerName: string
  origin: ConsumerEServiceDetailOrigin
}

/** Presentational summary: e-service, effective threshold and approved consumption. */
export function ConsumerEServiceSummary({
  data,
  consumerName,
  origin,
}: Readonly<ConsumerEServiceSummaryProps>) {
  const { t } = useTranslation('pages', {
    keyPrefix: 'providerDashboardConsumerEServiceDetail.summary',
  })
  const attribute = data.customizedByAttribute

  return (
    <Box
      component="dl"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '200px minmax(0, 1fr)' },
        alignItems: 'center',
        columnGap: 2,
        rowGap: { xs: 0.5, md: 2 },
        m: 0,
        mt: 3,
        '& dd': { m: 0, mb: { xs: 1.5, md: 0 } },
      }}
    >
      {origin === 'dashboard' && (
        <>
          <Typography component="dt" variant="body2">
            {t('consumer')}
          </Typography>
          <Typography component="dd" variant="body2" fontWeight={600}>
            {consumerName}
          </Typography>
        </>
      )}
      {origin === 'monitoring' && (
        <>
          <Typography component="dt" variant="body2">
            {t('eservice')}
          </Typography>
          <Stack component="dd" spacing={0.5}>
            <Typography component="span" variant="body2" fontWeight={600}>
              {t('eserviceValue', { name: data.eservice.name, version: data.version })}
            </Typography>
          </Stack>
        </>
      )}
      <Typography component="dt" variant="body2">
        {t('threshold')}
      </Typography>
      <Stack component="dd" direction="row" spacing={1} alignItems="center" flexWrap="wrap">
        <Typography component="span" variant="body2" fontWeight={600}>
          {t('dailyCalls', { value: formatThousands(data.dailyCallsPerConsumer) })}
        </Typography>
        {attribute && (
          <Tooltip
            arrow
            describeChild
            title={t('attributeTooltip', {
              kind: t(`attributeKind.${attribute.kind}`),
              name: attribute.name,
            })}
          >
            <MIChip color="default" tabIndex={0} label={t('customizedThreshold')} />
          </Tooltip>
        )}
      </Stack>

      <Typography component="dt" variant="body2">
        {t('approvedCalls')}
      </Typography>
      <Stack component="dd" direction="row" spacing={1} alignItems="center" flexWrap="wrap">
        <Typography component="span" variant="body2" fontWeight={600}>
          {t('dailyCalls', { value: formatThousands(data.approvedDailyCalls) })}
        </Typography>
        <MIChip
          color={getPercentageChipColor(data.percentage)}
          label={t('percentage', { value: formatThousands(data.percentage) })}
          aria-label={t('percentageAriaLabel', { value: formatThousands(data.percentage) })}
        />
      </Stack>
    </Box>
  )
}
