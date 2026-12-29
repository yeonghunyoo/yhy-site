# dev 화면 Preview

`dev` 브랜치의 공개 정적 화면은 Cloudflare Workers Preview로 확인한다. 운영 Worker의 배포 주소와 별도 URL을 사용한다. `main` 운영 배포는 사용자 승인 후에만 진행한다.

## 준비 및 배포

1. Cloudflare 계정에 Wrangler 로그인하거나 CI에 배포 권한을 설정한다.
2. 해당 Worker의 **Domains → Worker URL → Preview**를 한 번 켠다. `wrangler.jsonc`에도 `preview_urls: true`를 선언해 이후 운영 배포 시 설정이 유지되게 했다. 이 토글은 운영 배포 없이 Cloudflare 대시보드에서 켤 수 있다.
3. `dev` 브랜치에서 `pnpm verify`를 실행한다.
4. `pnpm --filter portfolio-web deploy:preview`를 실행한다.
5. Wrangler가 반환한 Preview URL의 `/ko/`와 `/en/`에서 화면과 폰트 응답을 확인한다.

Preview 설정은 `apps/site/wrangler.jsonc`의 `previews`에 있다. 운영 D1·KV·R2·Vectorize 바인딩과 비밀값을 Preview에 연결하지 않는다. 그래서 이 Preview는 공개 정적 페이지 검토용이며 API·로그인·관리자·블로그 동적 경로는 제공하지 않는다. 이 기능들도 검증하려면 각 서비스에 별도 dev 리소스를 만들고 해당 ID만 `previews`에 연결해야 한다.

Preview URL은 기본적으로 외부에서 접근할 수 있다. 비공개 검토가 필요하면 Cloudflare Access를 설정한 뒤 공유한다.
