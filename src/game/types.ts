export type Direction = 'down' | 'up' | 'left' | 'right';

export type CharacterId =
  | 'player'
  | 'jermaine'
  | 'wendy'
  | 'kevin'
  | 'brenda'
  | 'maya'
  | 'paul';

export type PortraitMood = 'normal' | 'annoyed' | 'smug' | 'shocked' | 'bruised';

export type ChoiceTone = 'professional' | 'suckup' | 'sabotage' | 'intrusive';

export type ZoneId =
  | 'cubicles'
  | 'breakroom'
  | 'bathroom'
  | 'hr'
  | 'warehouse'
  | 'server'
  | 'lobby';

export interface Ticket {
  id: string;
  code: string;
  sender: string;
  characterId: CharacterId;
  title: string;
  locationHint: string;
  reward: number;
  status: 'open' | 'done' | 'sabotaged';
  targetId: string; // interactable or npc id
}

export interface GearFlags {
  headphones: boolean;
  espressoThermos: boolean;
  serverKeycard: boolean;
  busyHotkey: boolean;
}

export interface ArcScores {
  corporate: number;
  insider: number;
  chaos: number;
}

export interface EncounterChoice {
  key: string; // '1' | '2' | '3' | 'P'
  label: string;
  sublabel: string;
  tone: ChoiceTone;
  sanityDelta: number;
  hrDelta: number;
  cashDelta: number;
  arcDelta: Partial<ArcScores>;
  resultMood: PortraitMood;
  resultText: string;
  slapstick?: 'punch' | 'unplug' | 'kick' | 'flirt' | 'snitch' | 'alarm';
  completeTicketId?: string;
  sabotageTicketId?: string;
  triggerHrSummons?: boolean;
  grantKeycard?: boolean;
  endGame?: EndingId;
}

export interface EncounterData {
  id: string;
  speakerId: CharacterId;
  speakerName: string;
  speakerRole: string;
  mood: PortraitMood;
  text: string;
  choices: EncounterChoice[];
}

export type EndingId = 'corporate' | 'insider' | 'crashout' | 'fired';

export interface NpcEntity {
  id: CharacterId;
  name: string;
  role: string;
  x: number; // world pixel coords
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction;
  animTime: number;
  moving: boolean;
  // Sightline ambush (Pokemon trainer style)
  sightRange: number; // in tiles, 0 = passive
  ambushTriggered: boolean;
  ambushCooldown: number;
  alertTimer: number; // shows [!] before walking up
  approachingPlayer: boolean;
  // Slapstick physics
  vx: number;
  vy: number;
  stunTimer: number;
  spinAngle: number;
  // Patrol waypoints (in tiles)
  patrol?: Array<{ tx: number; ty: number; pause: number; face: Direction }>;
  patrolIndex: number;
  patrolPause: number;
  encounterId: string;
  // Overhead speech bubble
  bubbleText: string;
  bubbleTimer: number;
  bubbleColor: string;
}

export interface Interactable {
  id: string;
  label: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
  type:
    | 'desk_pc'
    | 'coffee'
    | 'vending'
    | 'bathroom_stall'
    | 'broken_pc'
    | 'printer'
    | 'server_rack'
    | 'exit_door';
  used?: boolean;
  cooldown?: number;
}

export interface LightSource {
  x: number;
  y: number;
  radius: number;
  color: string; // rgba or hex
  intensity: number;
  flicker?: boolean;
  blinkSpeed?: number;
  blinkOffset?: number;
  cone?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  text?: string;
}

export interface GameState {
  phase: 'title' | 'playing' | 'encounter' | 'desk_os' | 'minigame' | 'shop' | 'ending';
  day: number; // 1 = Monday, 2 = Tuesday...
  minutesSince9: number; // 0 = 9:00 AM, 480 = 5:00 PM
  sanity: number; // 0..100
  hrHeat: number; // 0..100
  cash: number;
  rentGoal: number;
  caffeineBoost: number; // seconds remaining
  hidingInStall: number; // seconds in stall
  hrSummonsActive: boolean;
  crashoutActive: boolean;
  ticketsClosed: number;
  punchesThrown: number;
  arcs: ArcScores;
  gear: GearFlags;
  tickets: Ticket[];
  slackMessages: Array<{ sender: string; text: string; time: string; urgent?: boolean }>;
  spamAutoReplied: boolean;
  brokenPcFixed: boolean;
  printerHandled: boolean;
  serverHacked: boolean;
  wendyHandled: boolean;
  jermaineHandled: boolean;
  mayaHandled: boolean;
  kevinHandled: boolean;
}
