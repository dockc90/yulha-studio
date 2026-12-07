# AGENTS.md — yulha-studio 작업 규칙

## 한글 단축어 동기화 규칙

사용자가 아래와 같이 요청하면 Windows PowerShell 호환 명령(`npm.cmd` / `npx.cmd`)으로 즉시 실행한다.

| 사용자 요청 | 실행할 작업 |
| --- | --- |
| `"동기화해줘"` / `"최신 코드랑 환경변수 동기화해줘"` | `npm.cmd run sync` |
| `"환경변수 올려줘"` | `npm.cmd run env:push` |
| `"다 올려줘"` / `"환경변수 올리고 커밋 푸시해줘"` | `npm.cmd run env:push` 실행 → 변경된 코드만 스테이징/커밋 (`.env*` 제외 유지) → `git push` |

## 보안 및 운영 보호 수칙

- `.env`, `.env.local` 등 비밀 환경변수 파일의 **값은 절대 터미널이나 채팅에 출력하지 않는다**. 키 이름과 처리 상태(추가/업데이트/건너뜀)만 보고한다.
- `.env*` 파일(`.env.example` 제외)과 `.vercel/` 디렉터리는 절대 Git에 스테이징하거나 커밋하지 않는다.
- `npm.cmd run env:push`는 Vercel **Development** 환경에만 업로드하며, `Production` 또는 `Preview`와 함께 묶여 있는 운영 키는 덮어쓰지 않고 건너뛴다.
- 집 PC처럼 로컬 환경변수가 최신일 때는 `npm.cmd run sync`나 `vercel env pull`을 먼저 실행하지 말고, 반드시 `npm.cmd run env:push`를 먼저 실행한다.
