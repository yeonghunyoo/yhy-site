# yhy-site 작업 규칙

- 작업 전 `git status`와 관련 문서를 확인한다.
- 비밀값을 출력하거나 커밋하지 않는다.
- 한국어와 영어 페이지를 함께 확인한다.
- 코드 변경 후 `pnpm verify`를 실행한다.
- 작업 순서: 복잡한 변경은 먼저 설계 → 수정 → 테스트 → dev 적용·배포 → 사용자 승인 후 main 적용·운영 배포.
- dev 결과를 사용자가 확인할 수 있는 주소와 검증 결과를 제시한다. dev 배포 대상이 정해지지 않았으면 확인하고, 로컬 개발 서버를 원격 dev 배포로 표현하지 않는다.
- 공개 화면의 dev 배포는 `dev` 브랜치에서 `pnpm --filter portfolio-web deploy:preview`로 Cloudflare Workers Preview에 올린다. Preview는 정적 화면 전용이며 운영 데이터 바인딩을 갖지 않는다. URL과 HTTP 응답을 확인한 뒤 사용자에게 전달한다.
- main 브랜치 반영과 운영 배포는 사용자의 명시적 승인 후 진행한다. dev 검증 완료만으로 main에 푸시하지 않는다.

## WSL Ubuntu 작업 환경

- Codex는 터미널 작업에 `wsl.exe -d Ubuntu -- bash -lc '<명령>'`을 사용한다. PowerShell에서 프로젝트 개발 명령을 실행하지 않는다.
- Ubuntu 작업 복사본은 WSL 내부 파일시스템의 `/home/yh/projects/yhy-site`에 둔다. 모든 명령은 이 경로로 `cd`한 뒤 실행한다. `/mnt/c` 복사본의 `node_modules`와 섞지 않는다.
- 프로젝트별 Node 버전은 `.mise.toml`에 고정한다. 명령은 `mise exec -- node ...` 또는 `mise exec -- pnpm ...`으로 실행한다. 설치할 때 `mise exec -- pnpm install --store-dir /home/yh/projects/yhy-site/.pnpm-store`를 사용해 의존성을 이 복사본의 `node_modules`와 `.pnpm-store`에 둔다.
- WSL 접근 거부가 나면 승인된 권한으로 같은 명령을 재시도한다. WSL Git이 대량 변경을 표시하면 줄바꿈 설정을 먼저 확인하고 파일을 덮어쓰지 않는다.
- 개발 서버의 ready 로그만으로 성공을 보고하지 않는다. 실제 HTTP 요청과 서버 프로세스 상태를 확인한다.
- 사이트 개발 서버: `ASTRO_TELEMETRY_DISABLED=1 mise exec -- corepack pnpm --filter portfolio-web exec astro dev --host 0.0.0.0`. 기본 주소는 `http://localhost:4321/`이며 `/`는 `/ko/`로 이동한다. Codex의 기본 샌드박스에서는 WSL 포트 접속이 차단될 수 있으므로, 연결 거부가 나면 승인된 권한에서 다시 HTTP 응답을 확인한다.

## 완료 조건

- 테스트 통과
- 빌드 통과
- 타입 검사 통과
- 변경 파일과 운영 영향을 요약
