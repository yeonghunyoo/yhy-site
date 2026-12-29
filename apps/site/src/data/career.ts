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
        "Let's Bee 필리핀 음식 배달 서비스 · 2024.07 – 2025.01 Flutter · Flutter 기반 유저·파트너(점주) 앱 UI/UX 구현 · 번역 자동화 적용",
        "Let's Bee 클락 지역 배달 서비스 · 2023.06 – 2024.11 iOS · 로그인·계정 관련 UX 개선, 장바구니 동기화와 탭 간 스크롤 위치 유지 등 사용자 상태 관리 문제 해결, 배달 주문 과정의 UI/UX 개선",
        'MyCONECT 호텔 비대면 서비스 플랫폼 · 2023.04 – 2024.12 iOS · Firebase ML Kit 얼굴 인식·OCR 신분증 인식 기반 본인확인, 예약 데이터를 시간 단위로 시각화하는 가로 스택 차트 UI 구현 및 API 연동',
      ],
      en: [
        "Let's Bee Philippines food delivery service · Jul 2024 – Jan 2025 Flutter · Implemented UI/UX for user and partner apps using Flutter · Applied translation automation",
        "Let's Bee Clark local delivery service · Jun 2023 – Nov 2024 iOS · Improved login and account-related UX, resolved user-state issues such as cart synchronization and scroll position persistence across tabs, and improved delivery-flow UI/UX",
        'MyCONECT contactless hotel service platform · Apr 2023 – Dec 2024 iOS · Implemented face recognition with Firebase ML Kit and ID recognition using an OCR library, and built a horizontal stacked chart UI to visualize booking data by hour with API integration',
      ],
    },
  },
  {
    name: { ko: '트립에이드', en: 'Tripaid' }, months: 12,
    period: { ko: '2025.10 – 2026.09', en: 'Oct 2025 – Sep 2026' },
    summary: { ko: '헬미닥 AI 채팅 건강상담 서비스 · iOS 네이티브 앱 개발 및 아키텍처/DX 고도화', en: 'Helpmedoc AI chat health consultation service · Native iOS app development and architecture/DX improvements' },
    highlightTitles: { ko: ['iOS 사용성', '네트워크와 인증', '디자인 협업'], en: ['iOS experience', 'Networking and authentication', 'Design collaboration'] },
    highlights: {
      ko: ['Android 대비 정체된 iOS 환경을 점검해 UI/UX 전반 개선, 플랫폼 간 정합성 확보. 디자인 컴포넌트화·토큰화로 뷰 유지보수성 향상', '네트워크 인터셉터 계층에서 응답·에러 처리와 인증 토큰 주입·갱신을 일원화하고, 커스텀 로깅으로 디버깅 환경 개선', 'Claude Design으로 디자인 샘플을 제작해 팀 간 방향성을 공유하고, 디자인·번역 결과를 네이티브 리소스로 변환해 개발 전달 속도 개선'],
      en: ['Reviewed the stagnant iOS experience against Android, improved UI/UX throughout, and aligned platforms. Improved view maintainability through design components and tokens.', 'Centralized response and error handling, automated authentication token injection and refresh through a network interceptor layer, and improved the debugging environment with custom logging.', 'Used Claude Design to create design samples for team alignment, then converted design and translation outputs into native resources for faster implementation.'],
    },
  },
  {
    name: { ko: '클러쉬(주)', en: 'Clush' }, note: { ko: '반도체 기업 프로젝트', en: 'Semiconductor company project' }, since: [2026, 9],
    period: { ko: '2026.09 – 현재', en: 'Sep 2026 – Present' },
    summary: { ko: '사내 문서 기반 RAG AI Agent 구축 프로젝트 · 문서 데이터 품질 및 처리 운영 시스템 설계·개발 (React · Milvus · Oracle · S3)', en: 'Internal document RAG AI Agent project · Design and development of document data quality and processing operations systems (React · Milvus · Oracle · S3)' },
    highlightTitles: { ko: ['데이터 품질', 'Agent 관리자', '문서 처리 운영'], en: ['Data quality', 'Agent administration', 'Document processing operations'] },
    highlights: {
      ko: ['수만 건 규모의 사내 문서와 수백만 개 청크 데이터를 분석·개선해 RAG 검색 품질과 Agent 응답 정확도 향상에 기여', 'React 기반 Agent 관리자 대시보드를 개발해 기간별 토큰 사용량·사용자 현황·문서별 검색 순위 등 운영 지표 시각화', '문서 파싱·VLM 해석·임베딩 각 단계의 처리 상태를 기록하고 추적하는 문서 처리 운영 시스템 설계·구현 · Oracle 테이블 기반 큐 처리 · 단계별 버전 관리 · 처리 이력 및 데이터 상태 관리 · 조건 기반 자동 재처리 · 문서 처리 스케줄링'],
      en: ['Analyzed and improved tens of thousands of internal documents and millions of chunks, contributing to better RAG retrieval quality and Agent answer accuracy', 'Built a React-based Agent administration dashboard to visualize operational metrics, including token usage by period, user activity, and document search rankings', 'Designed and implemented a document processing operations system to record and track each pipeline stage, including parsing, VLM interpretation, and embedding · Oracle table-based queue processing · stage-level versioning · processing history and data-state management · condition-based automated reprocessing · document processing scheduling'],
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
