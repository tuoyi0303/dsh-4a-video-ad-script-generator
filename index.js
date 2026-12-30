/**
 * Host-only DSH bundle entry: registers the Video Ad Script Generator skill.
 *
 * The skill files live in ./skills/video-ad-script-generator/ and are shipped
 * with this package. No network, filesystem writes, or extra Host services are
 * used: the plugin only reads its own bundled SKILL.md and registers it with
 * the session skill registry provided through `ctx.skills`.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const SKILL_DIR_URL = new URL('./skills/video-ad-script-generator/', import.meta.url)
const SKILL_DIR = fileURLToPath(SKILL_DIR_URL)
const SKILL_FILE = join(SKILL_DIR, 'SKILL.md')

function unquote(raw) {
  const value = raw.trim()
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value)
    } catch {
      return value.slice(1, -1)
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/g, "'")
  }
  return value
}

/**
 * Parse the small, flat YAML front matter used by SKILL.md.
 * Supports top-level scalar fields and one level of nested mapping (metadata).
 */
function parseFrontmatter(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!text.startsWith('---\n')) {
    throw new Error('SKILL.md: missing YAML front matter')
  }
  const lines = text.split('\n')
  let closing = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') {
      closing = i
      break
    }
  }
  if (closing < 0) {
    throw new Error('SKILL.md: YAML front matter is not closed')
  }

  const data = {}
  let block = null
  for (const line of lines.slice(1, closing)) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const match = /^\s*([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (!match) continue
    const [, key, rawValue] = match
    const indented = /^[ \t]/.test(line)
    if (!indented) {
      if (rawValue.trim() === '') {
        data[key] = {}
        block = key
      } else {
        data[key] = unquote(rawValue)
        block = null
      }
    } else if (block && data[block] && typeof data[block] === 'object') {
      data[block][key] = unquote(rawValue)
    }
  }

  const content = lines.slice(closing + 1).join('\n').trim()
  if (typeof data.name !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.name)) {
    throw new Error('SKILL.md: front matter name must be a kebab-case skill name')
  }
  if (typeof data.description !== 'string' || data.description.trim() === '') {
    throw new Error('SKILL.md: front matter requires a non-empty description')
  }
  if (typeof data.whenToUse !== 'string' || data.whenToUse.trim() === '') {
    throw new Error('SKILL.md: front matter requires a non-empty whenToUse')
  }
  if (content === '') {
    throw new Error('SKILL.md: instruction body is empty')
  }
  return { data, content }
}

let cachedSkill

function loadSkill() {
  if (!cachedSkill) {
    const { data, content } = parseFrontmatter(readFileSync(SKILL_FILE, 'utf8'))
    cachedSkill = {
      name: data.name,
      description: data.description,
      whenToUse: data.whenToUse,
      content,
      metadata: data.metadata && typeof data.metadata === 'object' ? data.metadata : undefined,
    }
  }
  return cachedSkill
}

/** Cordis plugin name, matching the Loader row id in cordis.patch.yml. */
export const name = 'dsh-video-ad-script-generator'
/** The skill registry must be available before this plugin can activate. */
export const inject = ['skills']

/**
 * Register the bundled skill as a runtime skill for the current Host.
 * Calling `ctx.skills.register` inside `apply` makes the registration an
 * effect of this plugin, so disabling/removing the bundle removes the skill.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  const skill = loadSkill()
  ctx.skills.register({
    name: skill.name,
    description: skill.description,
    whenToUse: skill.whenToUse,
    content: skill.content,
    ...(skill.metadata ? { metadata: skill.metadata } : {}),
    // Origin label shown to discovery consumers; this skill is shipped inside the bundle.
    source: 'bundled',
    resourceBase: { kind: 'directory', path: SKILL_DIR },
    path: SKILL_FILE,
  })
}
