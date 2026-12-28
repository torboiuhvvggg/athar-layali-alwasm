import type { TrackEvidenceDef } from '../types/game';

/**
 * بطاقة «فحص الأثر» الواقعية لمطر:
 * تعرض العمق، الاتجاه، القدم، المسافة، وقت الأثر، وتأثير الريح والفانوس على الوضوح.
 */
export class TrackInspectModal {
  private readonly root: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly subEl: HTMLElement;
  private onCloseCb?: () => void;

  constructor(container: HTMLElement, onClose?: () => void) {
    this.onCloseCb = onClose;
    this.root = document.createElement('section');
    this.root.id = 'track-inspect-modal';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.hidden = true;

    this.root.innerHTML = `
      <div class="notebook-card track-card">
        <div class="sadu-strip" aria-hidden="true"></div>
        <header class="notebook-header">
          <div>
            <h2 class="notebook-title" id="track-title"></h2>
            <p class="notebook-subtitle" id="track-subtitle"></p>
          </div>
          <button type="button" class="dlg-mini-btn" id="track-close-btn">إغلاق</button>
        </header>
        <div class="track-body" id="track-body"></div>
        <footer class="notebook-footer">
          <button type="button" class="dlg-continue-btn" id="track-done-btn" style="width:100%;">تم التدوين في دفتر القصاص</button>
        </footer>
        <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
      </div>
    `;

    container.appendChild(this.root);
    this.titleEl = this.must('#track-title');
    this.subEl = this.must('#track-subtitle');
    this.bodyEl = this.must('#track-body');

    this.must('#track-close-btn').addEventListener('click', () => this.hide());
    this.must('#track-done-btn').addEventListener('click', () => this.hide());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });
  }

  public show(
    track: TrackEvidenceDef,
    effectiveVisibility: number,
    isDarkPeriod: boolean,
    lanternOn: boolean
  ): void {
    this.titleEl.textContent = track.title;
    this.subEl.textContent = `${track.locationLabel} · وضوح الأثر: ${effectiveVisibility}%`;

    const blurWarning =
      effectiveVisibility < track.minVisibilityToConfirm
        ? `<div class="track-warning">الهوى والغبار طمسا جزءًا من الأثر! ${
            isDarkPeriod && !lanternOn ? 'ولّع الفانوس لتوضيح حفر الرمل.' : ''
          }</div>`
        : isDarkPeriod && lanternOn
          ? `<div class="track-lantern-note">ضوء الفانوس المايل يبيّن حفر الرمل بوضوح.</div>`
          : '';

    this.bodyEl.innerHTML = `
      ${blurWarning}
      <dl class="track-grid">
        <div><dt>العمق</dt><dd>${track.depth}</dd></div>
        <div><dt>الاتجاه</dt><dd>${track.direction}</dd></div>
        <div><dt>القدم / العلامة</dt><dd>${track.footInfo}</dd></div>
        <div><dt>المسافة</dt><dd>${track.distance}</dd></div>
        <div><dt>وقت الأثر</dt><dd>${track.age}</dd></div>
      </dl>
      <p class="track-summary">«${track.summary}»</p>
      ${track.contradiction ? `<p class="track-contradiction"><strong>ملاحظة مطر:</strong> ${track.contradiction}</p>` : ''}
    `;

    this.root.hidden = false;
  }

  public hide(): void {
    this.root.hidden = true;
    this.onCloseCb?.();
  }

  public isVisible(): boolean {
    return !this.root.hidden;
  }

  private must(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing track modal element: ${selector}`);
    return el;
  }
}
