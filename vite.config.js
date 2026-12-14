import { defineConfig } from 'vite'

// 출력 폴더는 기본값 dist. 페이지가 두 개라 둘 다 빌드에 넣습니다.
export default defineConfig({
  build: {
    rolldownOptions: {
      input: {
        main: 'index.html', // 학생 화면
        teacher: 'teacherMonitor.html', // 교사 화면
      },
    },
  },
})
