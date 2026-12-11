import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { MIIconButton } from '@pagopa/mui-italia'
import { AuthHooks } from '@/api/auth'
import { routes, useNavigate } from '@/router'

type DashboardEServiceActionProps = {
  eserviceId: string
  descriptorId?: string
  versionAriaLabel: string
  /** Enables the e-service list fallback and supplies its accessible name if needed. */
  listLabel?: string
  listAriaLabel?: string
  eserviceName?: string
}

/**
 * Navigates to the received agreements filtered by e-service when a name is available,
 * otherwise to its monitoring detail when a descriptor is available. If neither is
 * available, the optional e-service list fallback is retained.
 */
export function DashboardEServiceAction({
  eserviceId,
  descriptorId,
  versionAriaLabel,
  listLabel,
  listAriaLabel,
  eserviceName,
}: Readonly<DashboardEServiceActionProps>) {
  const navigate = useNavigate()
  const { currentRoles } = AuthHooks.useJwt()

  const canAccess = (
    route: 'PROVIDE_ESERVICE_MANAGE' | 'PROVIDE_ESERVICE_LIST' | 'PROVIDE_AGREEMENT_LIST'
  ) => routes[route].authLevels.some((role) => currentRoles.includes(role))

  if (eserviceName) {
    if (!canAccess('PROVIDE_AGREEMENT_LIST')) return null
    return (
      <MIIconButton
        aria-label={versionAriaLabel}
        onClick={() =>
          navigate('PROVIDE_AGREEMENT_LIST', {
            urlParams: { eservicesIds: JSON.stringify([[eserviceName, eserviceId]]) },
          })
        }
      >
        <ChevronRightIcon />
      </MIIconButton>
    )
  }

  if (descriptorId) {
    if (!canAccess('PROVIDE_ESERVICE_MANAGE')) return null
    return (
      <MIIconButton
        aria-label={versionAriaLabel}
        onClick={() =>
          navigate('PROVIDE_ESERVICE_MANAGE', {
            params: { eserviceId, descriptorId },
            urlParams: { tab: 'monitoring' },
          })
        }
      >
        <ChevronRightIcon />
      </MIIconButton>
    )
  }

  if (!listLabel || !canAccess('PROVIDE_ESERVICE_LIST')) return null
  return (
    <MIIconButton
      aria-label={listAriaLabel ?? listLabel}
      onClick={() => navigate('PROVIDE_ESERVICE_LIST')}
    >
      <ChevronRightIcon />
    </MIIconButton>
  )
}
