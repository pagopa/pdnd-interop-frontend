import { useTranslation } from 'react-i18next'
import type { MIChipProps } from '@pagopa/mui-italia'
import type { TokenGenerationValidationEntry } from '@/api/api.generatedTypes'

type StandardMIChipProps = Extract<MIChipProps, { onDelete?: never }>

export function useGetDebugVoucherResultChipProps(
  step?: TokenGenerationValidationEntry
): Pick<StandardMIChipProps, 'label' | 'color'> | undefined {
  const { t } = useTranslation('voucher', { keyPrefix: 'consumerDebugVoucher.result' })

  if (!step) {
    return
  }

  if (step.result === 'PASSED') {
    return {
      label: t('chipLabel.passed'),
      color: 'success',
    }
  }

  if (step.result === 'SKIPPED') {
    return {
      label: t('chipLabel.skipped'),
      color: 'warning',
    }
  }

  if (step.result === 'FAILED') {
    return {
      label: t('chipLabel.failed', {
        count: step.failures.length,
      }),
      color: 'error',
    }
  }
}
