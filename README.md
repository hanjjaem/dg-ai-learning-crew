# 🏃‍♂️ AI 러닝크루 2기 | 프롬프트 지식 허브 & 자율 챌린지 플랫폼

> **"카카오톡 단톡방 인증을 넘어, 2기 크루원들이 매일 PC 업무 중에 켜두는 독립형 AI 프롬프트 지식 허브 & 자율 챌린지 플랫폼"**

본 프로젝트는 동구청 공무원 AI 러닝크루 2기를 위한 전용 웹 서비스로, 1일 1프롬프트 인증과 AI 산출물(이미지, 인터랙티브 HTML 웹 위젯)을 지식 자산으로 축적하고 공유하는 데스크톱 우선(Desktop-First) 와이드 대시보드입니다.

### 🎤 교육용 발표자료 바로 열기

> ## ▶️ [https://hanjjaem.github.io/dg-ai-learning-crew/](https://hanjjaem.github.io/dg-ai-learning-crew/)
>
> **AI에게 맡기고, Git으로 이어간다** · 새 PC에서 Clone부터 Push, 다른 PC의 Pull까지 (21장)
> 설치나 다운로드 없이 위 주소를 열면 바로 발표가 시작됩니다.

> ## ▶️ [14회차 · 조각을, 흐름으로](https://hanjjaem.github.io/dg-ai-learning-crew/session14/)
>
> **2026. 12. 10. 세미나** · VS Code 설치 → 지나온 흐름 복기 → 퀴즈 → 디카시 → 동구청 부서명 크롤링(CSV·엑셀·JSON)
> 방향키로 넘기고, N 노트 · F 전체화면 · T 테마.

> ## ▶️ [16회차 · 신입](https://hanjjaem.github.io/dg-ai-learning-crew/session16/)
>
> **2026. 12. 24. 세미나** · 2026년 AI가 한 일을 신입사원 한 명의 1년으로 보는 키노트. 우리는 그 시작에 있다
> 방향키로 넘기고, N 원고 · S 출처 · R 다시 보기 · F 전체화면 · M 소리.
>
> 1. **크리스마스트리 만들기** · [「북항, 불 켜는 밤」 바로 열기](https://hanjjaem.github.io/dg-ai-learning-crew/session16/tree/) · [복사해 쓸 프롬프트](session16/prompts.md)
>    직접 코드를 고쳐 볼 때만 [실습용 시작 폴더(ZIP)](https://hanjjaem.github.io/dg-ai-learning-crew/session16/bukhang-start.zip)를 받아 압축을 풉니다. 보기만 할 때는 필요 없습니다.
> 2. **북항 불꽃축제** · [「불꽃놀이」 함께 쏘기](https://donggu-fireworks.bs-dg.workers.dev) · [영상 「GOOD BYE 2026」 보기 (1분 43초)](https://hanjjaem.github.io/dg-ai-learning-crew/session16/GOODBYE_2026.mp4)
>    지금 접속한 사람들과 같은 하늘에 불꽃이 터집니다. 돔구장과 야시장은 상상으로 지은 것입니다. ([혼자 쏘는 예비 주소](https://hanjjaem.github.io/dg-ai-learning-crew/session16/fireworks/))
> 3. **북항 3D 체험** · [찰칵갈매기로 북항친수공원 산책하기](https://bukhang-park.cream-loach-6490.chatgpt.site/)
>    로그인 없이 PC에서 열립니다. WASD로 이동하고 Shift를 누른 채 달려 보세요. 좌우 버튼으로 해양생물 16종을 바꿔 볼 수 있습니다.

**새 교육자료 만들기:** [교육주제 → 인터뷰 → 시나리오 → 웹 발표자료 워크플로우](workflows/education-web-deck/README.md). 에이전트에게 주제를 전달하고 인터뷰로 시나리오를 함께 확정하면 단일 HTML 제작·검증까지 진행합니다.

---

## ✨ 핵심 기능

### 1. 🚀 3초 컷 무마찰 인증 (Zero Friction)
* ChatGPT, Claude, Gemini 등의 공식 **Share(공유) 링크** 붙여넣기만으로 AI 도구 자동 감지 및 1초 인증 완료
* 복잡한 사진 업로드나 의무 소감문 작성 없이 업무 흐름을 방해하지 않는 초경량 인증

### 2. 🎨 AI 산출물 쇼케이스 (Knowledge Hub)
* **💬 프롬프트 아카이브**: 동료들이 실무에 검증한 프롬프트 원클릭 복사 및 원본 대화방 열람
* **🎨 그림 전시 (Image Showcase)**: AI로 생성한 포스터, 시안, 일러스트를 고화질 액자 뷰로 전시
* **⚡️ 인터랙티브 HTML 전시 (Live HTML Sandbox)**: Claude / ChatGPT로 만든 간이 계산기, 대시보드 등 단일 HTML 웹 위젯을 브라우저 격리 샌드박스에서 즉시 실행

### 3. 📊 실시간 자율 출석부 & 회비 정산 장부
* 총무 개입 없이 평일 23:59 기준 출석 및 벌금(2,000원) 자동 연산
* **초기 회비 80,000원 납부 현황 게이지** 및 크루원별 실시간 잔여 회비 추적
* 공휴일 자동 제외, 출장/연차 면제 관리, CSV 엑셀 원클릭 다운로드

---

## 🛠️ 기술 스택

* **Frontend**: Next.js 16 (App Router), React 19, TypeScript (Strict Mode)
* **Styling**: Tailwind CSS v4, Lucide React Icons, Canvas-Confetti
* **Backend & Database**: Supabase (PostgreSQL, Storage, RLS)
* **Architecture**: Clean Architecture (순수 비즈니스 로직 격리 & Graceful Local Fallback)

---

## 🚀 로컬 개발 환경 실행

```bash
# 의존성 패키지 설치
npm install

# 개발 서버 실행
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속.

---

## 🎤 교육용 웹 발표자료

**AI에게 맡기고, Git으로 이어간다** — AI 에이전트에게 저장소 인수인계와 개발을 맡기고, 사람이 검증해 GitHub에 남기는 과정을 다루는 75분 워크숍용 21장 발표자료입니다.

**발표 주소**: [https://hanjjaem.github.io/dg-ai-learning-crew/](https://hanjjaem.github.io/dg-ai-learning-crew/)

인터넷이 불안한 교육장에서는 저장소 루트의 `agent-git-workshop.html` 파일 하나만 내려받아 더블클릭해도 동일하게 동작합니다. (자체 완결형 단일 HTML)

**발표 중 조작**

* `←` `→` 또는 `Space`: 슬라이드 이동
* `O`: 전체 슬라이드 보기
* `N`: 발표자 노트
* `F`: 전체화면
* `?`: 단축키 도움말

각 실습 슬라이드에는 **프롬프트 복사** 버튼이 있어, 수강생이 바로 붙여넣어 실습할 수 있습니다.

---

## 🗄️ Supabase 데이터베이스 구축

1. [Supabase Dashboard](https://supabase.com/dashboard) 로그인 ➡️ 프로젝트 선택
2. **SQL Editor** 메뉴 진입
3. 루트 경로의 `supabase_schema.sql` 내용을 복사하여 붙여넣고 **Run** 실행 (16명 크루원 및 스토리지 버킷 자동 연동)
