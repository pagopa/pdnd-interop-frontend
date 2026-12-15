import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AgreementServices } from './agreement.services'
import type { AgreementPayload, AgreementSubmissionPayload } from '../api.generatedTypes'
import { apiGuideLink } from '@/config/constants'
import type { ConfirmationDialogMeta } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import SendIcon from '@mui/icons-material/Send'

const getAsyncExchangeConfirmationDialog = (
  t: TFunction<'mutations-feedback', 'agreement.submitDraft'>
): ConfirmationDialogMeta => ({
  title: t('confirmDialog.asyncExchange.title'),
  description: t('confirmDialog.asyncExchange.description'),
  descriptionLink: {
    href: apiGuideLink,
  },
  checkbox: t('confirmDialog.asyncExchange.checkbox'),
  proceedLabel: t('confirmDialog.asyncExchange.proceedLabel'),
  proceedIcon: SendIcon,
})

function useCreateDraft(hasConfirmationDialog = true, isAsyncExchange = false) {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.createDraft' })
  const { t: tSubmitDraft } = useTranslation('mutations-feedback', {
    keyPrefix: 'agreement.submitDraft',
  })

  const createDraftConfirmationDialog: ConfirmationDialogMeta = {
    title: t('confirmDialog.title'),
    description: (variables: unknown) => {
      const eserviceName =
        typeof variables === 'object' &&
        variables !== null &&
        'eserviceName' in variables &&
        typeof variables.eserviceName === 'string'
          ? variables.eserviceName
          : undefined
      const eserviceVersion =
        typeof variables === 'object' &&
        variables !== null &&
        'eserviceVersion' in variables &&
        typeof variables.eserviceVersion === 'string'
          ? variables.eserviceVersion
          : undefined

      return t('confirmDialog.description', {
        name: eserviceName,
        version: eserviceVersion,
      })
    },
    proceedLabel: t('confirmDialog.proceedLabel'),
  }

  return useMutation({
    mutationFn: ({
      eserviceId,
      descriptorId,
      delegationId,
    }: {
      eserviceName: string
      eserviceVersion: string | undefined
    } & AgreementPayload) =>
      AgreementServices.createDraft({ eserviceId, descriptorId, delegationId }),
    meta: {
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: isAsyncExchange
        ? getAsyncExchangeConfirmationDialog(tSubmitDraft)
        : hasConfirmationDialog
          ? createDraftConfirmationDialog
          : undefined,
    },
  })
}

function useSubmitDraft(isDelegated = false) {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.submitDraft' })
  const submitConfirmationDialog = {
    title: t('confirmDialog.title'),
    description: (variables: unknown) => {
      const delegatorName =
        typeof variables === 'object' &&
        variables !== null &&
        'delegatorName' in variables &&
        typeof variables.delegatorName === 'string'
          ? variables.delegatorName
          : undefined

      return isDelegated
        ? t('confirmDialog.description.isDelegated', {
            delegatorName,
          })
        : t('confirmDialog.description.default')
    },
  }

  const confirmationDialog = [...(isDelegated ? [submitConfirmationDialog] : [])]

  return useMutation({
    mutationFn: ({
      agreementId,
      consumerNotes,
    }: {
      delegatorName: string | undefined
    } & {
      agreementId: string
    } & AgreementSubmissionPayload) =>
      AgreementServices.submitDraft({ agreementId, consumerNotes }),
    meta: {
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: confirmationDialog.length > 0 ? confirmationDialog : undefined,
    },
  })
}

function useSubmitToOwnEService(hasConfirmationDialog = true) {
  const { t } = useTranslation('mutations-feedback', {
    keyPrefix: 'agreement.submitToOwnEService',
  })

  return useMutation({
    mutationFn: AgreementServices.submitToOwnEService,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: hasConfirmationDialog
        ? {
            title: t('confirmDialog.title'),
            description: t('confirmDialog.description'),
          }
        : undefined,
    },
  })
}

function useDeleteDraft() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.deleteDraft' })
  return useMutation({
    mutationFn: AgreementServices.deleteDraft,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: {
        title: t('confirmDialog.title'),
        description: t('confirmDialog.description'),
      },
    },
  })
}

function useUpdateDraft() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.updateDraft' })
  return useMutation({
    mutationFn: AgreementServices.updateDraft,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
    },
  })
}

function useUploadDraftDocument() {
  const { t } = useTranslation('mutations-feedback', {
    keyPrefix: 'agreement.uploadDraftDocument',
  })
  return useMutation({
    mutationFn: AgreementServices.uploadDraftDocument,
    meta: {
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
    },
  })
}

function useDeleteDraftDocument() {
  const { t } = useTranslation('mutations-feedback', {
    keyPrefix: 'agreement.deleteDraftDocument',
  })
  return useMutation({
    mutationFn: AgreementServices.deleteDraftDocument,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
    },
  })
}

function useActivate(mutationFn: typeof AgreementServices.approve) {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.activate' })
  return useMutation({
    mutationFn,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: {
        title: t('confirmDialog.title'),
        description: t('confirmDialog.description'),
      },
    },
  })
}

function useApprove() {
  return useActivate(AgreementServices.approve)
}

function useUnsuspend() {
  return useActivate(AgreementServices.unsuspend)
}

function useReject() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.reject' })
  return useMutation({
    mutationFn: AgreementServices.reject,
    meta: {
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
    },
  })
}

function useClone() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.clone' })
  return useMutation({
    mutationFn: AgreementServices.clone,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: {
        title: t('confirmDialog.title'),
        description: t('confirmDialog.description'),
      },
    },
  })
}

function useSuspend() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.suspend' })
  return useMutation({
    mutationFn: AgreementServices.suspend,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: {
        title: t('confirmDialog.title'),
        description: t('confirmDialog.description'),
      },
    },
  })
}

function useArchive() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.archive' })
  return useMutation({
    mutationFn: AgreementServices.archive,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
      confirmationDialog: {
        title: t('confirmDialog.title'),
        description: t('confirmDialog.description'),
      },
    },
  })
}

function useUpgrade() {
  const { t } = useTranslation('mutations-feedback', { keyPrefix: 'agreement.upgrade' })
  return useMutation({
    mutationFn: AgreementServices.upgrade,
    meta: {
      successToastLabel: t('outcome.success'),
      errorToastLabel: t('outcome.error'),
      loadingLabel: t('loading'),
    },
  })
}

export const AgreementMutations = {
  useCreateDraft,
  useSubmitDraft,
  useSubmitToOwnEService,
  useDeleteDraft,
  useUpdateDraft,
  useUploadDraftDocument,
  useDeleteDraftDocument,
  useApprove,
  useUnsuspend,
  useReject,
  useSuspend,
  useArchive,
  useUpgrade,
  useClone,
}
