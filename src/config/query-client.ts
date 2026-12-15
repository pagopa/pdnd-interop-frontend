import type { ElementType } from 'react'
import { useDialogStore, useLoadingOverlayStore, useToastNotificationStore } from '@/stores'
import { useErrorDataStore } from '@/stores/error-data.store'
import { clearExponentialInterval, setExponentialInterval } from '@/utils/common.utils'
import { NotFoundError } from '@/utils/errors.utils'
import type { Problem } from '@/api/api.generatedTypes'
import {
  type Mutation,
  type QueryClientConfig,
  type MutationMeta,
  type ConfirmationDialogMeta,
  QueryClient,
} from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import type { DialogDescriptionLink } from '@/types/dialog.types'
import configuredI18n from 'i18next'
import { isLocalIdentitySelectionEnabled } from './local-development'

// 1000, 2000, 4000, 8000, 16000, with a maximum of 30 seconds
const exponentialBackoffRetry = (attemptIndex: number) => {
  return Math.min(1000 * 2 ** attemptIndex, 30 * 1000)
}

const getShowToast = () => useToastNotificationStore.getState().showToast
const getShowOverlay = () => useLoadingOverlayStore.getState().showOverlay
const getHideOverlay = () => useLoadingOverlayStore.getState().hideOverlay
const getOpenDialog = () => useDialogStore.getState().openDialog
const getSetErrorData = () => useErrorDataStore.getState().setErrorData

const getBackendProblem = (error: unknown): Problem | undefined => {
  if (error instanceof NotFoundError) return error.problem
  return isAxiosError<Problem>(error) ? error.response?.data : undefined
}

/** Shows the backend `userMessage` when available, otherwise the fallback label. */
export const showBackendErrorToast = (
  error: unknown,
  fallbackLabel?: string,
  skipDetails = false
) => {
  const problem = getBackendProblem(error)
  const errorToastLabel =
    (skipDetails ? fallbackLabel : (problem?.userMessage ?? fallbackLabel)) ||
    configuredI18n.t('error:default.title')
  const correlationId = problem?.correlationId
  const errorCode = problem?.errors?.[0]?.code
  if (correlationId && errorCode) {
    getSetErrorData()(correlationId, errorCode)
  }
  getShowToast()(errorToastLabel, 'error', skipDetails ? undefined : correlationId)
}

const resolveMeta = (query: {
  mutation: Mutation<unknown, unknown, unknown>
  data?: unknown
  error?: unknown
  variables?: unknown
  context?: unknown
}) => {
  const { mutation, data, error, variables, context } = query
  const meta: MutationMeta = mutation.meta ?? {}

  const loadingLabel =
    typeof meta.loadingLabel === 'function' ? meta.loadingLabel(variables) : meta.loadingLabel

  const successToastLabel =
    typeof meta.successToastLabel === 'function'
      ? meta.successToastLabel(data, variables, context)
      : meta.successToastLabel

  const fallbackLabel =
    typeof meta.errorToastLabel === 'function'
      ? meta.errorToastLabel(error, variables, context)
      : meta.errorToastLabel

  const skipErrorToastDetails =
    typeof meta.skipErrorToastDetails === 'function'
      ? meta.skipErrorToastDetails(error, variables, context)
      : meta.skipErrorToastDetails

  const errorToastLabel =
    (skipErrorToastDetails
      ? fallbackLabel
      : (getBackendProblem(error)?.userMessage ?? fallbackLabel)) ?? undefined

  const resolveConfirmationDialog = (confirmationDialog: ConfirmationDialogMeta) => {
    const title =
      typeof confirmationDialog.title === 'function'
        ? confirmationDialog.title(variables)
        : confirmationDialog.title

    const description =
      typeof confirmationDialog.description === 'function'
        ? confirmationDialog.description(variables)
        : confirmationDialog.description

    return {
      title,
      description,
      descriptionLink: confirmationDialog.descriptionLink,
      proceedLabel: confirmationDialog.proceedLabel,
      proceedIcon: confirmationDialog.proceedIcon,
      checkbox: confirmationDialog.checkbox,
    }
  }

  const confirmationDialog = Array.isArray(meta.confirmationDialog)
    ? meta.confirmationDialog.map(resolveConfirmationDialog)
    : meta.confirmationDialog
      ? resolveConfirmationDialog(meta.confirmationDialog)
      : undefined

  return {
    loadingLabel,
    successToastLabel,
    errorToastLabel,
    skipErrorToastDetails,
    confirmationDialog,
    skipActiveQueriesPolling: meta.skipActiveQueriesPolling,
  }
}

const waitForUserConfirmation = (confirmationDialog: {
  title: string
  description?: string
  descriptionLink?: DialogDescriptionLink
  proceedLabel?: string
  proceedIcon?: ElementType
  checkbox?: string
}) => {
  return new Promise((resolve) => {
    getOpenDialog()({
      type: 'basic',
      title: confirmationDialog.title,
      description: confirmationDialog.description,
      descriptionLink: confirmationDialog.descriptionLink,
      proceedLabel: confirmationDialog.proceedLabel,
      proceedIcon: confirmationDialog.proceedIcon,
      checkbox: confirmationDialog.checkbox,
      onProceed: () => {
        resolve(true)
      },
      onCancel: () => {
        resolve(false)
      },
    })
  })
}

/**
 * Error thrown when a mutation is cancelled by the user in the confirmation dialog.
 */
export class CancellationError extends Error {
  constructor() {
    super('Mutation cancelled')
  }
}

export const queryClientConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      throwOnError: true,
      retryDelay: exponentialBackoffRetry,
      // LocalSessionGuard reconciles the identity before a reset can trigger
      // application queries with the previous tenant's token on focus/reconnect.
      ...(isLocalIdentitySelectionEnabled
        ? { refetchOnWindowFocus: false, refetchOnReconnect: false }
        : {}),
    },
    mutations: {
      throwOnError: false,
      retry: (attemptIndex, error) => {
        /**
         * Retry only on 404 error mutation. This is needed
         * for eventual consistency reasons.
         */
        if (error instanceof NotFoundError) {
          return attemptIndex < 4
        }
        return false
      },
      retryDelay: exponentialBackoffRetry,
    },
  },
}

const queryClient = new QueryClient(queryClientConfig)
const mutationCache = queryClient.getMutationCache()

/**
 * Due to the backend's eventual consistency, after each mutation success, all the active queries are polled.
 * This variable contains the instance id of the active exponential interval.
 * */
let activeQueriesPollingIntervalId: string | undefined

const requestPolling = () => {
  const refetchActiveQueries = () => {
    queryClient.refetchQueries({ type: 'active', stale: true })
  }

  clearExponentialInterval(activeQueriesPollingIntervalId)
  activeQueriesPollingIntervalId = setExponentialInterval(refetchActiveQueries, 20 * 1000)
}

mutationCache.config.onMutate = async (variables, mutation) => {
  const meta = resolveMeta({ mutation, variables })
  if (meta.confirmationDialog) {
    const confirmationDialogs = Array.isArray(meta.confirmationDialog)
      ? meta.confirmationDialog
      : [meta.confirmationDialog]

    for (const confirmationDialog of confirmationDialogs) {
      const confirmed = await waitForUserConfirmation(confirmationDialog)
      if (!confirmed) return Promise.reject(new CancellationError())
    }
  }
  if (meta.loadingLabel) getShowOverlay()(meta.loadingLabel)
}

mutationCache.config.onSuccess = (data, variables, context, mutation) => {
  const meta = resolveMeta({ mutation, data, variables, context })
  if (meta.successToastLabel) getShowToast()(meta.successToastLabel, 'success')
  if (!meta.skipActiveQueriesPolling) requestPolling()
}

mutationCache.config.onError = (error, variables, context, mutation) => {
  // If the error is due to the user cancelling the mutation, do nothing.
  if (error instanceof CancellationError) return

  const meta = resolveMeta({ mutation, error, variables, context })
  showBackendErrorToast(error, meta.errorToastLabel, meta.skipErrorToastDetails)
}

mutationCache.config.onSettled = (data, error, variables, context, mutation) => {
  const meta = resolveMeta({ mutation, data, error, variables, context })
  if (meta.loadingLabel) getHideOverlay()()
}

export { queryClient }
