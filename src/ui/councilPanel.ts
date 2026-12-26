import { VOICES } from '../data/voices';
import {
  EXCESS_THRESHOLD,
  MAX_VOICE_LEVEL,
  VOICE_ORDER,
  type VoicesAndChecksState,
} from '../systems/voicesAndChecks';
import type { VoiceId } from '../types/game';
import { getSpeakerPortraitSvg } from './portraits';

export interface CouncilPanelCallbacks {
  onPourFinjan: (voiceId: VoiceId) => void;
  onClose?: () => void;
}

/**
 * لوحة «مجلس الراس»: تعرض الأصوات الثمانية حول النار ومستوياتها،
 * وتتيح صب الفنجال لتقوية أي صوت مع التنبيه عند الزيادة عن حده.
 */
export class CouncilPanel {
  private readonly root: HTMLElement;
  private readonly listEl: HTMLElement;
  private readonly finjansEl: HTMLElement;
  private readonly bonusEl: HTMLElement;
  private readonly checksSummaryEl: HTMLElement;

  constructor(
    container: HTMLElement,
    private readonly state: VoicesAndChecksState,
    private readonly callbacks: CouncilPanelCallbacks
  ) {
    this.root = document.createElement('section');
    this.root.id = 'council-modal';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'مجلس الراس');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="council-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <header class="council-header">
          <div>
            <h2 class="council-title">مجلس الراس</h2>
            <p class="council-subtitle">ثمانية أصوات حول النار — صُبّ فنجالًا لصوتٍ ليقوى ويقاطعك أكثر</p>
          </div>
          <button type="button" class="dlg-mini-btn" id="council-close-btn">إغلاق</button>
        </header>

        <div class="council-meta-row">
          <div class="council-stat">
            <span>الفناجيل المتاحة:</span>
            <strong id="council-finjans-count">2</strong>
          </div>
          <div class="council-stat">
            <span>بصيرة الأدلة:</span>
            <strong id="council-bonus-count">+0</strong>
          </div>
        </div>

        <div class="council-grid" id="council-voices-list"></div>

        <footer class="council-checks-summary" id="council-checks-summary"></footer>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);

    this.listEl = this.must('#council-voices-list');
    this.finjansEl = this.must('#council-finjans-count');
    this.bonusEl = this.must('#council-bonus-count');
    this.checksSummaryEl = this.must('#council-checks-summary');

    this.must('#council-close-btn').addEventListener('click', () => this.hide());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });
  }

  public show(): void {
    this.render();
    this.root.hidden = false;
  }

  public hide(): void {
    this.root.hidden = true;
    this.callbacks.onClose?.();
  }

  public isVisible(): boolean {
    return !this.root.hidden;
  }

  public render(): void {
    const finjans = this.state.getFinjans();
    const bonus = this.state.getClueBonus();
    this.finjansEl.textContent = String(finjans);
    this.bonusEl.textContent = `+${bonus}`;

    this.listEl.innerHTML = '';
    for (const voiceId of VOICE_ORDER) {
      const voice = VOICES[voiceId];
      const level = this.state.getLevel(voiceId);
      const isExcessive = level >= EXCESS_THRESHOLD;
      const canPour = finjans > 0 && level < MAX_VOICE_LEVEL;

      const card = document.createElement('article');
      card.className = isExcessive ? 'voice-card is-excessive' : 'voice-card';
      card.style.setProperty('--voice-accent', voice.accentColor);

      let pipsHtml = '';
      for (let i = 1; i <= MAX_VOICE_LEVEL; i++) {
        const cls = i <= level ? (i >= EXCESS_THRESHOLD ? 'voice-pip is-filled is-hot' : 'voice-pip is-filled') : 'voice-pip';
        pipsHtml += `<span class="${cls}" aria-hidden="true"></span>`;
      }

      card.innerHTML = `
        <div class="voice-card-top">
          <span class="voice-portrait">${getSpeakerPortraitSvg(voiceId, voice.accentColor, 46)}</span>
          <div class="voice-info">
            <div class="voice-name-row">
              <strong class="voice-name">${voice.name}</strong>
              <span class="voice-level-num">${level}/${MAX_VOICE_LEVEL}</span>
            </div>
            <div class="voice-pips" aria-label="المستوى ${level} من ${MAX_VOICE_LEVEL}">${pipsHtml}</div>
          </div>
        </div>
        <p class="voice-helps"><span>يفيدك:</span> ${voice.helpsWith}</p>
        <p class="voice-flaw">
          <span>${isExcessive ? 'تحذير زيادة:' : 'إذا زاد عن حده:'}</span> ${voice.excessFlaw}
        </p>
        <button type="button" class="voice-pour-btn" data-voice="${voiceId}" ${canPour ? '' : 'disabled'}>
          ${level >= MAX_VOICE_LEVEL ? 'بلغ الحد الأقصى' : finjans > 0 ? 'صب فنجال (+1)' : 'لا يوجد فنجال'}
        </button>
      `;

      const pourBtn = card.querySelector<HTMLButtonElement>('.voice-pour-btn');
      pourBtn?.addEventListener('click', () => {
        this.callbacks.onPourFinjan(voiceId);
      });

      this.listEl.appendChild(card);
    }

    const records = this.state.getAllRecords();
    if (records.length === 0) {
      this.checksSummaryEl.innerHTML = '<span>سجل الفحوص: لم تُرمَ الكعاب بعد.</span>';
    } else {
      const items = records
        .map((r) => {
          const kind = r.checkType === 'rock' ? 'أثر صخر' : 'أثر رمل';
          const outcome = r.succeeded ? 'نجاح' : 'إخفاق';
          const cls = r.succeeded ? 'chk-pill is-ok' : 'chk-pill is-fail';
          const label = r.checkId === 'gaze_sheikh' ? 'مطالعة الشيخ' : 'فحص الشداد';
          return `<span class="${cls}">${label} · ${kind}: ${outcome}</span>`;
        })
        .join('');
      this.checksSummaryEl.innerHTML = `<span>سجل الفحوص:</span> ${items}`;
    }
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing council element: ${selector}`);
    return el;
  }
}
