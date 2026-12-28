import type { DialogueChoice, DialogueSnapshot } from '../dialogue/dialogueEngine';
import { getSpeakerPortraitSvg } from './portraits';

export interface DialogueBarCallbacks {
  onContinue: () => void;
  onChoose: (choice: DialogueChoice) => void;
  onOpenNotebook: () => void;
  onClose: () => void;
}

const STYLE_LABELS: Record<string, string> = {
  direct: 'سؤال مباشر',
  gentle: 'مسايسة',
  confront: 'مواجهة بالدليل',
};

/**
 * شريط الحوار العربي البسيط لـ«وسم الرمل» أسفل الشاشة بحواف السدو.
 */
export class DialogueBar {
  private readonly root: HTMLElement;
  private readonly portraitEl: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly metaEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly choicesEl: HTMLElement;
  private readonly continueBtn: HTMLButtonElement;
  private readonly logPanel: HTMLElement;
  private readonly logToggleBtn: HTMLButtonElement;
  private logOpen = false;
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
            <button type="button" class="dlg-mini-btn" id="dlg-notebook-btn">الدفتر</button>
            <button type="button" class="dlg-mini-btn" id="dlg-log-btn" aria-expanded="false">السجل</button>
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
    this.logPanel = this.must('#dialogue-log');
    this.continueBtn = this.must('#dlg-continue-btn') as HTMLButtonElement;
    this.logToggleBtn = this.must('#dlg-log-btn') as HTMLButtonElement;

    this.must('#dlg-notebook-btn').addEventListener('click', () => this.callbacks.onOpenNotebook());
    this.must('#dlg-close-btn').addEventListener('click', () => {
      this.hide();
      this.callbacks.onClose();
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

  public render(snapshot: DialogueSnapshot): void {
    const line = snapshot.currentLine;
    if (line) {
      this.root.style.setProperty('--speaker-accent', line.accentColor);
      this.portraitEl.innerHTML = getSpeakerPortraitSvg(line.speakerId, line.accentColor, 48);
      this.speakerEl.textContent = line.speakerName;
      this.metaEl.textContent = line.speakerMeta;
      this.metaEl.hidden = line.speakerMeta.length === 0;
      this.textEl.textContent = line.text;

      this.textEl.classList.remove('is-entering');
      void this.textEl.offsetWidth;
      this.textEl.classList.add('is-entering');
    }

    this.logPanel.innerHTML = '';
    for (const item of snapshot.history) {
      const row = document.createElement('div');
      row.className = 'dlg-log-item';
      const who = document.createElement('strong');
      who.textContent = `${item.speakerName}: `;
      who.style.color = item.accentColor;
      const body = document.createElement('span');
      body.textContent = item.text;
      row.append(who, body);
      this.logPanel.appendChild(row);
    }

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
        btn.className =
          choice.style === 'confront'
            ? 'dlg-choice-btn is-check'
            : choice.style === 'gentle'
              ? 'dlg-choice-btn is-gentle'
              : 'dlg-choice-btn';

        const num = document.createElement('span');
        num.className = 'dlg-choice-num';
        num.textContent = String(idx + 1);

        const label = document.createElement('span');
        label.className = 'dlg-choice-text';
        label.textContent = choice.text;

        btn.append(num, label);

        if (choice.style && STYLE_LABELS[choice.style]) {
          const badge = document.createElement('span');
          badge.className =
            choice.style === 'confront'
              ? 'dlg-choice-badge is-check-tag'
              : 'dlg-choice-badge is-voice-tag';
          badge.textContent = STYLE_LABELS[choice.style];
          btn.appendChild(badge);
        }

        btn.addEventListener('click', () => this.callbacks.onChoose(choice));
        this.choicesEl.appendChild(btn);
      });
    } else {
      this.continueBtn.hidden = false;
      this.continueBtn.textContent = snapshot.lastEnding ? 'عرض النهاية' : 'متابعة التجوّل';
      this.continueBtn.onclick = () => {
        this.hide();
        this.callbacks.onClose();
      };
    }

    if (this.logOpen) this.logPanel.scrollTop = this.logPanel.scrollHeight;
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing dialogue element: ${selector}`);
    return el;
  }
}
