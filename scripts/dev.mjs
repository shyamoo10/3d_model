#!/usr/bin/env node
import { spawn } from 'node:child_process'

const isWindows = process.platform === 'win32'
const processes = []
let shuttingDown = false

function start(label, command, args) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: isWindows,
    env: process.env,
  })
  processes.push(child)
  child.on('exit', (code) => {
    if (shuttingDown) return
    shuttingDown = true
    for (const other of processes) {
      if (other !== child && !other.killed) other.kill('SIGTERM')
    }
    process.exitCode = code ?? 0
  })
  child.on('error', (error) => {
    console.error(`[dev] ${label} failed to start:`, error.message)
  })
  return child
}

console.log('[dev] API on :8787 · client on :3000')
start('api', 'npx', ['tsx', 'watch', 'server/index.ts'])
start('client', 'npx', ['vite'])

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    shuttingDown = true
    for (const child of processes) if (!child.killed) child.kill('SIGTERM')
    process.exit(0)
  })
}
