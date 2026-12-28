import type { PlayerStatus } from '../scene/playerController';
import type { ChapterId } from '../types/game';

export interface HudStateView {
  chapter: ChapterId;
  chapterTitle: string;
  periodLabel: string;
  visibility: number;
  tracksCount: number;
  notesCount: number;
  lanternOn: boolean;
  wellUnlocked: boolean;
}

export interface HudOptions {
  onSelectChapter: (chapter: ChapterId) => void;
  onOpenNotebook: () => void;
  onToggleLantern: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * واجهة HTML عربية بسيطة لـ«وسم الرمل»:
 * بطاقة العنوان + الوقت + وضوح الأثر + التنقل بين الفصول الثلاثة + دفتر القصاص والفانوس.
 */
export class WasmHud {
  private readonly subtitleEl: HTMLElement;
  private readonly vitalsEl: HTMLElement;
  private readonly hoverBadge: HTMLElement;
  private readonly hintBanner: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly footerEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly lanternBtn: HTMLButtonElement;
  private readonly chHijraBtn: HTMLButtonElement;
  private readonly chTrailBtn: HTMLButtonElement;
  private readonly chWellBtn: HTMLButtonElement;
  private readonly tracksBadge: HTMLElement;
  private toastTimer: number | null = null;

  constructor(container: HTMLElement, options: HudOptions) {
    container.innerHTML = `
      <header class="hud-header" id="hud-title-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <div class="hud-header-body">
          <h1 class="game-title">وسم الرمل</h1>
          <p class="scene-subtitle" id="hud-subtitle"></p>
          <div class="hud-vitals" id="hud-vitals"></div>
        </div>
      </header>

      <nav class="hud-controls" aria-label="التنقل والأدوات">
        <div class="chapter-pills" role="group" aria-label="الفصول">
          <button type="button" class="hud-btn hud-ch-btn" id="ch-hijra">الهجرة</button>
          <button type="button" class="hud-btn hud-ch-btn" id="ch-trail">المسار</button>
          <button type="button" class="hud-btn hud-ch-btn" id="ch-well">القليب</button>
        </div>
        <button type="button" class="hud-btn hud-btn-accent" id="btn-open-notebook">
          دفتر القصاص <span class="finjan-badge" id="hud-tracks-badge">0/6</span>
        </button>
        <button type="button" class="hud-btn" id="btn-toggle-lantern" aria-pressed="false">
          الفانوس
        </button>
        <div class="zoom-group" role="group" aria-label="تقريب الكاميرا">
          <button type="button" class="hud-btn hud-btn-icon" id="btn-zoom-in" title="تقريب">+</button>
          <button type="button" class="hud-btn hud-btn-icon" id="btn-zoom-out" title="إبعاد">−</button>
        </div>
      </nav>

      <div class="hud-hover-pill" id="hud-hover-label" role="status" aria-live="polite" hidden></div>
      <div class="hud-toast" id="hud-toast" role="status" aria-live="polite" hidden></div>

      <footer class="hud-footer" id="hud-footer">
        <div class="hud-hint" id="hud-hint">اضغط على الرمل للمشي، أو المس الشخصيات وآثار الرمل للفحص</div>
        <div class="hud-status" id="hud-status">مطر · واقف</div>
      </footer>
    `;

    this.subtitleEl = this.must('#hud-subtitle', container);
    this.vitalsEl = this.must('#hud-vitals', container);
    this.hoverBadge = this.must('#hud-hover-label', container);
    this.hintBanner = this.must('#hud-hint', container);
    this.statusText = this.must('#hud-status', container);
    this.footerEl = this.must('#hud-footer', container);
    this.toastEl = this.must('#hud-toast', container);
    this.lanternBtn = this.must('#btn-toggle-lantern', container) as HTMLButtonElement;
    this.chHijraBtn = this.must('#ch-hijra', container) as HTMLButtonElement;
    this.chTrailBtn = this.must('#ch-trail', container) as HTMLButtonElement;
    this.chWellBtn = this.must('#ch-well', container) as HTMLButtonElement;
    this.tracksBadge = this.must('#hud-tracks-badge', container);

    this.chHijraBtn.addEventListener('click', () => options.onSelectChapter('hijra'));
    this.chTrailBtn.addEventListener('click', () => options.onSelectChapter('trail'));
    this.chWellBtn.addEventListener('click', () => options.onSelectChapter('well'));
    this.must('#btn-open-notebook', container).addEventListener('click', () => options.onOpenNotebook());
    this.lanternBtn.addEventListener('click', () => options.onToggleLantern());
    this.must('#btn-zoom-in', container).addEventListener('click', () => options.onZoomIn());
    this.must('#btn-zoom-out', container).addEventListener('click', () => options.onZoomOut());
  }

  public update(view: HudStateView): void {
    this.subtitleEl.textContent = `${view.chapterTitle} · ${view.periodLabel}`;
    const visCls =
      view.visibility <= 30 ? 'vital-pill is-neg' : view.visibility >= 70 ? 'vital-pill is-pos' : 'vital-pill';
    this.vitalsEl.innerHTML = `
      <span class="vital-pill is-time">الوقت: ${view.periodLabel}</span>
      <span class="${visCls}">وضوح الأثر: ${view.visibility}%</span>
      <span class="vital-pill">الآثار: ${view.tracksCount}/6</span>
    `;

    this.tracksBadge.textContent = `${view.tracksCount}/6`;
    this.lanternBtn.classList.toggle('is-lantern-on', view.lanternOn);
    this.lanternBtn.setAttribute('aria-pressed', String(view.lanternOn));
    this.lanternBtn.textContent = view.lanternOn ? 'الفانوس: شغال' : 'الفانوس';

    this.chHijraBtn.classList.toggle('is-active', view.chapter === 'hijra');
    this.chTrailBtn.classList.toggle('is-active', view.chapter === 'trail');
    this.chWellBtn.classList.toggle('is-active', view.chapter === 'well');
    this.chWellBtn.disabled = !view.wellUnlocked;
    this.chWellBtn.title = view.wellUnlocked ? 'القليب المهجور' : 'يتفتح بعد فحص دليلين على الأقل بالمسار';
  }

  public setModalOpen(open: boolean): void {
    this.footerEl.hidden = open;
    if (open) this.hoverBadge.hidden = true;
  }

  public setHoverLabel(label: string | null): void {
    if (!label) {
      this.hoverBadge.hidden = true;
      return;
    }
    this.hoverBadge.textContent = label;
    this.hoverBadge.hidden = false;
  }

  public hideHint(): void {
    this.hintBanner.classList.add('is-hidden');
  }

  public showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.hidden = false;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastEl.hidden = true;
    }, 2400);
  }

  public showAdjustedNotice(label: string): void {
    this.showToast(`توقفت عند حافة ${label}`);
  }

  public updateStatus(status: PlayerStatus): void {
    const state = status.isMoving ? 'يمشي' : 'واقف';
    this.statusText.textContent = `مطر · ${state} (${status.x.toFixed(1)}، ${status.z.toFixed(1)})`;
  }

  private must(selector: string, root: HTMLElement): HTMLElement {
    const el = root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing HUD element: ${selector}`);
    return el;
  }
}
