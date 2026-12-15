import { audio } from './audio';
import { getEncounter } from './encounters';
import { LightingEngine } from './lighting';
import { buildTileAtlas, drawCharacterSprite, TILE, TileAtlas } from './pixelSprites';
import {
  Direction,
  EncounterChoice,
  EncounterData,
  EndingId,
  GameState,
  Interactable,
  NpcEntity,
  Particle,
} from './types';
import { UiController } from './uiController';
import { createWorldMap, getZoneAt, MAP_H, MAP_W, WorldMapData } from './worldMap';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private worldCanvas: HTMLCanvasElement;
  private worldCtx: CanvasRenderingContext2D;

  private atlas: TileAtlas;
  private map: WorldMapData;
  private lighting: LightingEngine;
  private ui: UiController;

  private state: GameState;
  private npcs: NpcEntity[] = [];
  private particles: Particle[] = [];

  // Player spatial state
  private px = 3.5 * TILE;
  private py = 14 * TILE;
  private pDir: Direction = 'down';
  private pAnim = 0;
  private pMoving = false;
  private stepSfxTimer = 0;

  // Camera & Juice
  private camX = 8 * TILE;
  private camY = 12 * TILE;
  private shakeTimer = 0;
  private shakeStrength = 0;
  private time = 0;
  private lastTs = 0;

  // Timers
  private kevinSnortTimer = 4.5;
  private slackPingTimer = 18;
  private coffeeCooldown = 0;
  private activeAmbushNpc: NpcEntity | null = null;
  private currentEncounterNpc: NpcEntity | null = null;
  private pendingEnding: EndingId | null = null;

  // Input
  private keys = new Set<string>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;

    const worldW = MAP_W * TILE;
    const worldH = MAP_H * TILE;
    this.worldCanvas = document.createElement('canvas');
    this.worldCanvas.width = worldW;
    this.worldCanvas.height = worldH;
    this.worldCtx = this.worldCanvas.getContext('2d')!;
    this.worldCtx.imageSmoothingEnabled = false;

    this.atlas = buildTileAtlas();
    this.map = createWorldMap();
    this.lighting = new LightingEngine(worldW, worldH);
    this.state = this.createFreshState();
    this.npcs = this.createNpcs();

    this.ui = new UiController({
      onStartGame: () => this.startShift(true),
      onRestartGame: () => this.restartFullGame(),
      onEncounterChoice: (enc, choice) => this.applyEncounterChoice(enc, choice),
      onEncounterClosed: () => this.onEncounterClosed(),
      onDeskOsClosed: () => {
        this.state.phase = 'playing';
      },
      onAutoReplySpam: () => this.handleAutoReplySpam(),
      onFakeExcelBoost: () => this.handleFakeExcel(),
      onMinigameResult: (type, outcome) => this.handleMinigameResult(type, outcome),
      onMinigameClosed: () => {
        this.state.phase = 'playing';
      },
      onBuyGear: (gearId, cost) => this.handleBuyGear(gearId, cost),
      onNextDay: () => this.startNextDay(),
      onTriggerEnding: (ending) => this.triggerEnding(ending),
    });

    this.bindInput();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    this.lastTs = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private createFreshState(): GameState {
    return {
      phase: 'title',
      day: 1,
      minutesSince9: 0,
      sanity: 86,
      hrHeat: 10,
      cash: 85,
      rentGoal: 250,
      caffeineBoost: 0,
      hidingInStall: 0,
      hrSummonsActive: false,
      crashoutActive: false,
      ticketsClosed: 0,
      punchesThrown: 0,
      arcs: { corporate: 0, insider: 0, chaos: 0 },
      gear: {
        headphones: false,
        espressoThermos: false,
        serverKeycard: false,
        busyHotkey: false,
      },
      tickets: [
        {
          id: 't_wendy',
          code: '#101',
          sender: 'Wendy (Accounting)',
          characterId: 'wendy',
          title: 'Refusing to open ticket — hallway ambush',
          locationHint: 'Cubicle Hallway',
          reward: 40,
          status: 'open',
          targetId: 'wendy',
        },
        {
          id: 't_broken_pc',
          code: '#102',
          sender: 'Gary (Sales)',
          characterId: 'kevin',
          title: '"My monitor is COMPLETELY DEAD!"',
          locationHint: 'South Cubicle Pod',
          reward: 40,
          status: 'open',
          targetId: 'broken_pc',
        },
        {
          id: 't_printer',
          code: '#104',
          sender: 'Warehouse Ops',
          characterId: 'jermaine',
          title: 'Printer screaming & spitting sparks',
          locationHint: 'Warehouse North',
          reward: 45,
          status: 'open',
          targetId: 'printer',
        },
      ],
      slackMessages: [
        {
          sender: 'Boss_Rick',
          text: 'Morning team! Reminder: rent is Friday, keep ticket SLA under 2 mins or NO pizza party!',
          time: '09:00',
        },
        {
          sender: 'Wendy_Acct',
          text: 'MY COMPUTER IS BROKEN IM NOT FILLING OUT A FORM FIX IT NOW',
          time: '09:02',
          urgent: true,
        },
        {
          sender: 'Kevin_Desk',
          text: 'hey man u got any extra tissues *sniff*',
          time: '09:04',
        },
      ],
      spamAutoReplied: false,
      brokenPcFixed: false,
      printerHandled: false,
      serverHacked: false,
      wendyHandled: false,
      jermaineHandled: false,
      mayaHandled: false,
      kevinHandled: false,
    };
  }

  private createNpcs(): NpcEntity[] {
    return [
      {
        id: 'kevin',
        name: 'Kevin',
        role: 'Desk Mate',
        x: 6.5 * TILE,
        y: 13.6 * TILE,
        homeX: 6.5 * TILE,
        homeY: 13.6 * TILE,
        dir: 'down',
        animTime: 0,
        moving: false,
        sightRange: 0,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrolIndex: 0,
        patrolPause: 0,
        encounterId: 'kevin_talk',
        bubbleText: '',
        bubbleTimer: 0,
        bubbleColor: '#9ef2d8',
      },
      {
        id: 'wendy',
        name: 'Wendy',
        role: 'Accounting',
        x: 10.5 * TILE,
        y: 10 * TILE,
        homeX: 10.5 * TILE,
        homeY: 10 * TILE,
        dir: 'left',
        animTime: 0,
        moving: false,
        sightRange: 5,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrol: [
          { tx: 9.5, ty: 9.5, pause: 2.2, face: 'left' },
          { tx: 14.5, ty: 9.5, pause: 2.0, face: 'down' },
        ],
        patrolIndex: 0,
        patrolPause: 1.5,
        encounterId: 'wendy_ambush',
        bubbleText: '',
        bubbleTimer: 0,
        bubbleColor: '#ffcf70',
      },
      {
        id: 'maya',
        name: 'Maya',
        role: 'Design',
        x: 15.5 * TILE,
        y: 12.5 * TILE,
        homeX: 15.5 * TILE,
        homeY: 12.5 * TILE,
        dir: 'left',
        animTime: 0,
        moving: false,
        sightRange: 0,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrolIndex: 0,
        patrolPause: 0,
        encounterId: 'maya_talk',
        bubbleText: 'Hey IT~',
        bubbleTimer: 4,
        bubbleColor: '#8bf5b6',
      },
      {
        id: 'jermaine',
        name: 'Jermaine',
        role: 'Warehouse',
        x: 24.5 * TILE,
        y: 14.8 * TILE,
        homeX: 24.5 * TILE,
        homeY: 14.8 * TILE,
        dir: 'left',
        animTime: 0,
        moving: false,
        sightRange: 5,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrol: [
          { tx: 22.5, ty: 14.8, pause: 1.8, face: 'left' },
          { tx: 27.5, ty: 14.8, pause: 1.8, face: 'up' },
        ],
        patrolIndex: 0,
        patrolPause: 1.0,
        encounterId: 'jermaine_ambush',
        bubbleText: '',
        bubbleTimer: 0,
        bubbleColor: '#e4ff6b',
      },
      {
        id: 'brenda',
        name: 'Brenda (HR)',
        role: 'HR VP',
        x: 18.5 * TILE,
        y: 4.9 * TILE,
        homeX: 18.5 * TILE,
        homeY: 4.9 * TILE,
        dir: 'down',
        animTime: 0,
        moving: false,
        sightRange: 0,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrol: [
          { tx: 16.8, ty: 5.2, pause: 2.5, face: 'down' },
          { tx: 20.5, ty: 5.2, pause: 2.5, face: 'down' },
        ],
        patrolIndex: 0,
        patrolPause: 2.0,
        encounterId: 'brenda_hr',
        bubbleText: '',
        bubbleTimer: 0,
        bubbleColor: '#ff94b2',
      },
      {
        id: 'paul',
        name: 'Officer Paul',
        role: 'Security',
        x: 17.5 * TILE,
        y: 19.2 * TILE,
        homeX: 17.5 * TILE,
        homeY: 19.2 * TILE,
        dir: 'up',
        animTime: 0,
        moving: false,
        sightRange: 0,
        ambushTriggered: false,
        ambushCooldown: 0,
        alertTimer: 0,
        approachingPlayer: false,
        vx: 0,
        vy: 0,
        stunTimer: 0,
        spinAngle: 0,
        patrolIndex: 0,
        patrolPause: 0,
        encounterId: 'brenda_hr',
        bubbleText: '',
        bubbleTimer: 0,
        bubbleColor: '#ff5d73',
      },
    ];
  }

  private bindInput(): void {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if ((k === 'e' || k === ' ') && this.state.phase === 'playing' && !this.activeAmbushNpc) {
        e.preventDefault();
        this.tryInteract();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());

    // Mobile / Remote Touch Gamepad bindings
    const touchEl = document.getElementById('touch-controls');
    const toggleBtn = document.getElementById('btn-touch-toggle');
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (touchEl && isTouchDevice) {
      touchEl.classList.remove('hidden');
    }
    toggleBtn?.addEventListener('click', () => {
      touchEl?.classList.toggle('hidden');
    });

    const bindHold = (el: Element, key: string) => {
      const start = (ev: Event) => {
        ev.preventDefault();
        this.keys.add(key);
        el.classList.add('pressed');
      };
      const end = (ev: Event) => {
        ev.preventDefault();
        this.keys.delete(key);
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
    };

    document.querySelectorAll<HTMLElement>('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      if (dir) bindHold(btn, dir);
    });

    const sprintBtn = document.getElementById('touch-sprint');
    if (sprintBtn) bindHold(sprintBtn, 'shift');

    const interactBtn = document.getElementById('touch-interact');
    interactBtn?.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (this.state.phase === 'playing' && !this.activeAmbushNpc) {
        this.tryInteract();
      }
    });

    // Also allow tapping the interact prompt pill directly!
    document.getElementById('interact-prompt')?.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !this.activeAmbushNpc) {
        this.tryInteract();
      }
    });
  }

  private handleResize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  private startShift(isFresh: boolean): void {
    this.state.phase = 'playing';
    this.px = 3.5 * TILE;
    this.py = 14 * TILE;
    this.pDir = 'down';
    this.camX = this.px;
    this.camY = this.py;
    if (isFresh) {
      this.ui.showToast('9:00 AM — Press E at your IT Desk PC or roam the office!', 'info');
    }
    this.ui.updateHud(this.state, getZoneAt(Math.floor(this.px / TILE), Math.floor(this.py / TILE)));
  }

  private restartFullGame(): void {
    audio.stopCrashoutMusic();
    this.state = this.createFreshState();
    this.map = createWorldMap();
    this.npcs = this.createNpcs();
    this.particles = [];
    this.activeAmbushNpc = null;
    this.currentEncounterNpc = null;
    this.pendingEnding = null;
    this.startShift(true);
  }

  private startNextDay(): void {
    audio.stopCrashoutMusic();
    this.state.day += 1;
    this.state.minutesSince9 = 0;
    this.state.sanity = Math.min(100, Math.max(60, this.state.sanity + 28));
    this.state.hrHeat = Math.max(0, this.state.hrHeat - 25);
    this.state.hrSummonsActive = false;
    this.state.spamAutoReplied = false;
    this.state.brokenPcFixed = false;
    this.state.printerHandled = false;
    this.state.wendyHandled = false;
    this.state.jermaineHandled = false;
    this.state.mayaHandled = false;
    this.state.kevinHandled = false;

    // Reset tickets for the new shift
    for (const t of this.state.tickets) t.status = 'open';
    this.map = createWorldMap();
    this.npcs = this.createNpcs();
    this.startShift(false);
    this.ui.showToast(`Day ${this.state.day} — Fresh tickets incoming! Rent goal: $${this.state.rentGoal}`, 'info');
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;

    this.update(dt);
    this.render();

    requestAnimationFrame((next) => this.loop(next));
  }

  private update(dt: number): void {
    this.lighting.updateMotes(dt, MAP_W * TILE, MAP_H * TILE);
    this.updateParticles(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Ambient sparkles & steam even on Title Screen!
    if (Math.random() < dt * 4.5) {
      // Breakroom coffee steam
      this.particles.push({
        x: 2.5 * TILE + Math.random() * 14,
        y: 2.1 * TILE,
        vx: (Math.random() - 0.5) * 4,
        vy: -8 - Math.random() * 6,
        life: 1.1,
        maxLife: 1.1,
        size: 2,
        color: 'rgba(255,245,230,0.6)',
      });
    }
    if (!this.state.printerHandled && Math.random() < dt * 3.5) {
      // Cursed Warehouse Printer orange sparks!
      this.particles.push({
        x: 26.5 * TILE + (Math.random() - 0.5) * 10,
        y: 11.4 * TILE,
        vx: (Math.random() - 0.5) * 28,
        vy: -14 - Math.random() * 14,
        life: 0.45,
        maxLife: 0.45,
        size: 1.5,
        color: Math.random() > 0.4 ? '#ff9f43' : '#ff4757',
      });
    }

    // Title Screen live cinematic pan across the HD-2D office!
    if (this.state.phase === 'title') {
      const worldW = MAP_W * TILE;
      const worldH = MAP_H * TILE;
      this.camX = worldW * 0.5 + Math.sin(this.time * 0.22) * 115;
      this.camY = worldH * 0.52 + Math.cos(this.time * 0.17) * 45;
      this.updateNpcsIdle(dt);
      return;
    }

    if (this.state.phase !== 'playing') {
      return;
    }

    // Shift clock progression (1 real second = 1.65 in-game minutes => ~4.8 mins per 8h shift)
    if (!this.state.crashoutActive) {
      this.state.minutesSince9 += dt * 1.65;
      if (this.state.minutesSince9 >= 480) {
        this.state.minutesSince9 = 480;
        this.finishWorkday();
        return;
      }
    }

    if (this.coffeeCooldown > 0) this.coffeeCooldown -= dt;
    if (this.state.caffeineBoost > 0) this.state.caffeineBoost = Math.max(0, this.state.caffeineBoost - dt);

    // Kevin's periodic snorting desk-mate aura!
    this.kevinSnortTimer -= dt;
    if (this.kevinSnortTimer <= 0 && !this.state.crashoutActive) {
      this.kevinSnortTimer = 6.2 + Math.random() * 2.5;
      const kevin = this.npcs.find((n) => n.id === 'kevin');
      if (kevin && kevin.stunTimer <= 0) {
        kevin.bubbleText = Math.random() > 0.5 ? '*HHRRK-SNORT!*' : '*SNIFFFFF!*';
        kevin.bubbleTimer = 2.6;
        const dist = Math.hypot(this.px - kevin.x, this.py - kevin.y);
        if (dist < 6.5 * TILE) {
          audio.playSnort();
          if (!this.state.gear.headphones) {
            this.adjustSanity(-4);
            this.spawnFloatingText(kevin.x, kevin.y - 22, '-4 SANITY', '#ff6b81');
          } else {
            this.spawnFloatingText(this.px, this.py - 24, 'MUTED!', '#4cf0e8');
          }
        }
      }
    }

    // Periodic funny Slack pings
    this.slackPingTimer -= dt;
    if (this.slackPingTimer <= 0 && !this.state.crashoutActive) {
      this.slackPingTimer = 24 + Math.random() * 14;
      const pings = [
        { sender: 'Boss_Rick', text: 'Quick sync? Putting 30 mins on your calendar right now.' },
        { sender: 'Wendy_Acct', text: 'Is the Wi-Fi down or is it just my willpower?' },
        { sender: 'HR_Brenda', text: 'Reminder: Punching coworkers violates Section 4B.' },
        { sender: 'Warehouse_Jermaine', text: 'yo printer just ate my lunch receipt lmao' },
      ];
      const pick = pings[Math.floor(Math.random() * pings.length)];
      this.state.slackMessages.push({ ...pick, time: this.formatShortTime() });
      audio.playSlackPing();
      this.ui.showToast(`Slack [${pick.sender}]: ${pick.text}`, 'slack');
    }

    // Handle active Pokémon [!] Ambush sequence (freezes player while coworker marches up!)
    if (this.activeAmbushNpc) {
      this.updateAmbushSequence(dt, this.activeAmbushNpc);
    } else {
      this.updatePlayerMovement(dt);
      this.updateNpcs(dt);
    }

    // Check Restroom Stall hiding recovery
    const ptx = Math.floor(this.px / TILE);
    const pty = Math.floor(this.py / TILE);
    const zone = getZoneAt(ptx, pty);
    if (zone === 'bathroom' && pty <= 3 && !this.state.crashoutActive) {
      this.state.hidingInStall += dt;
      this.adjustSanity(dt * 4.5);
      if (this.state.hidingInStall > 9.5) {
        this.state.hidingInStall = 0;
        this.adjustHr(10);
        audio.playSlackPing();
        this.triggerShake(0.35, 3);
        this.ui.showToast('Boss_Rick: "WHY HAVE YOU BEEN IN THE BATHROOM FOR 15 MINS?!" (+10 HR)', 'bad');
      }
    } else {
      this.state.hidingInStall = 0;
    }

    // Smooth camera tracking
    const targetX = this.px;
    const targetY = this.py - 6;
    this.camX += (targetX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 8);

    // Update interact prompt & HUD
    const near = this.findNearestTarget();
    this.ui.showInteractPrompt(near ? near.label : null);
    this.ui.updateHud(this.state, zone);

    // Check Crashout Escape at South Exit!
    if (this.state.crashoutActive && pty >= MAP_H - 3 && ptx >= 16 && ptx <= 19) {
      this.triggerEnding('crashout');
    }
  }

  private updatePlayerMovement(dt: number): void {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    this.pMoving = dx !== 0 || dy !== 0;
    if (this.pMoving) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.pDir = dx > 0 ? 'right' : 'left';
      } else {
        this.pDir = dy > 0 ? 'down' : 'up';
      }

      const sprinting = this.keys.has('shift');
      const speedBase = this.state.crashoutActive ? 86 : sprinting ? 78 : 54;
      const speed = speedBase * (this.state.caffeineBoost > 0 ? 1.28 : 1);

      const nx = this.px + dx * speed * dt;
      const ny = this.py + dy * speed * dt;
      if (!this.collidesWorld(nx, this.py)) this.px = nx;
      if (!this.collidesWorld(this.px, ny)) this.py = ny;

      this.pAnim += dt * (sprinting ? 1.45 : 1);
      this.stepSfxTimer -= dt;
      if (this.stepSfxTimer <= 0) {
        this.stepSfxTimer = sprinting ? 0.22 : 0.31;
        audio.playStep();
      }
    }
  }

  private collidesWorld(x: number, y: number): boolean {
    const hw = 4.5;
    const hh = 3.2;
    const pts = [
      [x - hw, y - hh],
      [x + hw, y - hh],
      [x - hw, y + hh],
      [x + hw, y + hh],
    ];
    for (const [cx, cy] of pts) {
      const tx = Math.floor(cx / TILE);
      const ty = Math.floor(cy / TILE);
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
      if (this.map.solid[ty][tx]) return true;
    }
    return false;
  }

  private updateNpcsIdle(dt: number): void {
    for (const npc of this.npcs) {
      npc.animTime += dt;
      if (npc.bubbleTimer > 0) npc.bubbleTimer -= dt;
    }
  }

  private updateNpcs(dt: number): void {
    for (const npc of this.npcs) {
      npc.animTime += dt;
      if (npc.bubbleTimer > 0) npc.bubbleTimer -= dt;
      if (npc.ambushCooldown > 0) npc.ambushCooldown -= dt;

      // Slapstick punch knockback physics!
      if (npc.stunTimer > 0) {
        npc.stunTimer -= dt;
        const nx = npc.x + npc.vx * dt;
        const ny = npc.y + npc.vy * dt;
        if (!this.collidesWorld(nx, npc.y)) npc.x = nx;
        else npc.vx *= -0.4;
        if (!this.collidesWorld(npc.x, ny)) npc.y = ny;
        else npc.vy *= -0.4;
        npc.vx *= Math.pow(0.08, dt);
        npc.vy *= Math.pow(0.08, dt);
        npc.spinAngle += dt * 13;
        npc.moving = false;
        continue;
      }
      npc.spinAngle = 0;

      // Officer Paul CRASHOUT CHASE AI!!
      if (npc.id === 'paul' && this.state.crashoutActive) {
        const dx = this.px - npc.x;
        const dy = this.py - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 11) {
          audio.playWarning();
          this.triggerEnding('fired');
          return;
        }
        const chaseSpeed = 62;
        const vx = (dx / dist) * chaseSpeed;
        const vy = (dy / dist) * chaseSpeed;
        if (!this.collidesWorld(npc.x + vx * dt, npc.y)) npc.x += vx * dt;
        if (!this.collidesWorld(npc.x, npc.y + vy * dt)) npc.y += vy * dt;
        npc.moving = true;
        npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        if (npc.bubbleTimer <= 0) {
          npc.bubbleText = 'STOP! CODE RED!';
          npc.bubbleTimer = 1.6;
        }
        continue;
      }

      // Standard Patrol AI
      if (npc.patrol && npc.patrol.length > 0) {
        const wp = npc.patrol[npc.patrolIndex];
        const tx = wp.tx * TILE;
        const ty = wp.ty * TILE;
        const dx = tx - npc.x;
        const dy = ty - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2.5) {
          npc.moving = false;
          npc.dir = wp.face;
          npc.patrolPause -= dt;
          if (npc.patrolPause <= 0) {
            npc.patrolIndex = (npc.patrolIndex + 1) % npc.patrol.length;
            npc.patrolPause = npc.patrol[npc.patrolIndex].pause;
          }
        } else {
          const spd = 24;
          npc.x += (dx / dist) * spd * dt;
          npc.y += (dy / dist) * spd * dt;
          npc.moving = true;
          npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        }
      }

      // Pokémon Trainer [!] Sightline Ambush Check!
      if (
        !this.state.crashoutActive &&
        npc.sightRange > 0 &&
        !npc.ambushTriggered &&
        npc.ambushCooldown <= 0
      ) {
        if (this.isPlayerInSightline(npc)) {
          npc.ambushTriggered = true;
          npc.alertTimer = 0.65;
          npc.approachingPlayer = false;
          npc.moving = false;
          this.activeAmbushNpc = npc;
          audio.playAlert();
          this.triggerShake(0.18, 2);
          return;
        }
      }
    }
  }

  private isPlayerInSightline(npc: NpcEntity): boolean {
    const dx = this.px - npc.x;
    const dy = this.py - npc.y;
    const maxPx = npc.sightRange * TILE;
    const corridor = 14;
    if (npc.dir === 'left' && dx < 0 && -dx < maxPx && Math.abs(dy) < corridor) return true;
    if (npc.dir === 'right' && dx > 0 && dx < maxPx && Math.abs(dy) < corridor) return true;
    if (npc.dir === 'up' && dy < 0 && -dy < maxPx && Math.abs(dx) < corridor) return true;
    if (npc.dir === 'down' && dy > 0 && dy < maxPx && Math.abs(dx) < corridor) return true;
    return false;
  }

  private updateAmbushSequence(dt: number, npc: NpcEntity): void {
    this.pMoving = false;
    if (npc.alertTimer > 0) {
      npc.alertTimer -= dt;
      if (npc.alertTimer <= 0) {
        npc.approachingPlayer = true;
      }
      return;
    }

    const dx = this.px - npc.x;
    const dy = this.py - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 20) {
      npc.moving = false;
      npc.approachingPlayer = false;
      this.activeAmbushNpc = null;
      this.openNpcEncounter(npc);
      return;
    }

    const spd = 72;
    npc.x += (dx / dist) * spd * dt;
    npc.y += (dy / dist) * spd * dt;
    npc.moving = true;
    npc.animTime += dt * 1.4;
    npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  private findNearestTarget(): { kind: 'npc' | 'prop'; label: string; npc?: NpcEntity; prop?: Interactable } | null {
    let bestDist = 28;
    let best: { kind: 'npc' | 'prop'; label: string; npc?: NpcEntity; prop?: Interactable } | null = null;

    for (const npc of this.npcs) {
      if (npc.id === 'paul' || npc.stunTimer > 0) continue;
      const d = Math.hypot(this.px - npc.x, this.py - npc.y);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: 'npc', label: `Talk to ${npc.name}`, npc };
      }
    }

    for (const prop of this.map.interactables) {
      const cx = (prop.tx + prop.w * 0.5) * TILE;
      const cy = (prop.ty + prop.h * 0.5) * TILE;
      const d = Math.hypot(this.px - cx, this.py - cy);
      if (d < bestDist + 6) {
        bestDist = d;
        best = { kind: 'prop', label: prop.label, prop };
      }
    }
    return best;
  }

  private tryInteract(): void {
    const target = this.findNearestTarget();
    if (!target) return;

    if (target.kind === 'npc' && target.npc) {
      this.openNpcEncounter(target.npc);
      return;
    }

    if (target.kind === 'prop' && target.prop) {
      const p = target.prop;
      if (p.type === 'desk_pc') {
        audio.playSlackPing();
        this.state.phase = 'desk_os';
        this.ui.openDeskOs(this.state);
      } else if (p.type === 'coffee') {
        if (this.coffeeCooldown > 0) {
          this.ui.showToast('Coffee pot is still brewing — wait a few seconds!', 'info');
          return;
        }
        this.coffeeCooldown = 14;
        const gain = this.state.gear.espressoThermos ? 32 : 18;
        this.adjustSanity(gain);
        this.state.caffeineBoost = this.state.gear.espressoThermos ? 16 : 10;
        audio.playCoffee();
        this.spawnFloatingText(this.px, this.py - 24, `+${gain} SANITY! WIRED!`, '#ffcf70');
        this.ui.showToast(`Chugged burnt breakroom coffee (+${gain} Sanity, Speed Boost!)`, 'good');
      } else if (p.type === 'vending') {
        if (this.state.cash < 12) {
          audio.playWarning();
          this.ui.showToast('Not enough cash ($12 needed) for MegaVolt Energy!', 'bad');
          return;
        }
        this.state.cash -= 12;
        this.adjustSanity(30);
        this.state.caffeineBoost = 15;
        audio.playCoffee();
        this.spawnFloatingText(this.px, this.py - 24, '+30 SANITY! -$12', '#5ee8a0');
        this.ui.showToast('Bought MegaVolt Energy Drink (+30 Sanity, Turbo Speed!)', 'good');
      } else if (p.type === 'bathroom_stall') {
        this.ui.showToast('Hiding in the stall... Sanity slowly recovers while you scroll your phone!', 'info');
      } else if (p.type === 'broken_pc') {
        if (this.state.brokenPcFixed) {
          this.ui.showToast('Ticket #102 is already handled for today.', 'info');
          return;
        }
        this.state.phase = 'minigame';
        this.ui.openMinigame('broken_pc', this.state);
      } else if (p.type === 'printer') {
        if (this.state.printerHandled) {
          this.ui.showToast('The Warehouse Printer has already been dealt with.', 'info');
          return;
        }
        this.state.phase = 'minigame';
        this.ui.openMinigame('printer', this.state);
      } else if (p.type === 'server_rack') {
        this.state.phase = 'minigame';
        this.ui.openMinigame('server_rack', this.state);
      } else if (p.type === 'exit_door') {
        if (this.state.crashoutActive) {
          this.triggerEnding('crashout');
        } else {
          this.ui.showToast('Locked until 5:00 PM! (Unless your Sanity hits 0%...)', 'info');
        }
      }
    }
  }

  private openNpcEncounter(npc: NpcEntity): void {
    this.currentEncounterNpc = npc;
    this.state.phase = 'encounter';
    const enc = getEncounter(npc.encounterId, this.state);
    this.ui.openEncounter(enc, this.state);
  }

  private applyEncounterChoice(enc: EncounterData, choice: EncounterChoice): void {
    const hrMult = this.state.gear.busyHotkey && choice.hrDelta > 0 ? 0.85 : 1;
    this.adjustSanity(choice.sanityDelta);
    this.adjustHr(Math.round(choice.hrDelta * hrMult));
    this.state.cash = Math.max(0, this.state.cash + choice.cashDelta);

    if (choice.arcDelta.corporate) this.state.arcs.corporate += choice.arcDelta.corporate;
    if (choice.arcDelta.insider) this.state.arcs.insider += choice.arcDelta.insider;
    if (choice.arcDelta.chaos) this.state.arcs.chaos += choice.arcDelta.chaos;

    if (choice.grantKeycard) {
      this.state.gear.serverKeycard = true;
      this.ui.showToast('ITEM GAINED: Server Closet Keycard!', 'good');
    }

    if (choice.completeTicketId) {
      const t = this.state.tickets.find((x) => x.id === choice.completeTicketId);
      if (t && t.status === 'open') {
        t.status = 'done';
        this.state.ticketsClosed += 1;
      }
    }
    if (choice.sabotageTicketId) {
      const t = this.state.tickets.find((x) => x.id === choice.sabotageTicketId);
      if (t && t.status === 'open') {
        t.status = 'sabotaged';
        this.state.ticketsClosed += 1;
      }
    }

    if (enc.id === 'brenda_hr') {
      this.state.hrSummonsActive = false;
    }

    // Slapstick feedback!
    if (choice.slapstick === 'punch') {
      audio.playPunch();
      this.triggerShake(0.45, 5);
      this.state.punchesThrown += 1;
      if (this.currentEncounterNpc) {
        const npc = this.currentEncounterNpc;
        const dx = npc.x - this.px || 1;
        const dy = npc.y - this.py || 0;
        const len = Math.hypot(dx, dy) || 1;
        npc.vx = (dx / len) * 165;
        npc.vy = (dy / len) * 165;
        npc.stunTimer = 4.5;
        npc.bubbleText = 'MY FACE!!';
        npc.bubbleTimer = 3.2;
        this.spawnFloatingText(npc.x, npc.y - 20, 'POW!!', '#ff5d73');
        this.spawnHitSparks(npc.x, npc.y - 10, '#f5c74c', 16);
      }
    } else if (choice.slapstick === 'alarm') {
      audio.playPunch();
      this.triggerShake(0.6, 6);
    } else if (choice.cashDelta > 0) {
      audio.playSuccess();
      this.spawnFloatingText(this.px, this.py - 24, `+$${choice.cashDelta}`, '#5ee8a0');
    } else if (choice.hrDelta > 15) {
      audio.playWarning();
    } else {
      audio.playBlip(560);
    }

    if (choice.endGame) {
      this.pendingEnding = choice.endGame;
    }
  }

  private onEncounterClosed(): void {
    this.currentEncounterNpc = null;
    if (this.pendingEnding) {
      const e = this.pendingEnding;
      this.pendingEnding = null;
      this.triggerEnding(e);
      return;
    }

    this.state.phase = 'playing';

    // Check if Sanity hit 0% -> LEGENDARY CRASHOUT CHASE!
    if (this.state.sanity <= 0 && !this.state.crashoutActive) {
      this.startCrashoutMode();
      return;
    }

    // Check if HR Heat hit 85+ -> HR Summons!
    if (this.state.hrHeat >= 85 && !this.state.hrSummonsActive && !this.state.crashoutActive) {
      this.state.hrSummonsActive = true;
      audio.playWarning();
      this.ui.showToast('INTERCOM: "IT! Report to Brenda in the HR FISHBOWL immediately!"', 'bad');
    }
  }

  private handleAutoReplySpam(): void {
    if (this.state.spamAutoReplied) return;
    this.state.spamAutoReplied = true;
    this.state.cash += 15;
    this.adjustSanity(8);
    audio.playSuccess();
    this.ui.renderDeskOsContent(this.state);
    this.ui.showToast('Sent 14 automated "Have you tried turning it off and on?" emails (+$15)!', 'good');
  }

  private handleFakeExcel(): void {
    const gain = this.state.gear.busyHotkey ? 10 : 5;
    this.adjustSanity(gain);
    audio.playBlip(620);
    this.ui.showToast(`Pretending to analyze Q4 Synergy (+${gain} Sanity)`, 'info');
  }

  private handleMinigameResult(
    type: 'broken_pc' | 'printer' | 'server_rack',
    outcome: 'fix' | 'sabotage' | 'kick'
  ): void {
    this.state.phase = 'playing';

    if (type === 'broken_pc') {
      this.state.brokenPcFixed = true;
      const t = this.state.tickets.find((x) => x.id === 't_broken_pc');
      if (t) {
        t.status = outcome === 'fix' ? 'done' : 'sabotaged';
        this.state.ticketsClosed += 1;
      }
      if (outcome === 'fix') {
        this.state.cash += 40;
        this.adjustSanity(-6);
        this.state.arcs.corporate += 1;
        this.map.props[17][11] = 'deskPc'; // screen turns happy cyan!
        audio.playSuccess();
        this.ui.showToast('Plugged power strip into wall. User called you a wizard. (+$40)', 'good');
      } else if (outcome === 'sabotage') {
        this.state.cash += 25;
        this.adjustSanity(12);
        this.state.arcs.insider += 2;
        audio.playBlip(320);
        this.ui.showToast('Hid their power cord and blamed "Solar Flares." (+$25, +Insider)', 'info');
      } else {
        this.adjustSanity(28);
        this.adjustHr(30);
        this.state.arcs.chaos += 2;
        audio.playPunch();
        this.triggerShake(0.4, 5);
        this.spawnHitSparks(11.5 * TILE, 17.5 * TILE, '#ff5d73', 14);
        this.ui.showToast('BOOTED THE PC TOWER ACROSS THE CUBICLE! (+28 Sanity, +30 HR)', 'bad');
      }
    } else if (type === 'printer') {
      this.state.printerHandled = true;
      const t = this.state.tickets.find((x) => x.id === 't_printer');
      if (t) {
        t.status = outcome === 'fix' ? 'done' : 'sabotaged';
        this.state.ticketsClosed += 1;
      }
      if (outcome === 'fix') {
        this.state.cash += 45;
        this.adjustSanity(-10);
        this.state.arcs.corporate += 2;
        audio.playSuccess();
        this.ui.showToast('Cleared 47 shredded sheets from LaserJet 9000. (+$45)', 'good');
      } else if (outcome === 'sabotage') {
        this.adjustSanity(20);
        this.adjustHr(18);
        this.state.arcs.insider += 2;
        audio.playSlackPing();
        this.ui.showToast('Printed 500 copies of Boss Rick\'s cringe meme across the warehouse!', 'good');
      } else {
        this.adjustSanity(34);
        this.adjustHr(35);
        this.state.arcs.chaos += 3;
        audio.playPunch();
        this.triggerShake(0.5, 6);
        this.spawnHitSparks(26.5 * TILE, 11.5 * TILE, '#f5c74c', 18);
        this.ui.showToast('OFFICE SPACE DROP-KICKED THE PRINTER! (+34 Sanity, +35 HR)', 'bad');
      }
    } else if (type === 'server_rack') {
      if (outcome === 'fix') {
        this.state.cash += 55;
        this.state.arcs.corporate += 2;
        audio.playSuccess();
        this.ui.showToast('Patched mainframe vulnerability honestly. (+$55, +Corp)', 'good');
      } else if (outcome === 'sabotage') {
        this.state.cash += 160;
        this.state.serverHacked = true;
        this.adjustHr(25);
        this.state.arcs.insider += 4;
        audio.playSuccess();
        this.ui.showToast('INSIDER HEIST: Skimmed $160 & leaked Boss Rick\'s offshore spreadsheet!', 'good');
      } else {
        this.adjustSanity(35);
        this.adjustHr(45);
        this.state.arcs.chaos += 3;
        audio.playPunch();
        this.triggerShake(0.5, 6);
        this.ui.showToast('YANKED ALL ETHERNET CABLES! The entire floor just screamed in unison!', 'bad');
      }
    }

    if (this.state.sanity <= 0 && !this.state.crashoutActive) {
      this.startCrashoutMode();
    } else if (this.state.hrHeat >= 95 && !this.state.crashoutActive) {
      this.state.hrSummonsActive = true;
      this.ui.showToast('HR HEAT CRITICAL! Go charm Brenda in HR or brace for Officer Paul!', 'bad');
    }
  }

  private handleBuyGear(
    gearId: 'headphones' | 'espressoThermos' | 'serverKeycard' | 'busyHotkey',
    cost: number
  ): void {
    if (this.state.cash < cost || this.state.gear[gearId]) return;
    this.state.cash -= cost;
    this.state.gear[gearId] = true;
    audio.playSuccess();
  }

  private finishWorkday(): void {
    this.state.phase = 'shop';
    this.state.cash += 50; // Base daily shift stipend
    audio.playSuccess();
    this.ui.openShop(this.state);
  }

  private startCrashoutMode(): void {
    this.state.crashoutActive = true;
    this.state.sanity = 0;
    audio.startCrashoutMusic();
    this.triggerShake(0.7, 6);

    // Position Officer Paul near the HR/Center hall so the chase is thrilling & fair!
    const paul = this.npcs.find((n) => n.id === 'paul');
    if (paul) {
      paul.x = 18 * TILE;
      paul.y = 8.5 * TILE;
      paul.bubbleText = 'HEY!! STOP RIGHT THERE!!';
      paul.bubbleTimer = 3.0;
    }

    this.ui.showToast('SANITY 0%! SPRINT TO THE GREEN SOUTH EXIT BEFORE OFFICER PAUL CATCHES YOU!', 'bad');
  }

  private triggerEnding(ending: EndingId): void {
    audio.stopCrashoutMusic();
    this.state.phase = 'ending';
    if (ending === 'fired') audio.playWarning();
    else audio.playSuccess();
    this.ui.showEnding(ending, this.state);
  }

  private adjustSanity(delta: number): void {
    this.state.sanity = Math.max(0, Math.min(100, this.state.sanity + delta));
  }

  private adjustHr(delta: number): void {
    this.state.hrHeat = Math.max(0, Math.min(100, this.state.hrHeat + delta));
  }

  private triggerShake(duration: number, strength: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 6,
      vy: -18,
      life: 1.35,
      maxLife: 1.35,
      size: 1,
      color,
      text,
    });
  }

  private spawnHitSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 24 + Math.random() * 44;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2,
        color,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private formatShortTime(): string {
    const total = 9 * 60 + Math.floor(this.state.minutesSince9);
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // --- HD-2D PIXEL RENDERER ---
  private render(): void {
    const wctx = this.worldCtx;
    const worldW = this.worldCanvas.width;
    const worldH = this.worldCanvas.height;

    wctx.clearRect(0, 0, worldW, worldH);

    // 1. Floor Layer
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const f = this.map.floors[y][x];
        let tileImg = this.atlas.carpet;
        if (f === 'carpet') tileImg = (x + y) % 2 === 0 ? this.atlas.carpet : this.atlas.carpetAlt;
        else if (f === 'hall') tileImg = this.atlas.hall;
        else if (f === 'breakroom') tileImg = this.atlas.breakroom;
        else if (f === 'bathroom') tileImg = this.atlas.bathroom;
        else if (f === 'warehouse') tileImg = this.atlas.warehouse;
        else if (f === 'hazard') tileImg = this.atlas.hazard;
        else if (f === 'serverFloor') tileImg = this.atlas.serverFloor;
        else if (f === 'exitMat') tileImg = this.atlas.exitMat;
        wctx.drawImage(tileImg, x * TILE, y * TILE);
      }
    }

    // Subtle sightline danger dots on floor for patrolling ambushers (Wendy & Jermaine)
    if (this.state.phase === 'playing' && !this.state.crashoutActive) {
      for (const npc of this.npcs) {
        if (npc.sightRange > 0 && !npc.ambushTriggered && npc.stunTimer <= 0) {
          wctx.fillStyle = 'rgba(255, 93, 115, 0.14)';
          const dx = npc.dir === 'right' ? 1 : npc.dir === 'left' ? -1 : 0;
          const dy = npc.dir === 'down' ? 1 : npc.dir === 'up' ? -1 : 0;
          for (let step = 1; step <= npc.sightRange; step++) {
            const sx = npc.x + dx * step * TILE;
            const sy = npc.y + dy * step * TILE;
            wctx.fillRect(Math.round(sx - 3), Math.round(sy - 3), 6, 6);
          }
        }
      }
    }

    // 2. Y-Sorted Props + Characters Layer (gives rich 3/4 RPG depth!)
    type DrawItem = { sortY: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const p = this.map.props[y][x];
        if (p === 'none') continue;
        const propImg = this.atlas[p];
        const isFlat = p === 'chair' || p === 'toiletStall';
        drawList.push({
          sortY: isFlat ? y * TILE : (y + 1) * TILE - 1,
          draw: () => {
            // Subtle prop drop shadow
            if (!isFlat && p !== 'wallTop') {
              wctx.fillStyle = 'rgba(8, 11, 18, 0.34)';
              wctx.fillRect(x * TILE + 1, (y + 1) * TILE - 2, TILE - 2, 4);
            }
            wctx.drawImage(propImg, x * TILE, y * TILE);
          },
        });
      }
    }

    // Player sprite
    drawList.push({
      sortY: this.py,
      draw: () => {
        drawCharacterSprite(
          wctx,
          'player',
          this.px,
          this.py,
          this.pDir,
          this.pAnim,
          this.pMoving,
          false,
          0,
          this.state.gear.headphones
        );
      },
    });

    // NPC sprites
    for (const npc of this.npcs) {
      drawList.push({
        sortY: npc.y,
        draw: () => {
          drawCharacterSprite(
            wctx,
            npc.id,
            npc.x,
            npc.y,
            npc.dir,
            npc.animTime,
            npc.moving,
            npc.stunTimer > 0,
            npc.spinAngle
          );
        },
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();

    // 3. HD-2D Dynamic Atmospheric Lighting Pass!
    const ptx = Math.floor(this.px / TILE);
    const pty = Math.floor(this.py / TILE);
    const hiding = getZoneAt(ptx, pty) === 'bathroom' && pty <= 3;

    this.lighting.renderLighting(
      wctx,
      this.map.lights,
      this.px,
      this.py,
      this.time,
      this.state.sanity,
      this.state.crashoutActive,
      hiding
    );

    // 4. Pixel Particles (steam, sparks) stay on the pixel world buffer
    for (const p of this.particles) {
      if (p.text) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      wctx.globalAlpha = alpha;
      wctx.fillStyle = p.color;
      wctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    wctx.globalAlpha = 1;

    // 5. Blit World Buffer to Main Fullscreen Canvas with Crisp Nearest-Neighbor Zoom!
    const viewW = this.canvas.width;
    const viewH = this.canvas.height;
    const zoom = Math.max(2.6, Math.min(4.0, Math.min(viewW / 320, viewH / 200)));

    this.ctx.fillStyle = '#090c12';
    this.ctx.fillRect(0, 0, viewW, viewH);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * this.shakeStrength * zoom;
      shakeY = (Math.random() - 0.5) * this.shakeStrength * zoom;
    } else if (this.state.caffeineBoost > 0 && this.state.phase === 'playing') {
      // Subtle caffeine hand-jitter!
      shakeX = (Math.random() - 0.5) * 1.1;
      shakeY = (Math.random() - 0.5) * 1.1;
    }

    // Clamp camera neatly within map bounds
    const halfViewWorldW = viewW / (2 * zoom);
    const halfViewWorldH = viewH / (2 * zoom);
    const clampedCamX =
      worldW <= halfViewWorldW * 2
        ? worldW / 2
        : Math.max(halfViewWorldW, Math.min(worldW - halfViewWorldW, this.camX));
    const clampedCamY =
      worldH <= halfViewWorldH * 2
        ? worldH / 2
        : Math.max(halfViewWorldH, Math.min(worldH - halfViewWorldH, this.camY));

    const drawX = Math.round(viewW / 2 - clampedCamX * zoom + shakeX);
    const drawY = Math.round(viewH / 2 - clampedCamY * zoom + shakeY);

    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.worldCanvas, drawX, drawY, Math.round(worldW * zoom), Math.round(worldH * zoom));

    // 6. Crisp Native-Resolution World Overlays (Room Signs, Nametags, [!] Alerts, Speech Bubbles)
    const sctx = this.ctx;
    const toX = (wx: number) => Math.round(drawX + wx * zoom);
    const toY = (wy: number) => Math.round(drawY + wy * zoom);

    sctx.save();
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';

    // Room Signage
    sctx.font = '700 11px "Press Start 2P", monospace';
    for (const lbl of this.map.roomLabels) {
      const sx = toX(lbl.tx * TILE);
      const sy = toY(lbl.ty * TILE - 2);
      const tw = Math.ceil(sctx.measureText(lbl.text).width) + 16;
      const th = 22;
      sctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
      sctx.fillRect(Math.round(sx - tw / 2), Math.round(sy - th / 2), tw, th);
      sctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      sctx.lineWidth = 1.5;
      sctx.strokeRect(Math.round(sx - tw / 2) + 0.5, Math.round(sy - th / 2) + 0.5, tw - 1, th - 1);
      sctx.fillStyle = lbl.color;
      sctx.fillText(lbl.text, sx, sy + 1);
    }

    // Bouncing Objective Markers over Active Interactables
    const bob = Math.sin(this.time * 6) * 2;
    if (!this.state.brokenPcFixed) {
      this.drawMarker(sctx, toX(11.5 * TILE), toY(16.3 * TILE + bob), '!', '#ff5d73');
    }
    if (!this.state.printerHandled) {
      this.drawMarker(sctx, toX(26.5 * TILE), toY(10.2 * TILE + bob), '!', '#f5c74c');
    }
    if (this.state.hrSummonsActive) {
      this.drawMarker(sctx, toX(18.5 * TILE), toY(3.4 * TILE + bob), 'HR!', '#ff5d73');
    }

    // NPC Crisp Nametags, Pokémon [!] Alert Boxes & Speech Bubbles
    for (const npc of this.npcs) {
      const nx = toX(npc.x);
      const ny = toY(npc.y + 8);

      sctx.font = '700 13px "Silkscreen", monospace';
      const nw = Math.ceil(sctx.measureText(npc.name).width) + 14;
      const nh = 20;
      sctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
      sctx.fillRect(Math.round(nx - nw / 2), Math.round(ny - nh / 2), nw, nh);
      sctx.strokeStyle = 'rgba(120, 155, 200, 0.45)';
      sctx.lineWidth = 1.5;
      sctx.strokeRect(Math.round(nx - nw / 2) + 0.5, Math.round(ny - nh / 2) + 0.5, nw - 1, nh - 1);
      sctx.fillStyle = '#f2f6ff';
      sctx.fillText(npc.name, nx, ny + 0.5);

      // Iconic Pokémon Trainer [!] Alert Box
      if (npc.alertTimer > 0) {
        const bounce = Math.abs(Math.sin(npc.alertTimer * 18)) * 12;
        const ax = toX(npc.x);
        const ay = Math.round(toY(npc.y - 31) - bounce);
        sctx.fillStyle = '#0d1018';
        sctx.fillRect(ax - 18, ay - 20, 36, 36);
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(ax - 15, ay - 17, 30, 30);
        sctx.fillStyle = '#e03e52';
        sctx.font = '700 18px "Press Start 2P", monospace';
        sctx.fillText('!', ax + 1, ay - 1);
      } else if (npc.bubbleTimer > 0 && npc.bubbleText) {
        const bx = toX(npc.x);
        const by = toY(npc.y - 31);
        sctx.font = '700 12px "Silkscreen", monospace';
        const bw = Math.ceil(sctx.measureText(npc.bubbleText).width) + 18;
        const bh = 24;
        sctx.fillStyle = 'rgba(13, 16, 24, 0.94)';
        sctx.fillRect(Math.round(bx - bw / 2), Math.round(by - bh / 2), bw, bh);
        sctx.strokeStyle = npc.bubbleColor;
        sctx.lineWidth = 2;
        sctx.strokeRect(Math.round(bx - bw / 2) + 1, Math.round(by - bh / 2) + 1, bw - 2, bh - 2);
        sctx.fillStyle = npc.bubbleColor;
        sctx.fillText(npc.bubbleText, bx, by + 0.5);
      }
    }

    // Floating Comic Text Particles (POW!!, +$40, -4 SANITY)
    sctx.font = '700 12px "Press Start 2P", monospace';
    for (const p of this.particles) {
      if (!p.text) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      const sx = toX(p.x);
      const sy = toY(p.y);
      sctx.globalAlpha = alpha;
      sctx.fillStyle = '#0d1018';
      sctx.fillText(p.text, sx + 2, sy + 2);
      sctx.fillStyle = p.color;
      sctx.fillText(p.text, sx, sy);
    }
    sctx.restore();
  }

  private drawMarker(ctx: CanvasRenderingContext2D, sx: number, sy: number, text: string, color: string): void {
    ctx.font = '700 12px "Press Start 2P", monospace';
    const w = Math.max(24, Math.ceil(ctx.measureText(text).width) + 14);
    const h = 24;
    ctx.fillStyle = '#0d1018';
    ctx.fillRect(Math.round(sx - w / 2) - 2, Math.round(sy - h / 2) - 2, w + 4, h + 4);
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(sx - w / 2), Math.round(sy - h / 2), w, h);
    ctx.fillStyle = '#0d1018';
    ctx.fillText(text, sx, sy + 1);
  }
}
