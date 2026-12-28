import type { SpeakerId } from '../dialogue/dialogueEngine';

/**
 * بورتريهات حبرية أصلية بصيغة SVG خفيفة لشخصيات «وسم الرمل» الخمس + الراوي.
 */
export function getSpeakerPortraitSvg(speakerId: SpeakerId, accentColor: string, size = 50): string {
  const frame = (inner: string, bg = '#1A1614') => `
    <svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" class="portrait-svg">
      <rect width="64" height="64" rx="3" fill="${bg}" />
      <rect x="3" y="3" width="58" height="58" rx="2" fill="none" stroke="${accentColor}" stroke-width="1.5" stroke-opacity="0.72" />
      <path d="M3 11 L11 3 M53 3 L61 11 M3 53 L11 61 M53 61 L61 53" stroke="${accentColor}" stroke-width="1.2" stroke-opacity="0.55" />
      ${inner}
    </svg>
  `;

  switch (speakerId) {
    case 'matar':
      return frame(`
        <path d="M12 58 Q17 40 32 40 Q47 40 52 58 Z" fill="#3B2F26" stroke="#D9B77C" stroke-width="1.2"/>
        <path d="M27 40 L32 55 L37 40" fill="#F1E9DA" fill-opacity="0.85"/>
        <circle cx="32" cy="27" r="8.8" fill="#A67A54" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M20 27 Q22 13 32 13 Q42 13 44 27 L46 39 L38 35 L26 35 L18 39 Z" fill="#9C3B2E" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="17.2" rx="9.2" ry="2.5" fill="#1E1A17"/>
        <path d="M27 30.5 Q32 33 37 30.5" fill="none" stroke="#F1E9DA" stroke-width="1.5"/>
      `, '#231D18');

    case 'salem':
      return frame(`
        <path d="M12 58 Q18 39 32 39 Q46 39 52 58 Z" fill="#5C3C24" stroke="#9C3B2E" stroke-width="1.3"/>
        <path d="M27 39 L32 56 L37 39" fill="#D6C8B0" fill-opacity="0.88"/>
        <circle cx="32" cy="27" r="8.8" fill="#B58963" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M20 27 Q22 13 32 13 Q42 13 44 27 L46 38 L38 34 L26 34 L18 38 Z" fill="#D6C8B0" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="17.4" rx="9.2" ry="2.5" fill="#1E1A17"/>
        <path d="M28 31 Q32 29 36 31" fill="none" stroke="#1E1A17" stroke-width="1.3"/>
      `, '#241B17');

    case 'sheikh_awwad':
      return frame(`
        <path d="M12 58 Q18 39 32 39 Q46 39 52 58 Z" fill="#1E1A17" stroke="#C79B4B" stroke-width="1.5"/>
        <path d="M27 39 L32 58 L37 39" fill="#F1E9DA" fill-opacity="0.9"/>
        <path d="M29 40 L31 54 M35 40 L33 54" stroke="#C79B4B" stroke-width="1.4"/>
        <circle cx="32" cy="27" r="9" fill="#B58963" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M20 27 Q21 13 32 13 Q43 13 44 27 L46 38 Q39 34 32 34 Q25 34 18 38 Z" fill="#F1E9DA" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="17.5" rx="9.5" ry="2.6" fill="#1E1A17"/>
        <path d="M28 31 Q32 34 36 31" fill="none" stroke="#F1E9DA" stroke-width="1.6"/>
      `, '#23201E');

    case 'mahra':
      return frame(`
        <path d="M12 58 Q18 39 32 39 Q46 39 52 58 Z" fill="#2A211E" stroke="#B8725A" stroke-width="1.5"/>
        <path d="M22 39 L32 54 L42 39" fill="none" stroke="#D9B77C" stroke-width="1.5"/>
        <path d="M20 29 Q20 12 32 12 Q44 12 44 29 L48 44 Q39 39 32 39 Q25 39 16 44 Z" fill="#9C3B2E" stroke="#1A1410" stroke-width="1.2"/>
        <circle cx="32" cy="27" r="8.2" fill="#B58963" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M28 31 Q32 33 36 31" fill="none" stroke="#1A1410" stroke-width="1.2"/>
      `, '#231C19');

    case 'eid':
      return frame(`
        <path d="M13 58 Q18 40 32 40 Q46 40 51 58 Z" fill="#5B6254" stroke="#8CA3BA" stroke-width="1.3"/>
        <path d="M27 40 L32 55 L37 40" fill="#C8BB9F"/>
        <circle cx="32" cy="27" r="8.6" fill="#A67A54" stroke="#1A1410" stroke-width="1.2"/>
        <path d="M21 27 Q22 14 32 14 Q42 14 43 27 L45 36 L32 33 L19 36 Z" fill="#F1E9DA" stroke="#1A1410" stroke-width="1.2"/>
        <ellipse cx="32" cy="18" rx="9" ry="2.2" fill="#2E2823"/>
      `, '#1E2320');

    default:
      return frame(`
        <path d="M12 42 Q24 32 32 36 T52 34" fill="none" stroke="#D9B77C" stroke-width="1.8"/>
        <path d="M14 49 Q28 40 42 45 T54 42" fill="none" stroke="#9C3B2E" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle cx="32" cy="23" r="6" fill="none" stroke="#F1E9DA" stroke-width="1.6"/>
        <circle cx="32" cy="23" r="2" fill="#D9B77C"/>
      `, '#1E1A17');
  }
}
