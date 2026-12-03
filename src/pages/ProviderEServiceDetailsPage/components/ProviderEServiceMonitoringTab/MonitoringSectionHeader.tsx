import { Stack, Typography } from '@mui/material'
import type { TypographyProps } from '@mui/material/Typography'

type MonitoringSectionHeaderProps = {
  id: string
  title: string
  description: string
  action?: React.ReactNode
  descriptionTypographyProps?: TypographyProps
}

/** Section heading matching the dashboard page header hierarchy, with an optional side action. */
export function MonitoringSectionHeader({
  id,
  title,
  description,
  action,
  descriptionTypographyProps,
}: Readonly<MonitoringSectionHeaderProps>) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'flex-start', sm: 'flex-start' }}
      spacing={2}
    >
      <Stack spacing={1}>
        <Typography id={id} component="h2" variant="h5">
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary" {...descriptionTypographyProps}>
          {description}
        </Typography>
      </Stack>
      {action}
    </Stack>
  )
}
