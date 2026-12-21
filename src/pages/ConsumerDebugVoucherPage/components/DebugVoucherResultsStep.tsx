import React from 'react'
import { Button, Stack, Typography } from '@mui/material'
import { MIChip } from '@pagopa/mui-italia'
import RightArrowIcon from '@mui/icons-material/ChevronRight'
import { useDebugVoucherContext } from '../DebugVoucherContext'
import { useTranslation } from 'react-i18next'
import { useGetDebugVoucherResultChipProps } from '../hooks/useGetDebugVoucherResultChipProps'
import type {
  TokenGenerationValidationEntry,
  TokenGenerationValidationSteps,
} from '@/api/api.generatedTypes'

type ResultStepProps = {
  step: TokenGenerationValidationEntry
  stepKey: keyof TokenGenerationValidationSteps
}

export const DebugVoucherResultsStep: React.FC<ResultStepProps> = ({ step, stepKey }) => {
  const { t } = useTranslation('voucher', {
    keyPrefix: 'consumerDebugVoucher.result.stepSection.step',
  })

  const chipProps = useGetDebugVoucherResultChipProps(step)

  const { setDebugVoucherStepDrawer, stepOrder } = useDebugVoucherContext()

  const handleClick = () => {
    setDebugVoucherStepDrawer({ isOpen: true, selectedStep: [stepKey, step] })
  }

  const index = stepOrder.indexOf(stepKey) + 1

  return (
    <Button
      disableRipple
      variant="naked"
      sx={{
        border: 1,
        borderColor: 'background.default',
        borderRadius: '4px',
        p: 2,
        justifyContent: 'space-between',
      }}
      onClick={handleClick}
    >
      <Typography component={'span'} variant="body1" fontWeight={600} textAlign="left">
        {t(`label.${stepKey}`, { index })}
      </Typography>
      <Stack direction="row" justifyContent="end" spacing={2}>
        {chipProps && (
          <MIChip
            label={chipProps.label}
            color={chipProps.color}
            sx={{
              '& .MuiChip-label': {
                whiteSpace: 'pre',
              },
            }}
          />
        )}
        <RightArrowIcon />
      </Stack>
    </Button>
  )
}
