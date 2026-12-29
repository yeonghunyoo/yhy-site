#!/bin/sh
# dev 브랜치 공개 정적 화면을 Cloudflare Workers Preview로 배포한다.
set -eu

if [ "$(git branch --show-current)" != dev ]; then
  echo 'Preview 배포는 dev 브랜치에서만 실행한다.' >&2
  exit 1
fi

export PUBLIC_CHAT_ENABLED=0
astro build
wrangler preview --name dev
