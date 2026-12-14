import React from 'react'
import type { RouteKey, useParams } from '@/router'
import { Link } from '@/router'
import {
  Avatar,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import type { CatalogTenant, TenantKind } from '@/api/api.generatedTypes'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'

type CatalogRoutesKeys = Extract<RouteKey, 'SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG_DETAILS'>
type CatalogCardForPurposeTemplateRouteParams<TRouteKey extends RouteKey> = ReturnType<
  typeof useParams<TRouteKey>
>

interface CatalogCardForPurposeTemplateProps<TRouteKey extends CatalogRoutesKeys> {
  title: string
  description: string
  creator: CatalogTenant
  targetTenantKind: TenantKind
  avatarURL?: string
  prefetchFn: () => void
  to: TRouteKey
  params: CatalogCardForPurposeTemplateRouteParams<TRouteKey>
}

export function CatalogCardForPurposeTemplate<TRouteKey extends CatalogRoutesKeys>({
  title,
  description,
  creator,
  targetTenantKind,
  avatarURL,
  prefetchFn,
  to,
  params,
}: CatalogCardForPurposeTemplateProps<TRouteKey>) {
  const { t: tCommon } = useTranslation('common')
  const { t } = useTranslation('purposeTemplate', { keyPrefix: 'catalogCard' })

  const targetTenantKindLabel: 'labelPA' | 'labelNotPA' =
    targetTenantKind === 'PA' ? 'labelPA' : 'labelNotPA'

  return (
    <Card
      elevation={8}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: 620,
      }}
    >
      <CardHeader
        sx={{ p: 3, pb: 0, fontSize: 14 }}
        disableTypography={true}
        title={t(`targetTenantKind.${targetTenantKindLabel}`)}
      />
      <CardContent sx={{ alignItems: 'start', py: 2 }}>
        <Typography variant="h6" color="text.primary" sx={{ marginBottom: 1 }}>
          {title}
        </Typography>
        <Typography variant="body1" color="text.primary" component="div">
          <p
            style={{
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              display: '-webkit-box',
              overflow: 'hidden',
            }}
          >
            {description}
          </p>
        </Typography>
      </CardContent>

      <CardActions
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          flex: 1,
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 2, sm: 0 },
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ flex: 1, minWidth: 0, maxWidth: '100%' }}
        >
          <Avatar src={avatarURL} alt={creator.name} sx={{ bgcolor: 'background.default' }}>
            <AccountBalanceIcon sx={{ color: '#bdbdbd' }} fontSize="small" />
          </Avatar>
          <Stack
            direction="column"
            sx={{
              minWidth: 0,
              maxWidth: '21.8rem',
              /* we cannot use 'ch' as char width unit because this font is not monospace (fixed-width) but proportional so the chars hasn't got the same width */
            }}
          >
            <Typography variant={creator.subUnitType ? 'caption' : 'caption-semibold'} noWrap>
              {formatHierarchyWithoutParentRoot(creator, creator.parentTenants)}
            </Typography>
            <Typography variant="caption-semibold" noWrap>
              {getRootTenantFromHierarchy(creator.parentTenants)}
            </Typography>
          </Stack>
        </Stack>
        <Link
          as="button"
          size="small"
          variant="contained"
          to={to}
          params={params}
          onFocusVisible={prefetchFn}
          color="primary"
          sx={{ minWidth: 113, minHeight: 48, flexShrink: 0 }}
        >
          {tCommon('actions.inspect')}
        </Link>
      </CardActions>
    </Card>
  )
}

export const CatalogCardForPurposeTemplateSkeleton = () => {
  return <Skeleton sx={{ borderRadius: 2, height: '100%', minHeight: 294 }} variant="rectangular" />
}
