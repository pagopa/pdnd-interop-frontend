import React from 'react'
import {
  Accordion as MUIAccordion,
  AccordionDetails,
  AccordionSummary,
  Paper,
  Typography,
  Box,
  Skeleton,
  Divider,
  Stack,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { MIChip } from '@pagopa/mui-italia'

type SummaryAccordionStatusChip = {
  label: string
  color: 'warning' | 'success' | 'error'
}

type SummaryAccordionProps = {
  headline: string
  title: string
  children: React.ReactNode
  defaultExpanded?: boolean
  statusChip?: SummaryAccordionStatusChip
}
export const SummaryAccordion: React.FC<SummaryAccordionProps> = ({
  headline,
  title,
  children,
  defaultExpanded,
  statusChip,
}) => {
  const id = React.useId()

  // When there is no content, render only the header (no expand affordance, no body).
  const hideBody = children == null

  return (
    <Paper elevation={8} sx={{ borderRadius: 4, overflow: 'hidden' }}>
      <MUIAccordion
        disableGutters
        defaultExpanded={defaultExpanded}
        expanded={hideBody ? false : undefined}
        sx={{
          '.MuiAccordionSummary-root': {
            alignItems: 'center',
          },
        }}
      >
        <AccordionSummary
          expandIcon={hideBody ? undefined : <ExpandMoreIcon color="primary" />}
          aria-controls={`panel-content-${id}`}
          id={`panel-header-${id}`}
          sx={{
            px: 4,
            alignItems: 'end',
            py: 1.5,
            ...(hideBody && { cursor: 'default', '&:hover': { backgroundColor: 'transparent' } }),
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <Stack direction="row" alignItems="center">
              <Typography variant="subtitle2">{headline}</Typography>
              <Typography sx={{ ml: 1 }} variant="h6">
                {title}
              </Typography>
            </Stack>
            {statusChip && (
              <MIChip label={statusChip.label} color={statusChip.color} sx={{ mr: 3 }} />
            )}
          </Box>
        </AccordionSummary>
        {!hideBody && (
          <AccordionDetails sx={{ px: 4, pb: 3 }}>
            <Divider sx={{ mb: 3, mt: -1 }} />
            {children}
          </AccordionDetails>
        )}
      </MUIAccordion>
    </Paper>
  )
}

export const SummaryAccordionSkeleton: React.FC = () => {
  return <Skeleton variant="rectangular" height={114} sx={{ borderRadius: 4 }} component="div" />
}
