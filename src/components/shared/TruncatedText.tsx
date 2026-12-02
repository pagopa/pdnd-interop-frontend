import React from 'react'
import { Tooltip, Typography, type TypographyProps } from '@mui/material'

type TruncatedTextProps = Pick<TypographyProps, 'variant' | 'color'> & {
  children: string | undefined
}

/**
 * Renders a single line of text truncated with an ellipsis, showing the full text
 * in a tooltip (on hover, focus or touch) only when it is actually clipped.
 */
export const TruncatedText: React.FC<TruncatedTextProps> = ({ children, variant, color }) => {
  const [isTruncated, setIsTruncated] = React.useState(false)

  // Check if the text is truncated so it can show the tooltip
  const checkOverflow = (event: React.SyntheticEvent<HTMLElement>) => {
    const element = event.currentTarget
    setIsTruncated(element.scrollWidth > element.clientWidth)
  }

  return (
    <Tooltip title={isTruncated ? children : ''} describeChild arrow placement="top">
      <Typography
        variant={variant}
        color={color}
        noWrap
        tabIndex={children ? 0 : undefined}
        onMouseEnter={checkOverflow}
        onFocus={checkOverflow}
        onTouchStart={checkOverflow}
      >
        {children}
      </Typography>
    </Tooltip>
  )
}
