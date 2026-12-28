import { NOTE_TEMPLATES } from '../data/notes';
import { ALL_TRACK_IDS, TRACK_EVIDENCE } from '../data/tracks';
import type { WasmGameState } from '../systems/gameState';
import { getSpeakerPortraitSvg } from './portraits';

export interface NotebookCallbacks {
  onSaveNow: () => void;
  onNewGame: () => void;
  onToggleColliders: () => boolean;
  onClose?: () => void;
}

/**
 * دفتر/ذاكرة القصاص (مطر):
 * قائمة بسيطة للملاحظات والأقوال مقارنةً بآثار الرمل.
 */
export class TrackerNotebookPanel {
  private readonly root: HTMLElement;
  private readonly tabNotesBtn: HTMLButtonElement;
  private readonly tabTracksBtn: HTMLButtonElement;
  private readonly contentEl: HTMLElement;
  private readonly statsEl: HTMLElement;
  private readonly countEl: HTMLElement;
  private activeTab: 'notes' | 'tracks' = 'notes';

  constructor(
    container: HTMLElement,
    private readonly gameState: WasmGameState,
    private readonly callbacks: NotebookCallbacks
  ) {
    this.root = document.createElement('section');
    this.root.id = 'notebook-modal';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="notebook-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <header class="notebook-header">
          <div class="notebook-head-left">
            <span class="notebook-portrait">${getSpeakerPortraitSvg('matar', '#D9B77C', 44)}</span>
            <div>
              <h2 class="notebook-title">دفتر القصاص</h2>
              <p class="notebook-subtitle">مقارنة كلام الناس بما يقوله الرمل</p>
            </div>
          </div>
          <button type="button" class="dlg-mini-btn" id="notebook-close-btn">إغلاق</button>
        </header>

        <div class="notebook-stats-bar" id="notebook-stats-bar"></div>

        <div class="notebook-tabs" role="tablist">
          <button type="button" class="nb-tab is-active" id="nb-tab-notes" role="tab">
            الملاحظات والأقوال
          </button>
          <button type="button" class="nb-tab" id="nb-tab-tracks" role="tab">
            الآثار والأدلة <span class="nb-tab-count" id="nb-tracks-count">0/6</span>
          </button>
        </div>

        <div class="notebook-body" id="notebook-body"></div>

        <footer class="notebook-footer">
          <div class="nb-save-actions">
            <button type="button" class="dlg-mini-btn nb-save-btn" id="nb-save-btn">حفظ</button>
            <button type="button" class="dlg-mini-btn" id="nb-colliders-btn">حدود المشهد</button>
            <button type="button" class="dlg-mini-btn nb-reset-btn" id="nb-new-game-btn">بداية جديدة</button>
          </div>
          <span class="nb-autosave-note">حفظ تلقائي</span>
        </footer>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);
    this.tabNotesBtn = this.must('#nb-tab-notes') as HTMLButtonElement;
    this.tabTracksBtn = this.must('#nb-tab-tracks') as HTMLButtonElement;
    this.contentEl = this.must('#notebook-body');
    this.statsEl = this.must('#notebook-stats-bar');
    this.countEl = this.must('#nb-tracks-count');

    this.must('#notebook-close-btn').addEventListener('click', () => this.hide());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });
    this.tabNotesBtn.addEventListener('click', () => {
      this.activeTab = 'notes';
      this.render();
    });
    this.tabTracksBtn.addEventListener('click', () => {
      this.activeTab = 'tracks';
      this.render();
    });
    this.must('#nb-save-btn').addEventListener('click', () => this.callbacks.onSaveNow());
    this.must('#nb-colliders-btn').addEventListener('click', () => this.callbacks.onToggleColliders());
    this.must('#nb-new-game-btn').addEventListener('click', () => {
      if (window.confirm('تبدأ قصة جديدة من الصبح؟')) this.callbacks.onNewGame();
    });
  }

  public show(tab?: 'notes' | 'tracks'): void {
    if (tab) this.activeTab = tab;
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
    const foundCount = this.gameState.getTracks().length;
    this.countEl.textContent = `${foundCount}/${ALL_TRACK_IDS.length}`;

    const isNotes = this.activeTab === 'notes';
    this.tabNotesBtn.classList.toggle('is-active', isNotes);
    this.tabTracksBtn.classList.toggle('is-active', !isNotes);

    const p = this.gameState.getPeriodInfo();
    this.statsEl.innerHTML = `
      <span class="nb-stat"><strong>الوقت:</strong> ${p.label}</span>
      <span class="nb-stat"><strong>وضوح الأثر:</strong> ${this.gameState.getEffectiveVisibility()}%</span>
      <span class="nb-stat"><strong>أدلة رئيسية:</strong> ${this.gameState.getKeyCluesCount()}/5</span>
    `;

    this.contentEl.innerHTML = '';
    if (isNotes) {
      const notes = [...this.gameState.getNotes()].reverse();
      if (notes.length === 0) {
        this.contentEl.innerHTML = '<p class="nb-empty">لا توجد ملاحظات بعد.</p>';
        return;
      }
      for (const rec of notes) {
        const tpl = NOTE_TEMPLATES[rec.id];
        if (!tpl) continue;
        const badge =
          tpl.category === 'contradiction'
            ? 'تناقض'
            : tpl.category === 'track'
              ? 'أثر'
              : 'كلام';
        const card = document.createElement('article');
        card.className = `nb-entry is-${tpl.category}`;
        card.innerHTML = `
          <div class="nb-entry-head">
            <strong class="nb-entry-title">${tpl.title}</strong>
            <span class="nb-entry-meta">${badge} · ${rec.periodLabel}</span>
          </div>
          <p class="nb-entry-text">${tpl.text}</p>
        `;
        this.contentEl.appendChild(card);
      }
    } else {
      for (const id of ALL_TRACK_IDS) {
        const tr = TRACK_EVIDENCE[id];
        const found = this.gameState.hasTrack(id);
        const card = document.createElement('article');
        card.className = found ? 'nb-clue-card is-found' : 'nb-clue-card is-missing';
        if (found) {
          card.innerHTML = `
            <div class="nb-entry-head">
              <strong class="nb-entry-title">${tr.title}</strong>
              <span class="nb-clue-badge is-found">مرصود</span>
            </div>
            <p class="nb-clue-line"><strong>العمق:</strong> ${tr.depth} · <strong>الاتجاه:</strong> ${tr.direction}</p>
            <p class="nb-clue-line"><strong>الخلاصة:</strong> ${tr.summary}</p>
          `;
        } else {
          card.innerHTML = `
            <div class="nb-entry-head">
              <strong class="nb-entry-title">أثر لم يُفحص بعد</strong>
              <span class="nb-clue-badge">غير مرصود</span>
            </div>
            <p class="nb-clue-line nb-clue-hint">المكان: ${tr.locationLabel}</p>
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
