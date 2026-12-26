import type { SpeakerId } from '../dialogue/dialogueEngine';

/**
 * بورتريهات/شعارات حبرية أصلية بصيغة SVG خفيفة لكل شخصية وصوت في المشهد
 * تحافظ على هوية الحبر والألوان الترابية دون الحاجة لصور خارجية ثقيلة.
 */
export function getSpeakerPortraitSvg(speakerId: SpeakerId, accentColor: string): string {
  const frame = (inner: string, bg = '#1A1614') => `
    <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true" class="portrait-svg">
      <rect width="64" height="64" rx="3" fill="${bg}" />
      <rect x="3" y="3" width="58" height="58" rx="2" fill="none" stroke="${accentColor}" stroke-width="1.5" stroke-opacity="0.7" />
      <path d="M3 11 L11 3 M53 3 L61 11 M3 53 L11 61 M53 61 L61 53" stroke="${accentColor}" stroke-width="1.2" stroke-opacity="0.55" />
      ${inner}
    </svg>
  `;

  switch (speakerId) {
    case 'sheikh_awwad':
      return frame(`
        <path d="M12 58 Q18 39 32 39 Q46 39 52 58 Z" fill="#1E1A17" stroke="#D9B77C" stroke-width="1.5"/>
        <path d="M27 39 L32 58 L37 39" fill="#F1E9DA" fill-opacity="0.9"/>
        <path d="M29 40 L31 54 M35 40 L33 54" stroke="#C79B4B" stroke-width="1.4"/>
        <circle cx="32" cy="27" r="9" fill="#B58963" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M20 27 Q21 13 32 13 Q43 13 44 27 L46 38 Q39 34 32 34 Q25 34 18 38 Z" fill="#F1E9DA" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="17.5" rx="9.5" ry="2.6" fill="#1E1A17"/>
        <path d="M28 31 Q32 34 36 31" fill="none" stroke="#F1E9DA" stroke-width="1.6"/>
      `, '#23201E');

    case 'mutlaq':
      return frame(`
        <path d="M12 58 Q17 40 32 40 Q47 40 52 58 Z" fill="#3B2F26" stroke="#1A1410" stroke-width="1.3"/>
        <path d="M27 40 L32 55 L37 40" fill="#F1E9DA" fill-opacity="0.82"/>
        <circle cx="32" cy="27" r="8.8" fill="#A67A54" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M20 27 Q22 13 32 13 Q42 13 44 27 L46 39 L38 35 L26 35 L18 39 Z" fill="#9C3B2E" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="17.2" rx="9.2" ry="2.5" fill="#1E1A17"/>
        <path d="M27 29.5 L37 29.5" stroke="#1E1A17" stroke-width="1.4" stroke-opacity="0.65"/>
      `, '#241D18');

    case 'alqass':
      return frame(`
        <path d="M10 47 Q24 38 36 42 T55 37" fill="none" stroke="#D9B77C" stroke-width="1.5" stroke-dasharray="3 3"/>
        <path d="M14 27 Q32 11 50 27 Q32 43 14 27 Z" fill="#F1E9DA" stroke="#1E1A17" stroke-width="1.6"/>
        <circle cx="32" cy="27" r="7.5" fill="#1E1A17"/>
        <circle cx="32" cy="27" r="3" fill="#D9B77C"/>
        <path d="M20 50 C20 46 25 46 25 50 C25 53 20 53 20 50 Z" fill="#D9B77C" fill-opacity="0.7"/>
        <path d="M37 47 C37 43 42 43 42 47 C42 50 37 50 37 47 Z" fill="#D9B77C" fill-opacity="0.5"/>
      `, '#1E1A17');

    case 'alhajis':
      return frame(`
        <circle cx="32" cy="30" r="15" fill="none" stroke="#6E82AD" stroke-width="1.4" stroke-opacity="0.7"/>
        <path d="M36 16 A15 15 0 1 0 43 43 A12 12 0 1 1 36 16 Z" fill="#F1E9DA" fill-opacity="0.88"/>
        <path d="M22 48 Q32 41 42 48" fill="none" stroke="#9C3B2E" stroke-width="1.6" stroke-opacity="0.8"/>
        <circle cx="24" cy="22" r="1.4" fill="#D9B77C"/>
        <circle cx="44" cy="24" r="1.1" fill="#D9B77C"/>
      `, '#1F2A44');

    case 'alferasa':
      return frame(`
        <path d="M12 28 Q21 20 30 28 Q21 35 12 28 Z" fill="#F1E9DA" stroke="#1E1A17" stroke-width="1.3"/>
        <path d="M34 28 Q43 20 52 28 Q43 35 34 28 Z" fill="#F1E9DA" stroke="#1E1A17" stroke-width="1.3"/>
        <circle cx="21.5" cy="28" r="3" fill="#9C3B2E"/>
        <circle cx="42.5" cy="28" r="3" fill="#9C3B2E"/>
        <path d="M15 20 L28 23 M49 20 L36 23" stroke="#D9B77C" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M22 44 L32 38 L42 44 L32 50 Z" fill="none" stroke="#9C3B2E" stroke-width="1.5"/>
      `, '#211917');

    default:
      return frame(`
        <path d="M32 14 L46 32 L32 50 L18 32 Z" fill="none" stroke="#D9B77C" stroke-width="1.6"/>
        <path d="M32 22 L39 32 L32 42 L25 32 Z" fill="#9C3B2E" stroke="#F1E9DA" stroke-width="1"/>
        <circle cx="32" cy="32" r="2.6" fill="#F1E9DA"/>
        <path d="M12 32 L18 32 M46 32 L52 32" stroke="#D9B77C" stroke-width="1.4"/>
      `, '#1E1A17');
  }
}
