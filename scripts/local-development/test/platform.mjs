import { it } from 'vitest'

// The frontend runtime verifies process ownership via /proc and serializes commands with flock, so it only works on Linux (the dev container).
export const itLinux = it.skipIf(process.platform !== 'linux')
