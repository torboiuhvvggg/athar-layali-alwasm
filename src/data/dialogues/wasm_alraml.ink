// قصة وحوارات «وسم الرمل»
// جمل قصيرة، طبيعية، بلهجة بدوية بسيطة ومفهومة للجميع.
// بدون أصوات داخل الراس — الاعتماد كله على ملاحظة الرمل ومقارنة كلام الناس.

VAR has_camp_tracks = false
VAR has_two_people = false
VAR has_heavy_step = false
VAR has_cloth = false
VAR has_ring = false
VAR has_well_sand = false
VAR key_clues_count = 0
VAR wind_erased = false
VAR talked_mahra = false
VAR talked_eid = false

-> opening_hijra

// =============================
// الفصل الأول: الهجرة والرماد
// =============================
=== opening_hijra ===
# speaker: narrator
الصبح بارد بعد ليلة عجاج شديدة. الغبار خفّ، بس الهوى للحين يهز طارف بيوت الشعر.

# speaker: salem
«يا عمي مطر، أخوي فهد طلع أمس وقت العجاج يدوّر ناقة ضايعة ولا رد... تكفى الحق عليه قبل لا ياكله البرد والظما.»

+ [سؤال مباشر: «أي ناقة؟ ومن أي صوب طلع؟» # style:direct]
    -> salem_direct
+ [مسايسة: «اذكر الله يا سالم. اقعد وقول لي السالفة بهدوء.» # style:gentle]
    -> salem_gentle
+ {has_camp_tracks or has_two_people} [مواجهة بالدليل: «بس الرمل ما فيه أثر ناقة يا سالم.» # style:confront]
    -> salem_confront_camp

=== salem_direct ===
# speaker: salem
«ناقة صفرا كانت عند الطرف... طلع لحاله وقت العصر، ولا أخذ معه غير عصاه.»

# speaker: matar
«لحاله؟ ومن دون ذلول؟»

# speaker: salem
«إيه يا عمي... كل شي صار بسرعة.»

+ [«طيب، بسمع كلام الشيخ والناس، وبعدها أشوف الأرض.»]
    -> opening_done
+ {has_camp_tracks or has_two_people} [مواجهة بالدليل: «كلامك ما يوافق الرمل. كان معه رجّال ثاني.» # style:confront]
    -> salem_confront_camp

=== salem_gentle ===
# speaker: salem
«الله يطول عمرك يا عمي... ما نمت الليل. أخاف البرد ذبحه ولا ضاع بالبر.»

# speaker: matar
«اللي يطلع على رجليه وقت العجاج ما يبعد كثير. خلني أشوف الأثر قبل لا تمسحه الريح.»

# speaker: salem
«إيه... بس الغبار طمس كل شي، لا تتعب نفسك زيادة.»

+ [«أنا اللي أقرر وش انطمس ووش بقى. ريّح نفسك.»]
    -> opening_done

=== salem_confront_camp ===
# speaker: narrator
سالم يسكت لحظة. يبلع ريقه ويطالع الأرض بدل ما يطالع عينك.

# speaker: salem
«الريح تلخبط الخطوات يا عمي مطر... أكيد شفت أثر أحد من الرعيان.»

# speaker: matar
«الراعي ما يمشي بجنب فهد ويطلع معه للبر. كلامك هذا ما يطابق الأرض.»

# speaker: salem
«أنا... أنا خايف على أخوي بس! سو اللي تشوفه صح.»
# note: salem_confronted_camp
-> END

=== opening_done ===
# speaker: narrator
كلم الشيخ عواد، وعيد الراعي، ومهرة. وتفقّد بداية الأثر جنوب الهجرة قبل لا تطلع للمسار.
-> END

// --- الشيخ عواد ---
=== talk_sheikh ===
# speaker: sheikh_awwad
«حي الله مطر. ما لنا بعد الله غيرك. الولد ضاع من أمس، والقلوب متوترة.»

+ [سؤال مباشر: «وش اللي تعرفه أنت يا أبو محمد؟» # style:direct]
    -> sheikh_direct
+ [مسايسة: «ودك بالحق يا طويل العمر، ولا ودك نسكر الموضوع؟» # style:gentle]
    -> sheikh_gentle

=== sheikh_direct ===
# speaker: sheikh_awwad
«سالم جا يصيح الصبح يقول فهد ضاع. ما عندي غير كلامه... بس أنت عارف الناس: أي غلط يولّع فتنة.»

# speaker: matar
«أنا ما أستعجل بالحكم يا عواد. بس الرمل ما يجامل أحد.»
# note: sheikh_charge
-> END

=== sheikh_gentle ===
# speaker: sheikh_awwad
«أبي الحق يا مطر. بس بدون فضايح إذا ما كان فيه دليل ثابت. شوف الأرض زين وارجع لي.»

# speaker: matar
«يصير خير.»
# note: sheikh_charge
-> END

// --- مهرة (بنت عمهم) ---
=== talk_mahra ===
# speaker: mahra
«يا عمي مطر... بشر، لقيتوا خبر عن فهد؟»

+ [سؤال مباشر: «كان بين فهد وسالم خلاف هاليومين؟» # style:direct]
    -> mahra_direct
+ [مسايسة: «ادعي له بالسلامة يا بنتي. فهد كان مبسوط أمس؟» # style:gentle]
    -> mahra_gentle

=== mahra_direct ===
# speaker: mahra
«والله ما أبي أسوّي مشكلة... بس فهد قال لي قبل يومين إنه بيخطبني. وسالم يوم درى، سكت وتغيّر وجهه.»

# speaker: matar
«كان يلبس شي معين فهد دايم؟»

# speaker: mahra
«إيه، خاتم فضة قديم ما يفصخه أبد.»
# note: mahra_secret
-> END

=== mahra_gentle ===
# speaker: mahra
«فهد كان يضحك ومرتاح. قال لي بعد يومين بيكلم عمي عشان الخطبة. بس سالم كان يشوفنا من بعيد وما عجبه الكلام.»

# speaker: matar
«وش كان بيد فهد؟»

# speaker: mahra
«عصاه... وخاتم فضة صغير دايم يلبسه. يا رب يكون بخير.»
# note: mahra_secret
-> END

// --- عيد (الراعي) ---
=== talk_eid ===
# speaker: eid
«هلا يا عمي مطر... أنا راعي حلال ما لي شغل بسوالف الناس.»

+ [سؤال مباشر: «شفت فهد أمس وقت العجاج؟» # style:direct]
    -> eid_direct
+ [مسايسة: «ما أحد بيضرك يا عيد. قول لي بس وش شفت.» # style:gentle]
    -> eid_gentle

=== eid_direct ===
# speaker: eid
«شفت... بس أخاف أتكلم وأتورط. اثنين طلعوا من طرف الهجرة وقت الغبار.»

# speaker: matar
«ما شفت معهم ناقة؟»

# speaker: eid
«لا يا عمي، ما في ناقة. بس واحد منهم كان لابس بشت بني ثقيل.»
# note: eid_witness
-> END

=== eid_gentle ===
# speaker: eid
«الله يريح بالك يا عمي... دامك تطمني بقولك. أمس قبل يظلم الليل شفت رجالين طلعوا سوا من الهجرة.»

# speaker: eid
«واحد كان يمشي قدام... والثاني لابس بشت بني يشبه بشت سالم. خفت أنطق لا يزعلون علي.»

# speaker: matar
«زين اللي قلت لي. خل هالكلام بيني وبينك.»
# note: eid_witness
-> END

// --- حديث سالم لما تعيد تضغط عليه بالهجرة ---
=== talk_salem_repeat ===
# speaker: salem
«ما طلعت للمسار بعد يا عمي مطر؟ الوقت يمشي والريح تزيد.»

+ [سؤال مباشر: «متأكد إنك ما طلعت مع أخوك أمس؟» # style:direct]
    -> salem_repeat_direct
+ {has_camp_tracks or has_two_people or has_cloth} [مواجهة بالدليل: «الناس شافوا بشت بني، والرمل فيه أثرين.» # style:confront]
    -> salem_confront_camp
+ [مسايسة: «طالع الحين يا سالم، لا تخاف.» # style:gentle]
    -> END

=== salem_repeat_direct ===
# speaker: salem
«لا والله... كنت نايم من بدري. تكفى روح دوّره.»
-> END

// =============================
// الفصل الثالث: القليب المهجور
// =============================
=== confront_salem_well ===
{
    - wind_erased or key_clues_count < 2:
        -> ending_lost_dialogue
    - else:
        -> well_confront_truth
}

=== well_confront_truth ===
# speaker: narrator
تلف ظهرك من عند القليب المهجور، وتلقى سالم واقف وراك. وجهه تعبان وكتوفه طايحة.

# speaker: matar
«لا تحاول تنكر يا سالم... الرمل ما يكذب، والأثر أثرك.»

# speaker: salem
«يا عمي مطر...»

# speaker: narrator
يسكت شوي، ثم ينزل راسه وتطيح دموعه على الرمل.

# speaker: salem
«الغيرة عمت عيني. يوم سمعت إنه بيخطب مهرة ما عاد شفت قدامي. لحقته لهنا... وتهاوشنا... وطاح وما عاد قام.»

# speaker: salem
«استر عليّ الله يستر عليك، لا تذبح أهلي بالفضيحة مرتين.»

+ [حق: «اللي صار ما ينستر يا سالم. ببلغ الشيخ عواد وياخذ فهد حقه.» # style:direct # ending:haq]
    -> ending_haq_dialogue
+ [ستر: «أهلك ما لهم ذنب ينكسرون مرتين. بس هالسر يموت بيني وبينك.» # style:gentle # ending:sitr]
    -> ending_sitr_dialogue

=== ending_haq_dialogue ===
# speaker: matar
«أبوك وأمك تعبوا عليكم، بس فهد له حق. السكوت على الدم يفتح باب أكبر.»

# speaker: salem
«الله يغفر لي... سوي اللي يرضي ضميرك يا عمي مطر.»

# speaker: narrator
ترجع للهجرة وتبلغ الشيخ عواد بكل شي شفته بالرمل. الحق بان، وسالم يتحاسب قدام الجماعة.
-> END

=== ending_sitr_dialogue ===
# speaker: matar
«لو انفضحت السالفة انقسمت العائلة كلها. بستر عليك عشان أهلك... بس عمرك ما راح تنسى هالقليب.»

# speaker: salem
«الله يجزاك خير... والله ما أنساها.»

# speaker: narrator
تترك القليب المهجور وراءك. الناس تحسب إن فهد ضاع بالعجاج... وتبقى الحقيقة بينك وبين سالم طول العمر.
-> END

=== ending_lost_dialogue ===
# speaker: narrator
تطالع التراب حول القليب، بس الهوى والغبار مسحوا أغلب التفاصيل. سالم واقف وراك ويطالعك بهدوء حزين.

# speaker: matar
«تأخرت يا سالم... الريح غطت الرمل. وما عندي دليل أثبت فيه كلامي قدام الشيخ.»

# speaker: salem
«يعني... خلاص؟»

# speaker: matar
«خلاص على الرمل... بس الشك والندم باقين بيني وبينك.»

# speaker: narrator
# ending:lost
ضاع الأثر قبل لا يطلع الحق. ترجع للهجرة وقلبك مثقل بالشك والندم.
-> END
