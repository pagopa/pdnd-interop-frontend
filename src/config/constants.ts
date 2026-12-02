import { SELFCARE_PRODUCT_ID, type InteropFEConfigs } from './env'
import { DOCUMENTATION_URL } from '@/config/env'
import type { GracePeriodDays } from '@/api/api.generatedTypes'

export const DEFAULT_LANG = 'it'
export const STORAGE_KEY_SESSION_TOKEN = 'token'
export const SIDENAV_WIDTH = 340
export const MOCK_TOKEN = import.meta.env.REACT_APP_MOCK_TOKEN

export const LANGUAGES = {
  it: { it: 'Italiano', en: 'Inglese' },
  en: { it: 'Italian', en: 'English' },
} as const

export const pagoPaLink = {
  label: 'PagoPA S.p.A.',
  href: 'https://www.pagopa.it',
  ariaLabel: 'Vai al sito di PagoPA S.p.A.',
  title: 'Vai al sito di PagoPA S.p.A.',
}
export const assistanceLink = `https://selfcare.pagopa.it/assistenza?productId=${SELFCARE_PRODUCT_ID}`
export const attributesHelpLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/attributi`
export const certifiedAttributesHelpLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/attributi/gli-attributi-piu-utilizzati`
export const verifyVoucherGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/utilizzare-i-voucher`
export const getUseCaseLink = (lang: 'it' | 'en', slug: string) =>
  `https://api.gov.it/${lang}/${lang === 'it' ? 'esempi-pratici' : 'use-cases'}/${slug}`
export const manageEServiceGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-per-lerogatore/come-integrare-unapi`
export const importExportEServiceGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/e-service`
export const implementAndManageEServiceGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/operazioni-e-ciclo-di-vita`
export const voucherVerificationGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-per-lerogatore/come-verificare-la-validita-di-un-voucher-bearer`
export const interfaceVerificationGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-generali/come-verificare-lintegrita-di-un-documento`
export const purposeUpgradeGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/soglie-e-approvazioni`
export const agreementUpgradeGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-per-il-fruitore/come-aggiornare-una-richiesta-di-fruizione`
export const clientKeyGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/client-e-materiale-crittografico/operazioni`
export const generateKeyGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-per-il-fruitore/come-generare-il-corredo-crittografico-e-caricare-una-chiave-pubblica`
export const payloadVerificationGuideLink = `${DOCUMENTATION_URL}/tutorial/tutorial-per-lerogatore/come-verificare-la-validita-di-un-voucher-bearer`
export const apiGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/api-esposte-da-pdnd`
export const delegationGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/deleghe`
export const delegationEServiceGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/deleghe/delega-per-la-fruizione`
export const openApiCheckerLink = 'https://italia.github.io/api-oas-checker/'
export const schemaEditorLink = 'https://schema.gov.it/schema-editor'
export const asyncExchangeGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/scambi-di-dati-asincroni`
export const eserviceNamingBestPracticeLink =
  'https://italia.github.io/pdnd-guida-nomenclatura-eservice/'
export const keychainGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/utilizzare-i-voucher/garanzia-dellintegrita-della-risposta`
export const keychainSetupGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/portachiavi`
export const implementAndManageEServiceTemplateLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/template-e-service/operazioni-e-ciclo-di-vita`
export const updateEserviceInstanceLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/template-e-service/relazione-tra-template-e-istanza`
export const purposeTemplateGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/template-finalita/relazione-tra-template-e-finalita`
export const archiveEserviceGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/operazioni-e-ciclo-di-vita`
export const archivingGuideLink = `${DOCUMENTATION_URL}/riferimenti-tecnici/e-service/archiviazione`
export const eserviceIntegrationGuideLink =
  'https://docs.pagopa.it/interoperabilita-1/manuale-operativo/e-service'

export const GRACE_PERIOD_DAYS_OPTIONS = [
  30, 60, 90, 120,
] as const satisfies readonly GracePeriodDays[]
export const DEFAULT_GRACE_PERIOD_DAYS: GracePeriodDays = 60
export const GRACE_PERIOD_DAYS_LOWER_THAN_DESCRIPTOR_ERROR_CODE = '001-0070'
export const userRolesGuideLink = `${DOCUMENTATION_URL}/per-iniziare/primo-accesso-e-configurazione-iniziale`
export const notificationGuideLink = `https://developer.pagopa.it/pdnd-interoperabilita/guides/manuale-operativo-pdnd-interoperabilita/v1.0/riferimenti-tecnici/notifiche`
export const notificationMailChangeLink =
  'https://developer.pagopa.it/pdnd-interoperabilita/guides/manuale-operativo-pdnd-interoperabilita/v1.0/tutorial/tutorial-generali/come-modificare-la-mail-associata-allutenza'

export const SH_ESERVICES_TO_HIDE_TEMP: Partial<Record<InteropFEConfigs['STAGE'], Array<string>>> =
  {
    ATT: ['9b6993ee-60e3-4901-9a32-e6987d690ec4'],
    UAT: [
      '7ab0a0fc-7d22-4007-b2f3-fddd68fe2f17',
      'e8c087eb-627b-4488-a9b7-65b70fd1301b',
      '407edf51-23b5-462b-af6e-128bbaa4d9ff',
      '3b0fbe47-2e2c-4d8b-9cff-b2381c92d003',
      '260e45e1-9a61-49d6-8b6d-da0643da68ac',
      'a2b84a6e-34cf-44ca-85a4-de21fd232668',
      '6b14c622-dad2-44ea-82bc-2dd4010364d5',
      '03c34a8a-a79a-4928-9afc-8647eefabdb1',
    ],
  }
export const apiV2GuideLink =
  'https://developer.pagopa.it/pdnd-interoperabilita/guides/pdnd-manuale-operativo/manuale-operativo/api-esposte-da-pdnd-interoperabilita'

export const SIGNALHUB_GUIDE_URL =
  'https://developer.pagopa.it/pdnd-interoperabilita/guides/manuale-operativo-signal-hub'

export const apiV2DocLink = 'https://developer.pagopa.it/pdnd-interoperabilita/api/pdnd-core-v2/'
export const apiV3DocLink = 'https://developer.pagopa.it/it/pdnd-interoperabilita/api/PDND-core-v3'

export const apiSignalhubPushLink =
  'https://developer.pagopa.it/pdnd-interoperabilita/api/signal-hub-push-v1/'
export const apiSignalhubPullLink =
  'https://developer.pagopa.it/pdnd-interoperabilita/api/signal-hub-pull-v1/'

export const ESERVICE_TEMPLATE_NAME_MAX_LENGTH = 45
export const INSTANCE_LABEL_MAX_LENGTH = 12

export const CLIENT_ASSERTION_TYP = 'dpop+jwt'
export const CLIENT_ASSERTION_ALG = 'RS256'
export const CLIENT_ASSERTION_HTM = 'POST'
export const VOUCHER_FIRST_DPOP_FILENAME = 'create_dpop_proof_auth_server'
export const VOUCHER_SECOND_DPOP_FILENAME = 'create_dpop_proof_resource_server'
export const ESERVICE_DESCRIPTION_MAX_LENGTH = 400

export const PREFETCH_STALE_TIME = 60_000
