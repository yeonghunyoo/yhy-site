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
  highlightTitles: Record<Locale, string[]>;
}

const JOBS: Job[] = [
  {
    name: { ko: '알파이글루', en: 'AlphaIgloo' }, months: 17,
    period: { ko: '2020.11 – 2022.03', en: 'Nov 2020 – Mar 2022' },
    summary: { ko: '사주기반 아이 이름 작명 서비스 · 네이티브 iOS 앱 유지보수', en: 'Saju-based baby name service · Native iOS app maintenance' },
    highlightTitles: { ko: ['UI/UX 개선', '운세 콘텐츠'], en: ['UI and UX', 'Fortune content'] },
    highlights: { ko: ['UI/UX 개선 및 콘텐츠 추가', "'오늘의 띠별 운세', '타로 신년운세' 콘텐츠 추가"], en: ['UI/UX improvements and content additions', "Added ‘Today’s Zodiac Fortune’ and ‘New Year Tarot Fortune’ content"] },
  },
  {
    name: { ko: '홀리츠', en: 'holich' }, months: 23,
    period: { ko: '2023.04 – 2025.02', en: 'Apr 2023 – Feb 2025' },
    summary: { ko: '배달·호텔 서비스 앱 개발', en: 'Delivery and hospitality service app development' },
    highlightTitles: { ko: ["Let’s Bee 필리핀", "Let’s Bee 클락", "MyCONECT"], en: ["Let’s Bee Philippines", "Let’s Bee Clark", "MyCONECT"] },
    highlights: {
      ko: [
        "Let's Bee 필리핀 음식 배달 서비스 · 2024.07 – 2025.01 Flutter · 유저·파트너(점주) 앱 UI/UX 구현 · 번역 자동화 프로세스를 기능 개발에 통합",
        "(구) Let's Bee 클락 지역 배달 서비스 · 2023.06 – 2024.11 iOS · UI/UX 개선 및 트러블슈팅 6건 — 로그아웃 플래그, 장바구니 동기화, 탭 간 스크롤 위치 캐싱, 비밀번호 찾기, Apple 계정 삭제 대응(토큰 revoke), SNS 가입 정보 통일",
        'MyCONECT 호텔 비대면 서비스 플랫폼 · 2023.04 – 2024.12 iOS · 얼굴·신분증 인식 기반 본인확인, 가로 스택 차트 형태의 시간별 예약 기능',
      ],
      en: [
        "Let's Bee Philippines food delivery service · Jul 2024 – Jan 2025 Flutter · Implemented user and partner app UI/UX · Integrated translation automation into feature development",
        "Former Let's Bee Clark local delivery service · Jun 2023 – Nov 2024 iOS · 6 UI/UX improvements and troubleshooting items — logout flag, cart synchronization, scroll position caching across tabs, password recovery, Apple account deletion (token revoke), and unified social sign-up information",
        'MyCONECT contactless hotel service platform · Apr 2023 – Dec 2024 iOS · Identity verification using face and ID recognition, and hourly booking in a horizontal stack chart',
      ],
    },
  },
  {
    name: { ko: '트립에이드', en: 'Tripaid' }, months: 12,
    period: { ko: '2025.10 – 2026.09', en: 'Oct 2025 – Sep 2026' },
    summary: { ko: '헬미닥 AI 채팅 건강상담 서비스 · iOS 네이티브 앱 개발 및 아키텍처/DX 고도화', en: 'Helpmedoc AI chat health consultation service · Native iOS app development and architecture/DX improvements' },
    highlightTitles: { ko: ['iOS 사용성', '네트워크와 인증', '디자인 작업', '팀 협업'], en: ['iOS experience', 'Networking and authentication', 'Design workflow', 'Team collaboration'] },
    highlights: {
      ko: ['Android 대비 정체된 iOS 환경을 점검해 UI/UX 전반 개선, 플랫폼 간 정합성 확보. 디자인 컴포넌트화·토큰화로 뷰 유지보수성 향상', '응답·에러 처리를 인터셉터 계층으로 분리해 중복 제거, 인증 토큰 주입·갱신 자동화. 커스텀 로깅으로 디버깅 효율 개선', 'Claude Design을 활용한 디자인 소요 최소화', '디자인 샘플로 팀 간 방향성 공유, 디자인·번역 결과를 네이티브 리소스로 컨버트해 빠르게 전달'],
      en: ['Reviewed the stagnant iOS experience against Android, improved UI/UX throughout, and aligned platforms. Improved view maintainability through design components and tokens.', 'Removed duplication by separating response and error handling into interceptors; automated auth token injection and refresh. Improved debugging with custom logging.', 'Reduced design effort using Claude Design.', 'Shared direction across teams with design samples; converted design and translation output into native resources for faster delivery.'],
    },
  },
  {
    name: { ko: '클러쉬(주)', en: 'Clush' }, note: { ko: '반도체 기업 프로젝트', en: 'Semiconductor company project' }, since: [2026, 9],
    period: { ko: '2026.09 – 현재', en: 'Sep 2026 – Present' },
    summary: { ko: '사내 문서 기반 RAG AI Agent 구축 프로젝트 · Agent 관리자 기능 및 문서 데이터 관리 도구 개발 (React · Milvus · Oracle · S3)', en: 'Internal document RAG AI Agent project · Agent administration and document data management tools (React · Milvus · Oracle · S3)' },
    highlightTitles: { ko: ['Agent 관리', '문서 임베딩', '파이프라인 운영'], en: ['Agent administration', 'Document embeddings', 'Pipeline operations'] },
    highlights: {
      ko: ['Agent 관리자 대시보드 구현 · 집계 API 연동 차트로 기간별 토큰 사용량·사용자 현황 시각화 · 문서별 검색 순위로 RAG 참조 빈도 지표 제공', 'Milvus 기반 6만여 건 문서 임베딩 데이터 관리로 정합성 개선 및 Agent 답변 정확도에 기여 · 임베딩 결과 분석 기반 파서 모듈 개선 · 벡터 컬렉션 대량 데이터 오류 교정·백필', '파이프라인 운영 도구 개발 · 파싱·VLM 해석·임베딩 단계별 처리·재처리 기능 구현 · 기존 파이프라인에 큐 처리 도입으로 현황 상세화 · 문서 처리 스케줄링 기능'],
      en: ['Agent admin dashboard · Visualized token usage by period and user activity with aggregate API charts · Added RAG reference frequency metrics from per-document search rankings', 'Managed over 60,000 Milvus document embedding records to improve consistency and answer accuracy · Improved parser modules based on embedding analysis · Corrected and backfilled bulk vector collection errors', 'Pipeline operations tools · Implemented parse, VLM interpretation, embedding, and reprocessing by stage · Added queue processing to clarify pipeline status · Added document processing schedules'],
    },
  },
];

export function career(locale: Locale, now = new Date()) {
  const jobs = JOBS.map((j) => {
    const months = j.months ?? now.getFullYear() * 12 + (now.getMonth() + 1) - (j.since![0] * 12 + j.since![1]) + 1;
    return { name: j.name[locale], note: j.note?.[locale], months, current: Boolean(j.since), period: j.period[locale], summary: j.summary[locale], highlights: j.highlights[locale].map((text, index) => ({ title: j.highlightTitles[locale][index], text })) };
  });
  // 트립에이드 종료와 클러쉬 시작이 같은 2026.09라 총 경력에서는 한 번만 센다.
  return { jobs, total: jobs.reduce((t, j) => t + j.months, 0) - 1 };
}

export const EDUCATION = {
  label: { ko: '학력', en: 'Education' },
  school: { ko: '동서울대학교 컴퓨터소프트웨어학과', en: 'Dong Seoul University · Computer Software' },
  degree: { ko: '전문대학 졸업', en: 'Associate degree · Graduated' },
  period: '2014.03 – 2019.02',
};

export function formatMonths(n: number, locale: Locale): string {
  const y = Math.floor(n / 12), m = n % 12;
  if (locale === 'ko') return [y ? `${y}년` : '', m ? `${m}개월` : ''].filter(Boolean).join(' ') || '0개월';
  return [y ? `${y} yr` : '', m ? `${m} mo` : ''].filter(Boolean).join(' ') || '0 mo';
}
