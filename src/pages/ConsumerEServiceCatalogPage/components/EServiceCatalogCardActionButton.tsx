import { Tooltip } from '@mui/material'
import { commonButtonTextStyle } from '../style/commonStyle'
import type { RouteKey, useParams } from '@/router'
import { Link } from '@/router'

type CatalogRoutesKeys = Extract<
  RouteKey,
  'SUBSCRIBE_CATALOG_VIEW' | 'SUBSCRIBE_ESERVICE_TEMPLATE_INSTANCES_GROUP'
>
type CatalogCardRouteParams<TRouteKey extends RouteKey> = ReturnType<typeof useParams<TRouteKey>>

type ActionButtonRouteProps = {
  [TRouteKey in CatalogRoutesKeys]: {
    to: TRouteKey
    params: CatalogCardRouteParams<TRouteKey>
  }
}[CatalogRoutesKeys]

type ActionButtonProps = ActionButtonRouteProps & {
  prefetchFn: () => void
  disabled?: boolean
  buttonLabel: string
  tooltipTitle?: string
  ariaLabel?: string
  queryParamsState?: Record<string, string | undefined>
}

export const EServiceCatalogCardActionButton: React.FC<ActionButtonProps> = ({
  to,
  queryParamsState,
  params,
  prefetchFn,
  disabled,
  buttonLabel,
  tooltipTitle,
  ariaLabel,
}) => {
  return disabled && tooltipTitle ? (
    <Tooltip title={tooltipTitle} arrow>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={ariaLabel ?? tooltipTitle}>
        <span aria-hidden="true">
          <Link
            as="button"
            size="small"
            variant="naked"
            to={to}
            options={{ state: queryParamsState }}
            params={params}
            onFocusVisible={prefetchFn}
            color="primary"
            disabled={disabled}
            sx={commonButtonTextStyle}
          >
            {buttonLabel}
          </Link>
        </span>
      </span>
    </Tooltip>
  ) : (
    <Link
      as="button"
      size="small"
      variant="naked"
      to={to}
      options={{ state: queryParamsState }}
      params={params}
      onFocusVisible={prefetchFn}
      color="primary"
      disabled={disabled}
      sx={commonButtonTextStyle}
    >
      {buttonLabel}
    </Link>
  )
}
