import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { Box } from '@mui/material'
import { theme } from '@pagopa/mui-italia'

/** Loaded, successful empty table results; surrounding filters remain outside this panel. */
export function EmptyTableState({ message }: Readonly<{ message: string }>) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        ...theme.typography.body2,
        display: 'flex',
        minHeight: 200,
        border: '8px solid',
        borderColor: theme.colors.neutral.grey[100],
        borderRadius: 0,
        bgcolor: 'background.paper',
        padding: '6px 16px',
        flexDirection: 'column',
        justifyContent: 'center',
        textAlign: 'center',
        color: 'text.secondary',
        fontWeight: 600,
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'center', py: '7px', mb: 1, color: '#BCC2D6' }}>
        <ErrorOutlineIcon sx={{ width: '1.25rem', height: '1.25rem' }} />
      </Box>
      <Box sx={{ py: '8px', minWidth: 0, overflow: 'auto' }}>{message}</Box>
    </Box>
  )
}
