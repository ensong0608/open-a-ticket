import { audio } from './audio';
import { getPortraitDataUrl } from './portraits';
import {
  ChoiceTone,
  EncounterChoice,
  EncounterData,
  EndingId,
  GameState,
  PortraitMood,
} from './types';
import { getZoneLabel } from './worldMap';

export interface UiCallbacks {
  onStartGame: () => void;
  onRestartGame: () => void;
  onEncounterChoice: (enc: EncounterData, choice: EncounterChoice) => void;
  onEncounterClosed: () => void;
  onDeskOsClosed: () => void;
  onAutoReplySpam: () => void;
  onFakeExcelBoost: () => void;
  onMinigameResult: (
    type: 'broken_pc' | 'printer' | 'server_rack',
    outcome: 'fix' | 'sabotage' | 'kick'
  ) => void;
  onMinigameClosed: () => void;
  onBuyGear: (gearId: 'headphones' | 'espressoThermos' | 'serverKeycard' | 'busyHotkey', cost: number) => void;
  onNextDay: () => void;
  onTriggerEnding: (ending: EndingId) => void;
}

export class UiController {
  private cb: UiCallbacks;
  private activeEncounter: EncounterData | null = null;
  private encounterWaitingContinue = false;
  private typewriterTimer: number | null = null;
  private talkFrame = false;
  private pendingShopEnding: EndingId | null = null;

  // Cached DOM nodes
  private titleScreen = document.getElementById('title-screen')!;
  private hud = document.getElementById('hud')!;
  private hudPlayerPortrait = document.getElementById('hud-player-portrait') as HTMLImageElement;
  private hudStatusBadge = document.getElementById('hud-status-badge')!;
  private hudClock = document.getElementById('hud-clock')!;
  private hudCash = document.getElementById('hud-cash')!;
  private meterSanity = document.getElementById('meter-sanity')!;
  private valSanity = document.getElementById('val-sanity')!;
  private meterHr = document.getElementById('meter-hr')!;
  private valHr = document.getElementById('val-hr')!;
  private hudGearTags = document.getElementById('hud-gear-tags')!;
  private hudObjective = document.getElementById('hud-objective')!;
  private hudZone = document.getElementById('hud-zone')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnHelp = document.getElementById('btn-help')!;
  private crashoutBanner = document.getElementById('crashout-banner')!;
  private toastFeed = document.getElementById('toast-feed')!;
  private interactPrompt = document.getElementById('interact-prompt')!;
  private interactLabel = document.getElementById('interact-label')!;

  // Encounter DOM
  private encOverlay = document.getElementById('encounter-overlay')!;
  private encPortraitImg = document.getElementById('enc-portrait-img') as HTMLImageElement;
  private encPortraitFrame = document.getElementById('enc-portrait-frame')!;
  private encSpeakerName = document.getElementById('enc-speaker-name')!;
  private encSpeakerRole = document.getElementById('enc-speaker-role')!;
  private encDialogueText = document.getElementById('enc-dialogue-text')!;
  private encChoices = document.getElementById('enc-choices')!;
  private encContinueRow = document.getElementById('enc-continue-row')!;
  private encContinueBtn = document.getElementById('enc-continue-btn')!;

  // Desk OS DOM
  private deskOsOverlay = document.getElementById('desk-os-overlay')!;
  private osTicketList = document.getElementById('os-ticket-list')!;
  private osSlackFeed = document.getElementById('os-slack-feed')!;
  private win98MainView = document.getElementById('win98-main-view')!;
  private win98ExcelView = document.getElementById('win98-excel-view')!;
  private excelTable = document.getElementById('excel-table')!;
  private btnAutoReply = document.getElementById('btn-os-close-spam') as HTMLButtonElement;

  // Minigame DOM
  private mgOverlay = document.getElementById('minigame-overlay')!;
  private mgTitle = document.getElementById('mg-title')!;
  private mgSubtitle = document.getElementById('mg-subtitle')!;
  private mgStage = document.getElementById('mg-stage')!;
  private mgActions = document.getElementById('mg-actions')!;

  // Shop DOM
  private shopOverlay = document.getElementById('shop-overlay')!;
  private shopDayTitle = document.getElementById('shop-day-title')!;
  private shopSummaryLine = document.getElementById('shop-summary-line')!;
  private shopLedger = document.getElementById('shop-ledger')!;
  private shopItems = document.getElementById('shop-items')!;

  // Ending DOM
  private endingOverlay = document.getElementById('ending-overlay')!;
  private endingBadge = document.getElementById('ending-badge')!;
  private endingTitle = document.getElementById('ending-title')!;
  private endingPortrait = document.getElementById('ending-portrait') as HTMLImageElement;
  private endingDesc = document.getElementById('ending-desc')!;
  private endingStats = document.getElementById('ending-stats')!;

  constructor(callbacks: UiCallbacks) {
    this.cb = callbacks;
    this.hudPlayerPortrait.src = getPortraitDataUrl('player', 'normal', false);
    this.bindEvents();
    this.buildFakeExcelTable();
  }

  private bindEvents(): void {
    document.getElementById('btn-start-game')!.addEventListener('click', () => {
      audio.unlock();
      audio.playSuccess();
      this.titleScreen.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.cb.onStartGame();
    });

    document.getElementById('btn-restart')!.addEventListener('click', () => {
      audio.unlock();
      this.endingOverlay.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.cb.onRestartGame();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = audio.toggleMute();
      this.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });

    this.btnHelp.addEventListener('click', () => {
      this.showToast(
        'WASD Move | SHIFT Sprint | E Interact | 1/2/3/P Choices | Hide in Restroom Stall or drink Breakroom Coffee for Sanity!',
        'info'
      );
    });

    this.encContinueBtn.addEventListener('click', () => this.closeEncounter());

    document.getElementById('btn-close-os')!.addEventListener('click', () => this.closeDeskOs());
    document.getElementById('btn-fake-excel')!.addEventListener('click', () => {
      const showingExcel = !this.win98ExcelView.classList.contains('hidden');
      if (showingExcel) {
        this.win98ExcelView.classList.add('hidden');
        this.win98MainView.classList.remove('hidden');
      } else {
        this.win98MainView.classList.add('hidden');
        this.win98ExcelView.classList.remove('hidden');
        this.cb.onFakeExcelBoost();
      }
    });
    document.getElementById('btn-back-tickets')!.addEventListener('click', () => {
      this.win98ExcelView.classList.add('hidden');
      this.win98MainView.classList.remove('hidden');
    });

    this.btnAutoReply.addEventListener('click', () => {
      this.cb.onAutoReplySpam();
    });

    document.getElementById('mg-close')!.addEventListener('click', () => {
      this.mgOverlay.classList.add('hidden');
      this.cb.onMinigameClosed();
    });

    document.getElementById('btn-next-day')!.addEventListener('click', () => {
      this.shopOverlay.classList.add('hidden');
      if (this.pendingShopEnding) {
        const e = this.pendingShopEnding;
        this.pendingShopEnding = null;
        this.cb.onTriggerEnding(e);
      } else {
        this.cb.onNextDay();
      }
    });

    // Global keyboard shortcuts for Encounters & Modals
    window.addEventListener('keydown', (e) => {
      if (this.activeEncounter) {
        const key = e.key.toUpperCase();
        if (this.encounterWaitingContinue) {
          if (key === ' ' || key === 'ENTER' || key === 'E') {
            e.preventDefault();
            this.closeEncounter();
          }
          return;
        }
        const match = this.activeEncounter.choices.find(
          (c) => c.key.toUpperCase() === key || (key === '4' && c.key.toUpperCase() === 'P')
        );
        if (match) {
          e.preventDefault();
          this.selectChoice(match);
        }
      } else if (!this.deskOsOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          this.closeDeskOs();
        } else if (e.key === 'Tab') {
          e.preventDefault();
          document.getElementById('btn-fake-excel')!.click();
        }
      } else if (!this.mgOverlay.classList.contains('hidden') && e.key === 'Escape') {
        this.mgOverlay.classList.add('hidden');
        this.cb.onMinigameClosed();
      }
    });
  }

  private buildFakeExcelTable(): void {
    const rows = [
      ['DEPT', 'SYNERGY', 'Q4_KPI', 'STATUS'],
      ['IT_OPS', '99.4%', '+12.8%', 'ALIGNED'],
      ['WAREHOUSE', '41.2%', '-8.4%', 'PRINTER_JAM'],
      ['HR_COMPL', '100.0%', 'WATCHING', 'CRITICAL'],
      ['SNACKS', '0.0%', 'EMPTY', 'URGENT'],
    ];
    this.excelTable.innerHTML = rows
      .map(
        (r, i) =>
          `<tr>${r.map((c) => (i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`
      )
      .join('');
  }

  public updateHud(state: GameState, zoneId: Parameters<typeof getZoneLabel>[0]): void {
    const dayNames = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
    const dayLabel = dayNames[(state.day - 1) % dayNames.length];
    const totalMins = 9 * 60 + Math.floor(state.minutesSince9);
    const hrs24 = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const ampm = hrs24 >= 12 ? 'PM' : 'AM';
    const hrs12 = hrs24 > 12 ? hrs24 - 12 : hrs24 === 0 ? 12 : hrs24;
    this.hudClock.textContent = `${dayLabel} ${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
    this.hudCash.textContent = `$${state.cash} / $${state.rentGoal} RENT`;

    const san = Math.max(0, Math.min(100, Math.round(state.sanity)));
    const hr = Math.max(0, Math.min(100, Math.round(state.hrHeat)));

    this.meterSanity.style.width = `${san}%`;
    this.valSanity.textContent = `${san}%`;
    this.meterSanity.classList.toggle('danger', san < 30);

    this.meterHr.style.width = `${hr}%`;
    this.valHr.textContent = `${hr}%`;
    this.meterHr.classList.toggle('danger', hr >= 70);

    // Dynamic player HUD expression!
    let mood: PortraitMood = 'normal';
    let badge = 'OK';
    if (state.crashoutActive || san <= 10) {
      mood = 'shocked';
      badge = 'SNAP!';
    } else if (san < 35) {
      mood = 'annoyed';
      badge = 'TILT';
    } else if (state.caffeineBoost > 0) {
      mood = 'smug';
      badge = 'WIRED';
    }
    this.hudPlayerPortrait.src = getPortraitDataUrl('player', mood, false);
    this.hudStatusBadge.textContent = badge;
    this.hudStatusBadge.className = `status-badge ${san < 35 ? 'bad' : state.caffeineBoost > 0 ? 'wired' : ''}`;

    // Gear tags
    const tags: string[] = [];
    if (state.gear.headphones) tags.push('<span class="gear-pill active">HEADPHONES</span>');
    if (state.gear.serverKeycard) tags.push('<span class="gear-pill active">SERVER KEY</span>');
    if (state.gear.espressoThermos) tags.push('<span class="gear-pill active">ESPRESSO</span>');
    if (state.gear.busyHotkey) tags.push('<span class="gear-pill active">FAKE EXCEL</span>');
    if (tags.length === 0) tags.push('<span class="gear-pill dim">LANYARD ONLY</span>');
    this.hudGearTags.innerHTML = tags.join('');

    // Active Objective text
    if (state.crashoutActive) {
      this.hudObjective.textContent = 'RUN! Dodge Officer Paul and hit the SOUTH EXIT!';
    } else if (state.hrSummonsActive) {
      this.hudObjective.textContent = 'SUMMONED: Report to Brenda in the HR FISHBOWL immediately!';
    } else {
      const openTicket = state.tickets.find((t) => t.status === 'open');
      if (openTicket) {
        this.hudObjective.textContent = `${openTicket.code}: ${openTicket.title} (${openTicket.locationHint})`;
      } else {
        this.hudObjective.textContent =
          'Queue clear! Survive until 5:00 PM, drink coffee, or explore the Server Closet.';
      }
    }

    this.hudZone.textContent = getZoneLabel(zoneId);
    this.crashoutBanner.classList.toggle('hidden', !state.crashoutActive);
  }

  public showInteractPrompt(label: string | null): void {
    if (!label) {
      this.interactPrompt.classList.add('hidden');
      return;
    }
    this.interactLabel.textContent = label;
    this.interactPrompt.classList.remove('hidden');
  }

  public showToast(text: string, type: 'info' | 'good' | 'bad' | 'slack' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast-item toast-${type}`;
    el.textContent = text;
    this.toastFeed.appendChild(el);
    while (this.toastFeed.children.length > 4) {
      this.toastFeed.firstChild?.remove();
    }
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => el.remove(), 350);
    }, 3600);
  }

  // Open the Pokémon/Undertale-style RPG Encounter Box WITH Sanity UI Distortion!
  public openEncounter(enc: EncounterData, state: GameState): void {
    this.activeEncounter = enc;
    this.encounterWaitingContinue = false;
    this.encOverlay.classList.remove('hidden');
    this.encContinueRow.classList.add('hidden');
    this.encChoices.classList.remove('hidden');

    this.encSpeakerName.textContent = enc.speakerName;
    this.encSpeakerRole.textContent = enc.speakerRole;
    this.encPortraitImg.src = getPortraitDataUrl(enc.speakerId, enc.mood, false);
    this.encPortraitFrame.className = `portrait-frame mood-${enc.mood}`;

    this.typewriteDialogue(enc.speakerId, enc.mood, enc.text);

    // Render 4 choices with Dynamic Sanity UI Twist!
    const lowSanity = state.sanity < 55;
    const criticalSanity = state.sanity < 30;
    const toneClass: Record<ChoiceTone, string> = {
      professional: 'choice-prof',
      suckup: 'choice-suckup',
      sabotage: 'choice-sabotage',
      intrusive: 'choice-intrusive',
    };

    this.encChoices.innerHTML = '';
    for (const ch of enc.choices) {
      const btn = document.createElement('button');
      let extra = '';
      if (ch.tone === 'professional' && criticalSanity) extra = ' sanity-shrink-hard';
      else if (ch.tone === 'professional' && lowSanity) extra = ' sanity-shrink';
      else if (ch.tone === 'intrusive' && criticalSanity) extra = ' intrusive-takeover';
      else if (ch.tone === 'intrusive' && lowSanity) extra = ' intrusive-pulse';

      btn.className = `choice-btn ${toneClass[ch.tone]}${extra}`;
      btn.innerHTML = `
        <span class="choice-key">${ch.key}</span>
        <span class="choice-text-wrap">
          <span class="choice-main">${ch.label}</span>
          <span class="choice-sub">${ch.sublabel}</span>
        </span>
      `;
      if (ch.tone === 'intrusive') {
        btn.addEventListener('mouseenter', () => audio.playIntrusiveHover());
      }
      btn.addEventListener('click', () => this.selectChoice(ch));
      this.encChoices.appendChild(btn);
    }
  }

  private selectChoice(choice: EncounterChoice): void {
    if (!this.activeEncounter || this.encounterWaitingContinue) return;
    const enc = this.activeEncounter;
    this.encounterWaitingContinue = true;

    this.cb.onEncounterChoice(enc, choice);

    // Update portrait reaction & show aftermath dialogue
    this.encPortraitImg.src = getPortraitDataUrl(enc.speakerId, choice.resultMood, false);
    this.encPortraitFrame.className = `portrait-frame mood-${choice.resultMood}`;
    if (choice.slapstick === 'punch') {
      this.encPortraitFrame.classList.add('portrait-hit-shake');
    }

    this.encChoices.classList.add('hidden');
    this.encContinueRow.classList.remove('hidden');
    this.typewriteDialogue(enc.speakerId, choice.resultMood, choice.resultText);
  }

  private typewriteDialogue(speakerId: EncounterData['speakerId'], mood: PortraitMood, fullText: string): void {
    if (this.typewriterTimer !== null) clearInterval(this.typewriterTimer);
    this.encDialogueText.textContent = '';
    let idx = 0;
    const pitch = speakerId === 'jermaine' ? 340 : speakerId === 'brenda' ? 520 : speakerId === 'kevin' ? 400 : 480;

    this.typewriterTimer = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        this.encDialogueText.textContent = fullText;
        this.encPortraitImg.src = getPortraitDataUrl(speakerId, mood, false);
        if (this.typewriterTimer !== null) clearInterval(this.typewriterTimer);
        this.typewriterTimer = null;
        return;
      }
      this.encDialogueText.textContent = fullText.slice(0, idx);
      if (idx % 6 === 0) {
        this.talkFrame = !this.talkFrame;
        this.encPortraitImg.src = getPortraitDataUrl(speakerId, mood, this.talkFrame);
        audio.playBlip(pitch);
      }
    }, 22);
  }

  private closeEncounter(): void {
    if (this.typewriterTimer !== null) {
      clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    this.activeEncounter = null;
    this.encounterWaitingContinue = false;
    this.encOverlay.classList.add('hidden');
    this.cb.onEncounterClosed();
  }

  // Win98 Desk OS Overlay
  public openDeskOs(state: GameState): void {
    this.deskOsOverlay.classList.remove('hidden');
    this.win98MainView.classList.remove('hidden');
    this.win98ExcelView.classList.add('hidden');
    this.renderDeskOsContent(state);
  }

  public renderDeskOsContent(state: GameState): void {
    this.osTicketList.innerHTML = state.tickets
      .map(
        (t) => `
      <div class="os-ticket-card status-${t.status}">
        <div class="os-t-top">
          <span class="os-t-code">${t.code}</span>
          <span class="os-t-badge">${t.status.toUpperCase()}</span>
        </div>
        <div class="os-t-title">${t.title}</div>
        <div class="os-t-meta">${t.sender} • ${t.locationHint} • +$${t.reward}</div>
      </div>`
      )
      .join('');

    this.osSlackFeed.innerHTML = state.slackMessages
      .slice(-6)
      .map(
        (m) => `
      <div class="slack-msg ${m.urgent ? 'urgent' : ''}">
        <span class="slack-sender">${m.sender}</span> <span class="slack-time">${m.time}</span>
        <div class="slack-body">${m.text}</div>
      </div>`
      )
      .join('');

    this.btnAutoReply.disabled = state.spamAutoReplied;
    this.btnAutoReply.textContent = state.spamAutoReplied
      ? 'Auto-Replied to Spam Queue (Done)'
      : 'Auto-Reply "Did u reboot?" (+$15)';
  }

  public closeDeskOs(): void {
    this.deskOsOverlay.classList.add('hidden');
    this.cb.onDeskOsClosed();
  }

  // Tactile 5-Second Hardware Mini-Tasks
  public openMinigame(type: 'broken_pc' | 'printer' | 'server_rack', state: GameState): void {
    this.mgOverlay.classList.remove('hidden');

    if (type === 'broken_pc') {
      this.mgTitle.textContent = 'TICKET #102 — "MY MONITOR WON\'T TURN ON!!"';
      this.mgSubtitle.textContent =
        'You crawl under the desk. The power strip is literally unplugged from the wall.';
      this.mgStage.innerHTML = `
        <div class="mg-pixel-scene">
          <div class="cord-diagram">
            <div class="outlet-box">[ WALL OUTLET ]</div>
            <div class="cord-gap">~~~ UNPLUGGED CORD ~~~</div>
            <div class="strip-box">[ POWER STRIP (OFF) ]</div>
          </div>
        </div>
      `;
      this.mgActions.innerHTML = `
        <button class="mg-btn good" data-act="fix">[1] Plug It In & Close Ticket (+$40, -6 Sanity)</button>
        <button class="mg-btn purple" data-act="sabotage">[2] Hide the Cord & Mark "Hardware Fault" (+$25, +12 Sanity, +Insider)</button>
        <button class="mg-btn danger" data-act="kick">[P] Kick the PC Tower Off the Desk (+28 Sanity, +30 HR!)</button>
      `;
    } else if (type === 'printer') {
      this.mgTitle.textContent = 'TICKET #104 — CURSED WAREHOUSE PRINTER';
      this.mgSubtitle.textContent =
        'Error: PC LOAD LETTER. Paper is mangled inside and sparks are shooting out.';
      this.mgStage.innerHTML = `
        <div class="mg-pixel-scene printer-scene">
          <div class="printer-ascii">
            [ LASERJET 9000 — STATUS: SCREAMING ]<br/>
            >>> JAMMED SHEETS: 47 <<<br/>
            >>> TONER: 1% CYAN (REFUSES TO PRINT B&amp;W) <<<
          </div>
        </div>
      `;
      this.mgActions.innerHTML = `
        <button class="mg-btn good" data-act="fix">[1] Carefully Clear Paper Jam (+$45, -10 Sanity)</button>
        <button class="mg-btn purple" data-act="sabotage">[2] Print 500 Copies of Boss's Embarrassing Meme (+20 Sanity, +Insider, +18 HR)</button>
        <button class="mg-btn danger" data-act="kick">[P] Office Space Drop-Kick the Printer (+34 Sanity, +35 HR!)</button>
      `;
    } else {
      const hasKey = state.gear.serverKeycard;
      this.mgTitle.textContent = 'SERVER CLOSET — ROOT ADMIN RACK #3';
      this.mgSubtitle.textContent = hasKey
        ? 'Server Keycard accepted! Company payroll, HR logs, and warehouse Wi-Fi are wide open.'
        : 'LOCKED! You need the Server Keycard (get it from Maya or buy it in the After-Shift Shop).';
      this.mgStage.innerHTML = `
        <div class="mg-pixel-scene server-scene">
          <div class="terminal-box">
            ROOT@ASI-MAINFRAME:~$ ${hasKey ? 'ACCESS GRANTED // PAYROLL_VAULT.DB READY' : 'PERMISSION DENIED — KEYCARD REQUIRED'}
          </div>
        </div>
      `;
      if (hasKey) {
        this.mgActions.innerHTML = `
          <button class="mg-btn good" data-act="fix">[1] Patch Security Hole Honestly (+$55, +Corp)</button>
          <button class="mg-btn purple" data-act="sabotage">[2] Skim Petty Cash & Leak Shady Boss Emails (+$160!!, +4 Insider, +25 HR)</button>
          <button class="mg-btn danger" data-act="kick">[P] Pull ALL Ethernet Cables & Laugh (+35 Sanity, +45 HR!)</button>
        `;
      } else {
        this.mgActions.innerHTML = `
          <button class="mg-btn good" id="mg-ok-close">Leave Server Closet (Need Keycard)</button>
        `;
      }
    }

    this.mgActions.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act as 'fix' | 'sabotage' | 'kick';
        this.mgOverlay.classList.add('hidden');
        this.cb.onMinigameResult(type, act);
      });
    });

    const okBtn = document.getElementById('mg-ok-close');
    if (okBtn) {
      okBtn.addEventListener('click', () => {
        this.mgOverlay.classList.add('hidden');
        this.cb.onMinigameClosed();
      });
    }
  }

  // End-of-Shift Shop & Summary
  public openShop(state: GameState): void {
    const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
    const dayName = dayNames[(state.day - 1) % dayNames.length];
    this.shopDayTitle.textContent = `${dayName} SHIFT COMPLETE — 5:00 PM`;
    this.shopSummaryLine.textContent =
      state.cash >= state.rentGoal
        ? 'You actually made Rent! Spend extra cash on gear or push for an ending.'
        : `You need $${Math.max(0, state.rentGoal - state.cash)} more to make Rent by Friday!`;

    this.shopLedger.innerHTML = `
      <div class="ledger-row"><span>Tickets Handled Today</span><strong>${state.ticketsClosed}</strong></div>
      <div class="ledger-row"><span>Coworkers Punched</span><strong>${state.punchesThrown}</strong></div>
      <div class="ledger-row"><span>Current Bank Balance</span><strong class="pixel-green">$${state.cash}</strong></div>
      <div class="ledger-row"><span>Arc Leaning</span><strong>CORP ${state.arcs.corporate} | INSIDER ${state.arcs.insider} | CHAOS ${state.arcs.chaos}</strong></div>
    `;

    const items: Array<{
      id: 'headphones' | 'espressoThermos' | 'serverKeycard' | 'busyHotkey';
      name: string;
      desc: string;
      cost: number;
      owned: boolean;
    }> = [
      {
        id: 'headphones',
        name: 'Noise-Canceling Headphones',
        desc: 'Completely mutes Kevin\'s snorting Sanity drain!',
        cost: 55,
        owned: state.gear.headphones,
      },
      {
        id: 'espressoThermos',
        name: 'Double Espresso Thermos',
        desc: 'Breakroom coffee gives 2x Sanity & faster sprint.',
        cost: 45,
        owned: state.gear.espressoThermos,
      },
      {
        id: 'serverKeycard',
        name: 'Cloned Server Keycard',
        desc: 'Unlocks Server Rack #3 for huge Insider heist cash.',
        cost: 75,
        owned: state.gear.serverKeycard,
      },
      {
        id: 'busyHotkey',
        name: 'Auto-Mouse Jiggler',
        desc: 'Passive +15% slower HR Heat buildup & Fake Excel boost.',
        cost: 40,
        owned: state.gear.busyHotkey,
      },
    ];

    this.shopItems.innerHTML = '';
    for (const item of items) {
      const card = document.createElement('div');
      card.className = `shop-item ${item.owned ? 'owned' : ''}`;
      card.innerHTML = `
        <div class="si-info">
          <div class="si-name">${item.name}</div>
          <div class="si-desc">${item.desc}</div>
        </div>
        <button class="si-buy-btn" ${item.owned || state.cash < item.cost ? 'disabled' : ''}>
          ${item.owned ? 'OWNED' : `$${item.cost}`}
        </button>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        this.cb.onBuyGear(item.id, item.cost);
        this.openShop(state);
      });
      this.shopItems.appendChild(card);
    }

    // Check if eligible for Promotion or Insider Ending!
    const nextBtn = document.getElementById('btn-next-day')!;
    if (state.arcs.insider >= 5 && state.serverHacked) {
      this.pendingShopEnding = 'insider';
      nextBtn.textContent = 'TRIGGER ENDING: WALK OUT RICH (INSIDER) →';
    } else if (state.arcs.corporate >= 6 && state.cash >= state.rentGoal) {
      this.pendingShopEnding = 'corporate';
      nextBtn.textContent = 'ACCEPT PROMOTION: OPERATIONS MANAGER →';
    } else {
      this.pendingShopEnding = null;
      nextBtn.textContent = `CLOCK IN FOR DAY ${state.day + 1} →`;
    }

    this.shopOverlay.classList.remove('hidden');
  }

  public showEnding(ending: EndingId, state: GameState): void {
    this.hud.classList.add('hidden');
    this.crashoutBanner.classList.add('hidden');
    this.shopOverlay.classList.add('hidden');
    this.encOverlay.classList.add('hidden');
    this.endingOverlay.classList.remove('hidden');

    const map: Record<
      EndingId,
      { badge: string; title: string; portrait: 'player' | 'brenda' | 'paul'; mood: PortraitMood; desc: string }
    > = {
      corporate: {
        badge: 'ENDING 1 OF 4 — CORPORATE RAT',
        title: 'OPERATIONS MANAGER',
        portrait: 'brenda',
        mood: 'smug',
        desc: `You kissed enough ass, defended the ticket queue, and charmed Brenda in the HR Fishbowl. You're promoted to Operations Manager with a corner office! Your very first executive order? Firing Kevin and his eternal sniffles. Your soul is completely gone, but rent is paid.`,
      },
      insider: {
        badge: 'ENDING 2 OF 4 — THE INSIDER',
        title: 'BURNED IT FROM WITHIN',
        portrait: 'player',
        mood: 'smug',
        desc: `With root access to Server Rack #3, you skimmed the executive slush fund, leaked the boss's shady emails to the entire warehouse, and walked out the front doors at 4:59 PM with a duffel bag of cash. Jermaine gave you a silent nod of respect.`,
      },
      crashout: {
        badge: 'ENDING 3 OF 4 — LEGENDARY CRASHOUT',
        title: 'ESCAPED INTO LEGEND',
        portrait: 'paul',
        mood: 'shocked',
        desc: `Your Sanity hit 0% and you finally snapped. You flipped desks, outran a wheezing Officer Paul across the lobby, and burst through the front glass doors into the sunlight. Three coworkers filmed it—you now have 4.2 million views on TikTok.`,
      },
      fired: {
        badge: 'ENDING 4 OF 4 — FIRED & EVICTED',
        title: 'BADGE DEACTIVATED',
        portrait: 'paul',
        mood: 'annoyed',
        desc: `Officer Paul caught you by the lanyard and escorted you out with a cardboard box holding one lukewarm coffee mug. Brenda already revoked your Slack login before you hit the parking lot. Better update that resume.`,
      },
    };

    const info = map[ending];
    this.endingBadge.textContent = info.badge;
    this.endingTitle.textContent = info.title;
    this.endingPortrait.src = getPortraitDataUrl(info.portrait, info.mood, false);
    this.endingDesc.textContent = info.desc;
    this.endingStats.innerHTML = `
      <span>DAYS: ${state.day}</span>
      <span>CASH: $${state.cash}</span>
      <span>TICKETS: ${state.ticketsClosed}</span>
      <span>PUNCHES: ${state.punchesThrown}</span>
    `;
  }
}
