import React from 'react'
import { FEATURE_FLAG_PRODUCER_DASHBOARD } from '@/config/env'
import { type InferRouteKey, InteropRouterBuilder } from '@pagopa/interop-fe-commons'
import { createBrowserRouter, useRouteError } from 'react-router-dom'
import { Box } from '@mui/material'
import {
  PartyRegistryPage,
  ConsumerEServiceCatalogPage,
  ProviderDashboardPage,
  ProviderDashboardConsumerList,
  ProviderDashboardConsumerDetail,
  ProviderDashboardConsumerEServiceDetail,
  ProviderEServiceListPage,
  ProviderAgreementsListPage,
  ConsumerAgreementsListPage,
  ConsumerPurposesListPage,
  ConsumerClientListPage,
  ConsumerClientM2MListPage,
  ConsumerEServiceDetailsPage,
  TOSPage,
  PrivacyPolicyPage,
  ProviderEServiceDetailsPage,
  ConsumerAgreementDetailsPage,
  ProviderAgreementDetailsPage,
  ProviderPurposeDetailsPage,
  OperatorDetailsPage,
  LogoutPage,
  KeyDetailsPage,
  ConsumerClientCreatePage,
  ConsumerPurposeCreatePage,
  ConsumerAgreementCreatePage,
  NotFoundPage,
  ConsumerClientManagePage,
  ConsumerPurposeEditPage,
  ProviderEServiceCreatePage,
  ProviderPurposesListPage,
  ConsumerPurposeDetailsPage,
  ConsumerDebugVoucherPage,
  AssistanceTenantSelectionPage,
  AssistanceTenantSelectionErrorPage,
  ConsumerPurposeSummaryPage,
  ProviderEServiceSummaryPage,
  TenantCertifierPage,
  TenantCertifierAttributeDetails,
  ProviderKeychainsListPage,
  ProviderKeychainCreatePage,
  ProviderKeychainDetailsPage,
  ProviderKeychainUserDetailsPage,
  ProviderKeychainPublicKeyDetailsPage,
  DelegationsPage,
  DelegationCreatePage,
  DelegationDetailsPage,
  ProviderEServiceTemplatesCatalogPage,
  ProviderEServiceTemplatesListPage,
  ProviderEServiceTemplateDetailsPage,
  ProviderEServiceTemplateCreatePage,
  ProviderEServiceTemplateSummaryPage,
  ProviderEServiceFromTemplateCreatePage,
  RiskAnalysisEServiceAssociatedPage,
  DeveloperToolsPage,
  RiskAnalysisExporterToolPage,
  PublishThankYouPage,
  ConsumerPurposePublishThankYouPage,
  ErrorPage,
  ConsumerEServiceTemplateInstancesGroupPage,
} from '@/pages'
import RoutesWrapper from './components/RoutesWrapper'
import type { LangCode } from '@/types/common.types'
import type { UserProductRole } from '@/types/party.types'
import ConsumerEServiceTemplateDetailsPage from '@/pages/ConsumerEServiceTemplateDetailsPage/ConsumerEServiceTemplateDetails.page'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { NotificationUserConfigPage } from '@/pages/NotificationUserConfigPage'
import ConsumerPurposeTemplateListPage from '@/pages/ConsumerPurposeTemplateListPage/ConsumerPurposeTemplateList.page'
import ConsumerPurposeTemplateCatalogPage from '@/pages/ConsumerPurposeTemplateCatalogPage/ConsumerPurposeTemplateCatalog.page'
import ConsumerPurposeFromTemplateEditPage from '@/pages/ConsumerPurposeFromTemplateEditPage/ConsumerPurposeFromTemplateEdit.page'
import { ConsumerPurposeTemplateDetailsPage } from '@/pages/ConsumerPurposeTemplateDetailsPage'
import ConsumerPurposeTemplateCatalogDetailsPage from '@/pages/ConsumerPurposeTemplateCatalogDetailsPage/ConsumerPurposeTemplateCatalogDetailsPage'
import { ConsumerPurposeTemplateSummaryPage } from '@/pages/ConsumerPurposeTemplateSummaryPage'
import { ConsumerPurposeTemplateEditPage } from '@/pages/ConsumerPurposeTemplateEditPage'
import { ConsumerSimulateGetVoucherPage } from '@/pages/ConsumerSimulateGetVoucherPage'
import RiskAnalysisSummaryPage from '@/pages/RiskAnalysisSummaryPage/RiskAnalysisSummary.page'
import RiskAnalysisApproveThankYouPage from '@/pages/RiskAnalysisApproveThankYouPage/RiskAnalysisApproveThankYou.page'
import RiskAnalysisCompilePage from '@/pages/RiskAnalysisCompilePage/RiskAnalysisCompile.page'
import RiskAnalysisDetailsPage from '@/pages/RiskAnalysisDetailsPage/RiskAnalysisDetails.page'
import RiskAnalysisInfoCompilePage from '@/pages/RiskAnalysisInfoCompilePage/RiskAnalysisInfoCompile.page'
import RiskAnalysisListPage from '@/pages/RiskAnalysisListPage/RiskAnalysisList.page'
import RiskAnalysisRejectThankYouPage from '@/pages/RiskAnalysisRejectThankYouPage/RiskAnalysisRejectThankYou.page'

import { z } from 'zod'
import { AuthHooks } from '@/api/auth'
import { ProviderSaturationRatePage } from '@/pages/ProviderSaturationRatePage'
import ProviderEServiceMonitoringConsumersPage from '@/pages/ProviderEServiceMonitoringConsumersPage/ProviderEServiceMonitoringConsumers.page'
import { isLocalIdentitySelectionEnabled } from '@/config/local-development'
import { ProviderEServiceMonitoringArchivingVersionsConsumersPage } from '@/pages/ProviderEServiceMonitoringArchivingVersionsConsumersPage'

const languages = ['it', 'en'] as const
export const AllowedLanguage = z.enum(languages)

const LocalIdentitySelectionPage = isLocalIdentitySelectionEnabled
  ? React.lazy(() => import('@/pages/LocalIdentitySelectionPage/LocalIdentitySelection.page'))
  : undefined

const localDevelopmentRoutes = [
  ...(LocalIdentitySelectionPage
    ? languages.map((language) => ({
        path: `/${language}/local-identity-selection/`,
        element: <LocalIdentitySelectionPage language={language} />,
      }))
    : []),
]

const LandingByRole = () => {
  const { isReviewer } = AuthHooks.useJwt()
  return isReviewer ? (
    <components.Redirect to="SUBSCRIBE_RISK_ANALYSIS_LIST" />
  ) : (
    <components.Redirect to="SUBSCRIBE_CATALOG_LIST" />
  )
}

const RouterErrorPage = () => {
  const error = useRouteError()

  return (
    <Box sx={{ p: 8 }}>
      <ErrorPage error={error} resetErrorBoundary={() => window.location.reload()} />
    </Box>
  )
}

const producerDashboardRoute = (element: React.ReactElement) =>
  FEATURE_FLAG_PRODUCER_DASHBOARD ? { element } : { redirect: 'PROVIDE_ESERVICE_LIST' as const }

export const { routes, reactRouterDOMRoutes, hooks, components, utils } = new InteropRouterBuilder<
  LangCode,
  UserProductRole,
  { hideSideNav: boolean }
>({
  languages,
})
  .addRoute({
    key: 'LOGOUT',
    path: '/logout',
    element: <LogoutPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'TOS',
    path: '/termini-di-servizio',
    element: <TOSPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'PRIVACY_POLICY',
    path: '/privacy-policy',
    element: <PrivacyPolicyPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_CREATE',
    path: '/erogazione/e-service/crea/',
    element: <ProviderEServiceCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_EDIT',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/modifica',
    element: <ProviderEServiceCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_SUMMARY',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/modifica/riepilogo',
    element: <ProviderEServiceSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_PUBLISH_THANK_YOU',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_MANAGE',
    path: '/erogazione/e-service/:eserviceId/:descriptorId',
    element: <ProviderEServiceDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    // Monitoring-origin alias: nested under PROVIDE_ESERVICE_MANAGE so breadcrumbs derive from the URL.
    key: 'PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/fruitori/:consumerId',
    element: <ProviderDashboardConsumerEServiceDetail origin="monitoring" />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_MONITORING_CONSUMERS',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/consumi-previsti',
    element: <ProviderEServiceMonitoringConsumersPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD',
    path: '/erogazione/panoramica',
    element: <ProviderDashboardPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMERS',
    path: '/erogazione/panoramica/fruitori',
    element: <ProviderDashboardConsumerList />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMER_DETAIL_LEGACY',
    path: '/erogazione/panoramica/fruitori/dettaglio',
    redirect: 'PROVIDE_DASHBOARD_CONSUMERS',
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMER_DETAIL',
    path: '/erogazione/panoramica/fruitori/:consumerId',
    element: <ProviderDashboardConsumerDetail />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    // Dashboard-origin alias: nested under PROVIDE_DASHBOARD_CONSUMER_DETAIL so breadcrumbs derive from the URL.
    key: 'PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL',
    path: '/erogazione/panoramica/fruitori/:consumerId/e-service/:eserviceId/:descriptorId',
    element: <ProviderDashboardConsumerEServiceDetail origin="dashboard" />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_SATURATION_RATE',
    path: '/erogazione/panoramica/tasso-di-saturazione',
    element: <ProviderSaturationRatePage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_MONITORING_ARCHIVING_VERSIONS_CONSUMERS',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/versioni-in-archiviazione',
    element: <ProviderEServiceMonitoringArchivingVersionsConsumersPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_LIST',
    path: '/erogazione/e-service',
    element: <ProviderEServiceListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    // Monitoring-origin alias: nested under PROVIDE_ESERVICE_MANAGE so breadcrumbs derive from the URL.
    key: 'PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/fruitori/:consumerId',
    ...producerDashboardRoute(<ProviderDashboardConsumerEServiceDetail origin="monitoring" />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD',
    path: '/erogazione/panoramica',
    ...producerDashboardRoute(<ProviderDashboardPage />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMERS',
    path: '/erogazione/panoramica/fruitori',
    ...producerDashboardRoute(<ProviderDashboardConsumerList />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMER_DETAIL_LEGACY',
    path: '/erogazione/panoramica/fruitori/dettaglio',
    redirect: FEATURE_FLAG_PRODUCER_DASHBOARD
      ? 'PROVIDE_DASHBOARD_CONSUMERS'
      : 'PROVIDE_ESERVICE_LIST',
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_DASHBOARD_CONSUMER_DETAIL',
    path: '/erogazione/panoramica/fruitori/:consumerId',
    ...producerDashboardRoute(<ProviderDashboardConsumerDetail />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    // Dashboard-origin alias: nested under PROVIDE_DASHBOARD_CONSUMER_DETAIL so breadcrumbs derive from the URL.
    key: 'PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL',
    path: '/erogazione/panoramica/fruitori/:consumerId/e-service/:eserviceId/:descriptorId',
    ...producerDashboardRoute(<ProviderDashboardConsumerEServiceDetail origin="dashboard" />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_SATURATION_RATE',
    path: '/erogazione/panoramica/tasso-di-saturazione',
    ...producerDashboardRoute(<ProviderSaturationRatePage />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_MONITORING_ARCHIVING_VERSIONS_CONSUMERS',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/monitoraggio/versioni-in-archiviazione',
    ...producerDashboardRoute(<ProviderEServiceMonitoringArchivingVersionsConsumersPage />),
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_AGREEMENT_READ',
    path: '/erogazione/richieste/:agreementId',
    element: <ProviderAgreementDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_AGREEMENT_LIST',
    path: '/erogazione/richieste',
    element: <ProviderAgreementsListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_PURPOSE_LIST',
    path: '/erogazione/finalita',
    element: <ProviderPurposesListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_PURPOSE_DETAILS',
    path: '/erogazione/finalita/:purposeId',
    element: <ProviderPurposeDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CATALOG_VIEW',
    path: '/catalogo-e-service/:eserviceId/:descriptorId',
    element: <ConsumerEServiceDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'api', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CATALOG_LIST',
    path: '/catalogo-e-service',
    element: <ConsumerEServiceCatalogPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'api', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_ESERVICE_TEMPLATE_INSTANCES_GROUP',
    path: '/catalogo-e-service/:templateInstancesGroupId',
    element: <ConsumerEServiceTemplateInstancesGroupPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'api', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_CREATE',
    path: '/fruizione/finalita/crea',
    element: <ConsumerPurposeCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_EDIT',
    path: '/fruizione/finalita/:purposeId/modifica',
    element: <ConsumerPurposeEditPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_SUMMARY',
    path: '/fruizione/finalita/:purposeId/riepilogo',
    element: <ConsumerPurposeSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_PUBLISH_THANK_YOU',
    path: '/fruizione/finalita/:purposeId/feedback',
    element: <ConsumerPurposePublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_DETAILS',
    path: '/fruizione/finalita/:purposeId',
    element: <ConsumerPurposeDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_LIST',
    path: '/fruizione/finalita',
    element: <ConsumerPurposesListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_OPERATOR_EDIT',
    path: '/gestione-client/api-e-service/:clientId/operatori/:operatorId',
    element: <OperatorDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'security', 'support'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_KEY_EDIT',
    path: '/gestione-client/api-e-service/:clientId/chiavi/:kid',
    element: <KeyDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'security', 'support'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_CREATE',
    path: '/gestione-client/api-e-service/crea',
    element: <ConsumerClientCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_CREATE_THANK_YOU',
    path: '/gestione-client/api-e-service/:clientId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_EDIT',
    path: '/gestione-client/api-e-service/:clientId',
    element: <ConsumerClientManagePage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'SUBSCRIBE_CLIENT_LIST',
    path: '/gestione-client/api-e-service',
    element: <ConsumerClientListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'SUBSCRIBE_AGREEMENT_READ',
    path: '/fruizione/richieste/:agreementId',
    element: <ConsumerAgreementDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_AGREEMENT_CREATE_THANK_YOU',
    path: '/fruizione/richieste/:agreementId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_AGREEMENT_LIST',
    path: '/fruizione/richieste',
    element: <ConsumerAgreementsListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_AGREEMENT_EDIT',
    path: '/fruizione/richieste/:agreementId/modifica',
    element: <ConsumerAgreementCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M_CLIENT_OPERATOR_EDIT',
    path: '/gestione-client/api-interop/:clientId/operatori/:operatorId',
    element: <OperatorDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'security', 'support'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M_CLIENT_KEY_EDIT',
    path: '/gestione-client/api-interop/:clientId/chiavi/:kid',
    element: <KeyDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'security', 'support'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M_CLIENT_CREATE',
    path: '/gestione-client/api-interop/crea',
    element: <ConsumerClientCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M_CLIENT_CREATE_THANK_YOU',
    path: '/gestione-client/api-interop/:clientId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M_CLIENT_EDIT',
    path: '/gestione-client/api-interop/:clientId',
    element: <ConsumerClientManagePage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'SUBSCRIBE_INTEROP_M2M',
    path: '/gestione-client/api-interop',
    element: <ConsumerClientM2MListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'SUBSCRIBE',
    path: '/fruizione',
    redirect: 'SUBSCRIBE_AGREEMENT_LIST',
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security', 'api', 'viewer'],
  })
  .addRoute({
    key: 'PARTY_REGISTRY',
    path: '/aderente/anagrafica',
    element: <PartyRegistryPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'ASSISTENCE_PARTY_SELECTION',
    path: '/assistenza/scelta-ente',
    element: <AssistanceTenantSelectionPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'ASSISTENCE_PARTY_SELECTION_ERROR',
    path: '/assistenza/errore',
    element: <AssistanceTenantSelectionErrorPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'NOT_FOUND',
    path: '/404',
    element: <NotFoundPage />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'DEFAULT',
    path: '/',
    element: <LandingByRole />,
    public: true,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_DEBUG_VOUCHER',
    path: '/tool-sviluppo/debug-voucher',
    element: <ConsumerDebugVoucherPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'SIMULATE_GET_VOUCHER_API',
    path: '/tool-sviluppo/api-interop/simulazione-voucher',
    element: <ConsumerSimulateGetVoucherPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'SIMULATE_GET_VOUCHER_CONSUMER',
    path: '/tool-sviluppo/api-e-service/simulazione-voucher',
    element: <ConsumerSimulateGetVoucherPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'api', 'security'],
  })
  .addRoute({
    key: 'TENANT',
    path: '/aderente',
    redirect: 'PARTY_REGISTRY',
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'api', 'security', 'reviewer', 'viewer'],
  })
  .addRoute({
    key: 'TENANT_CERTIFIER',
    path: '/aderente/certificatore',
    element: <TenantCertifierPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'TENANT_CERTIFIER_ATTRIBUTE_DETAILS',
    path: '/aderente/certificatore/attributi/:attributeId',
    element: <TenantCertifierAttributeDetails />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_KEYCHAINS_LIST',
    path: '/erogazione/portachiavi',
    element: <ProviderKeychainsListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'PROVIDE_KEYCHAIN_CREATE',
    path: '/erogazione/portachiavi/crea',
    element: <ProviderKeychainCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'PROVIDE_KEYCHAIN_DETAILS',
    path: 'erogazione/portachiavi/:keychainId',
    element: <ProviderKeychainDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'PROVIDE_KEYCHAIN_USER_DETAILS',
    path: '/erogazione/portachiavi/:keychainId/user/:userId',
    element: <ProviderKeychainUserDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'PROVIDE_KEYCHAIN_PUBLIC_KEY_DETAILS',
    path: '/erogazione/portachiavi/:keychainId/chiavi-pubbliche/:keyId',
    element: <ProviderKeychainPublicKeyDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'DELEGATIONS',
    path: '/aderente/deleghe',
    element: <DelegationsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'CREATE_DELEGATION',
    path: '/aderente/deleghe/crea',
    element: <DelegationCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'DELEGATION_DETAILS',
    path: '/aderente/deleghe/:delegationId',
    element: <DelegationDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_CATALOG',
    path: '/erogazione/catalogo-template',
    element: <ProviderEServiceTemplatesCatalogPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_LIST',
    path: '/erogazione/template-eservice',
    element: <ProviderEServiceTemplatesListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE',
    path: '/erogazione',
    redirect: 'PROVIDE_ESERVICE_LIST',
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_PUBLISH_THANK_YOU',
    path: '/erogazione/template-eservice/:eServiceTemplateId/:eServiceTemplateVersionId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_DETAILS',
    path: '/erogazione/template-eservice/:eServiceTemplateId/:eServiceTemplateVersionId',
    element: <ProviderEServiceTemplateDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_ESERVICE_TEMPLATE_DETAILS',
    path: '/erogazione/catalogo-template/:eServiceTemplateId/:eServiceTemplateVersionId',
    element: <ConsumerEServiceTemplateDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_CREATE',
    path: '/erogazione/template-eservice/crea',
    element: <ProviderEServiceTemplateCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_EDIT',
    path: '/erogazione/template-eservice/:eServiceTemplateId/:eServiceTemplateVersionId/modifica',
    element: <ProviderEServiceTemplateCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_TEMPLATE_SUMMARY',
    path: '/erogazione/template-eservice/:eServiceTemplateId/:eServiceTemplateVersionId/modifica/riepilogo',
    element: <ProviderEServiceTemplateSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support', 'viewer'],
  })
  .addRoute({
    key: 'PROVIDE_ESERVICE_FROM_TEMPLATE_CREATE',
    path: '/erogazione/e-service/template-eservice/:eServiceTemplateId/crea',
    element: <ProviderEServiceFromTemplateCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'WATCH_RISK_ANALYSIS_FOR_ESERVICE',
    path: '/erogazione/e-service/:eserviceId/:descriptorId/finalita',
    element: <RiskAnalysisEServiceAssociatedPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support'],
  })
  .addRoute({
    key: 'DEVELOPER_TOOLS',
    path: '/tool-sviluppo',
    element: <DeveloperToolsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'support', 'security'],
  })
  .addRoute({
    key: 'RISK_ANALYSIS_EXPORTER_TOOL',
    path: '/tool-sviluppo/export-analisi-del-rischio',
    element: <RiskAnalysisExporterToolPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'api', 'support', 'security'],
  })
  .addRoute({
    key: 'CLIENT_MANAGEMENT',
    path: '/gestione-client',
    redirect: 'SUBSCRIBE_CLIENT_LIST',
    element: <ConsumerClientListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'security'],
  })
  .addRoute({
    key: 'NOTIFICATIONS',
    path: '/notifiche',
    element: <NotificationsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'api', 'security', 'reviewer'],
  })
  .addRoute({
    key: 'NOTIFICATIONS_CONFIG',
    path: '/notifiche/configurazione',
    element: <NotificationUserConfigPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'security', 'api', 'reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_LIST',
    path: '/fruizione/template-finalita',
    element: <ConsumerPurposeTemplateListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG',
    path: '/fruizione/catalogo-template-finalita',
    element: <ConsumerPurposeTemplateCatalogPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_DETAILS',
    path: 'fruizione/template-finalita/:purposeTemplateId',
    element: <ConsumerPurposeTemplateDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_PUBLISH_THANK_YOU',
    path: 'fruizione/template-finalita/:purposeTemplateId/feedback',
    element: <PublishThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG_DETAILS',
    path: 'fruizione/catalogo-template-finalita/:purposeTemplateId',
    element: <ConsumerPurposeTemplateCatalogDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['admin', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_SUMMARY',
    path: '/fruizione/template-finalita/:purposeTemplateId/modifica/riepilogo',
    element: <ConsumerPurposeTemplateSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'support', 'viewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_TEMPLATE_EDIT',
    path: '/fruizione/template-finalita/:purposeTemplateId/modifica',
    element: <ConsumerPurposeTemplateEditPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_CREATE_FROM_TEMPLATE',
    path: '/fruizione/finalita/:purposeTemplateId/crea',
    element: <ConsumerPurposeCreatePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin'],
  })
  .addRoute({
    key: 'SUBSCRIBE_PURPOSE_FROM_TEMPLATE_EDIT',
    path: '/fruizione/finalita/:purposeId/:purposeTemplateId/modifica',
    element: <ConsumerPurposeFromTemplateEditPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['admin', 'support'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_LIST',
    path: '/analisi-del-rischio',
    element: <RiskAnalysisListPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_INFO_COMPILE',
    path: '/analisi-del-rischio/:purposeId',
    element: <RiskAnalysisInfoCompilePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_DETAILS',
    path: '/analisi-del-rischio/:purposeId/dettaglio',
    element: <RiskAnalysisDetailsPage />,
    public: false,
    hideSideNav: false,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_COMPILE',
    path: '/analisi-del-rischio/:purposeId/compilazione',
    element: <RiskAnalysisCompilePage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_SUMMARY',
    path: '/analisi-del-rischio/:purposeId/compilazione/riepilogo',
    element: <RiskAnalysisSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_APPROVAL_SUCCESS',
    path: '/analisi-del-rischio/:purposeId/conferma',
    element: <RiskAnalysisApproveThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_APPROVAL',
    path: '/analisi-del-rischio/:purposeId/approvazione',
    element: <RiskAnalysisSummaryPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .addRoute({
    key: 'SUBSCRIBE_RISK_ANALYSIS_REJECTION_SUCCESS',
    path: '/analisi-del-rischio/:purposeId/rifiuto',
    element: <RiskAnalysisRejectThankYouPage />,
    public: false,
    hideSideNav: true,
    authLevels: ['reviewer'],
  })
  .build()

export type RouteKey = InferRouteKey<typeof routes>

export const routerRoutes = [
  {
    errorElement: <RouterErrorPage />,
    children: [
      ...localDevelopmentRoutes,
      { element: <RoutesWrapper />, children: reactRouterDOMRoutes },
      { path: '/', element: <LandingByRole /> },
      { path: '/*', element: <components.Redirect to="NOT_FOUND" /> },
    ],
  },
]

let router: ReturnType<typeof createBrowserRouter> | undefined

export function getRouter() {
  router ??= createBrowserRouter(routerRoutes, { basename: '/ui' })
  return router
}
