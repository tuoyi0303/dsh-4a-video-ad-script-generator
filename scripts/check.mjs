/**
 * Local, dependency-free checks for the plugin skeleton.
 * Run: node scripts/check.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const issues = []
const warnings = []
const ok = (condition, message) => { if (!condition) issues.push(message) }
const read = relative => readFileSync(path.join(root, relative), 'utf8')

let pkg
try {
  pkg = JSON.parse(read('package.json'))
} catch (error) {
  console.error('Cannot parse package.json:', error.message)
  process.exit(1)
}

const validPackageName = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/
ok(validPackageName.test(pkg.name ?? ''), 'package.json: name must be a valid npm package name')
ok(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version ?? ''), 'package.json: version must be SemVer')
ok(pkg.type === 'module', 'package.json: type must be "module"')
ok(typeof pkg.description === 'string' && pkg.description.trim().length > 0, 'package.json: description is required')
ok(pkg.exports?.['.'] === './index.js', 'package.json: exports["."] must be ./index.js')
ok(pkg.exports?.['./locale/*.json'] === './locale/*.json', 'package.json: missing ./locale/*.json export')
ok(pkg.exports?.['./icon'] === './icon.svg', 'package.json: missing ./icon export')
ok(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'package.json: dsh.bundle.patch must point at ./cordis.patch.yml')
ok(typeof pkg.engines?.dsh === 'string' && pkg.engines.dsh.length > 0, 'package.json: engines.dsh is required')
for (const required of ['index.js', 'cordis.patch.yml', 'skills', 'locale/*.json', 'icon.svg', 'README.md']) {
  ok(Array.isArray(pkg.files) && pkg.files.includes(required), `package.json: files must include ${required}`)
}

const patch = read('cordis.patch.yml')
ok(patch.includes('insert:'), 'cordis.patch.yml: missing insert')
ok(patch.includes(pkg.name), 'cordis.patch.yml: row name must match package.json name')
ok(/id:\s*[A-Za-z0-9._-]+/.test(patch), 'cordis.patch.yml: missing row id')

for (const lang of ['en', 'zh']) {
  try {
    const locale = JSON.parse(read(`locale/${lang}.json`))
    ok(typeof locale.meta?.title === 'string' && locale.meta.title.trim(), `locale/${lang}.json: missing meta.title`)
    ok(typeof locale.meta?.description === 'string' && locale.meta.description.trim(), `locale/${lang}.json: missing meta.description`)
  } catch (error) {
    issues.push(`locale/${lang}.json: ${error.message}`)
  }
}
ok(existsSync(path.join(root, 'icon.svg')), 'icon.svg is missing')
if (existsSync(path.join(root, 'icon.svg'))) {
  const icon = readFileSync(path.join(root, 'icon.svg'))
  ok(icon.length > 0 && icon.length <= 256 * 1024, 'icon.svg must be 1 byte to 256 KiB')
  ok(icon.toString('utf8').trimStart().startsWith('<svg'), 'icon.svg must be SVG')
}

const skillDir = path.join(root, 'skills', 'video-ad-script-generator')
const skillFile = path.join(skillDir, 'SKILL.md')
ok(existsSync(skillFile), 'skills/video-ad-script-generator/SKILL.md is missing')
ok(existsSync(path.join(root, 'README.md')), 'README.md is missing')

let plugin
try {
  plugin = await import(pathToFileURL(path.join(root, 'index.js')).href)
} catch (error) {
  issues.push(`index.js cannot be imported: ${error.message}`)
}
if (plugin) {
  ok(Array.isArray(plugin.inject) && plugin.inject.includes('skills'), 'index.js: inject must include "skills"')
  ok(typeof plugin.apply === 'function', 'index.js: missing exported apply(ctx)')
  if (typeof plugin.apply === 'function') {
    let registration
    try {
      plugin.apply({ skills: { register(skill) { registration = skill; return () => {} } } })
    } catch (error) {
      issues.push(`index.js: apply() with a mock ctx failed: ${error.message}`)
    }
    if (registration) {
      ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(registration.name ?? ''), 'registered skill name must be kebab-case')
      ok(registration.name === 'video-ad-script-generator', 'registered skill name must be video-ad-script-generator')
      ok(typeof registration.description === 'string' && registration.description.trim(), 'registered skill description is empty')
      ok(typeof registration.whenToUse === 'string' && registration.whenToUse.trim(), 'registered skill whenToUse is empty')
      ok(typeof registration.content === 'string' && registration.content.trim(), 'registered skill content is empty')
      ok(registration.content.startsWith('# 视频广告脚本生成'), 'registered content must be the SKILL.md body without front matter')
      ok(!registration.content.startsWith('---'), 'registered content must not include YAML front matter')
      ok(registration.resourceBase?.kind === 'directory', 'registered skill must expose resourceBase as a directory')
      ok(registration.resourceBase?.path === skillDir || path.resolve(registration.resourceBase?.path ?? '') === skillDir, 'resourceBase must point at the bundled skill directory')
      const refsInBody = [...new Set([...registration.content.matchAll(/`(references\/[^`]+\.md)`/g)].map(match => match[1]))]
      const refDir = path.join(skillDir, 'references')
      const filesOnDisk = existsSync(refDir) ? readdirSync(refDir).filter(name => name.endsWith('.md')) : []
      ok(refsInBody.length === 9, `SKILL.md mentions ${refsInBody.length} reference files; expected 9`)
      for (const ref of refsInBody) ok(existsSync(path.join(skillDir, ref)), `missing bundled reference: ${ref}`)
      ok(filesOnDisk.length === 9, `bundled references count is ${filesOnDisk.length}; expected 9`)
      for (const file of filesOnDisk) ok(refsInBody.some(ref => ref.endsWith('/' + file)), `bundled reference is not referenced by SKILL.md: ${file}`)
    } else {
      issues.push('index.js: apply() did not call ctx.skills.register')
    }
  }
}

// Optional drift check while the source skill lives beside the plugin in this workspace.
const sourceSkillDir = path.resolve(root, '..', '视频广告脚本生成')
if (existsSync(path.join(sourceSkillDir, 'SKILL.md'))) {
  const pairs = [['SKILL.md', path.join(sourceSkillDir, 'SKILL.md')]]
  for (const file of readdirSync(path.join(sourceSkillDir, 'references')).filter(n => n.endsWith('.md'))) {
    pairs.push([path.join('references', file), path.join(sourceSkillDir, 'references', file)])
  }
  for (const [relative, source] of pairs) {
    const bundled = path.join(skillDir, relative)
    if (!existsSync(bundled) || readFileSync(bundled, 'utf8') !== readFileSync(source, 'utf8')) {
      issues.push(`bundled skill is out of sync with source: ${relative} (run node scripts/sync-skill.mjs)`)
    }
  }
}

if (String(pkg.name).includes('your-scope')) warnings.push('package.json: replace the placeholder npm scope before publishing')
if (pkg.author === 'Your Name') warnings.push('package.json: replace the placeholder author before publishing')
if (read('LICENSE').includes('Your Name')) warnings.push('LICENSE: replace the placeholder copyright holder before publishing')
for (const warning of warnings) console.warn('WARN', warning)

if (issues.length > 0) {
  for (const issue of issues) console.error('FAIL', issue)
  console.error(`\n${issues.length} issue(s) found.`)
  process.exit(1)
}
console.log('Plugin checks passed.')
console.log(`  package: ${pkg.name}@${pkg.version}`)
console.log(`  skill:   video-ad-script-generator`)
console.log(`  warnings: ${warnings.length}`)
