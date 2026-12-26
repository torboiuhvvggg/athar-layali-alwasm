import type { PlayerStatus } from '../scene/playerController';

export interface HudOptions {
  sceneName: string;
  sceneSubtitle: string;
  onOpenDialogue: () => void;
  onOpenCouncil: () => void;
  onToggleColliders: () => boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * واجهة HTML عربية فوق مشهد الثلاثي الأبعاد:
 * بطاقة العنوان، أدوات التجوّل السريعة، زر الحديث مع الشيخ، وزر مجلس الراس (بعدّاد الفناجيل).
 */
export class Phase1Hud {
  private readonly hoverBadge: HTMLElement;
  private readonly hintBanner: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly footerEl: HTMLElement;
  private readonly colliderBtn: HTMLButtonElement;
  private readonly councilBtn: HTMLButtonElement;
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

      <nav class="hud-controls" aria-label="أدوات المشهد">
        <button type="button" class="hud-btn hud-btn-accent" id="btn-open-dialogue">
          الحديث مع الشيخ
        </button>
        <button type="button" class="hud-btn hud-btn-council" id="btn-open-council">
          مجلس الراس <span class="finjan-badge" id="hud-finjan-badge">2</span>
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
        <div class="hud-hint" id="hud-hint">اضغط على الرمل للمشي، أو اضغط على الشيخ عوّاد والشداد المقلوب</div>
        <div class="hud-status" id="hud-status">مِطلق · واقف</div>
      </footer>
    `;

    this.hoverBadge = this.mustQuery('#hud-hover-label', container);
    this.hintBanner = this.mustQuery('#hud-hint', container);
    this.statusText = this.mustQuery('#hud-status', container);
    this.footerEl = this.mustQuery('#hud-footer', container);
    this.toastEl = this.mustQuery('#hud-toast', container);
    this.colliderBtn = this.mustQuery('#btn-toggle-colliders', container) as HTMLButtonElement;
    this.councilBtn = this.mustQuery('#btn-open-council', container) as HTMLButtonElement;

    this.mustQuery('#btn-open-dialogue', container).addEventListener('click', () => {
      options.onOpenDialogue();
    });
    this.councilBtn.addEventListener('click', () => {
      options.onOpenCouncil();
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
    }, 2300);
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
