import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// 배포본에서 뺄 프로젝트 (2026-11-29 사용자 "Along이랑 폴리틱스 마트는 배포 버전에서는 없애"):
// project.yaml 에 `local_only: true` 가 있으면 로컬 서버(npm run dev)에서는 그대로 보이고,
// 빌드(npm run build · deploy)할 때만 그 폴더의 글 · 사진 · PDF 를 빈 값으로 바꿔 배포 파일에 아예 넣지 않는다.
// (src/content.js 는 빈 project.yaml 을 건너뜀. hidden 은 목록에서만 숨기고 파일은 배포에 들어감)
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
  return {
    name: 'exclude-local-only-projects',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      dirs = localOnlyDirs()
      if (dirs.length) this.info?.(`local_only 프로젝트를 배포에서 뺌: ${dirs.map((d) => d.split('/').slice(-2, -1)[0]).join(', ')}`)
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
  base: '/kyeongseok_lee/',
})
