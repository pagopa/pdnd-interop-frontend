import type { CatalogEService, CatalogUseCase } from '@/api/api.generatedTypes'
import LaunchOutlinedIcon from '@mui/icons-material/LaunchOutlined'
import React from 'react'
import { EServiceCatalogCard } from './EServiceCatalogCard'
import { PREFETCH_STALE_TIME, getUseCaseLink, SH_ESERVICES_TO_HIDE_TEMP } from '@/config/constants'
import { AVATAR_BASEPATH, STAGE } from '@/config/env'
import { useQueryClient } from '@tanstack/react-query'
import { EServiceQueries } from '@/api/eservice'
import { Button, Stack, Typography, useTheme } from '@mui/material'
import { TempNextDrawer } from '@/components/shared/TempNextDrawer'
import { useTranslation } from 'react-i18next'
import useCurrentLanguage from '@/hooks/useCurrentLanguage'

import { MIButton } from '@pagopa/mui-italia'

type UseCaseDrawerProps = {
  isOpen: boolean
  onClose: VoidFunction
  useCase: CatalogUseCase
}

const UseCaseDrawer: React.FC<UseCaseDrawerProps> = ({ isOpen, onClose, useCase }) => {
  const { t } = useTranslation('eservice', { keyPrefix: 'featuredList.useCases.drawer' })
  const { name, description, slug, unsubscribedEservices, subscribedEservices } = useCase

  const currentLang = useCurrentLanguage()

  const theme = useTheme()

  const queryClient = useQueryClient()

  const handlePrefetch = (eservice: CatalogEService) => {
    if (!eservice.activeDescriptor) return
    queryClient.prefetchQuery({
      ...EServiceQueries.getDescriptorCatalog(eservice.id, eservice.activeDescriptor.id),
      staleTime: PREFETCH_STALE_TIME,
    })
  }

  return (
    <TempNextDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={name}
      subtitle={description}
      sxPaper={{ bgcolor: theme.colors.neutral.grey[50] }}
    >
      <Stack spacing={3} mb={3}>
        {/**
         * The current mui-italia (2.9.0-RC.2) does not support the
         * link's rel and target attributes.
         * We are temporary still using the MUI's button here.
         */}
        <Button
          variant="contained"
          endIcon={<LaunchOutlinedIcon />}
          key="action1"
          href={getUseCaseLink(currentLang, slug)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('readButtonAriaLabel')}
          sx={{ alignSelf: 'flex-start', flexShrink: 0 }}
        >
          {t('readButtonLabel')}
        </Button>
        {unsubscribedEservices && unsubscribedEservices.length > 0 && (
          <>
            <Typography variant="body1" fontWeight={600}>
              {t('useCaseEServicesTitle')}
            </Typography>
            {unsubscribedEservices.map((eservice) => (
              <EServiceCatalogCard
                key={eservice.activeDescriptor?.id}
                eservice={eservice}
                disabled={!!SH_ESERVICES_TO_HIDE_TEMP[STAGE]?.includes(eservice.id)}
                prefetchFn={() => handlePrefetch(eservice)}
                avatarUrl={
                  eservice.producer.selfcareId
                    ? `${AVATAR_BASEPATH}/institutions/${eservice.producer.selfcareId}/logo.png`
                    : undefined
                }
              />
            ))}
          </>
        )}
        {subscribedEservices && subscribedEservices.length > 0 && (
          <>
            <Typography variant="body1" fontWeight={600}>
              {t('useCaseSubscribedEServicesTitle')}
            </Typography>
            {subscribedEservices.map((eservice) => (
              <EServiceCatalogCard
                key={eservice.activeDescriptor?.id}
                eservice={eservice}
                disabled={!!SH_ESERVICES_TO_HIDE_TEMP[STAGE]?.includes(eservice.id)}
                prefetchFn={() => handlePrefetch(eservice)}
                avatarUrl={
                  eservice.producer.selfcareId
                    ? `${AVATAR_BASEPATH}/institutions/${eservice.producer.selfcareId}/logo.png`
                    : undefined
                }
              />
            ))}
          </>
        )}
      </Stack>
    </TempNextDrawer>
  )
}

export default UseCaseDrawer
