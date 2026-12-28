// 경력 기간과 업무는 yh-portfolio의 이력서 콘텐츠를 기준으로 한다.
// 현재 회사의 기간은 빌드한 달까지 센다(시작 달 포함).
import type { Locale } from '../i18n';

interface Job {
  name: Record<Locale, string>;
  /** 이름 아래 작은 글씨(파견·고객사 등) */
  note?: Record<Locale, string>;
  months?: number;
  since?: [number, number];
  period: Record<Locale, string>;
  summary: Record<Locale, string>;
  highlights: Record<Locale, string[]>;
}

const JOBS: Job[] = [
  {
    name: { ko: '알파이글루', en: 'AlphaIgloo' }, months: 17,
    period: { ko: '2020.11 – 2022.03', en: 'Nov 2020 – Mar 2022' },
    summary: { ko: '사주 기반 AI 작명 서비스의 iOS 앱 유지보수', en: 'Maintained a native iOS app for an AI-powered naming service.' },
    highlights: { ko: ['UI/UX 개선과 운세 콘텐츠 추가'], en: ['Improved UI/UX and added fortune-telling content.'] },
  },
  {
    name: { ko: '홀리츠', en: 'holich' }, months: 23,
    period: { ko: '2023.04 – 2025.02', en: 'Apr 2023 – Feb 2025' },
    summary: { ko: '배달·호텔 서비스의 iOS 및 Flutter 앱 개발', en: 'Built iOS and Flutter apps for delivery and hospitality services.' },
    highlights: {
      ko: ['Let’s Bee 앱 UI/UX와 번역 자동화', '장바구니 동기화·스크롤 캐싱 등 기능 개선', 'MyCONECT 비대면 본인확인·예약 기능'],
      en: ['Built Let’s Bee app UI/UX and integrated translation automation.', 'Improved cart sync, scroll position caching, and account flows.', 'Built remote identity verification and booking features for MyCONECT.'],
    },
  },
  {
    name: { ko: '트립에이드', en: 'Tripaid' }, months: 12,
    period: { ko: '2025.10 – 2026.09', en: 'Oct 2025 – Sep 2026' },
    summary: { ko: '헬미닥 AI 건강상담 서비스의 네이티브 iOS 앱 개발', en: 'Built the native iOS app for Helpmedoc, an AI health consultation service.' },
    highlights: {
      ko: ['iOS UI/UX 정비와 플랫폼 간 일관성 개선', '네트워크 인터셉터·토큰 갱신 자동화', '디자인·번역 결과의 네이티브 리소스 변환'],
      en: ['Refined iOS UI/UX and improved consistency across platforms.', 'Introduced network interceptors and automated token refresh.', 'Converted design and translation outputs into native resources.'],
    },
  },
  {
    name: { ko: '클러쉬(주)', en: 'Clush' }, note: { ko: '반도체 기업 프로젝트', en: 'Semiconductor company project' }, since: [2026, 9],
    period: { ko: '2026.09 – 현재', en: 'Sep 2026 – Present' },
    summary: { ko: '사내 문서 기반 RAG AI Agent 관리자·문서 데이터 도구 개발', en: 'Building administration and document data tools for an internal RAG AI agent.' },
    highlights: {
      ko: ['토큰 사용량·사용자 현황 대시보드', 'Milvus 문서 임베딩 데이터 정합성 개선', '파싱·VLM·임베딩 파이프라인 운영 도구'],
      en: ['Built token usage and user activity dashboards.', 'Improved integrity of document embeddings in Milvus.', 'Built tools for parsing, VLM, and embedding pipelines.'],
    },
  },
];

export function career(locale: Locale, now = new Date()) {
  const jobs = JOBS.map((j) => {
    const months = j.months ?? now.getFullYear() * 12 + (now.getMonth() + 1) - (j.since![0] * 12 + j.since![1]) + 1;
    return { name: j.name[locale], note: j.note?.[locale], months, current: Boolean(j.since), period: j.period[locale], summary: j.summary[locale], highlights: j.highlights[locale] };
  });
  // 트립에이드 종료와 클러쉬 시작이 같은 2026.09라 총 경력에서는 한 번만 센다.
  return { jobs, total: jobs.reduce((t, j) => t + j.months, 0) - 1 };
}

export function formatMonths(n: number, locale: Locale): string {
  const y = Math.floor(n / 12), m = n % 12;
  if (locale === 'ko') return [y ? `${y}년` : '', m ? `${m}개월` : ''].filter(Boolean).join(' ') || '0개월';
  return [y ? `${y} yr` : '', m ? `${m} mo` : ''].filter(Boolean).join(' ') || '0 mo';
}
