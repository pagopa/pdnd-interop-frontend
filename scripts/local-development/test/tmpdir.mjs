import { realpathSync } from 'node:fs'
import { tmpdir as osTmpdir } from 'node:os'

// On macOS os.tmpdir() is under the /var symlink (/private/var): code that compares real paths would fail.
export const tmpdir = () => realpathSync(osTmpdir())
