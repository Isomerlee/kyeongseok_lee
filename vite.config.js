import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// 배포본에서 뺄 프로젝트 (2026-11-29 사용자 "Along이랑 폴리틱스 마트는 배포 버전에서는 없애"):
// project.yaml 에 `local_only: true` 가 있으면 로컬 서버(npm run dev)에서는 그대로 보이고,
// 빌드(npm run build · deploy)할 때만 그 폴더의 글 · 사진 · PDF 를 빈 값으로 바꿔 배포 파일에 아예 넣지 않는다.
// (src/content.js 는 빈 project.yaml 을 건너뜀. hidden 은 목록에서만 숨기고 파일은 배포에 들어감)
// 2026-11-30: 빈 값만으로는 배포 JS 에 파일 경로(폴더 · 사진 이름)가 남아서, 빌드할 때 src/content.js 의
// import.meta.glob 에 '!/content/projects/<카테고리>/<id>/**' 를 붙여 목록에서도 뺀다 (사용자 "이름까지 빼줘")
const localOnlyDirs = () => {
  const root = path.resolve('content/projects')
  const dirs = []
  for (const category of fs.readdirSync(root)) {
    const catDir = path.join(root, category)
    if (!fs.statSync(catDir).isDirectory()) continue
    for (const id of fs.readdirSync(catDir)) {
      const yamlPath = path.join(catDir, id, 'project.yaml')
      if (fs.existsSync(yamlPath) && /^local_only:\s*true\b/m.test(fs.readFileSync(yamlPath, 'utf8'))) {
        dirs.push(path.join(catDir, id).replace(/\\/g, '/') + '/')
      }
    }
  }
  return dirs
}

const excludeLocalOnly = () => {
  let dirs = []
  let root = process.cwd()
  return {
    name: 'exclude-local-only-projects',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    buildStart() {
      dirs = localOnlyDirs()
      if (dirs.length) this.info?.(`local_only 프로젝트를 배포에서 뺌: ${dirs.map((d) => d.split('/').slice(-2, -1)[0]).join(', ')}`)
    },
    // content.js 의 glob 목록에서 local_only 폴더를 뺀다 (Vite 의 glob 처리보다 먼저 돌아야 해서 enforce: 'pre')
    transform(code, id) {
      const file = id.split('?')[0].replace(/\\/g, '/')
      if (!dirs.length || !file.endsWith('/src/content.js')) return null
      const excludes = dirs.map((d) => `'!/${path.relative(root, d).replace(/\\/g, '/')}/**'`).join(', ')
      let count = 0
      const out = code.replace(/import\.meta\.glob\(\s*'(\/content\/projects\/[^']+)'/g, (_, pattern) => {
        count += 1
        return `import.meta.glob(['${pattern}', ${excludes}]`
      })
      if (!count) this.warn('src/content.js 에서 content/projects glob 을 못 찾음: local_only 폴더 이름이 배포 JS 에 남을 수 있음')
      return { code: out, map: null }
    },
    load(id) {
      const file = id.split('?')[0].replace(/\\/g, '/')
      if (dirs.some((d) => file.startsWith(d))) return 'export default ""'
      return null
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [excludeLocalOnly(), react()],
  // 2026-12-08 개인 도메인 kyeongseoklee.com (Cloudflare) 연결로 '/kyeongseok_lee/' → '/'.
  // 도메인은 public/CNAME. 옛 isomerlee.github.io/kyeongseok_lee 주소는 GitHub이 새 주소로 넘겨 줌
  base: '/',
})
