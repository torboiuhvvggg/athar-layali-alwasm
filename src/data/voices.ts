import type { VoiceDef } from '../types/game';

/**
 * مجلس الراس: الأصوات الثمانية الداخلية لمِطلق
 * تُستخدم لاحقًا في المرحلة 3 (رمي الكعاب، أثر الرمل/الصخر، وصب الفنجال).
 */
export const VOICES: Record<VoiceDef['id'], VoiceDef> = {
  alqass: {
    id: 'alqass',
    name: 'القصّ',
    helpsWith: 'قراءة الأرض والتفاصيل',
    excessFlaw: 'يشوف أثر في كل مكان',
    baseLevel: 2,
    accentColor: '#D9B77C',
  },
  alferasa: {
    id: 'alferasa',
    name: 'الفِراسة',
    helpsWith: 'قراءة الوجوه والكذب',
    excessFlaw: 'يتهم من نظرة',
    baseLevel: 1,
    accentColor: '#9C3B2E',
  },
  alsalfa: {
    id: 'alsalfa',
    name: 'السالفة',
    helpsWith: 'الأنساب والتاريخ',
    excessFlaw: 'يغرقك في قصص قديمة',
    baseLevel: 1,
    accentColor: '#C59A5A',
  },
  alqaseed: {
    id: 'alqaseed',
    name: 'القصيد',
    helpsWith: 'الحدس والمعنى',
    excessFlaw: 'يحلم ويترك الواقع',
    baseLevel: 1,
    accentColor: '#8CA3BA',
  },
  almuruah: {
    id: 'almuruah',
    name: 'المروءة',
    helpsWith: 'الشرف وكسب الثقة',
    excessFlaw: 'يورطك في وعود',
    baseLevel: 1,
    accentColor: '#F1E9DA',
  },
  aldahaa: {
    id: 'aldahaa',
    name: 'الدهاء',
    helpsWith: 'الحيلة والمساومة',
    excessFlaw: 'يبيع ذمتك',
    baseLevel: 1,
    accentColor: '#7A543E',
  },
  aljalad: {
    id: 'aljalad',
    name: 'الجَلَد',
    helpsWith: 'العطش والتعب والمواجهة',
    excessFlaw: 'عناد أعمى',
    baseLevel: 1,
    accentColor: '#B85A3A',
  },
  alhajis: {
    id: 'alhajis',
    name: 'الهاجس',
    helpsWith: 'ذنبك القديم وتحذيرك',
    excessFlaw: 'يشل قرارك',
    baseLevel: 2,
    accentColor: '#4F6288',
  },
};
