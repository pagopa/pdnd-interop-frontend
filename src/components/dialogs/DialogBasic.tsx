import React from 'react'
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Link,
  Typography,
} from '@mui/material'
import { Trans, useTranslation } from 'react-i18next'
import type { DialogBasicProps, DialogNavigationProps } from '@/types/dialog.types'
import { useNavigate, type RouteKey } from '@/router'
import { useDialog } from '@/stores'
import { useIsActionDisabledBySupport } from '@/hooks/useIsActionDisabledBySupport'

export const DialogBasic: React.FC<DialogBasicProps> = (props) => {
  const disabled = useIsActionDisabledBySupport(props.disabled)
  return <DialogConfirmation {...props} disabled={disabled} />
}

export const DialogNavigation: React.FC<DialogNavigationProps> = ({ destination, ...props }) => {
  const navigate = useNavigate()
  const handleProceed = () => {
    const routeNavigate = navigate as (
      routeKey: RouteKey,
      options?: {
        params?: Record<string, string>
        urlParams?: Record<string, string>
      }
    ) => void
    const navigateOptions = destination.urlParams ? { urlParams: destination.urlParams } : undefined
    const routeConfig = destination.params
      ? { ...navigateOptions, params: destination.params }
      : navigateOptions

    routeNavigate(destination.to, routeConfig)
  }

  return <DialogConfirmation {...props} onProceed={handleProceed} />
}

const DialogConfirmation: React.FC<Omit<DialogBasicProps, 'type'>> = ({
  title = 'Conferma azione',
  description,
  descriptionLink,
  onProceed,
  onCancel,
  cancelLabel,
  proceedLabel,
  proceedIcon: ProceedIcon,
  disabled = false,
  maxWidth,
  checkbox,
}) => {
  const ariaLabelId = React.useId()
  const ariaDescriptionId = React.useId()
  const { closeDialog } = useDialog()
  const { t: tCommon } = useTranslation('common', { keyPrefix: 'actions' })
  const [isCheckboxChecked, setIsCheckboxChecked] = React.useState<boolean>(false)
  const isProceedDisabled = disabled || (!!checkbox && !isCheckboxChecked)

  const handleCancel = () => {
    onCancel?.()
    closeDialog()
  }

  const handleProceed = () => {
    onProceed()
    closeDialog()
  }

  const handleCheckBoxChange = () => {
    setIsCheckboxChecked((prev) => {
      return !prev
    })
  }

  return (
    <Dialog
      open
      onClose={handleCancel}
      aria-labelledby={ariaLabelId}
      {...(description ? { 'aria-describedby': ariaDescriptionId } : {})}
      maxWidth={maxWidth}
      fullWidth
    >
      <DialogTitle id={ariaLabelId}>{title}</DialogTitle>

      {description && (
        <DialogContent id={ariaDescriptionId}>
          <Trans
            components={{
              strong: <Typography component="span" variant="inherit" fontWeight={600} />,
              p: (
                <Typography
                  component="p"
                  variant="inherit"
                  sx={{ '&:not(:last-of-type)': { mb: 2 } }}
                />
              ),
              1: descriptionLink ? (
                <Link href={descriptionLink.href} target="_blank" rel="noreferrer" />
              ) : (
                <React.Fragment />
              ),
            }}
          >
            {description}
          </Trans>
        </DialogContent>
      )}
      {checkbox && (
        <FormControlLabel
          key={'confirmationCheckbox'}
          value={isCheckboxChecked}
          onChange={handleCheckBoxChange}
          control={<Checkbox />}
          label={checkbox}
          sx={{ mx: 1 }}
        />
      )}

      <DialogActions>
        <Button variant="outlined" onClick={handleCancel}>
          {cancelLabel ?? tCommon('cancel')}
        </Button>
        <Button
          variant="contained"
          onClick={handleProceed}
          disabled={isProceedDisabled}
          startIcon={ProceedIcon && <ProceedIcon />}
        >
          {proceedLabel ?? tCommon('confirm')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
