import type { SidebarRoutes } from './sidebar.types'

import { AuthHooks } from '@/api/auth'
import { TenantHooks } from '@/api/tenant'
import { isTenantCertifier } from '@/utils/tenant.utils'
import React from 'react'
import type { RouteKey } from '@/router'
import { routes } from '@/router'
import DnsIcon from '@mui/icons-material/Dns'
import { ConsumerIcon, ProviderIcon, CatalogIcon, DeveloperToolIcon, MyTenantIcon } from '@/icons'
import NotificationsIcon from '@mui/icons-material/Notifications'
import AssignmentIcon from '@mui/icons-material/Assignment'
import { useTranslation } from 'react-i18next'
import { useIsOrganizationAllowedToDelegations } from '@/api/hooks'
import { FEATURE_FLAG_PRODUCER_DASHBOARD } from '@/config/env'

export function useGetSidebarItems(): SidebarRoutes {
  const { t } = useTranslation('sidebar', { keyPrefix: 'menuItem' })
  const { currentRoles, isSupport, isReviewer, isViewer, isOrganizationAllowedToProduce } =
    AuthHooks.useJwt()
  const canAccessProducerDashboard = routes.PROVIDE_DASHBOARD.authLevels.some((role) =>
    currentRoles.includes(role)
  )

  const { data: tenant } = TenantHooks.useGetActiveUserParty()
  const shouldCheckDelegationsPermission = isSupport || currentRoles.includes('admin')
  const {
    isAllowed: isOrganizationAllowedToDelegations,
    isLoading: isOrganizationAllowedToDelegationsLoading,
  } = useIsOrganizationAllowedToDelegations(tenant.id, shouldCheckDelegationsPermission)

  return React.useMemo(() => {
    const interopRoutes: SidebarRoutes = [
      {
        rootRouteKey: 'SUBSCRIBE_RISK_ANALYSIS_LIST',
        icon: AssignmentIcon,
        label: t('riskAnalysis'),
        children: [],
      },
      {
        rootRouteKey: 'SUBSCRIBE_CATALOG_LIST',
        icon: CatalogIcon,
        label: t('eserviceCatalog'),
        children: [],
        divider: isReviewer || isViewer,
      },
      {
        icon: NotificationsIcon,
        rootRouteKey: 'NOTIFICATIONS',
        label: t('notifications'),
        children: [],
        divider: true,
      },
      {
        icon: ConsumerIcon,
        label: t('subscribe.subscribe'),
        rootRouteKey: 'SUBSCRIBE_AGREEMENT_LIST',
        children: [
          { to: 'SUBSCRIBE_AGREEMENT_LIST', label: t('subscribe.agreement') },
          { to: 'SUBSCRIBE_PURPOSE_LIST', label: t('subscribe.purpose') },
          {
            to: 'SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG',
            label: t('subscribe.purposeTemplateCatalog'),
          },
          { to: 'SUBSCRIBE_PURPOSE_TEMPLATE_LIST', label: t('subscribe.purposeTemplate') },
        ],
        divider: false,
      },
      {
        icon: ProviderIcon,
        label: t('provider.provider'),
        rootRouteKey:
          FEATURE_FLAG_PRODUCER_DASHBOARD && canAccessProducerDashboard
            ? 'PROVIDE_DASHBOARD'
            : 'PROVIDE_ESERVICE_LIST',
        hide: !isSupport && !isOrganizationAllowedToProduce,
        children: [
          ...(FEATURE_FLAG_PRODUCER_DASHBOARD && canAccessProducerDashboard
            ? [{ to: 'PROVIDE_DASHBOARD' as const, label: t('provider.dashboard') }]
            : []),
          { to: 'PROVIDE_ESERVICE_LIST', label: t('provider.providerEservice') },
          { to: 'PROVIDE_AGREEMENT_LIST', label: t('provider.providerAgreeemnt') },
          { to: 'PROVIDE_PURPOSE_LIST', label: t('provider.providerPurpose') },
          {
            to: 'PROVIDE_ESERVICE_TEMPLATE_CATALOG',
            label: t('provider.eServiceTemplatesCatalog'),
          },
          { to: 'PROVIDE_ESERVICE_TEMPLATE_LIST', label: t('provider.providerEserviceTemplate') },
          { to: 'PROVIDE_KEYCHAINS_LIST', label: t('provider.providerKeychainsList') },
        ],
      },
      {
        icon: DnsIcon,
        rootRouteKey: 'SUBSCRIBE_CLIENT_LIST',
        label: t('client.client'),
        hide: false,
        children: [
          { to: 'SUBSCRIBE_CLIENT_LIST', label: t('client.eservice') },
          { to: 'SUBSCRIBE_INTEROP_M2M', label: t('client.interop') },
        ],
      },
      {
        icon: MyTenantIcon,
        label: t('tenant.tenant'),
        rootRouteKey: 'PARTY_REGISTRY',
        children: [
          { to: 'PARTY_REGISTRY', label: t('tenant.partyRegistry') },
          {
            to: 'TENANT_CERTIFIER',
            hide: !isTenantCertifier(tenant),
            label: t('tenant.tenantCertifier'),
          },
          {
            to: 'DELEGATIONS',
            hide: !isOrganizationAllowedToDelegations || isOrganizationAllowedToDelegationsLoading,
            label: t('tenant.delegations'),
          },
        ],
      },
      {
        icon: DeveloperToolIcon,
        rootRouteKey: 'DEVELOPER_TOOLS',
        label: t('developerTools'),
        children: [],
      },
    ]

    const userHasRouteRoles = (routeKey: RouteKey) => {
      const authLevels = routes[routeKey].authLevels
      return authLevels.some((authLevel) => currentRoles.includes(authLevel))
    }

    return interopRoutes.reduce<SidebarRoutes>((acc, item) => {
      // If the view is not authorized, we don't need to check its children
      if (!userHasRouteRoles(item.rootRouteKey)) return acc

      // If the view has children, we need to filter out the ones that the user is not authorized to access
      if ('children' in item) {
        const children = [...item.children!].filter((child) => userHasRouteRoles(child.to))

        return [...acc, { ...item, children }]
      }
      return [...acc, item]
    }, [])
  }, [
    currentRoles,
    isOrganizationAllowedToProduce,
    isOrganizationAllowedToDelegations,
    isOrganizationAllowedToDelegationsLoading,
    canAccessProducerDashboard,
    isSupport,
    isReviewer,
    isViewer,
    t,
    tenant,
  ])
}
