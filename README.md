# 알고데일리 (AlgoDaily) - PWA

코딩 테스트 준비를 위한 일일 알고리즘 문제와 학습 자료를 제공하는 Progressive Web App (PWA) 서비스입니다.

## 🚀 프로젝트 실행

### 필수 요구사항

- Node.js 18.0.0 이상
- npm 또는 yarn

### 설치 및 실행

1. **의존성 설치**

```bash
npm install
```

2. **개발 서버 실행**

```bash
npm run dev
```

3. **브라우저에서 확인**

- http://localhost:3000 으로 접속

### 빌드 및 배포

```bash
# 프로덕션 빌드
npm run build

# 빌드 결과 미리보기
npm run preview
```

## 🛠️ 기술 스택

### Frontend

- **React 18** - 사용자 인터페이스
- **TypeScript** - 타입 안전성
- **Vite** - 빌드 도구 및 개발 서버
- **Tailwind CSS** - 스타일링
- **Radix UI** - 접근성 컴포넌트

### Backend & Database

- **Supabase** - 백엔드 서비스
  - PostgreSQL 데이터베이스
  - 실시간 구독
  - 인증 시스템
  - Edge Functions

### PWA Features

- **Service Worker** - 오프라인 지원
- **Web App Manifest** - 앱 설치 가능
- **Push Notifications** - 알림 시스템

## 📁 프로젝트 구조

```
algo-study-pwa/
├── components/          # React 컴포넌트
│   ├── ui/             # UI 컴포넌트 (Radix UI 기반)
│   ├── Auth.tsx        # 인증 컴포넌트
│   ├── CodeEditor.tsx  # 코드 에디터
│   └── ...
├── hooks/               # 커스텀 React 훅
├── utils/               # 유틸리티 함수
│   └── supabase/       # Supabase 설정
├── styles/              # CSS 스타일
├── public/              # 정적 파일
└── src/                 # 소스 코드
```

## 🔧 주요 기능

### 🎯 알고리즘 학습

- 일일 알고리즘 문제 제공
- 난이도별 문제 분류 (쉬움/보통/어려움)
- 코드 에디터 및 실행 환경
- 힌트 및 해설 제공

### 👤 사용자 관리

- 회원가입/로그인 시스템
- 학습 진도 추적
- 개인 설정 관리
- 리더보드 시스템

### 📱 PWA 기능

- 모바일 최적화
- 오프라인 학습 지원
- 푸시 알림
- 홈 화면 설치

### 🔄 실시간 동기화

- Supabase 실시간 구독
- 다중 디바이스 동기화
- 오프라인 데이터 저장

## 🌐 환경 설정

### Supabase 설정

프로젝트는 이미 Supabase 프로젝트와 연결되어 있습니다:

- Project ID: `iafsnmlpguxtaaesbqfn`
- 설정 파일: `utils/supabase/info.tsx`

### 환경 변수

필요한 경우 `.env` 파일을 생성하여 환경 변수를 설정할 수 있습니다:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## 📱 PWA 설치

### 모바일

1. Safari/Chrome에서 웹사이트 접속
2. 공유 버튼 → "홈 화면에 추가" 선택
3. 앱 아이콘 확인

### 데스크톱

1. Chrome에서 웹사이트 접속
2. 주소창 옆 설치 아이콘 클릭
3. "알고데일리 설치" 클릭

## 🚨 문제 해결

### 일반적인 문제들

1. **의존성 설치 오류**

```bash
rm -rf node_modules package-lock.json
npm install
```

2. **TypeScript 오류**

```bash
npm run type-check
```

3. **빌드 오류**

```bash
npm run build
```

### 개발 도구

- **타입 체크**: `npm run type-check`
- **린팅**: `npm run lint`
- **빌드**: `npm run build`
- **미리보기**: `npm run preview`

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 문의

프로젝트에 대한 문의사항이 있으시면 이슈를 생성해 주세요.
