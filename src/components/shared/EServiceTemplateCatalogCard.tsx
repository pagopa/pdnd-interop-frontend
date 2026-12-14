import { Link } from '@/router'
import {
  Box,
  Card,
  CardHeader,
  CardActions,
  CardContent,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material'
import { PartyAvatar } from '@pagopa/mui-italia'
import { useTranslation } from 'react-i18next'
import type { CatalogEServiceTemplate } from '@/api/api.generatedTypes'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'
import { TruncatedText } from '@/components/shared/TruncatedText'

interface EServiceTemplateCatalogCardProps {
  template: CatalogEServiceTemplate
  avatarURL?: string
  prefetchFn: () => void
  disabled?: boolean
}

export function EServiceTemplateCatalogCard({
  template,
  disabled,
  avatarURL,
  prefetchFn,
}: EServiceTemplateCatalogCardProps) {
  const { t: tEserviceTemplate } = useTranslation('eserviceTemplate')
  const { t } = useTranslation('eservice')
  const theme = useTheme()

  const tenant = formatHierarchyWithoutParentRoot(
    {
      name: template.creator.name,
      subUnitType: template.creator.subUnitType,
    },
    template.creator.parentTenants
  )
  const rootTenant = getRootTenantFromHierarchy(template.creator.parentTenants)

  return (
    <Card
      sx={{
        display: 'grid',
        gridTemplateRows: 'auto auto minmax(53px, 1fr) auto',
        height: '100%',
        borderRadius: theme.shape.radius[8],
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <CardHeader
        sx={{
          px: 3,
          pt: 3,
          pb: 0,
        }}
        disableTypography
        title={
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'auto minmax(0, 1fr)',
              gap: 1.5,
              alignItems: 'center',
            }}
          >
            <PartyAvatar customSrc={avatarURL} customAlt={template.creator.name} />
            <Stack>
              <TruncatedText variant="caption" color="text.secondary">
                {tenant}
              </TruncatedText>
              {rootTenant && (
                <TruncatedText variant="caption" color="text.secondary">
                  {rootTenant}
                </TruncatedText>
              )}
            </Stack>
          </Box>
        }
      />
      <CardContent sx={{ px: 3, py: 2 }}>
        <Stack direction="column" spacing={1}>
          <Typography
            color="text.primary"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              wordBreak: 'break-word',
              fontWeight: 700,
              fontSize: theme.typography.h5.fontSize,
              lineHeight: 1.35,
            }}
            component="h2"
          >
            {template.name}
          </Typography>
          <Typography
            variant="body1"
            color="text.primary"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: { xs: 2, sm: 3 },
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              wordBreak: 'break-word',
              minHeight: { xs: theme.spacing(6.3), sm: theme.spacing(9.45) },
            }}
          >
            {template.description}
          </Typography>
        </Stack>
      </CardContent>
      <Box sx={{ minHeight: 6.5 }} />
      <CardActions
        sx={{
          justifyContent: 'flex-end',
          alignItems: 'center',
          px: 3,
          pb: 2.5,
          pt: 0,
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{ maxWidth: '100%', width: { xs: '100%', sm: 'auto' } }}
        >
          <Tooltip open={disabled ? undefined : false} title={t('list.disabledTooltip')} arrow>
            <span style={{ display: 'block' }}>
              <Link
                as="button"
                size="small"
                variant="naked"
                to="SUBSCRIBE_ESERVICE_TEMPLATE_DETAILS"
                params={{
                  eServiceTemplateId: template.id,
                  eServiceTemplateVersionId: template.publishedVersion.id,
                }}
                onFocusVisible={prefetchFn}
                color="primary"
                disabled={disabled}
                sx={{
                  fontSize: theme.typography.monospaced.fontSize,
                  lineHeight: theme.typography.monospaced.lineHeight,
                  color: theme.colors.blue[500],
                  '&.Mui-focusVisible': { outlineColor: theme.colors.blue[500] },
                }}
              >
                {tEserviceTemplate('list.actions.goToTemplate')}
              </Link>
            </span>
          </Tooltip>
        </Stack>
      </CardActions>
    </Card>
  )
}

export const EServiceTemplateCatalogCardSkeleton = () => {
  return (
    <Skeleton
      sx={{
        borderRadius: 1,
        height: '100%',
        minHeight: 295,
      }}
      variant="rectangular"
    />
  )
}
