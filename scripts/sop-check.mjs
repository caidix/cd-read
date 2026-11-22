#!/usr/bin/env node
/**
 * sop-check.mjs — CD-Read SOP 健康检查
 *
 * 检查项：
 *  1. 必要 SOP 文件/目录存在且非空
 *  2. 文档中遗留的 AI-INSERT 占位符已填充
 *  3. src 中无 console.log/debug 残留
 *  4. src 中无 dangerouslySetInnerHTML / eval 意外使用
 *
 * 用法：
 *  node scripts/sop-check.mjs          常规检查（占位符/残留为警告）
 *  node scripts/sop-check.mjs --strict 严格模式（占位符/残留为错误，CI 门禁）
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, sep as pathSep } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

const strict = process.argv.includes('--strict')

// 必要 SOP 结构
const required = [
  'AGENTS.md',
  'ai-context/project-map.md',
  'ai-context/prd.md',
  'ai-context/design.md',
  'ai-context/rules/frontend.md',
  'ai-context/rules/react.md',
  'ai-context/rules/platform.md',
  'ai-context/rules/workflow.md',
  'ai-context/rules/planning.md',
  'ai-context/rules/testing.md',
  'ai-context/rules/review.md',
  'ai-context/rules/skill-routing.md',
  'specs/README.md',
  'specs/TEMPLATE.md',
  'demo/README.md',
]

const errors = []
const warnings = []

function walk(dir, exts = null) {
  const out = []
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'dist') continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) out.push(...walk(p, exts))
    else if (!exts || exts.some((e) => name.endsWith(e))) out.push(p)
  }
  return out
}

// 1. 必要结构
for (const f of required) {
  const p = join(root, f)
  if (!existsSync(p) || statSync(p).size === 0) {
    errors.push(`缺失或空文件: ${f}`)
  }
}

// 2. AI-INSERT 占位符扫描（仅 ai-context / AGENTS / specs）
const docFiles = [
  join(root, 'AGENTS.md'),
  ...walk(join(root, 'ai-context'), ['.md']),
  ...walk(join(root, 'specs'), ['.md']),
]
for (const f of docFiles) {
  if (!existsSync(f)) continue
  const rel = f.replace(root + pathSep, '')
  // spec 模板本身保留 AI-INSERT 作为示例，不计入未填充
  if (rel.replace(/\\/g, '/') === 'specs/TEMPLATE.md') continue
  const txt = readFileSync(f, 'utf8')
  const m = txt.match(/AI-INSERT/g)
  if (m) {
    const msg = `占位符未填充 (${m.length} 处): ${rel}`
    strict ? errors.push(msg) : warnings.push(msg)
  }
}

// 3. console 残留
const srcFiles = walk(join(root, 'src'), ['.ts', '.tsx'])
for (const f of srcFiles) {
  const txt = readFileSync(f, 'utf8')
  if (/console\.(log|debug|info)\s*\(/.test(txt)) {
    warnings.push(`console 残留: ${f.replace(root + '/', '')}`)
  }
}

// 4. 危险 API
for (const f of srcFiles) {
  const txt = readFileSync(f, 'utf8')
  if (/dangerouslySetInnerHTML|eval\s*\(/.test(txt)) {
    warnings.push(`危险 API: ${f.replace(root + '/', '')}`)
  }
}

// 报告
console.log('\n=== CD-Read SOP 健康检查 ===')
if (errors.length) {
  console.log(`\n❌ 错误 (${errors.length}):`)
  errors.forEach((e) => console.log('  - ' + e))
}
if (warnings.length) {
  console.log(`\n⚠️  警告 (${warnings.length}):`)
  warnings.forEach((w) => console.log('  - ' + w))
}
if (!errors.length && !warnings.length) {
  console.log('\n✅ 全部通过')
}

const failed = errors.length > 0 || (strict && warnings.length > 0)
if (failed) {
  console.log('\n未通过（strict 下警告也视为失败）\n')
  process.exit(1)
}
console.log('')
