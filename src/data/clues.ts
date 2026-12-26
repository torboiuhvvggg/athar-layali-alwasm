import type { ClueDef } from '../types/game';

/**
 * بيانات الأدلة في «أثر: ليالي الوسم»
 * منفصلة عن الكود لتسهيل المراجعة والتوسيع في المراحل القادمة.
 */
export const CLUES: Record<ClueDef['id'], ClueDef> = {
  bloody_saddle: {
    id: 'bloody_saddle',
    title: 'شداد عليه دم قليل',
    location: 'خلف بيت الضيف',
    indicates: 'إصابة، مو قتل',
  },
  limping_camel_track: {
    id: 'limping_camel_track',
    title: 'أثر ناقة تعرج',
    location: 'شرق المراح',
    indicates: 'ذلول من إبل جابر، استعارها فهيد',
  },
  cold_dallah_ash: {
    id: 'cold_dallah_ash',
    title: 'رماد دلة بارد وفنجالين',
    location: 'طرف الديرة',
    indicates: 'أحد تقهوى مع سيف تلك الليلة',
  },
  red_sadu_thread: {
    id: 'red_sadu_thread',
    title: 'خيط سدو أحمر',
    location: 'على شوك العوسج',
    indicates: 'نسيج وضحا',
  },
  brass_compass: {
    id: 'brass_compass',
    title: 'البوصلة النحاس',
    location: 'خرج جابر',
    indicates: 'أحد باعها له',
  },
  rashed_map: {
    id: 'rashed_map',
    title: 'الخريطة وعليها وسم راشد',
    location: 'الغار',
    indicates: 'نسب سيف',
  },
};
