import type {
  Agreement,
  RequesterCertifiedAttribute,
  CompactPurposeEService,
  CompactDescriptor,
  DelegationKind,
  TenantKind,
  TargetTenantKind,
  CompactUser,
  RiskAnalysisReviewMode,
  CatalogEServiceDescriptor,
} from '@/api/api.generatedTypes'
import type {
  EServiceAgreement,
  EServiceConsumer,
} from '@/pages/ConsumerEServiceDetailsPage/hooks/useActions'
import type { NavigationTarget, RouteKey } from '@/router'
import type { DialogProps as MUIDialogProps } from '@mui/material'
import type { ElementType } from 'react'

export type DialogContent = {
  title: string
  description?: string
}

export type DialogDescriptionLink = {
  href: string
}

export type DialogDefaultProps = {
  maxWidth?: MUIDialogProps['maxWidth']
}

export type DialogProps =
  | DialogBasicProps
  | DialogNavigationProps
  | DialogAttributeDetailsProps
  | DialogSessionExpiredProps
  | DialogRejectAgreementProps
  | DialogUpgradeAgreementVersionProps
  | DialogDeleteOperatorProps
  | DialogDeleteAnnotationProps
  | DialogRemoveOperatorFromClientProps
  | DialogRevokeCertifiedAttributeProps
  | DialogClonePurposeProps
  | DialogRejectPurposeVersionProps
  | DialogSetTenantMailProps
  | DialogRemoveUserFromKeychainProps
  | DialogDeleteProducerKeychainKeyProps
  | DialogAcceptDelegationProps
  | DialogRejectDelegationProps
  | DialogRevokeDelegationProps
  | DialogRejectDelegatedVersionDraftProps
  | DialogTenantKindEserviceTemplateProps
  | DialogTenantKindPurposeTemplateProps
  | DialogRequestPurposeApprovalProps
  | DialogRequestRiskAnalysisCompilationProps
  | DialogEditRiskAnalysisAssignmentProps
  | DialogApproveRiskAnalysisProps
  | DialogRejectRiskAnalysisProps
  | DialogShowEserviceVersionsListProps
  | DialogArchiveEserviceProps
  | DialogCancelEserviceArchivingProps
  | DialogSuspendArchivingEserviceProps
  | DialogReactivateArchivingEserviceProps
  | DialogSuspendArchivingDescriptorProps
  | DialogReactivateArchivingDescriptorProps
  | DialogArchiveVersionProps
  | DialogCancelVersionArchivingProps
  | DialogBlockArchivingRequestProps
  | DialogDelegatorConfirmArchivingProps
  | DialogDelegatorRejectArchivingProps
  | DialogCreateAgreementProps
  | DialogEditAgreementProps
  | DialogInspectAgreementProps
  | DialogUpdateAgreementProps
  | DialogConfirmUpdateAgreementProps
  | DialogConfirmCreateAgreementProps

export type DialogAttributeDetailsProps = {
  type: 'showAttributeDetails'
  attribute: { id: string; name: string }
}

export type DialogSessionExpiredProps = {
  type: 'sessionExpired'
}

export type DialogBasicProps = DialogDefaultProps & {
  type: 'basic'
  title: string
  description?: string
  descriptionLink?: DialogDescriptionLink
  cancelLabel?: string
  proceedLabel?: string
  proceedIcon?: ElementType
  onProceed: VoidFunction
  onCancel?: VoidFunction
  disabled?: boolean
  checkbox?: string
}

// Navigation confirmations cannot execute arbitrary (potentially mutating) callbacks.
export type DialogNavigationProps = Pick<
  DialogBasicProps,
  'title' | 'description' | 'cancelLabel' | 'proceedLabel' | 'maxWidth'
> & {
  type: 'navigation'
  destination: NavigationTarget
}

export type DialogRejectAgreementProps = {
  type: 'rejectAgreement'
  agreementId: string
}

export type DialogUpgradeAgreementVersionProps = {
  type: 'upgradeAgreementVersion'
  agreement: Agreement
  hasMissingAttributes: boolean
}

export type DialogDeleteOperatorProps = {
  type: 'deleteOperator'
  selfcareId: string
  userId: string
}

export type DialogDeleteAnnotationProps = {
  type: 'deleteAnnotation'
  onProceed: () => void
}

export type DialogRemoveOperatorFromClientProps = {
  type: 'removeOperatorFromClient'
  clientId: string
  userId: string
}

export type DialogRevokeCertifiedAttributeProps = {
  type: 'revokeCertifiedAttribute'
  attribute: RequesterCertifiedAttribute
}

export type DialogClonePurposeProps = {
  type: 'clonePurpose'
  purposeId: string
  eservice: CompactPurposeEService
}

export type DialogRejectPurposeVersionProps = {
  type: 'rejectPurposeVersion'
  purposeId: string
  versionId: string
  isChangePlanRequest: boolean
}

export type DialogSetTenantMailProps = {
  type: 'setTenantMail'
}

export type DialogRemoveUserFromKeychainProps = {
  type: 'removeUserFromKeychain'
  keychainId: string
  userId: string
}

export type DialogDeleteProducerKeychainKeyProps = {
  type: 'deleteProducerKeychainKey'
  keychainId: string
  keyId: string
}

export type DialogAcceptDelegationProps = {
  type: 'acceptDelegation'
  delegationId: string
  delegationKind: DelegationKind
}

export type DialogRejectDelegationProps = {
  type: 'rejectDelegation'
  delegationId: string
  delegationKind: DelegationKind
}

export type DialogRevokeDelegationProps = {
  type: 'revokeDelegation'
  delegationId: string
  eserviceName: string
  delegateName: string
  delegationKind: DelegationKind
}

export type DialogRejectDelegatedVersionDraftProps = {
  type: 'rejectDelegatedVersionDraft'
  eserviceId: string
  descriptorId: string
}

export type DialogTenantKindEserviceTemplateProps = {
  type: 'tenantKindEServiceTemplate'
  onConfirm: (tenantKind: TenantKind) => void
}

export type DialogTenantKindPurposeTemplateProps = {
  type: 'tenantKindPurposeTemplate'
  onConfirm: (tenantKind: TargetTenantKind, handlesPersonalData: boolean) => void | Promise<void>
}

export type DialogRequestPurposeApprovalProps = {
  type: 'requestPurposeApproval'
  reviewers: Array<CompactUser>
  onConfirm: VoidFunction
}

export type DialogRequestRiskAnalysisCompilationProps = {
  type: 'requestRiskAnalysisCompilation'
  purposeId: string
  reviewerIds: string[]
  reviewerNames: string[]
  hasRiskAnalysis: boolean
}

export type DialogEditRiskAnalysisAssignmentProps = {
  type: 'editRiskAnalysisAssignment'
  /** Review mode currently persisted on the purpose. */
  fromMode: RiskAnalysisReviewMode
  /** Review mode the admin is about to save. */
  toMode: RiskAnalysisReviewMode
  /** Full names of the reviewers added on top of the persisted ones. */
  addedReviewerNames: string[]
  /** Full names of the persisted reviewers the admin is dropping. */
  removedReviewerNames: string[]
  onConfirm: VoidFunction
}

export type DialogApproveRiskAnalysisProps = {
  type: 'approveRiskAnalysis'
  purposeId: string
  metadataVersionToSign: number
}

export type DialogRejectRiskAnalysisProps = {
  type: 'rejectRiskAnalysis'
  purposeId: string
}

export type DialogShowEserviceVersionsListProps = {
  type: 'showEserviceVersionsList'
  eserviceId: string
  eserviceName: string
  descriptors: CompactDescriptor[]
  activeDescriptor?: CompactDescriptor
  routeKey: Extract<RouteKey, 'SUBSCRIBE_CATALOG_VIEW' | 'PROVIDE_ESERVICE_MANAGE'>
}

export type DialogArchiveEserviceProps = {
  type: 'archiveEservice'
  eserviceId: string
  isDelegate?: boolean
  delegatorName?: string
}

export type DialogCancelEserviceArchivingProps = {
  type: 'cancelEserviceArchiving'
  eserviceId: string
  isDelegate?: boolean
  delegatorName?: string
  archivingApproved?: boolean
  archivingDate?: string
}

export type DialogSuspendArchivingEserviceProps = {
  type: 'suspendArchivingEservice'
  eserviceId: string
  descriptorId: string
}

export type DialogReactivateArchivingEserviceProps = {
  type: 'reactivateArchivingEservice'
  eserviceId: string
  descriptorId: string
}

export type DialogSuspendArchivingDescriptorProps = {
  type: 'suspendArchivingDescriptor'
  eserviceId: string
  descriptorId: string
}

export type DialogReactivateArchivingDescriptorProps = {
  type: 'reactivateArchivingDescriptor'
  eserviceId: string
  descriptorId: string
}

export type DialogArchiveVersionProps = {
  type: 'archiveVersion'
  eserviceId: string
  descriptorId: string
  isDelegate?: boolean
  delegatorName?: string
}

export type DialogCancelVersionArchivingProps = {
  type: 'cancelVersionArchiving'
  eserviceId: string
  descriptorId: string
  isDelegate?: boolean
  delegatorName?: string
  archivingApproved?: boolean
  archivingDate?: string
}

export type DialogBlockArchivingRequestProps = {
  type: 'blockArchivingRequest'
}

export type DialogDelegatorConfirmArchivingProps = {
  type: 'delegatorConfirmArchiving'
  eserviceId: string
  descriptorId?: string
  delegatedName: string
  gracePeriodDays: number
}

export type DialogDelegatorRejectArchivingProps = {
  type: 'delegatorRejectArchiving'
  eserviceId: string
  descriptorId?: string
  delegatedName: string
}

export type DialogCreateAgreementProps = {
  type: 'createAgreement'
  eserviceId: string
  descriptorId: string
  consumers: EServiceConsumer[]
}

export type DialogEditAgreementProps = {
  type: 'editAgreement'
  consumers: EServiceConsumer[]
  agreements: EServiceAgreement[]
}

export type DialogInspectAgreementProps = {
  type: 'inspectAgreement'
  consumers: EServiceConsumer[]
  agreements: EServiceAgreement[]
}

export type DialogUpdateAgreementProps = {
  type: 'updateAgreement'
  eserviceId: string
  descriptorId: string
  consumers: EServiceConsumer[]
  agreements: EServiceAgreement[]
}

export type DialogConfirmUpdateAgreementProps = {
  type: 'confirmUpdateAgreement'
  agreement: EServiceAgreement
  descriptor: CatalogEServiceDescriptor
}

export type DialogConfirmCreateAgreementProps = {
  type: 'confirmCreateAgreement'
  eserviceId: string
  consumerId: string
  descriptorId: string
  producerId: string
}
