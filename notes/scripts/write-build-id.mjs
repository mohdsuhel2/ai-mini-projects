#!/usr/bin/env node
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const id = process.env.NEXT_PUBLIC_APP_BUILD_ID?.trim() || 'development'
const target = join(root, 'public', 'build-id.txt')

writeFileSync(target, `${id}\n`, 'utf8')
console.log(`wrote build-id.txt (${id})`)