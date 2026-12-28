import type { NoteTemplate } from '../types/game';

/**
 * قوالب دفتر/ذاكرة القصاص (مطر).
 * ملاحظات بسيطة وواضحة تقارن كلام الناس بما قاله الرمل.
 */
export const NOTE_TEMPLATES: Record<string, NoteTemplate> = {
  opening_salem_claim: {
    id: 'opening_salem_claim',
    title: 'كلام سالم (البلاغ)',
    category: 'statement',
    text: 'سالم يقول إن فهد طلع أمس وقت العجاج يدوّر ناقة ضايعة، وإنه ما طلع معه ولا يعرف وينه.',
  },
  sheikh_charge: {
    id: 'sheikh_charge',
    title: 'وصية الشيخ عواد',
    category: 'statement',
    text: 'الشيخ يبي الحق بدون فتنة. قال لي: شف الأرض بعيونك قبل لا تحكم على أحد.',
  },
  mahra_secret: {
    id: 'mahra_secret',
    title: 'سر الخطبة',
    category: 'statement',
    text: 'مهرة قالت فهد كان بيخطبها، وسالم زعل وسكت. وتقول فهد دايم يلبس خاتم فضة ما يفصخه.',
  },
  eid_witness: {
    id: 'eid_witness',
    title: 'شهادة عيد الراعي',
    category: 'statement',
    text: 'عيد شاف رجالين طلعوا من الهجرة وقت العجاج، وواحد منهم كان لابس بشت بني ثقيل. وما شاف ناقة ضايعة.',
  },
  salem_confronted_camp: {
    id: 'salem_confronted_camp',
    title: 'ارتباك سالم',
    category: 'contradiction',
    text: 'لما واجهت سالم بالآثار تغيّر وجهه وتعلثم. قال إن الريح تلخبط الأثر… لكنه خاف.',
  },
  track_camp_start: {
    id: 'track_camp_start',
    title: 'بداية المسار',
    category: 'track',
    linkedTrackId: 'camp_tracks',
    text: 'عند طرف الهجرة أثرين يطلعون سوا جهة الشمال الشرقي، وما في أي أثر لناقة.',
  },
  track_two_people: {
    id: 'track_two_people',
    title: 'تناقض: رجلين مو واحد',
    category: 'contradiction',
    linkedTrackId: 'two_people_track',
    text: 'الأثر لشخصين مشوا سوا ووقفوا يتلاسنون. هذا يكذّب كلام سالم إن فهد ضاع لحاله.',
  },
  track_heavy_step: {
    id: 'track_heavy_step',
    title: 'الخطوة الثقيلة',
    category: 'track',
    linkedTrackId: 'heavy_step_track',
    text: 'بعد مكان العراك اختفت خطوة فهد، وخطوة الرجال الثاني صارت عميقة كأنه يشيل ثقل جهة القليب.',
  },
  track_ramth_cloth: {
    id: 'track_ramth_cloth',
    title: 'دليل: قماش بشت سالم',
    category: 'contradiction',
    linkedTrackId: 'ramth_cloth',
    text: 'لقيت طرف قماش بني من بشت سالم عالق بالرمث. يعني هو نفسه كان هناك.',
  },
  track_silver_ring: {
    id: 'track_silver_ring',
    title: 'دليل: طرف خاتم فضة',
    category: 'track',
    linkedTrackId: 'silver_ring',
    text: 'خاتم فهد الفضة مكسور جنب الرمل. هنا صار الشجار.',
  },
  track_well_sand: {
    id: 'track_well_sand',
    title: 'الحقيقة عند القليب',
    category: 'contradiction',
    linkedTrackId: 'well_sand',
    text: 'التراب حول القليب مقلّب وجديد، وفيه أثر كفوف تحاول تمسح الدم. كل خيط يوصل لسالم.',
  },
  wind_lost_warning: {
    id: 'wind_lost_warning',
    title: 'الهوى يدفن الأثر',
    category: 'track',
    text: 'الريح اشتدت والغبار غطى بعض الخطوات. لازم ألحق قبل لا يروح كل شي.',
  },
};
