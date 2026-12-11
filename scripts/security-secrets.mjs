import { execFile } from 'node:child_process'
import { lstat, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const git = async (...args) => (await exec('git', args, { encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 })).stdout
const rules = {
  'private-key': /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  'github-token': /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/,
  'aws-access-key': /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  'google-api-key': /\bAIza[0-9A-Za-z_-]{35}\b/,
  'provider-secret': /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/,
  'stripe-live-secret': /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/,
  'credential-url': /(?:mysql|postgres(?:ql)?|mongodb(?:\+srv)?|redis):\/\/[^\s/:]+:[^\s@]+@/i,
  'credential-assignment': /(?:api[_-]?key|access[_-]?token|client[_-]?secret|password|database_url)\s*[:=]\s*["'][^"'\s]{8,}["']/i,
}
const matches = []
const sensitivePaths = []
let textScans = 0
let skippedBinaryOrLarge = 0
function inspectPath(file, ref) {
  if (/(?:^|\/)\.env(?:$|\.(?!example$))|\.(?:pem|key|p12)$/.test(file)) sensitivePaths.push({ file, ref })
}
function scan(content, file, ref = 'worktree') {
  if (content.length > 1_000_000 || content.subarray(0, 8000).includes(0)) { skippedBinaryOrLarge++; return }
  textScans++
  const text = content.toString('utf8')
  for (const [rule, pattern] of Object.entries(rules)) {
    const match = pattern.exec(text)
    if (match) matches.push({ file, ref, rule, line: text.slice(0, match.index).split('\n').length })
  }
}
const revisions = (await git('rev-list', '--all', '--reflog')).toString().trim().split('\n').filter(Boolean)
const seen = new Set()
for (const ref of revisions) {
  const entries = (await git('ls-tree', '-rz', ref)).toString().split('\0').filter(Boolean)
  for (const entry of entries) {
    const [metadata, file] = entry.split('\t')
    const oid = metadata.split(' ')[2]
    inspectPath(file, ref.slice(0, 7))
    if (seen.has(oid)) continue
    seen.add(oid)
    scan(await git('cat-file', 'blob', oid), file, ref.slice(0, 7))
  }
}
const worktree = (await git('ls-files', '--cached', '--others', '--exclude-standard', '-z')).toString().split('\0').filter(Boolean)
for (const file of worktree) {
  const stat = await lstat(file).catch(() => null)
  if (stat) inspectPath(file, 'worktree')
  if (stat?.isFile()) scan(await readFile(file), file)
}
async function scanBuild(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) await scanBuild(file)
    else if (entry.isFile()) {
      inspectPath(file, 'build')
      scan(await readFile(file), file, 'build')
    }
  }
}
await scanBuild('dist')
console.log(JSON.stringify({ method: 'Bounded known-pattern scan; binary and >1 MB files skipped. Not proof of absence of all secrets.', commits: revisions.length, uniqueHistoryBlobs: seen.size, textScans, skippedBinaryOrLarge, sensitivePaths, matches }, null, 2))
if (matches.length || sensitivePaths.length) process.exitCode = 1
