import type { EndingId } from '../types/game';

interface EndingMeta {
  title: string;
  tag: string;
  body: string;
}

const ENDINGS: Record<EndingId, EndingMeta> = {
  haq: {
    title: 'نهاية الحق',
    tag: 'انكشفت الحقيقة',
    body: 'بلّغت الشيخ عواد بكل شي شفته بالرمل. فهد أخذ حقه، وسالم وقف يتحاسب قدام الجماعة. الرمل ما ظلم أحد… بس البيت انكسر بالصدق.',
  },
  sitr: {
    title: 'نهاية الستر',
    tag: 'السر بينكما',
    body: 'كتمت السر بطلب من سالم عشان ما تنكسر العائلة مرتين. الناس تحسب إن فهد ضاع بالعجاج… وتبقى الحقيقة ثقيلة بينك وبينه طول العمر.',
  },
  lost: {
    title: 'نهاية ضياع الأثر',
    tag: 'محت الريح الدليل',
    body: 'الهوى والغبار دفنوا الأثر قبل لا تكمل الحقيقة. ما قدرت تثبت شي على سالم، ورجعت الهجرة بشك وندم ما يروح.',
  },
};

/**
 * شاشة النهايات الثلاث لـ«وسم الرمل»: الحق، الستر، ضياع الأثر.
 */
export class EndingOverlay {
  private readonly root: HTMLElement;
  private readonly cardEl: HTMLElement;

  constructor(container: HTMLElement, private readonly onRestart: () => void) {
    this.root = document.createElement('section');
    this.root.id = 'ending-overlay';
    this.root.className = 'modal-backdrop';
    this.root.setAttribute('dir', 'rtl');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.hidden = true;

    this.cardEl = document.createElement('div');
    this.cardEl.className = 'dice-card ending-card';
    this.root.appendChild(this.cardEl);
    container.appendChild(this.root);
  }

  public show(ending: EndingId, tracksFound: number, periodLabel: string, visibility: number): void {
    const meta = ENDINGS[ending];
    this.cardEl.innerHTML = `
      <div class="sadu-strip" aria-hidden="true"></div>
      <div class="dice-body">
        <span class="dice-kind-badge ${ending === 'haq' ? 'is-rock' : 'is-sand'}">${meta.tag}</span>
        <h2 class="ending-title">${meta.title}</h2>
        <p class="ending-text">${meta.body}</p>
        <div class="ending-stats">
          <span>الآثار المرصودة: <strong>${tracksFound}/6</strong></span>
          <span>الوقت: <strong>${periodLabel}</strong></span>
          <span>وضوح الرمل: <strong>${visibility}%</strong></span>
        </div>
        <button type="button" class="dlg-continue-btn" id="ending-restart-btn" style="width:100%;">
          العب من جديد
        </button>
      </div>
      <div class="sadu-strip sadu-strip-bottom" aria-hidden="true"></div>
    `;
    this.cardEl.querySelector('#ending-restart-btn')?.addEventListener('click', () => {
      this.root.hidden = true;
      this.onRestart();
    });
    this.root.hidden = false;
  }

  public hide(): void {
    this.root.hidden = true;
  }

  public isVisible(): boolean {
    return !this.root.hidden;
  }
}
