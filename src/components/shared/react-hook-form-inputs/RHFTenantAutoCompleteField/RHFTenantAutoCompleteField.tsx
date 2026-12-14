import React from 'react'
import { Typography } from '@mui/material'
import { useFormContext } from 'react-hook-form'
import isEqual from 'lodash/isEqual'
import { MISingleDropdownItem } from '@pagopa/mui-italia/components/MISingleDropdownItem'
import type { CompactOrganization, CompactTenant } from '@/api/api.generatedTypes'
import {
  formatHierarchyWithoutParentRoot,
  formatTenantHierarchy,
  getRootTenantFromHierarchy,
} from '@/utils/tenant.utils'
import RHFNewAutocompleteBase, {
  type RHFNewAutocompleteBaseProps,
} from '../RHFNewAutocomplete/RHFNewAutocompleteBase'
import { AVATAR_BASEPATH } from '@/config/env'
import { MIAvatar } from '@pagopa/mui-italia'
import type { InputChangeReason } from '@pagopa/mui-italia/components/Autocomplete/Autocomplete.types'

export type RHFTenantAutoCompleteFieldProps = Omit<
  RHFNewAutocompleteBaseProps<CompactTenant | CompactOrganization, boolean>,
  'options' | 'onChange' | 'value' | 'getOptionLabel' | 'renderOption' | 'setInternalState'
> & {
  options: Array<CompactTenant | CompactOrganization>
  /** Defaults to false. When true, multiple tenants can be selected and the form value is an array of ids. */
  multiple?: boolean
}

const tenantLevelClampSx = {
  display: '-webkit-box',
  overflow: 'hidden',
  overflowWrap: 'anywhere',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
} as const

function TenantOption({ tenant }: { tenant: CompactTenant | CompactOrganization }) {
  const title = formatHierarchyWithoutParentRoot(tenant, tenant.parentTenants)
  const tenantRoot = getRootTenantFromHierarchy(tenant.parentTenants)

  const logoUrl = tenant.selfcareId
    ? `${AVATAR_BASEPATH}/institutions/${tenant.selfcareId}/logo.png`
    : undefined
  return (
    <MISingleDropdownItem
      value={tenant.id}
      leftSlot={<MIAvatar size="small" alt={title} src={logoUrl} />}
      sx={(theme) => ({
        width: `calc(100% + ${theme.spacing(4)})`,
        marginLeft: theme.spacing(-2),
      })}
      centralSlot={
        <>
          <Typography
            component="span"
            variant="body1"
            title={title}
            sx={[
              tenantLevelClampSx,
              (theme) => ({
                fontSize: theme.typography.pxToRem(16),
                lineHeight: theme.typography.pxToRem(22),
                fontWeight: theme.typography.fontWeightMedium,
              }),
            ]}
          >
            {title}
          </Typography>
          {tenantRoot && (
            <Typography
              component="span"
              variant="caption"
              title={tenantRoot}
              sx={[
                tenantLevelClampSx,
                (theme) => ({
                  color: theme.palette.text.secondary,
                  fontSize: theme.typography.pxToRem(14),
                  fontWeight: theme.typography.fontWeightRegular,
                  lineHeight: theme.typography.pxToRem(20),
                }),
              ]}
            >
              {tenantRoot}
            </Typography>
          )}
        </>
      }
    />
  )
}

export function RHFTenantAutoCompleteField({
  options,
  multiple = false,
  ...props
}: RHFTenantAutoCompleteFieldProps) {
  const { watch } = useFormContext()
  const watchedValue = watch(props.name) as string[] | string | null | undefined

  const [internalState, setInternalState] = React.useState<
    Array<CompactTenant | CompactOrganization> | CompactTenant | CompactOrganization | null
  >(multiple ? [] : null)

  React.useEffect(() => {
    setInternalState((currentState) => {
      const currentOptions = Array.isArray(currentState)
        ? currentState
        : currentState
          ? [currentState]
          : []

      const resolve = (selectedValue: string): CompactTenant | CompactOrganization =>
        options.find(({ id }) => id === selectedValue) ??
        currentOptions.find(({ id }) => id === selectedValue) ?? {
          id: selectedValue,
          name: selectedValue,
        }

      const selectedValues = Array.isArray(watchedValue)
        ? watchedValue
        : watchedValue
          ? [watchedValue]
          : []

      const nextState = multiple
        ? selectedValues.map(resolve)
        : selectedValues[0]
          ? resolve(selectedValues[0])
          : null

      return isEqual(currentState, nextState) ? currentState : nextState
    })
  }, [options, watchedValue, multiple])

  // In single mode the library does not derive the input text from the value, so it is controlled here
  const selectedLabel =
    !multiple && internalState && !Array.isArray(internalState)
      ? formatTenantHierarchy(internalState.name, internalState.parentTenants)
      : ''
  const [typedText, setTypedText] = React.useState<{
    forLabel: string
    text: string
    reason: InputChangeReason
  } | null>(null)
  const inputValue = typedText?.forLabel === selectedLabel ? typedText.text : selectedLabel

  return (
    <RHFNewAutocompleteBase<CompactTenant | CompactOrganization, boolean>
      {...props}
      {...(multiple
        ? {}
        : {
            inputValue,
            handleFiltering:
              props.handleFiltering ??
              ((availableOptions, state) => {
                const isSelectedLabel =
                  selectedLabel !== '' &&
                  state.inputValue === selectedLabel &&
                  (typedText?.forLabel !== selectedLabel || typedText.reason === 'selectOption')

                if (isSelectedLabel || !state.inputValue) return availableOptions

                const search = state.inputValue.toLowerCase()
                return availableOptions.filter((option) =>
                  state.getOptionLabel(option).toLowerCase().includes(search)
                )
              }),
            onInputChange: (text, reason) => {
              setTypedText({ forLabel: selectedLabel, text, reason })
              props.onInputChange?.(text, reason)
            },
          })}
      multiple={multiple}
      options={options}
      //a11y: accessibility label for the autocomplete field
      getOptionLabel={(tenant) => formatTenantHierarchy(tenant.name, tenant.parentTenants)}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      getOptionValue={(data) =>
        Array.isArray(data) ? data.map((tenant) => tenant.id) : (data?.id ?? null)
      }
      value={internalState}
      showSelectionCountOnly={multiple}
      setInternalState={setInternalState}
      renderOption={(tenant) => <TenantOption tenant={tenant} />}
    />
  )
}
