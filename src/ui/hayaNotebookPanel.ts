import { CLUES } from '../data/clues';
import { NOTEBOOK_TEMPLATES } from '../data/notebookEntries';
import {
  KHATIR_MAX,
  QIRBA_MAX,
  type InvestigationGameState,
} from '../systems/gameState';
import type { ClueId } from '../types/game';
import { getSpeakerPortraitSvg } from './portraits';

export interface HayaNotebookCallbacks {
  onSaveNow: () => void;
  onNewGame: () => void;
  onClose?: () => void;
}

const ALL_CLUE_IDS: ClueId[] = [
  'bloody_saddle',
  'cold_dallah_ash',
  'red_sadu_thread',
  'limping_camel_track',
  'brass_compass',
  'rashed_map',
];

/**
 * دفتر هيا الراوية + سجل الأدلة + أدوات الحفظ وبداية جديدة.
 * بدل قائمة مهام جامدة، تقرأ الأحداث والأدلة بصوت هيا وتعليقها على أفعالك.
 */
export class HayaNotebookPanel {
  private readonly root: HTMLElement;
  private readonly tabNotesBtn: HTMLButtonElement;
  private readonly tabCluesBtn: HTMLButtonElement;
  private readonly contentEl: HTMLElement;
  private readonly statsEl: HTMLElement;
  private readonly cluesCountEl: HTMLElement;
  private activeTab: 'notes' | 'clues' = 'notes';

  constructor(
    container: HTMLElement,
    private readonly gameState: InvestigationGameState,
    private readonly callbacks: HayaNotebookCallbacks
  ) {
    this.root = document.createElement('section');
    this.root.id = 'notebook-modal';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'دفتر هيا');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="notebook-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <header class="notebook-header">
          <div class="notebook-head-left">
            <span class="notebook-portrait">${getSpeakerPortraitSvg('haya', '#9C3B2E', 46)}</span>
            <div>
              <h2 class="notebook-title">دفتر هيا</h2>
              <p class="notebook-subtitle">الأحداث والأدلة بعين هيا الراوية وتعليقها على خطاك</p>
            </div>
          </div>
          <button type="button" class="dlg-mini-btn" id="notebook-close-btn">إغلاق</button>
        </header>

        <div class="notebook-stats-bar" id="notebook-stats-bar"></div>

        <div class="notebook-tabs" role="tablist">
          <button type="button" class="nb-tab is-active" id="nb-tab-notes" role="tab" aria-selected="true">
            الدفتر (كلام هيا)
          </button>
          <button type="button" class="nb-tab" id="nb-tab-clues" role="tab" aria-selected="false">
            الأدلة <span class="nb-tab-count" id="nb-clues-count">0/6</span>
          </button>
        </div>

        <div class="notebook-body" id="notebook-body"></div>

        <footer class="notebook-footer">
          <div class="nb-save-actions">
            <button type="button" class="dlg-mini-btn nb-save-btn" id="nb-save-btn">حفظ الآن</button>
            <button type="button" class="dlg-mini-btn nb-reset-btn" id="nb-new-game-btn">بداية جديدة</button>
          </div>
          <span class="nb-autosave-note">الحفظ تلقائي في المتصفح</span>
        </footer>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);

    this.tabNotesBtn = this.must('#nb-tab-notes') as HTMLButtonElement;
    this.tabCluesBtn = this.must('#nb-tab-clues') as HTMLButtonElement;
    this.contentEl = this.must('#notebook-body');
    this.statsEl = this.must('#notebook-stats-bar');
    this.cluesCountEl = this.must('#nb-clues-count');

    this.must('#notebook-close-btn').addEventListener('click', () => this.hide());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    this.tabNotesBtn.addEventListener('click', () => {
      this.activeTab = 'notes';
      this.render();
    });
    this.tabCluesBtn.addEventListener('click', () => {
      this.activeTab = 'clues';
      this.render();
    });
    this.must('#nb-save-btn').addEventListener('click', () => this.callbacks.onSaveNow());
    this.must('#nb-new-game-btn').addEventListener('click', () => {
      const ok = window.confirm('هل تريد حذف الحفظ الحالي والبدء من جديد؟');
      if (ok) this.callbacks.onNewGame();
    });
  }

  public show(initialTab?: 'notes' | 'clues'): void {
    if (initialTab) this.activeTab = initialTab;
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
    const discovered = this.gameState.getClues();
    this.cluesCountEl.textContent = `${discovered.length}/${ALL_CLUE_IDS.length}`;

    const isNotes = this.activeTab === 'notes';
    this.tabNotesBtn.classList.toggle('is-active', isNotes);
    this.tabNotesBtn.setAttribute('aria-selected', String(isNotes));
    this.tabCluesBtn.classList.toggle('is-active', !isNotes);
    this.tabCluesBtn.setAttribute('aria-selected', String(!isNotes));

    const wajh = this.gameState.getWajh();
    const wajhText = wajh > 0 ? `+${wajh}` : String(wajh);
    const period = this.gameState.getPeriodInfo();
    this.statsEl.innerHTML = `
      <span class="nb-stat"><strong>الوقت:</strong> ${this.gameState.getTimeLabel()} <em>(${period.shortDesc})</em></span>
      <span class="nb-stat"><strong>الوجه:</strong> ${wajhText}</span>
      <span class="nb-stat"><strong>القِربة:</strong> ${this.gameState.getQirba()}/${QIRBA_MAX}</span>
      <span class="nb-stat"><strong>الخاطر:</strong> ${this.gameState.getKhatir()}/${KHATIR_MAX}</span>
    `;

    this.contentEl.innerHTML = '';
    if (isNotes) {
      const notes = [...this.gameState.getNotes()].reverse();
      if (notes.length === 0) {
        this.contentEl.innerHTML = `<p class="nb-empty">لا توجد تدوينات بعد — ابدأ الحديث مع الشيخ أو تفحّص الساحة.</p>`;
        return;
      }

      for (const rec of notes) {
        const tpl = NOTEBOOK_TEMPLATES[rec.id];
        if (!tpl) continue;
        const card = document.createElement('article');
        card.className = `nb-entry is-${tpl.category}`;
        const tagText =
          tpl.category === 'clue' ? 'دليل' : tpl.category === 'reflection' ? 'خاطرة هيا' : 'حدث';
        card.innerHTML = `
          <div class="nb-entry-head">
            <strong class="nb-entry-title">${tpl.title}</strong>
            <span class="nb-entry-meta">${tagText} · اليوم ${rec.day} (${rec.periodLabel})</span>
          </div>
          <p class="nb-entry-text">«${tpl.hayaText}»</p>
        `;
        this.contentEl.appendChild(card);
      }
    } else {
      for (const clueId of ALL_CLUE_IDS) {
        const clue = CLUES[clueId];
        const found = this.gameState.hasClue(clueId);
        const card = document.createElement('article');
        card.className = found ? 'nb-clue-card is-found' : 'nb-clue-card is-missing';
        if (found) {
          card.innerHTML = `
            <div class="nb-entry-head">
              <strong class="nb-entry-title">${clue.title}</strong>
              <span class="nb-clue-badge is-found">مكتشَف</span>
            </div>
            <p class="nb-clue-line"><strong>مكانه:</strong> ${clue.location}</p>
            <p class="nb-clue-line"><strong>يدل على:</strong> ${clue.indicates}</p>
          `;
        } else {
          card.innerHTML = `
            <div class="nb-entry-head">
              <strong class="nb-entry-title">دليل لم يُكتشف بعد</strong>
              <span class="nb-clue-badge">مخفي</span>
            </div>
            <p class="nb-clue-line nb-clue-hint">تلميح المكان: ${clue.location}</p>
          `;
        }
        this.contentEl.appendChild(card);
      }
    }
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing notebook element: ${selector}`);
    return el;
  }
}
