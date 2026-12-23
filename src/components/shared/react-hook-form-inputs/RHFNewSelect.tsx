import React, { useId, useMemo } from 'react'
import { Box, type SelectChangeEvent } from '@mui/material'
import type { MISelectOption } from '@pagopa/mui-italia'
import { MIChip, MISelect, type MISelectProps } from '@pagopa/mui-italia'
import { Controller, useFormContext } from 'react-hook-form'
import type { ControllerProps } from 'react-hook-form/dist/types'
import { useTranslation } from 'react-i18next'
import { mapValidationErrorMessages } from '@/utils/form.utils'

export type RHFNewSelectProps = Omit<
  MISelectProps,
  'onChange' | 'label' | 'value' | 'options' | 'ref'
> & {
  name: string
  options: MISelectOption[]
  label?: string
  rules?: ControllerProps['rules']
  onValueChange?: (value: string | number | Array<string | number>) => void
  infoLabel?: string
  selectAllLabel?: string
}

export const RHFNewSelect: React.FC<RHFNewSelectProps> = ({
  name,
  options,
  label,
  rules,
  onValueChange,
  disabled,
  infoLabel,
  selectAllLabel,
  ...props
}) => {
  const { control } = useFormContext()
  const { t } = useTranslation()
  const errorId = useId()
  const infoId = useId()

  const { formState } = useFormContext()
  const errorMessage = formState.errors[name]?.message as string | undefined
  const isError = Boolean(errorMessage)
  const conditionalRules = mapValidationErrorMessages(rules, t)

  const hasSelectAll = Boolean(props.multiple && selectAllLabel)
  // MISelect has no select-all: it is a pseudo-option whose value never collides with a real one.
  const selectAllValue = useMemo(() => {
    let sentinel = '__select_all__'
    while (options.some((option) => option.value === sentinel)) sentinel += '_'
    return sentinel
  }, [options])
  const enabledValues = useMemo(
    () => options.filter((option) => !option.disabled).map((option) => option.value),
    [options]
  )
  const selectOptions = useMemo(
    () =>
      hasSelectAll
        ? [
            { value: selectAllValue, label: selectAllLabel, disabled: enabledValues.length === 0 },
            ...options,
          ]
        : options,
    [hasSelectAll, selectAllValue, selectAllLabel, enabledValues, options]
  )

  return (
    <Controller
      name={name}
      control={control}
      rules={conditionalRules}
      render={({ field: { ref, onChange, value } }) => {
        const selectedValues: Array<string | number> = Array.isArray(value) ? value : []
        const allSelected =
          hasSelectAll &&
          enabledValues.length > 0 &&
          enabledValues.every((enabled) => selectedValues.includes(enabled))

        const commit = (next: string | number | Array<string | number>) => {
          onChange(next)
          onValueChange?.(next)
        }

        const handleChange = (e: SelectChangeEvent<unknown>) => {
          // MISelect values come from the string or number options, or their array in multiple mode.
          const next = e.target.value as string | number | Array<string | number>
          if (!hasSelectAll || !Array.isArray(next)) return commit(next)

          // The pseudo-option is shown as selected only when every enabled option is: a change of
          // its presence means it was toggled. Disabled selections are always preserved.
          const selectAllToggled = next.includes(selectAllValue) !== allSelected
          if (!selectAllToggled) return commit(next.filter((v) => v !== selectAllValue))

          const preserved = selectedValues.filter((v) => !enabledValues.includes(v))
          commit(allSelected ? preserved : [...preserved, ...enabledValues])
        }

        const renderSelectAwareChips = (selected: unknown) => {
          if (!Array.isArray(selected)) return null
          const readOnly = disabled || props.readOnly
          return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected
                .filter((v) => v !== selectAllValue)
                .map((v) => {
                  const option = options.find((o) => o.value === v) ?? { value: v, label: `${v}` }
                  return (
                    <MIChip
                      key={v}
                      label={option.label}
                      disabled={readOnly}
                      aria-label={props.getChipDeleteAriaLabel?.(option)}
                      onMouseDown={(e) => e.stopPropagation()}
                      onDelete={
                        readOnly
                          ? undefined
                          : (e) => {
                              e.stopPropagation()
                              commit(selectedValues.filter((current) => current !== v))
                            }
                      }
                    />
                  )
                })}
            </Box>
          )
        }

        return (
          <MISelect
            {...props}
            fullWidth={props.fullWidth ?? true}
            value={
              props.multiple
                ? allSelected
                  ? [...selectedValues, selectAllValue]
                  : selectedValues
                : (value ?? '')
            }
            renderValue={hasSelectAll ? (props.renderValue ?? renderSelectAwareChips) : undefined}
            id={name}
            inputRef={ref}
            helperText={infoLabel}
            label={label ?? null}
            options={selectOptions}
            onChange={handleChange}
            disabled={disabled}
            error={isError || props.error}
            required={Boolean(rules?.required) || props.required}
            aria-describedby={
              [props['aria-describedby'], infoLabel && infoId, errorMessage && errorId]
                .filter(Boolean)
                .join(' ') || undefined
            }
            aria-invalid={isError}
          />
        )
      }}
    />
  )
}
