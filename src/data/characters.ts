import type { CharacterDef } from '../types/game';

/**
 * الشخصيات الرئيسية في «وسم الرمل»
 * مفصولة بالكامل عن الكود البرمجي لتسهيل التعديل والمراجعة.
 */
export const CHARACTERS: Record<CharacterDef['id'], CharacterDef> = {
  matar: {
    id: 'matar',
    name: 'مطر',
    role: 'قصاص أثر كبير بالسن',
    summary: 'كلامه قليل ونظرته ثاقبة، ما يتسرع بالحكم ويحترم سلوم العرب.',
    accentColor: '#D9B77C',
  },
  salem: {
    id: 'salem',
    name: 'سالم',
    role: 'أخو فهد الأكبر',
    summary: 'بلّغ إن فهد ضاع وقت العجاج، لكن كلامه ما يطابق أثر الرمل.',
    accentColor: '#9C3B2E',
  },
  sheikh_awwad: {
    id: 'sheikh_awwad',
    name: 'الشيخ عواد',
    role: 'كبير الجماعة',
    summary: 'همه الأول يطلع الحق بدون فتنة أو فضايح بين العوائل.',
    accentColor: '#C79B4B',
  },
  mahra: {
    id: 'mahra',
    name: 'مهرة',
    role: 'بنت عمهم',
    summary: 'فهد كان بيخطبها، وسالم كان رافض بالسر وياكله الحسد.',
    accentColor: '#B8725A',
  },
  eid: {
    id: 'eid',
    name: 'عيد',
    role: 'الراعي',
    summary: 'شاف لمحة غريبة وقت العجاج، بس خايف يتكلم لا يورط نفسه.',
    accentColor: '#8CA3BA',
  },
};
