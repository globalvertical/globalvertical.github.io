import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OWNER = 'globalvertical'
const REPO = 'globalvertical.github.io'
const TOKEN = fs.readFileSync(path.join(ROOT, '.tmp/gh-token.txt'), 'utf8').trim()
const API = 'https://api.github.com'

const api = async (route, options = {}) => {
  const response = await fetch(`${API}${route}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'usfcl-deploy',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  })
  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!response.ok && response.status !== 404 && response.status !== 409) {
    throw new Error(`${options.method || 'GET'} ${route} -> ${response.status}: ${text.slice(0, 400)}`)
  }
  return { status: response.status, data }
}

const walk = (dir, base = '') => {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.tmp') continue
    const rel = base ? `${base}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, rel))
    else out.push({ rel, full })
  }
  return out
}

const distFiles = walk(path.join(ROOT, 'dist')).map((file) => ({ ...file, rel: file.rel }))
const sourceFiles = [
  ...walk(path.join(ROOT, 'src')),
  ...walk(path.join(ROOT, 'lib')),
  ...walk(path.join(ROOT, 'locales')),
  ...walk(path.join(ROOT, 'scripts')),
  ...walk(path.join(ROOT, 'public')),
].filter((file) => !file.rel.includes('/node_modules/'))

const extraFiles = [
  'README.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.ts',
  'tailwind.config.js',
  'postcss.config.js',
  '.gitignore',
]
  .filter((name) => fs.existsSync(path.join(ROOT, name)))
  .map((name) => ({ rel: name, full: path.join(ROOT, name) }))

const files = [...distFiles, ...sourceFiles, ...extraFiles]
const unique = new Map()
for (const file of files) unique.set(file.rel.replace(/\\/g, '/'), file)
const payload = [...unique.values()]

console.log(`Preparing ${payload.length} files...`)

/* 1. repo */
let repoInfo = (await api(`/repos/${OWNER}/${REPO}`)).data
if (!repoInfo || repoInfo.message === 'Not Found') {
  console.log('Creating repository...')
  const created = await api('/user/repos', {
    method: 'POST',
    body: JSON.stringify({
      name: REPO,
      description: 'USFCL Quotation Harness — US FCL quotation template for overseas direct customers',
      homepage: `https://${REPO}`,
      private: false,
      has_issues: true,
      has_wiki: false,
      auto_init: true,
    }),
  })
  if (created.status >= 300) throw new Error(`create repo failed: ${JSON.stringify(created.data)}`)
  repoInfo = created.data
  console.log('Repository created:', repoInfo.full_name)
  await new Promise((resolve) => setTimeout(resolve, 2500))
}

/* 2. current ref */
const branch = repoInfo.default_branch || 'main'
const refRes = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/${branch}`)
const currentRef = refRes.status === 200 ? refRes.data : null
let baseTree = null
let parents = []
if (currentRef) {
  parents = [currentRef.object.sha]
  const commit = (await api(`/repos/${OWNER}/${REPO}/git/commits/${currentRef.object.sha}`)).data
  baseTree = commit.tree.sha
  console.log('Updating existing branch', branch, 'from', currentRef.object.sha.slice(0, 7))
} else {
  console.log('No existing ref — creating first commit on', branch)
}

/* 3. blobs */
const treeEntries = []
let index = 0
for (const file of payload) {
  const content = fs.readFileSync(file.full)
  const blob = await api(`/repos/${OWNER}/${REPO}/git/blobs`, {
    method: 'POST',
    body: JSON.stringify({ content: content.toString('base64'), encoding: 'base64' }),
  })
  if (!blob.data?.sha) throw new Error(`blob failed for ${file.rel}`)
  treeEntries.push({ path: file.rel, mode: '100644', type: 'blob', sha: blob.data.sha })
  index += 1
  if (index % 20 === 0) console.log(`  uploaded ${index}/${payload.length}`)
}

/* 4. tree + commit + ref */
const tree = await api(`/repos/${OWNER}/${REPO}/git/trees`, {
  method: 'POST',
  body: JSON.stringify({ base_tree: baseTree, tree: treeEntries }),
})
if (!tree.data?.sha) throw new Error(`tree failed: ${JSON.stringify(tree.data).slice(0, 300)}`)

const commit = await api(`/repos/${OWNER}/${REPO}/git/commits`, {
  method: 'POST',
  body: JSON.stringify({
    message: `Deploy USFCL Quotation Harness (${new Date().toISOString()})`,
    tree: tree.data.sha,
    parents,
  }),
})
if (!commit.data?.sha) throw new Error('commit failed')

const ref = currentRef
  ? await api(`/repos/${OWNER}/${REPO}/git/refs/heads/${branch}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.data.sha, force: true }),
    })
  : await api(`/repos/${OWNER}/${REPO}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.data.sha }),
    })
console.log('Commit pushed:', commit.data.sha, 'ref status:', ref.status)

/* 5. Pages */
const pages = await api(`/repos/${OWNER}/${REPO}/pages`)
if (pages.status !== 200) {
  const created = await api(`/repos/${OWNER}/${REPO}/pages`, {
    method: 'POST',
    body: JSON.stringify({ source: { branch, path: '/' } }),
  })
  console.log('Pages created:', created.status, JSON.stringify(created.data).slice(0, 200))
} else {
  console.log('Pages exists:', pages.data.html_url, 'status:', pages.data.status)
  await api(`/repos/${OWNER}/${REPO}/pages/builds`, { method: 'POST' }).catch(() => null)
}

/* 6. poll */
const deadline = Date.now() + 6 * 60 * 1000
let live = false
while (Date.now() < deadline) {
  try {
    const response = await fetch(`https://${REPO}/?ts=${Date.now()}`, {
      headers: { 'User-Agent': 'usfcl-deploy' },
    })
    const body = await response.text()
    console.log('  site check:', response.status, body.includes('USFCL') || body.includes('root') ? 'app-detected' : 'pending')
    if (response.ok && body.includes('id="root"')) {
      live = true
      break
    }
  } catch (error) {
    console.log('  site check error:', error.message)
  }
  await new Promise((resolve) => setTimeout(resolve, 15000))
}

console.log(live ? 'SITE LIVE: https://globalvertical.github.io/' : 'Site not live yet — check GitHub Pages build')
