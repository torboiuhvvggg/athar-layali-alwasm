import { VOICES } from '../data/voices';
import type { DialogueChoice, DialogueSnapshot } from '../dialogue/dialogueEngine';
import type { CheckEligibility, CheckSpec } from '../systems/voicesAndChecks';
import { getSpeakerPortraitSvg } from './portraits';

export interface DialogueBarCallbacks {
  onContinue: () => void;
  onChoose: (choice: DialogueChoice) => void;
  onOpenCouncil: () => void;
  onClose: () => void;
  onRestart: () => void;
  evaluateCheck: (spec: CheckSpec) => CheckEligibility;
  getVoiceLevel: (voiceId: CheckSpec['voiceId']) => number;
  getClueBonus: () => number;
  getFinjans: () => number;
}

/**
 * شريط الحوار العربي أسفل الشاشة بحواف من نقش السدو،
 * يعرض السرد بخط Amiri والأزرار والاختيارات بخط Tajawal باتجاه RTL،
 * ويدعم فحوص أثر الرمل وأثر الصخر وفتح مجلس الراس مباشرة.
 */
export class DialogueBar {
  private readonly root: HTMLElement;
  private readonly portraitEl: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly metaEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly choicesEl: HTMLElement;
  private readonly continueBtn: HTMLButtonElement;
  private readonly closeBtn: HTMLButtonElement;
  private readonly logPanel: HTMLElement;
  private readonly logToggleBtn: HTMLButtonElement;
  private readonly councilBtn: HTMLButtonElement;
  private readonly restartBtn: HTMLButtonElement;
  private readonly bodyCard: HTMLElement;
  private logOpen = false;
  private lastSnapshot: DialogueSnapshot | null = null;
  private onVisibilityChange?: (visible: boolean) => void;

  constructor(
    container: HTMLElement,
    private readonly callbacks: DialogueBarCallbacks,
    onVisibilityChange?: (visible: boolean) => void
  ) {
    this.onVisibilityChange = onVisibilityChange;

    this.root = document.createElement('section');
    this.root.id = 'dialogue-bar';
    this.root.className = 'dialogue-shell';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('aria-label', 'شريط الحوار');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="dialogue-log" id="dialogue-log" hidden></div>
      <div class="dialogue-panel">
        <div class="sadu-strip" aria-hidden="true"></div>
        <div class="dialogue-toolbar">
          <div class="dialogue-speaker-row">
            <span class="dialogue-portrait" id="dialogue-portrait"></span>
            <div class="dialogue-speaker-text">
              <strong class="dialogue-speaker-name" id="dialogue-speaker-name"></strong>
              <span class="dialogue-speaker-meta" id="dialogue-speaker-meta"></span>
            </div>
          </div>
          <div class="dialogue-actions">
            <button type="button" class="dlg-mini-btn dlg-council-btn" id="dlg-council-btn">مجلس الراس</button>
            <button type="button" class="dlg-mini-btn" id="dlg-log-btn" aria-expanded="false">السجل</button>
            <button type="button" class="dlg-mini-btn" id="dlg-restart-btn" title="إعادة مشهد الافتتاح">إعادة</button>
            <button type="button" class="dlg-mini-btn" id="dlg-close-btn">تجوّل</button>
          </div>
        </div>

        <div class="dialogue-body" id="dialogue-body">
          <p class="dialogue-line" id="dialogue-line"></p>
          <div class="dialogue-choices" id="dialogue-choices"></div>
          <div class="dialogue-next-row">
            <button type="button" class="dlg-continue-btn" id="dlg-continue-btn">التالي ←</button>
          </div>
        </div>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);

    this.portraitEl = this.must('#dialogue-portrait');
    this.speakerEl = this.must('#dialogue-speaker-name');
    this.metaEl = this.must('#dialogue-speaker-meta');
    this.textEl = this.must('#dialogue-line');
    this.choicesEl = this.must('#dialogue-choices');
    this.bodyCard = this.must('#dialogue-body');
    this.logPanel = this.must('#dialogue-log');
    this.continueBtn = this.must('#dlg-continue-btn') as HTMLButtonElement;
    this.closeBtn = this.must('#dlg-close-btn') as HTMLButtonElement;
    this.logToggleBtn = this.must('#dlg-log-btn') as HTMLButtonElement;
    this.councilBtn = this.must('#dlg-council-btn') as HTMLButtonElement;
    this.restartBtn = this.must('#dlg-restart-btn') as HTMLButtonElement;

    this.councilBtn.addEventListener('click', () => this.callbacks.onOpenCouncil());
    this.closeBtn.addEventListener('click', () => {
      this.hide();
      this.callbacks.onClose();
    });
    this.restartBtn.addEventListener('click', () => {
      this.logOpen = false;
      this.logPanel.hidden = true;
      this.logToggleBtn.setAttribute('aria-expanded', 'false');
      this.callbacks.onRestart();
    });
    this.logToggleBtn.addEventListener('click', () => {
      this.logOpen = !this.logOpen;
      this.logPanel.hidden = !this.logOpen;
      this.logToggleBtn.setAttribute('aria-expanded', String(this.logOpen));
      if (this.logOpen) this.logPanel.scrollTop = this.logPanel.scrollHeight;
    });
  }

  public show(): void {
    this.root.hidden = false;
    this.onVisibilityChange?.(true);
  }

  public hide(): void {
    this.root.hidden = true;
    this.logOpen = false;
    this.logPanel.hidden = true;
    this.logToggleBtn.setAttribute('aria-expanded', 'false');
    this.onVisibilityChange?.(false);
  }

  public isVisible(): boolean {
    return !this.root.hidden;
  }

  public refresh(): void {
    if (this.lastSnapshot) {
      this.render(this.lastSnapshot);
    }
  }

  public render(snapshot: DialogueSnapshot): void {
    this.lastSnapshot = snapshot;

    const finjans = this.callbacks.getFinjans();
    this.councilBtn.textContent = finjans > 0 ? `مجلس الراس (${finjans})` : 'مجلس الراس';
    this.councilBtn.classList.toggle('has-finjan', finjans > 0);

    const line = snapshot.currentLine;
    if (line) {
      this.bodyCard.classList.toggle('is-voice-line', line.isVoice);
      this.root.style.setProperty('--speaker-accent', line.accentColor);
      this.portraitEl.innerHTML = getSpeakerPortraitSvg(line.speakerId, line.accentColor, 50);
      this.speakerEl.textContent = line.speakerName;
      this.metaEl.textContent = line.speakerMeta;
      this.metaEl.hidden = line.speakerMeta.length === 0;
      this.textEl.textContent = line.text;

      this.textEl.classList.remove('is-entering');
      void this.textEl.offsetWidth;
      this.textEl.classList.add('is-entering');
    }

    // Update collapsible conversation log
    this.logPanel.innerHTML = '';
    for (const item of snapshot.history) {
      const row = document.createElement('div');
      row.className = item.isVoice ? 'dlg-log-item is-voice' : 'dlg-log-item';
      const who = document.createElement('strong');
      who.textContent = `${item.speakerName}: `;
      who.style.color = item.accentColor;
      const body = document.createElement('span');
      body.textContent = item.text;
      row.append(who, body);
      this.logPanel.appendChild(row);
    }

    // Choices vs Continue / Finish button
    this.choicesEl.innerHTML = '';
    if (snapshot.canContinue) {
      this.continueBtn.hidden = false;
      this.continueBtn.textContent = 'التالي ←';
      this.continueBtn.onclick = () => this.callbacks.onContinue();
    } else if (snapshot.choices.length > 0) {
      this.continueBtn.hidden = true;
      snapshot.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';

        const spec = choice.checkSpec;
        const eligibility = spec ? this.callbacks.evaluateCheck(spec) : { canAttempt: true };
        const isLocked = spec ? !eligibility.canAttempt : false;

        btn.className = spec
          ? spec.checkType === 'rock'
            ? 'dlg-choice-btn is-check is-rock-check'
            : 'dlg-choice-btn is-check'
          : 'dlg-choice-btn';
        if (isLocked) {
          btn.disabled = true;
          btn.classList.add('is-locked');
        }

        const num = document.createElement('span');
        num.className = 'dlg-choice-num';
        num.textContent = String(idx + 1);

        const labelWrap = document.createElement('span');
        labelWrap.className = 'dlg-choice-text';
        labelWrap.textContent = choice.text;

        if (isLocked && eligibility.reason) {
          const reason = document.createElement('small');
          reason.className = 'dlg-choice-lock-reason';
          reason.textContent = eligibility.reason;
          labelWrap.appendChild(reason);
        }

        btn.append(num, labelWrap);

        if (choice.tag) {
          const badge = document.createElement('span');
          badge.className = 'dlg-choice-badge is-voice-tag';
          badge.textContent = choice.tag;
          btn.appendChild(badge);
        }

        if (spec) {
          const v = VOICES[spec.voiceId];
          const lvl = this.callbacks.getVoiceLevel(spec.voiceId);
          const bonus = this.callbacks.getClueBonus();
          const modText = bonus > 0 ? `+${lvl + bonus}` : `+${lvl}`;
          const typeLabel = spec.checkType === 'rock' ? 'أثر صخر' : 'أثر رمل';
          const badge = document.createElement('span');
          badge.className =
            spec.checkType === 'rock'
              ? 'dlg-choice-badge is-rock-tag'
              : 'dlg-choice-badge is-check-tag';
          badge.textContent = `${v.name} (${modText}) · ${typeLabel} · صعوبة ${spec.difficulty}`;
          btn.appendChild(badge);
        }

        btn.addEventListener('click', () => this.callbacks.onChoose(choice));
        this.choicesEl.appendChild(btn);
      });
    } else {
      this.continueBtn.hidden = false;
      this.continueBtn.textContent = 'العودة للساحة';
      this.continueBtn.onclick = () => {
        this.hide();
        this.callbacks.onClose();
      };
    }

    if (this.logOpen) {
      this.logPanel.scrollTop = this.logPanel.scrollHeight;
    }
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing dialogue bar element: ${selector}`);
    return el;
  }
}
