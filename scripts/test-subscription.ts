import { parseSourceConfigs } from '../src/services/sourceCodec.ts'
import { mergeSources } from '../src/lib/sourceMerge.ts'

let failures = 0
function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL:', msg)
    failures++
  } else {
    console.log('PASS:', msg)
  }
}

const base = (id: string, url: string) => ({
  id,
  name: id.toUpperCase(),
  type: 'novel' as const,
  baseUrl: url,
  search: { url: 'u', listItem: 'li' },
  catalog: { listItem: 'li' },
  content: { content: '#c' },
})

// 1. 数组 JSON
const arr = parseSourceConfigs(JSON.stringify([base('a', 'http://a'), base('b', 'http://b')]))
assert(arr.length === 2 && arr[0].id === 'a', '数组 JSON 解析为 2 个书源')

// 2. 单对象
const single = parseSourceConfigs(JSON.stringify(base('c', 'http://c')))
assert(single.length === 1 && single[0].id === 'c', '单对象解析为 1 个书源')

// 3. YAML
const yamlText = `id: d
name: D
type: novel
baseUrl: http://d
search:
  url: u
  listItem: li
catalog:
  listItem: li
content:
  content: '#c'`
const y = parseSourceConfigs(yamlText)
assert(y.length === 1 && y[0].id === 'd', 'YAML 解析为 1 个书源')

// 4. 非法项跳过（缺 search/catalog/content）
const mixed = parseSourceConfigs(
  JSON.stringify([base('e', 'http://e'), { id: 'bad', name: 'Bad', type: 'novel', baseUrl: 'http://bad' }]),
)
assert(mixed.length === 1 && mixed[0].id === 'e', '含非法项的数组跳过非法项，保留 1 个')

// 5. 全非法抛错
let threw = false
try {
  parseSourceConfigs(JSON.stringify([{ id: 'x', name: 'X' }]))
} catch {
  threw = true
}
assert(threw, '全部非法项时抛错')

// 6. mergeSources：保留 enabled，规则以 incoming 为准，新增项加入
// 真实数据流中 validateSource 已保证 enabled 为布尔，这里显式给出以贴近真实
const existing = [
  { ...base('a', 'http://a'), enabled: true },
  { ...base('b', 'http://b'), enabled: false },
]
const incoming = [
  { ...base('a', 'http://a2'), enabled: false },
  { ...base('c', 'http://c'), enabled: true },
]
const merged = mergeSources(existing, incoming)
const ma = merged.find((x) => x.id === 'a')!
const mb = merged.find((x) => x.id === 'b')!
const mc = merged.find((x) => x.id === 'c')!
assert(ma.enabled === true, 'mergeSources: 已存在项保留用户 enabled (a:true)')
assert(ma.baseUrl === 'http://a2', 'mergeSources: 规则以 incoming 为准 (a.baseUrl 更新)')
assert(mb.enabled === false && mb.baseUrl === 'http://b', 'mergeSources: 未出现的项保留 (b)')
assert(!!mc && mc.enabled === true, 'mergeSources: 新增项加入 (c)')

if (failures > 0) {
  console.error(`\n${failures} 项失败`)
  process.exit(1)
}
console.log('\n全部通过 ✅')
