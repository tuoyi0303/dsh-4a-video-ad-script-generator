/**
 * Copy the source skill into this plugin bundle.
 *
 * Usage:
 *   node scripts/sync-skill.mjs
 *   node scripts/sync-skill.mjs "E:\path\to\视频广告脚本生成"
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(packageRoot, '..', '视频广告脚本生成')

const sourceSkill = path.join(sourceDir, 'SKILL.md')
const sourceRefs = path.join(sourceDir, 'references')
if (!existsSync(sourceSkill) || !statSync(sourceSkill).isFile()) {
  console.error(`Source SKILL.md not found: ${sourceSkill}`)
  process.exit(1)
}
if (!existsSync(sourceRefs) || !statSync(sourceRefs).isDirectory()) {
  console.error(`Source references directory not found: ${sourceRefs}`)
  process.exit(1)
}

const targetDir = path.join(packageRoot, 'skills', 'video-ad-script-generator')
const targetRefs = path.join(targetDir, 'references')
mkdirSync(targetRefs, { recursive: true })
copyFileSync(sourceSkill, path.join(targetDir, 'SKILL.md'))

rmSync(targetRefs, { recursive: true, force: true })
mkdirSync(targetRefs, { recursive: true })
const refs = readdirSync(sourceRefs).filter(name => name.endsWith('.md')).sort()
for (const name of refs) {
  copyFileSync(path.join(sourceRefs, name), path.join(targetRefs, name))
}
console.log(`Synced SKILL.md and ${refs.length} reference files into ${targetDir}`)
