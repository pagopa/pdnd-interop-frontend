import '@tanstack/react-query'
import type { DialogDescriptionLink } from '@/types/dialog.types'
import type { ElementType } from 'react'

declare module '@tanstack/react-query' {
  interface ConfirmationDialogMeta {
    title: string | ((variables: unknown) => string)
    description?: string | ((variables: unknown) => string)
    descriptionLink?: DialogDescriptionLink
    proceedLabel?: string
    proceedIcon?: ElementType
    checkbox?: string
  }

  interface MutationMeta {
    loadingLabel?: string | ((variables: unknown) => string)
    successToastLabel?: string | ((data: unknown, variables: unknown, context: unknown) => string)
    errorToastLabel?: string | ((error: unknown, variables: unknown, context: unknown) => string)
    skipErrorToastDetails?:
      | boolean
      | ((error: unknown, variables: unknown, context: unknown) => boolean)
    confirmationDialog?: ConfirmationDialogMeta | Array<ConfirmationDialogMeta>
    skipActiveQueriesPolling?: boolean
  }

  interface Register {
    mutationMeta: MutationMeta
  }
}
