import { AttributeQueries } from '@/api/attribute'
import { useDrawerState } from '@/hooks/useDrawerState'
import { Button, Stack } from '@mui/material'
import { usePagination } from '@/hooks/usePagination'
import React from 'react'
import { useTranslation } from 'react-i18next'
import QueueIcon from '@mui/icons-material/Queue'
import type { GetRequesterCertifiedAttributesParams } from '@/api/api.generatedTypes'
import { AssignAttributeDrawer } from './AssignAttributeDrawer'
import { AttributesTable } from './AttributesTable'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AuthHooks } from '@/api/auth'

export const AssignAttributesTab: React.FC = () => {
  const { t } = useTranslation('party', { keyPrefix: 'tenantCertifier.assignTab' })

  const { isOpen, openDrawer, closeDrawer } = useDrawerState()

  const { paginationParams, paginationProps, getTotalPageCount } = usePagination()

  const queryParams: GetRequesterCertifiedAttributesParams = {
    ...paginationParams,
  }

  const { data, isFetching } = useQuery({
    ...AttributeQueries.getRequesterCertifiedAttributesList(queryParams),
    placeholderData: keepPreviousData,
  })

  const { isAdmin } = AuthHooks.useJwt()

  return (
    <>
      {isAdmin && (
        <Stack sx={{ mb: 2 }} alignItems="end">
          <Button variant="contained" size="small" onClick={openDrawer} startIcon={<QueueIcon />}>
            {t('assignAttributeBtn')}
          </Button>
        </Stack>
      )}
      <AttributesTable
        attributes={data?.results ?? []}
        isLoading={!data && isFetching}
        pagination={{
          page: paginationProps.page,
          itemsPerPageOptions: paginationProps.itemsPerPageOptions,
          count: getTotalPageCount(data?.pagination.totalCount),
          onChange: (_, page) => paginationProps.onPageChange(page),
        }}
      />
      {isAdmin && <AssignAttributeDrawer isOpen={isOpen} onClose={closeDrawer} />}
    </>
  )
}
