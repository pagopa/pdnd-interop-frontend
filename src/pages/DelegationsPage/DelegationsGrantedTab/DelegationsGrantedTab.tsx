import React from 'react'
import { useTranslation } from 'react-i18next'
import PlusOneIcon from '@mui/icons-material/PlusOne'
import { Stack } from '@mui/material'
import { AuthHooks } from '@/api/auth'
import { Link } from '@/router'
import { DelegationsTable } from '@/components/shared/DelegationTable/DelegationsTable'

export const DelegationsGrantedTab: React.FC = () => {
  const { t: tCommon } = useTranslation('common')
  const { isAdmin } = AuthHooks.useJwt()

  return (
    <>
      {isAdmin && (
        <Stack sx={{ mb: 2 }} alignItems="end">
          <Link
            as="button"
            variant="contained"
            size="small"
            to="CREATE_DELEGATION"
            startIcon={<PlusOneIcon />}
          >
            {tCommon('createNewBtn')}
          </Link>
        </Stack>
      )}
      <DelegationsTable delegationType="DELEGATION_GRANTED" />
    </>
  )
}
