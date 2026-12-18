import { SEED_SCENARIOS, type SeedChoice, type SeedScenario, type SeedTurn } from '../data/seedScenarios';
import type {
  CommunityScamReport,
  GameSessionRow,
  LeaderboardEntry,
  ScamChannel,
  StartSessionResponse,
  SubmitChoiceResponse,
  TurnPayload,
} from './database.types';

const STORAGE_KEY = 'scam_dojo_local_state_v1';

interface LocalState {
  userId: string;
  nickname: string;
  email: string | null;
  totalXp: number;
  sessions: GameSessionRow[];
  lastSubmitBySession: Record<string, number>;
  reports: CommunityScamReport[];
  communityBoard: Array<{
    user_id: string;
    nickname: string;
    best_money_saved: number;
    total_xp: number;
  }>;
}

const BANNED_WORDS = ['FUCK', 'SHIT', 'BITCH', 'ASS', 'DICK', 'CUNT', 'SCAMMER', 'ADMIN'];

function makeId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function maskSensitiveText(text: string): string {
  return text
    .replace(/\b[6-9]\d{9}\b/g, '+91-XXXXXX')
    .replace(/\b[A-Za-z0-9.\-_]{2,}@[A-Za-z]{2,}\b/g, '***@upi');
}

function loadState(): LocalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalState;
    }
  } catch {
    // Fall back to fresh state
  }

  const uid = makeId();
  const initial: LocalState = {
    userId: uid,
    nickname: `NINJA_${uid.replace(/-/g, '').slice(0, 4).toUpperCase()}`,
    email: null,
    totalXp: 0,
    sessions: [],
    lastSubmitBySession: {},
    reports: [
      {
        id: 'rep-seed-1',
        masked_message:
          'Dear SBI User your YONO KYC expired today. Update immediately on bit.ly/sbi-kyc-fast or account blocked at 6PM.',
        channel: 'SMS',
        created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
      {
        id: 'rep-seed-2',
        masked_message:
          'Mumbai Customs: FedEx parcel in your Aadhaar contains illegal items. Call +91-XXXXXX immediately for Skype verification.',
        channel: 'Phone Call',
        created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
      },
      {
        id: 'rep-seed-3',
        masked_message:
          'OLX Buyer sent QR code saying scan and enter UPI PIN on ***@upi to receive ₹8,000 advance.',
        channel: 'UPI App',
        created_at: new Date(Date.now() - 1000 * 60 * 520).toISOString(),
      },
    ],
    communityBoard: [
      { user_id: 'bot-1', nickname: 'KAVACH_99', best_money_saved: 50000, total_xp: 1450 },
      { user_id: 'bot-2', nickname: 'CYBER_RANI', best_money_saved: 50000, total_xp: 1120 },
      { user_id: 'bot-3', nickname: 'UPI_SENSEI', best_money_saved: 45000, total_xp: 890 },
      { user_id: 'bot-4', nickname: 'BLR_BYTE', best_money_saved: 40000, total_xp: 640 },
      { user_id: 'bot-5', nickname: 'DELHI_WALL', best_money_saved: 35000, total_xp: 480 },
    ],
  };
  saveState(initial);
  return initial;
}

function saveState(state: LocalState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeTurnForClient(turn: SeedTurn): TurnPayload {
  return {
    id: turn.id,
    scenario_id: turn.scenario_id,
    turn_order: turn.turn_order,
    scammer_message: turn.scammer_message,
    is_final: turn.is_final,
    // Anti-cheat parity: never return is_trap / money_delta / feedback before answering
    choices: turn.choices.map((c) => ({
      id: c.id,
      turn_id: c.turn_id,
      text: c.text,
    })),
  };
}

export const localEngine = {
  getProfile() {
    const state = loadState();
    return {
      id: state.userId,
      nickname: state.nickname,
      total_xp: state.totalXp,
      email: state.email,
      isAnonymous: !state.email,
    };
  },

  updateNickname(rawNickname: string) {
    const clean = rawNickname.trim().toUpperCase();
    if (clean.length < 3 || clean.length > 12 || !/^[A-Z0-9_]+$/.test(clean)) {
      throw new Error('Nickname must be 3-12 characters (A-Z, 0-9, _).');
    }
    if (BANNED_WORDS.some((w) => clean.includes(w))) {
      throw new Error('Please choose a clean ninja nickname.');
    }
    const state = loadState();
    state.nickname = clean;
    saveState(state);
    return this.getProfile();
  },

  upgradeEmail(email: string) {
    const clean = email.trim().toLowerCase();
    if (!clean.includes('@') || !clean.includes('.')) {
      throw new Error('Enter a valid email address.');
    }
    const state = loadState();
    state.email = clean;
    saveState(state);
    return this.getProfile();
  },

  getScenarios(): SeedScenario[] {
    return SEED_SCENARIOS;
  },

  getWonScenarioIds(): string[] {
    const state = loadState();
    return Array.from(
      new Set(
        state.sessions
          .filter((s) => s.status === 'won')
          .map((s) => s.scenario_id),
      ),
    );
  },

  startSession(scenarioId: string): StartSessionResponse {
    const state = loadState();
    const scenario = SEED_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) {
      throw new Error('SCENARIO_NOT_FOUND');
    }

    if (scenario.order_index > 1) {
      const prev = SEED_SCENARIOS.find((s) => s.order_index === scenario.order_index - 1);
      if (prev && !state.sessions.some((s) => s.scenario_id === prev.id && s.status === 'won')) {
        throw new Error('SCENARIO_LOCKED: Complete the previous cartridge first!');
      }
    }

    const firstTurn = scenario.turns.slice().sort((a, b) => a.turn_order - b.turn_order)[0];
    if (!firstTurn) {
      throw new Error('SCENARIO_HAS_NO_TURNS');
    }

    // Close stale active sessions
    state.sessions.forEach((s) => {
      if (s.status === 'active') {
        s.status = 'lost';
        s.finished_at = new Date().toISOString();
      }
    });

    const newSession: GameSessionRow = {
      id: makeId(),
      user_id: state.userId,
      scenario_id: scenario.id,
      money: 50000,
      lives: 3,
      pressure: 0,
      xp: 0,
      current_turn_id: firstTurn.id,
      status: 'active',
      started_at: new Date().toISOString(),
      finished_at: null,
    };

    state.sessions.push(newSession);
    saveState(state);

    return {
      session: newSession,
      first_turn: sanitizeTurnForClient(firstTurn),
    };
  },

  submitChoice(sessionId: string, choiceId: string): SubmitChoiceResponse {
    const state = loadState();
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error('SESSION_NOT_FOUND');
    if (session.status !== 'active') throw new Error('SESSION_NOT_ACTIVE');

    const now = Date.now();
    const last = state.lastSubmitBySession[sessionId] || 0;
    if (now - last < 400) {
      throw new Error('RATE_LIMIT_EXCEEDED: Slow down, Ninja!');
    }
    state.lastSubmitBySession[sessionId] = now;

    const scenario = SEED_SCENARIOS.find((s) => s.id === session.scenario_id);
    const turn = scenario?.turns.find((t) => t.id === session.current_turn_id);
    if (!scenario || !turn) throw new Error('CURRENT_TURN_NOT_FOUND');

    const choice: SeedChoice | undefined = turn.choices.find((c) => c.id === choiceId);
    if (!choice) throw new Error('INVALID_CHOICE_FOR_TURN');

    const newMoney = Math.max(0, session.money + choice.money_delta);
    const newLives = Math.max(0, session.lives - (choice.is_trap ? 1 : 0));
    const newPressure = Math.min(100, Math.max(0, session.pressure + choice.pressure_delta));
    const newXp = Math.max(0, session.xp + choice.xp_delta);

    let nextTurn: SeedTurn | undefined;
    if (newMoney > 0 && newLives > 0 && !turn.is_final) {
      if (choice.next_turn_id) {
        nextTurn = scenario.turns.find((t) => t.id === choice.next_turn_id);
      }
      if (!nextTurn) {
        nextTurn = scenario.turns
          .filter((t) => t.turn_order > turn.turn_order)
          .sort((a, b) => a.turn_order - b.turn_order)[0];
      }
    }

    const newStatus: 'active' | 'won' | 'lost' =
      newMoney <= 0 || newLives <= 0
        ? 'lost'
        : turn.is_final || !nextTurn
          ? 'won'
          : 'active';

    session.money = newMoney;
    session.lives = newLives;
    session.pressure = newPressure;
    session.xp = newXp;
    session.current_turn_id = newStatus === 'active' && nextTurn ? nextTurn.id : null;
    session.status = newStatus;
    session.finished_at = newStatus === 'active' ? null : new Date().toISOString();

    if (newStatus !== 'active' && newXp > 0) {
      state.totalXp += newXp;
    }

    saveState(state);

    return {
      is_trap: choice.is_trap,
      feedback: choice.feedback,
      red_flag_tag: choice.red_flag_tag,
      money_delta: choice.money_delta,
      xp_delta: choice.xp_delta,
      new_money: newMoney,
      new_lives: newLives,
      new_pressure: newPressure,
      new_xp: newXp,
      next_turn: newStatus === 'active' && nextTurn ? sanitizeTurnForClient(nextTurn) : null,
      status: newStatus,
    };
  },

  getLeaderboard(): LeaderboardEntry[] {
    const state = loadState();
    const myBestMoney = state.sessions
      .filter((s) => s.status === 'won')
      .reduce((max, s) => Math.max(max, s.money), 0);

    const combined = [...state.communityBoard];
    if (state.totalXp > 0 || myBestMoney > 0) {
      combined.push({
        user_id: state.userId,
        nickname: state.nickname,
        best_money_saved: myBestMoney,
        total_xp: state.totalXp,
      });
    }

    return combined
      .sort((a, b) => {
        if (b.best_money_saved !== a.best_money_saved) {
          return b.best_money_saved - a.best_money_saved;
        }
        return b.total_xp - a.total_xp;
      })
      .slice(0, 20)
      .map((row, idx) => ({
        ...row,
        ranked: idx + 1,
      }));
  },

  getCommunityReports(): CommunityScamReport[] {
    const state = loadState();
    return state.reports.slice(0, 12);
  },

  submitScamReport(message: string, channel: ScamChannel): CommunityScamReport {
    const clean = message.trim();
    if (clean.length < 10 || clean.length > 600) {
      throw new Error('Message must be between 10 and 600 characters.');
    }
    const state = loadState();
    const report: CommunityScamReport = {
      id: makeId(),
      masked_message: maskSensitiveText(clean),
      channel,
      created_at: new Date().toISOString(),
    };
    state.reports.unshift(report);
    saveState(state);
    return report;
  },
};
