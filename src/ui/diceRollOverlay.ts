import { VOICES } from '../data/voices';
import type { DiceRollResult } from '../systems/voicesAndChecks';
import { getSpeakerPortraitSvg } from './portraits';

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[26, 26], [74, 74]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[26, 26], [74, 26], [26, 74], [74, 74]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[26, 24], [74, 24], [26, 50], [74, 50], [26, 76], [74, 76]],
};

function renderDieSvg(value: number): string {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  const circles = pips
    .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="8.5" fill="#1E1A17" />`)
    .join('');
  return `
    <svg viewBox="0 0 100 100" width="66" height="66" class="bone-die-svg" aria-label="كعب بقيمة ${value}">
      <rect x="4" y="4" width="92" height="92" rx="16" fill="#F1E9DA" stroke="#1E1A17" stroke-width="4" />
      <rect x="11" y="11" width="78" height="78" rx="11" fill="none" stroke="#BE975B" stroke-width="1.8" stroke-opacity="0.55" />
      ${circles}
    </svg>
  `;
}

/**
 * نافذة «رمي الكعاب» (2d6 + مستوى الصوت + بصيرة الدليل) مع حركة رمي سريعة ونتيجة واضحة.
 */
export class DiceRollOverlay {
  private readonly root: HTMLElement;
  private readonly portraitEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly kindBadgeEl: HTMLElement;
  private readonly die1El: HTMLElement;
  private readonly die2El: HTMLElement;
  private readonly mathEl: HTMLElement;
  private readonly verdictEl: HTMLElement;
  private readonly noteEl: HTMLElement;
  private readonly continueBtn: HTMLButtonElement;
  private rollTimer: number | null = null;
  private onDone: ((result: DiceRollResult) => void) | null = null;

  constructor(container: HTMLElement) {
    this.root = document.createElement('section');
    this.root.id = 'dice-roll-overlay';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'رمي الكعاب');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="dice-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <div class="dice-body">
          <div class="dice-head">
            <span id="dice-portrait"></span>
            <div>
              <h2 class="dice-title" id="dice-title"></h2>
              <span class="dice-kind-badge" id="dice-kind-badge"></span>
            </div>
          </div>

          <div class="dice-tray" aria-live="polite">
            <div class="die-slot" id="die-1"></div>
            <span class="die-plus">+</span>
            <div class="die-slot" id="die-2"></div>
          </div>

          <p class="dice-math" id="dice-math">جارٍ رمي الكعاب…</p>
          <div class="dice-verdict" id="dice-verdict" hidden></div>
          <p class="dice-note" id="dice-note"></p>

          <button type="button" class="dlg-continue-btn dice-continue-btn" id="dice-continue-btn" disabled>
            متابعة
          </button>
        </div>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);

    this.portraitEl = this.must('#dice-portrait');
    this.titleEl = this.must('#dice-title');
    this.kindBadgeEl = this.must('#dice-kind-badge');
    this.die1El = this.must('#die-1');
    this.die2El = this.must('#die-2');
    this.mathEl = this.must('#dice-math');
    this.verdictEl = this.must('#dice-verdict');
    this.noteEl = this.must('#dice-note');
    this.continueBtn = this.must('#dice-continue-btn') as HTMLButtonElement;

    this.continueBtn.addEventListener('click', () => {
      if (this.pendingResult && this.onDone) {
        const res = this.pendingResult;
        const cb = this.onDone;
        this.hide();
        cb(res);
      }
    });
  }

  private pendingResult: DiceRollResult | null = null;

  public playRoll(result: DiceRollResult, onDone: (result: DiceRollResult) => void): void {
    if (this.rollTimer !== null) window.clearInterval(this.rollTimer);
    this.pendingResult = result;
    this.onDone = onDone;

    const voice = VOICES[result.check.voiceId];
    const isRock = result.check.checkType === 'rock';

    this.portraitEl.innerHTML = getSpeakerPortraitSvg(voice.id, voice.accentColor, 48);
    this.titleEl.textContent = `${voice.name} · صعوبة ${result.difficulty}`;
    this.kindBadgeEl.textContent = isRock ? 'أثر صخر · مرة واحدة' : 'أثر رمل · قابل للإعادة';
    this.kindBadgeEl.className = isRock ? 'dice-kind-badge is-rock' : 'dice-kind-badge is-sand';

    this.verdictEl.hidden = true;
    this.verdictEl.className = 'dice-verdict';
    this.mathEl.textContent = 'ترمي الكعبين فوق الرمل…';
    this.noteEl.textContent = '';
    this.continueBtn.disabled = true;
    this.die1El.classList.add('is-rolling');
    this.die2El.classList.add('is-rolling');
    this.root.hidden = false;

    let ticks = 0;
    const maxTicks = 8;
    this.die1El.innerHTML = renderDieSvg(Math.floor(Math.random() * 6) + 1);
    this.die2El.innerHTML = renderDieSvg(Math.floor(Math.random() * 6) + 1);

    this.rollTimer = window.setInterval(() => {
      ticks += 1;
      if (ticks < maxTicks) {
        this.die1El.innerHTML = renderDieSvg(Math.floor(Math.random() * 6) + 1);
        this.die2El.innerHTML = renderDieSvg(Math.floor(Math.random() * 6) + 1);
        return;
      }

      if (this.rollTimer !== null) {
        window.clearInterval(this.rollTimer);
        this.rollTimer = null;
      }

      this.die1El.classList.remove('is-rolling');
      this.die2El.classList.remove('is-rolling');
      this.die1El.innerHTML = renderDieSvg(result.die1);
      this.die2El.innerHTML = renderDieSvg(result.die2);

      const bonusPart = result.clueBonus > 0 ? ` + بصيرة (${result.clueBonus})` : '';
      this.mathEl.textContent = `(${result.die1} + ${result.die2}) + ${voice.name} (${result.voiceLevel})${bonusPart} = ${result.total} من ${result.difficulty}`;

      this.verdictEl.hidden = false;
      this.verdictEl.textContent = result.succeeded ? 'نجاح' : 'إخفاق';
      this.verdictEl.className = result.succeeded ? 'dice-verdict is-success' : 'dice-verdict is-fail';

      const notes: string[] = [];
      if (isRock) {
        notes.push(
          result.succeeded
            ? 'أثر صخر حُسِم بالنجاح — انكشف مسار جديد في القصة.'
            : 'أثر صخر حُسِم بالإخفاق — سيُفتح طريق آخر دون توقيف اللعبة.'
        );
      } else {
        notes.push(
          result.succeeded
            ? 'أثر رمل ناجح — قرأت الملامح في وقتها.'
            : `أثر رمل: يمكنك إعادته إذا صبّيت فنجالًا لـ«${voice.name}» أو عاينت دليلًا جديدًا.`
        );
      }
      if (result.isExcessRisk) {
        notes.push(`تنبيه: ${voice.name} زاد عن حده (${voice.excessFlaw}).`);
      }
      this.noteEl.textContent = notes.join(' ');
      this.continueBtn.disabled = false;
    }, 65);
  }

  public hide(): void {
    if (this.rollTimer !== null) {
      window.clearInterval(this.rollTimer);
      this.rollTimer = null;
    }
    this.root.hidden = true;
    this.pendingResult = null;
    this.onDone = null;
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing dice overlay element: ${selector}`);
    return el;
  }
}
