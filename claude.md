# System Resource Monitor

CPU, RAM, GPU 등 시스템 리소스를 실시간 모니터링하는 데스크톱 애플리케이션.

## 프로젝트 개요

- **목적**: Windows 환경에서 시스템 리소스(CPU/메모리/GPU/디스크/네트워크)를 실시간 대시보드로 시각화
- **타겟 플랫폼**: Windows (1순위), macOS/Linux (2순위)
- **UI 기반**: Claude Design에서 생성된 `index.html` 디자인을 React 컴포넌트로 변환하여 사용

## 기술 스택

### 핵심
- **Electron** (최신 안정 버전, v30+)
- **React 18** + **TypeScript**
- **Vite** (빌드 도구)
- **Tailwind CSS** (디자인에서 사용된 스타일 유지)

### 시스템 메트릭 수집
- **systeminformation** (`si` 패키지) — 크로스 플랫폼 CPU/RAM/디스크/네트워크
- **GPU 모니터링**:
  - NVIDIA: `nvidia-smi` CLI 파싱 (child_process.exec)
  - AMD/Intel: `systeminformation`의 `graphics()` 활용
  - GPU 사용률, VRAM, 온도, 전력 소비 수집
- **차트**: `recharts` 또는 `chart.js`

### 데이터 영속성 (필요 시)
- **sql.js** 사용 (히스토리 로깅용)
- ❌ better-sqlite3 **사용 금지** (네이티브 컴파일 이슈 회피)
- DB 파일은 `app.getPath('userData')` 하위에 저장

## 아키텍처

```
/src
  /main               # Electron 메인 프로세스
    index.ts          # 엔트리포인트, BrowserWindow 생성
    /services
      system-monitor.ts  # systeminformation 래퍼
      gpu-monitor.ts     # nvidia-smi 파서
      ipc-handlers.ts    # IPC 핸들러 등록
  /preload
    index.ts          # contextBridge로 안전한 API 노출
  /renderer           # React 앱
    App.tsx
    /components       # 디자인에서 추출한 UI 컴포넌트
    /hooks
      useMetrics.ts   # 메트릭 구독 훅
    /types
```

### IPC 규약
- **메인 → 렌더러**: `metrics:update` 이벤트로 1초 간격 푸시
- **렌더러 → 메인**: `metrics:subscribe`, `metrics:unsubscribe`, `metrics:get-static`
- 모든 IPC는 preload의 `contextBridge.exposeInMainWorld('api', {...})`로 노출
- `nodeIntegration: false`, `contextIsolation: true` 필수

## 데이터 모델

```typescript
interface SystemMetrics {
  timestamp: number;
  cpu: {
    usage: number;        // 0-100
    perCore: number[];    // 각 코어별 사용률
    temperature?: number; // 섭씨, 지원 시
    frequency: number;    // MHz
  };
  memory: {
    total: number;        // bytes
    used: number;
    available: number;
    swapUsed: number;
    swapTotal: number;
  };
  gpu: Array<{
    name: string;
    utilization: number;  // 0-100
    memoryUsed: number;   // MB
    memoryTotal: number;
    temperature: number;
    power?: number;       // W
  }>;
  disk: Array<{ mount: string; used: number; total: number; readRate: number; writeRate: number; }>;
  network: { interface: string; rxRate: number; txRate: number; }[];
}
```

## 주요 규약

### 코드 스타일
- 함수 컴포넌트 + 훅만 사용 (클래스 컴포넌트 금지)
- 모든 비동기는 `async/await` (then 체인 지양)
- 에러는 try/catch로 잡고 main 프로세스 로그에 기록
- 파일 하단에 default export 금지. named export 사용

### 성능
- 메트릭 수집 인터벌: **1초 기본**, 사용자 설정으로 0.5~5초 조정 가능
- 히스토리 버퍼: 최근 **60개 샘플**만 메모리 보관 (차트용)
- 긴 히스토리는 sql.js로 디스크 저장
- 렌더러에서 불필요한 리렌더 방지 — `React.memo`, `useMemo` 적극 활용

### 보안
- contextIsolation + preload 스크립트 필수
- 렌더러에서 `require`, `process`, `fs` 직접 접근 금지
- nvidia-smi 등 외부 프로세스 실행은 main 프로세스에서만

## GPU 모니터링 상세 (NVIDIA)

```bash
nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw --format=csv,noheader,nounits
```

- 1초 간격 `exec` 호출
- nvidia-smi 미설치 시 graceful fallback (systeminformation)
- 타임아웃: 500ms, 실패 시 이전 값 유지하고 에러 상태 플래그 설정

## 빌드 & 실행

```bash
npm install
npm run dev       # Vite + Electron 개발 모드
npm run build     # 프로덕션 빌드
npm run package   # electron-builder로 인스톨러 생성
```

## UI 구현 시 주의사항

- Claude Design의 `index.html`은 **정적 HTML/CSS**임. React 컴포넌트로 분해 변환 필요
- 디자인의 색상/폰트/레이아웃은 **그대로 유지**. Tailwind 클래스 기반으로 재구성
- 차트 영역은 recharts로 대체하되, 디자인의 스타일 톤 유지
- 다크 테마 우선 (시스템 모니터링 앱 관례)

## 금지 사항

- ❌ better-sqlite3, node-sqlite3 등 네이티브 컴파일 필요한 SQLite 패키지
- ❌ 렌더러 프로세스에서 Node.js API 직접 호출
- ❌ 무한 성장하는 배열/맵 (메모리 누수)
- ❌ setInterval 없이 setTimeout 재귀 (항상 cleanup 가능한 구조)
