import type { PlayerStatus } from '../scene/playerController';
import { KHATIR_MAX, QIRBA_MAX } from '../systems/gameState';

export interface HudVitals {
  timeLabel: string;
  wajh: number;
  qirba: number;
  khatir: number;
  cluesCount: number;
  notesCount: number;
}

export interface HudOptions {
  sceneName: string;
  sceneSubtitle: string;
  onOpenDialogue: () => void;
  onOpenCouncil: () => void;
  onOpenNotebook: () => void;
  onToggleColliders: () => boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * واجهة HTML عربية فوق مشهد الثلاثي الأبعاد:
 * بطاقة العنوان، شريط الحال (الوقت، الوجه، القِربة، الخاطر)،
 * أزرار الحديث ومجلس الراس ودفتر هيا وأدوات المعاينة.
 */
export class Phase1Hud {
  private readonly hoverBadge: HTMLElement;
  private readonly hintBanner: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly footerEl: HTMLElement;
  private readonly colliderBtn: HTMLButtonElement;
  private readonly councilBtn: HTMLButtonElement;
  private readonly notebookBtn: HTMLButtonElement;
  private readonly vitalsEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private toastTimer: number | null = null;

  constructor(container: HTMLElement, options: HudOptions) {
    container.innerHTML = `
      <header class="hud-header" id="hud-title-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <div class="hud-header-body">
          <h1 class="game-title">أثر: ليالي الوسم</h1>
          <p class="scene-subtitle">${options.sceneName} · ${options.sceneSubtitle}</p>
          <div class="hud-vitals" id="hud-vitals" aria-label="حالة مِطلق والوقت"></div>
        </div>
      </header>

      <nav class="hud-controls" aria-label="أدوات المشهد">
        <button type="button" class="hud-btn hud-btn-accent" id="btn-open-dialogue">
          الحديث مع الشيخ
        </button>
        <button type="button" class="hud-btn hud-btn-council" id="btn-open-council">
          مجلس الراس <span class="finjan-badge" id="hud-finjan-badge">2</span>
        </button>
        <button type="button" class="hud-btn hud-btn-notebook" id="btn-open-notebook">
          دفتر هيا <span class="finjan-badge is-clues" id="hud-clues-badge">0</span>
        </button>
        <button type="button" class="hud-btn" id="btn-toggle-colliders" aria-pressed="false">
          حدود التصادم
        </button>
        <button type="button" class="hud-btn" id="btn-reset-pos">
          إعادة تموضع
        </button>
        <div class="zoom-group" role="group" aria-label="تقريب الكاميرا">
          <button type="button" class="hud-btn hud-btn-icon" id="btn-zoom-in" title="تقريب">+</button>
          <button type="button" class="hud-btn hud-btn-icon" id="btn-zoom-out" title="إبعاد">−</button>
        </div>
      </nav>

      <div class="hud-hover-pill" id="hud-hover-label" role="status" aria-live="polite" hidden></div>
      <div class="hud-toast" id="hud-toast" role="status" aria-live="polite" hidden></div>

      <footer class="hud-footer" id="hud-footer">
        <div class="hud-hint" id="hud-hint">تفحّص الشداد المقلوب، رماد الدلة البارد، خيط العوسج، وبيت الضيف</div>
        <div class="hud-status" id="hud-status">مِطلق · واقف</div>
      </footer>
    `;

    this.hoverBadge = this.mustQuery('#hud-hover-label', container);
    this.hintBanner = this.mustQuery('#hud-hint', container);
    this.statusText = this.mustQuery('#hud-status', container);
    this.footerEl = this.mustQuery('#hud-footer', container);
    this.vitalsEl = this.mustQuery('#hud-vitals', container);
    this.toastEl = this.mustQuery('#hud-toast', container);
    this.colliderBtn = this.mustQuery('#btn-toggle-colliders', container) as HTMLButtonElement;
    this.councilBtn = this.mustQuery('#btn-open-council', container) as HTMLButtonElement;
    this.notebookBtn = this.mustQuery('#btn-open-notebook', container) as HTMLButtonElement;

    this.mustQuery('#btn-open-dialogue', container).addEventListener('click', () => {
      options.onOpenDialogue();
    });
    this.councilBtn.addEventListener('click', () => {
      options.onOpenCouncil();
    });
    this.notebookBtn.addEventListener('click', () => {
      options.onOpenNotebook();
    });
    this.colliderBtn.addEventListener('click', () => {
      const visible = options.onToggleColliders();
      this.setColliderToggleState(visible);
    });
    this.mustQuery('#btn-reset-pos', container).addEventListener('click', () => {
      options.onReset();
    });
    this.mustQuery('#btn-zoom-in', container).addEventListener('click', () => {
      options.onZoomIn();
    });
    this.mustQuery('#btn-zoom-out', container).addEventListener('click', () => {
      options.onZoomOut();
    });
  }

  public setVitals(v: HudVitals): void {
    const wajhText = v.wajh > 0 ? `+${v.wajh}` : String(v.wajh);
    const wajhCls = v.wajh > 0 ? 'vital-pill is-pos' : v.wajh < 0 ? 'vital-pill is-neg' : 'vital-pill';
    this.vitalsEl.innerHTML = `
      <span class="vital-pill is-time">${v.timeLabel}</span>
      <span class="${wajhCls}">الوجه ${wajhText}</span>
      <span class="vital-pill ${v.qirba <= 1 ? 'is-neg' : ''}">القِربة ${v.qirba}/${QIRBA_MAX}</span>
      <span class="vital-pill ${v.khatir <= 1 ? 'is-neg' : ''}">الخاطر ${v.khatir}/${KHATIR_MAX}</span>
    `;

    const badge = this.notebookBtn.querySelector<HTMLElement>('#hud-clues-badge');
    if (badge) {
      badge.textContent = `${v.cluesCount}/6`;
      badge.hidden = false;
    }
    this.notebookBtn.classList.toggle('has-finjan', v.notesCount > 0);
  }

  public setFinjanCount(count: number): void {
    const badge = this.councilBtn.querySelector<HTMLElement>('#hud-finjan-badge');
    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count <= 0;
    }
    this.councilBtn.classList.toggle('has-finjan', count > 0);
  }

  public setDialogueOpen(open: boolean): void {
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

  public setColliderToggleState(active: boolean): void {
    this.colliderBtn.setAttribute('aria-pressed', String(active));
    this.colliderBtn.classList.toggle('is-active', active);
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.hidden = false;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastEl.hidden = true;
    }, 2400);
  }

  public showAdjustedNotice(label: string): void {
    this.showToast(`التوقف عند حافة ${label}`);
  }

  public updateStatus(status: PlayerStatus): void {
    const state = status.isMoving ? 'يمشي' : 'واقف';
    const x = status.x.toFixed(1);
    const z = status.z.toFixed(1);
    this.statusText.textContent = `مِطلق · ${state} (${x}، ${z})`;
  }

  private mustQuery(selector: string, root: HTMLElement): HTMLElement {
    const el = root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing HUD element: ${selector}`);
    return el;
  }
}
