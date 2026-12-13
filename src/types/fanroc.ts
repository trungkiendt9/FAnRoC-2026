export type DivisionId = 'tieuhoc_morong' | 'tieuhoc_noibo' | 'thcs' | 'thpt';

export type FlightMode = 'assisted' | 'standard';

export type ExamMode = 'screening_1v1' | 'match_3v3_single' | 'match_3v3_bo3' | 'penalty_1v1';

export type DroneRole = 'striker' | 'keeper' | 'sweeper';

export type TeamColor = 'red' | 'blue';

export type CameraPreset = 'chase' | 'sideline' | 'fpv';

export type GamePhase =
  | 'title'
  | 'countdown'
  | 'playing'
  | 'halftime'
  | 'overtime'
  | 'penalty_shootout'
  | 'paused'
  | 'finished';

export interface DivisionInfo {
  id: DivisionId;
  label: string;
  targetGroup: string;
  defaultFlightMode: FlightMode;
  flightModeLabel: string;
}

export const DIVISIONS: DivisionInfo[] = [
  {
    id: 'tieuhoc_morong',
    label: 'Tiểu học – Mở rộng',
    targetGroup: 'Lớp 3–5 ngoài hệ thống FPT Schools',
    defaultFlightMode: 'assisted',
    flightModeLabel: 'Chế độ hỗ trợ (Giữ độ cao, tự cân bằng)',
  },
  {
    id: 'tieuhoc_noibo',
    label: 'Tiểu học – Nội bộ',
    targetGroup: 'Lớp 3–5 FPT Schools',
    defaultFlightMode: 'assisted',
    flightModeLabel: 'Chế độ hỗ trợ (Giữ độ cao, tự cân bằng)',
  },
  {
    id: 'thcs',
    label: 'THCS',
    targetGroup: 'Lớp 6–9 FPT Schools',
    defaultFlightMode: 'standard',
    flightModeLabel: 'Chế độ tiêu chuẩn (Vật lý quán tính đầy đủ)',
  },
  {
    id: 'thpt',
    label: 'THPT',
    targetGroup: 'Lớp 10–12 FPT Schools',
    defaultFlightMode: 'standard',
    flightModeLabel: 'Chế độ tiêu chuẩn (Vật lý quán tính đầy đủ)',
  },
];

export interface MatchConfig {
  pilotName: string;
  teamName: string;
  division: DivisionId;
  flightMode: FlightMode;
  examMode: ExamMode;
  playerRole: DroneRole;
  botDifficulty: number; // 1 to 5 (default 3 per Phụ lục 1)
  durationSeconds: number; // 180s standard, 15s penalty
}

export interface RuleLogEntry {
  id: string;
  timeStr: string;
  type: 'goal' | 'invalid_goal' | 'offside' | 'offside_clear' | 'warning' | 'penalty' | 'info';
  team?: TeamColor;
  message: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  countdownValue: number;
  timeRemaining: number;
  currentSet: number; // 1..3 for BO3
  redScore: number;
  blueScore: number;
  redSetWins: number;
  blueSetWins: number;
  redOffside: boolean;
  blueOffside: boolean;
  redWarnings: number;
  blueWarnings: number;
  playerGoalBlockTimer: number; // 0..5.0s warning when hovering inside goal
  playerSpeed: number;
  playerAltitude: number;
  gamepadConnected: boolean;
  validGoalsByPlayer: number;
  invalidAttemptsByPlayer: number;
  lastBanner: {
    text: string;
    subtext?: string;
    tone: 'red' | 'blue' | 'amber' | 'emerald';
    timestamp: number;
  } | null;
  recentLogs: RuleLogEntry[];
  setHistory: Array<{ set: number; red: number; blue: number }>;
  winner: 'red' | 'blue' | 'draw' | null;
  winReason: string;
}

export interface SavedAttempt {
  id: string;
  dateIso: string;
  pilotName: string;
  teamName: string;
  divisionLabel: string;
  examMode: ExamMode;
  flightMode: FlightMode;
  botDifficulty: number;
  playerGoals: number;
  redScore: number;
  blueScore: number;
  warnings: number;
  resultText: string;
}
