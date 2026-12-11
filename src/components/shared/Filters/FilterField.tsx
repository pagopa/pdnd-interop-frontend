import type {
  AutocompleteFilterFieldOptions,
  DatepickerFilterFieldOptions,
  NumericFilterFieldOptions,
  SelectFilterFieldOptions,
  TenantAutocompleteFilterFieldOptions,
  FilterField as TFilterField,
} from '@/types/filters.types'
import { match } from 'ts-pattern'
import {
  RHFNewAutocompleteSingle,
  RHFNewAutocompleteMultiple,
  RHFNewSelect,
  RHFNewSwitch,
  RHFNewTextField,
  RHFTenantAutoCompleteField,
} from '../react-hook-form-inputs'
import { RHFDatePicker } from '../react-hook-form-inputs/RHFDatePicker'
import { theme } from '@pagopa/interop-fe-commons'

type FilterFieldProps = {
  field: TFilterField
}

export const FilterField: React.FC<FilterFieldProps> = ({ field }) => {
  return match(field.type)
    .with('freetext', () => {
      return (
        <RHFNewTextField
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: theme.palette.background.paper,
            },
          }}
          name={field.name}
          label={field.label}
        />
      )
    })
    .with('numeric', () => {
      return (
        <RHFNewTextField
          name={field.name}
          label={field.label}
          type="number"
          inputProps={{
            min: (field as NumericFilterFieldOptions).min,
            max: (field as NumericFilterFieldOptions).max,
          }}
        />
      )
    })
    .with('boolean', () => {
      return (
        <RHFNewSwitch
          name={field.name}
          label={field.label}
          description={field.description}
          sx={{
            pl: '1.125rem',
            m: '0 !important',
          }}
        />
      )
    })
    .with('datepicker', () => {
      return (
        <RHFDatePicker
          name={field.name}
          label={field.label}
          minDate={(field as DatepickerFilterFieldOptions).minDate}
          maxDate={(field as DatepickerFilterFieldOptions).maxDate}
        />
      )
    })
    .with('select-single', () => {
      return (
        <RHFNewSelect
          name={field.name}
          label={field.label}
          options={(field as SelectFilterFieldOptions).options}
        />
      )
    })
    .with('select-multiple', () => {
      return (
        <RHFNewSelect
          multiple
          selectAllLabel={(field as SelectFilterFieldOptions).selectAllLabel}
          name={field.name}
          label={field.label}
          options={(field as SelectFilterFieldOptions).options}
        />
      )
    })
    .with('autocomplete-single', () => {
      return (
        <RHFNewAutocompleteSingle
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: `${theme.palette.background.paper} !important`,
            },
          }}
          name={field.name}
          label={field.label}
          options={(field as AutocompleteFilterFieldOptions).options}
          showSelectionCountOnly={true}
          onInputChange={(value) =>
            (field as AutocompleteFilterFieldOptions)?.onTextInputChange?.(value)
          }
        />
      )
    })
    .with('autocomplete-multiple', () => {
      return (
        <RHFNewAutocompleteMultiple
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: `${theme.palette.background.paper} !important`,
            },
          }}
          name={field.name}
          label={field.label}
          showSelectionCountOnly={true}
          options={(field as AutocompleteFilterFieldOptions).options}
          onInputChange={(value) => {
            ;(field as AutocompleteFilterFieldOptions).onTextInputChange?.(value)
          }}
        />
      )
    })
    .with('autocomplete-tenant-multiple', () => {
      return (
        <RHFTenantAutoCompleteField
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: `${theme.palette.background.paper} !important`,
            },
          }}
          multiple={true}
          name={field.name}
          label={field.label}
          options={(field as TenantAutocompleteFilterFieldOptions).options}
          onInputChange={(value) => {
            ;(field as TenantAutocompleteFilterFieldOptions).onTextInputChange?.(value)
          }}
        />
      )
    })
    .with('autocomplete-tenant-single', () => {
      return (
        <RHFTenantAutoCompleteField
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: `${theme.palette.background.paper} !important`,
            },
          }}
          multiple={false}
          name={field.name}
          label={field.label}
          options={(field as TenantAutocompleteFilterFieldOptions).options}
          onInputChange={(value) => {
            ;(field as TenantAutocompleteFilterFieldOptions).onTextInputChange?.(value)
          }}
        />
      )
    })
    .exhaustive()
}
