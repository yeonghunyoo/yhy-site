// scene.js 타입(빌드 도구 없이 브라우저에서도 그대로 도는 JS라 선언을 따로 둔다)
export interface HeroOptions {
  cell?: number;
  minCols?: number;
  maxCols?: number;
  cols?: number | null;
  levels?: number;
  dither?: boolean;
  aspect?: number | null;
  palette?: { dark?: string; light?: string; accent?: string };
  modelUrl?: string | null;
  points?: Record<string, [number, number, number]> | null;
  preserve?: boolean;
  /** 'pixel' = 계조 칸, 'ascii' = 글자(밝기 ramp + 윤곽 - / | \) */
  mode?: 'pixel' | 'ascii';
  ramp?: string;
  edge?: number;
}

export interface Hero {
  ready: Promise<void>;
  /** 셰이더 미리 컴파일(11/09, TBT) — 첫 그리기 전에 기다린다 */
  prepare(): Promise<void>;
  resize(width?: number, height?: number): void;
  render(): void;
  setProgress(p: number): void;
  /** 마지막 문장 뒤 정리(0~1): 픽셀이 가운데로 모여 사라진다 */
  setOutro(o: number): void;
  /** 눈 숫자 박자(정수) — 바꿀 때마다 눈 칸의 0·1이 칸마다 다른 주기로 다시 뽑힌다 */
  setTick(n: number): void;
  setOptions(next: HeroOptions): void;
  snapshot(): { width: number; height: number; data: number[] };
  loadModel(url: string): Promise<void>;
  dispose(): void;
}

export declare const STEP1: number;
export declare const RESOLVE: number;
export declare const FACE: number;
export function createHero(canvas: HTMLCanvasElement, options?: HeroOptions): Hero;
