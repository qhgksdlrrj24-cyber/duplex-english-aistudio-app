# Duplex Talk — Gemini Live Duplex 1 (Vite + React + Express)

Google AI Studio / Cloud Run에 바로 배포하거나 로컬에서 즉시 실행할 수 있는 `gemini-live-duplex-1` WebRTC 영어 말하기 영상통화 앱입니다.

## 주요 기능
- **실제 `gemini-live-duplex-1` WebRTC 연결**: `server.mjs`의 `POST /api/live-token`에서 서버 시크릿(`GEMINI_API_KEY`)으로 `store: false` 세션과 단기 `authToken`을 발급하고, 브라우저는 `@google/genai` `InteractionWebRTCTransport`로 연결합니다.
- **이중 인증(AI Studio 기본 + BYOK) & 자동 시뮬레이션 폴백**: 서버 키가 설정된 AI Studio 배포 환경에서는 자동으로 실전 WebRTC 통화가 열리며, 키가 없는 로컬·프리뷰 환경에서는 자동으로 음성·모션 시뮬레이션 모드로 안전하게 동작합니다.
- **초기 프로필 런처 CRUD**: 유아·초등(SR 0.5~8.0) / 성인(CEFR A2~C1) 프로필 생성·선택·삭제 및 `localStorage` 영속화.
- **Nano Banana 3 3D 캐릭터 3단계 립싱크 & 모션**: `closed` / `mid_o` / `wide_a` 3단계 비젬(실전 WebRTC 오디오 RMS 연동) + 듣기 고개 끄덕임 + 칭찬 점프 + 3D 아이템 상점.
- **3단계 자동 흐름**: `1단계 스몰토크(전면 카메라) → 2단계 사물 보여주기(후면 카메라 1 FPS 자동 전환) → 3단계 천천히 따라 말하기(청크 하이라이트)`.

## 로컬 실행 및 테스트
```bash
npm install
npm test          # pstack TDD + Express 서버/WebRTC 통합 테스트 실행
npm run build     # Vite 프로덕션 번들 생성 (dist/)
GEMINI_API_KEY=your_key npm start   # http://localhost:8080 실행
```
