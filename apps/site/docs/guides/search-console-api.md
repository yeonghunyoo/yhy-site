# Google Search Console API

Google Cloud 프로젝트는 `portfolio-web-yhy`이고, Search Console 도메인 속성은 `sc-domain:bettercurl.dev`다. API는 2026-12-28에 활성화했다. 이 연동은 WSL에서 SEO 데이터를 읽는 용도이며 사이트의 Google 로그인이나 Cloudflare Worker 인증 설정과 독립적이다.

## 인증 설정

1. Google Cloud에서 Search Console API(`searchconsole.googleapis.com`)를 활성화한다.
2. OAuth 데이터 액세스에 `https://www.googleapis.com/auth/webmasters.readonly`를 추가한다. 앱이 테스트 중이면 승인에 사용할 Google 계정을 테스트 사용자로 추가한다. 이 계정은 Search Console 속성에도 접근할 수 있어야 한다.
3. 데스크톱 OAuth 클라이언트 JSON을 다운로드한다. JSON과 토큰은 저장소, 채팅, 배포 환경에 넣지 않는다.
4. 데스크톱 OAuth 클라이언트로 PKCE와 루프백 콜백을 사용하는 인증을 시작하고, WSL이 실행 중인 PC의 Chrome에서 승인한다. 휴대폰으로 원격 조작할 때도 PC Chrome을 사용한다. 사이트의 `/auth/callback/google`은 사이트 로그인용이다.
5. 토큰을 WSL의 `~/.config/search-console/credentials.json`에 저장한다. 디렉터리는 사용자만 접근하도록, 파일은 사용자만 읽고 쓸 수 있도록 설정한다. 테스트 모드의 토큰이 만료되면 다시 승인한다.

[Google Search Console API 인증 안내](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing)와 [데스크톱 OAuth 안내](https://developers.google.com/identity/protocols/oauth2/native-app)를 참고한다. 기본 `gcloud auth login`으로는 Search Console 권한을 받지 않는다.

## 연동 확인

- `GET https://www.googleapis.com/webmasters/v3/sites`에서 `sc-domain:bettercurl.dev`를 확인한다.
- `GET https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Abettercurl.dev/sitemaps`에서 제출 상태와 오류를 확인한다. 2026-12-28 최초 확인 시 메인 12개, 블로그 2개 URL이 제출됐고 두 사이트맵 모두 읽기 완료, 오류와 경고 0건이었다.
- 개별 URL 색인 상태는 URL Inspection API로 확인한다. 사이트맵 읽기 성공만으로 색인 여부를 판단하지 않는다.

