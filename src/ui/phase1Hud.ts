import type { PlayerStatus } from '../scene/playerController';

export interface HudOptions {
  sceneName: string;
  sceneSubtitle: string;
  onToggleColliders: () => boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * واجهة HTML عربية مبسطة للمرحلة 1 (بدون شريط الحوار الخاص بالمرحلة 2).
 * تلتزم بخط Amiri للعنوان وTajawal للأزرار وباتجاه RTL ونقش السدو الخفيف.
 */
export class Phase1Hud {
  private readonly hoverBadge: HTMLElement;
  private readonly hintBanner: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly colliderBtn: HTMLButtonElement;
  private readonly toastEl: HTMLElement;
  private toastTimer: number | null = null;

  constructor(container: HTMLElement, options: HudOptions) {
    container.innerHTML = `
      <header class="hud-header" id="hud-title-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <div class="hud-header-body">
          <h1 class="game-title">أثر: ليالي الوسم</h1>
          <p class="scene-subtitle">${options.sceneName} · ${options.sceneSubtitle}</p>
        </div>
      </header>

      <nav class="hud-controls" aria-label="أدوات معاينة المرحلة 1">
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

      <footer class="hud-footer">
        <div class="hud-hint" id="hud-hint">اضغط على الرمل لتحريك مِطلق</div>
        <div class="hud-status" id="hud-status">مِطلق · واقف</div>
      </footer>
    `;

    this.hoverBadge = this.mustQuery('#hud-hover-label', container);
    this.hintBanner = this.mustQuery('#hud-hint', container);
    this.statusText = this.mustQuery('#hud-status', container);
    this.toastEl = this.mustQuery('#hud-toast', container);
    this.colliderBtn = this.mustQuery('#btn-toggle-colliders', container) as HTMLButtonElement;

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

  public showAdjustedNotice(label: string): void {
    this.toastEl.textContent = `التوقف عند حافة ${label}`;
    this.toastEl.hidden = false;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastEl.hidden = true;
    }, 1800);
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
