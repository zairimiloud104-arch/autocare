/* AutoCare v2 — suivi d'entretien automobile, hors ligne, téléphone + ordinateur.
   Données : localStorage ("autocare_data"), format version 2.
   Transfert entre appareils : fichier de sauvegarde JSON, fusionné (aucune donnée perdue). */
'use strict';

const $ = id => document.getElementById(id);
const STORE_KEY = 'autocare_data';
const LANG_KEY = 'autocare_lang';
const DATA_VERSION = 2;

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoOf(new Date());               // date locale (pas UTC)
const isISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function addMonths(iso, n) {
  const d = parseISO(iso), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + Number(n));
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return isoOf(d);
}
function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
const fmtDate = s => isISO(s) ? s.split('-').reverse().join('/') : '—';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const now = () => Date.now();

/* ---------- textes ---------- */
const DOC_TYPES = ['assurance', 'controle', 'vignette', 'cartegrise', 'permis', 'extincteur', 'autre'];
const PARTS_AR = {
  'Filtre à huile': 'مصفاة الزيت', 'Filtre à air': 'مصفاة الهواء', 'Filtre à carburant': 'مصفاة الوقود',
  'Filtre habitacle': 'مصفاة هواء المقصورة', 'Huile moteur': 'زيت المحرك',
  'Plaquettes de frein avant': 'وسائد الفرامل الأمامية', 'Plaquettes de frein arrière': 'وسائد الفرامل الخلفية',
  'Disques de frein': 'أقراص الفرامل', 'Kit de distribution': 'طقم التوزيع (الكوروا)', 'Pompe à eau': 'مضخة الماء',
  'Courroie accessoires': 'سير الملحقات', 'Silent-blocs de barre stabilisatrice avant': 'مطاطيات قضيب التوازن الأمامي',
  'Amortisseurs avant': 'ممتصات الصدمات الأمامية', 'Amortisseurs arrière': 'ممتصات الصدمات الخلفية',
  'Pneus': 'الإطارات', 'Batterie': 'البطارية', 'Liquide de refroidissement': 'سائل التبريد',
  'Liquide de frein': 'سائل الفرامل', 'Embrayage': 'القابض (الأمبرياج)', 'Bougies de préchauffage': 'شمعات التسخين المسبق'
};
const T = {
  ar: {
    subtitle: 'متابعة صيانة سيارتك على الهاتف والكمبيوتر',
    nav_home: 'الرئيسية', nav_maint: 'الصيانة', nav_alerts: 'التنبيهات', nav_fuel: 'الوقود', nav_docs: 'الوثائق', nav_cars: 'السيارات', nav_backup: 'النقل',
    home_title: 'لوحة القيادة', shown_car: 'السيارة المعروضة', m_km: 'العداد الحالي', update_km: 'تحديث العداد',
    m_alerts: 'تنبيهات تحتاج متابعة', m_fuel: 'معدل الاستهلاك', cost_year: 'مصاريف مسجّلة في {y}', cost_sub: 'صيانة {m} · وثائق {d}', cost_sub_f: ' · تعبئات وقود {f}', life_title: '⛽ الوقود منذ امتلاك السيارة (حسب المسافة)', life_sub: '{l} لتر · {d} كم مقطوعة، من العداد {a} إلى {b} كم', cost_none: 'لم تسجّل في {y} صيانة أو وثيقة بثمن.',
    alerts_sub: '{o} متأخر · {s} قريب', new_km: 'قراءة العداد الجديدة (كم)', save: 'حفظ', cancel: 'إلغاء',
    next_due: 'المواعيد القادمة', see_all: 'عرض الكل',
    maint_add: 'تسجيل عملية صيانة', maint_edit: 'تعديل عملية صيانة', part: 'القطعة / العملية', brand: 'العلامة / المرجع', date: 'التاريخ',
    km_at: 'قراءة العداد (كم)', part_price: 'ثمن القطعة (دج)', labour: 'اليد العاملة (دج)',
    next_title: 'الموعد القادم', int_km: 'كل كم كيلومتر', int_months: 'كل كم شهر', next_km: 'القادمة عند (كم)', next_date: 'تاريخ القادمة',
    next_hint: 'اكتب المدة (بالكيلومتر أو بالأشهر) فيُحسب الموعد القادم تلقائيًا، ويمكنك تعديله بيدك. راجع دليل سيارتك أو الميكانيكي لمعرفة المدة المناسبة.',
    part_hint_prev: 'آخر مرة: {d} عند {k} كم{i}', part_hint_int: '، والمدة كانت {v}',
    notes: 'ملاحظات', history: 'سجل الصيانة', print: 'طباعة / PDF', search: 'بحث في السجل…', total_n: '{n} عملية · المجموع {t}',
    alerts_title: 'التنبيهات والمواعيد', alerts_hint: 'يظهر الموعد «قريبًا» قبل {k} كم أو {d} يومًا، والوثائق قبل {dd} يومًا. يمكنك تغيير ذلك في صفحة «النقل».',
    alerts_explain: 'الأحمر: فات موعده · البرتقالي: موعده قريب · الأخضر: في الموعد. زر «سجّل الصيانة» يفتح نموذج الصيانة لنفس القطعة لتسجّل أنك أنجزتها، فيختفي التنبيه.',
    f_all: 'الكل', f_over: 'المتأخرة فقط', f_soon: 'القريبة', f_none: 'لا شيء في هذا الاختيار.',
    guide_line: '📘 دليل عام: {g}', guide_note: 'الدليل العام من دفتر صيانة PSA لمحركات BlueHDi (منصة Berlingo نفسها)، وما ليس له مدة في الدفتر يُذكر كفحص. في الجزائر تنطبق غالبًا «الظروف الصعبة» (الغبار وجودة الوقود)، فالرقم الأصغر أنسب. مواعيدك أنت تبقى كما تكتبها.',
    g_oil: 'كل 15 000 إلى 25 000 كم أو سنة (في الظروف الصعبة 15 000 كم)', g_air: 'كل 30 000 إلى 50 000 كم أو 4 سنوات', g_fuel: 'كل 30 000 إلى 50 000 كم أو 4 سنوات',
    g_cabin: 'كل 15 000 إلى 25 000 كم، أو كل سنة إلى سنتين',
    g_pads: 'لا مدة ثابتة: تُستبدل حسب التآكل، وتُفحص في كل مراجعة', g_steer: 'لا مدة ثابتة لتغييره: يُفحص مستواه في كل مراجعة', g_tyres: 'لا مدة ثابتة: تُستبدل حسب التآكل، وافحص الضغط بانتظام', g_washer: 'افحص المستوى كل شهر', g_battery: 'لا مدة ثابتة: افحص شحنها خاصة قبل الشتاء', g_brake: 'كل سنتين', g_belt: 'كل 165 000 إلى 175 000 كم أو 10 سنوات', g_cool: 'فحصه بعد 120 000 إلى 125 000 كم أو 4 سنوات، ثم كل سنة',
    free_label: 'مجانية (بلا ثمن)', free_tag: 'مجانية', set_doc_days: 'تنبيه الوثائق قبل (يوم)',
    km_jump: 'قفزة كبيرة في العداد: من {a} إلى {b} كم (+{d} كم). هل الرقم صحيح؟',
    car_dup: 'هذه السيارة مسجّلة من قبل (نفس رقم التسجيل). اخترها من القائمة بدل إضافتها مرة أخرى.', car_dup_name: 'هذه السيارة مسجّلة من قبل (نفس الاسم والمحرك). اخترها من القائمة بدل إضافتها مرة أخرى.',
    car_pick_label: 'السيارة المعروضة', part_all: 'كل القطع',
    ics_btn: '📅 إضافة المواعيد إلى التقويم', ics_none: 'لا توجد مواعيد بتاريخ لإضافتها.', ics_done: 'تم إنشاء ملف التقويم. افتحه ليضيف المواعيد إلى تقويم هاتفك أو حاسوبك.',
    st_over: 'متأخر', st_soon: 'قريبًا', st_ok: 'في الموعد', st_today: 'اليوم',
    left_km: 'باقي {n} كم', over_km: 'تجاوز بـ {n} كم', left_days: 'باقي {n} يوم', over_days: 'متأخر بـ {n} يوم',
    done_btn: 'سجّل الصيانة', renew_btn: 'جدّد الوثيقة', due_at: 'عند {k} كم', due_on: 'في {d}',
    fuel_add: 'إضافة تعبئة وقود', fuel_edit: 'تعديل تعبئة', litres: 'الكمية (لتر)', litre_price: 'سعر اللتر (دج)', full_tank: 'تعبئة كاملة للخزان',
    full_hint: 'يُحسب الاستهلاك بين تعبئتين كاملتين. إذا عبّأت جزءًا فقط، أزل العلامة.',
    fuel_history: 'سجل الوقود', fuel_stats: 'المجموع {l} لتر · {c} · المعدل {a} L/100 km', partial: 'جزئية',
    doc_add: 'إضافة وثيقة', doc_edit: 'تعديل وثيقة', doc_type: 'نوع الوثيقة', doc_label: 'تفاصيل (اختياري)', doc_start: 'تاريخ البداية (اختياري)',
    doc_expiry: 'تاريخ الانتهاء', doc_cost: 'التكلفة (دج)', doc_list: 'الوثائق', expires: 'تنتهي في {d}',
    dt_assurance: 'التأمين', dt_controle: 'المراقبة التقنية', dt_vignette: 'القسيمة (الفينييت)', dt_cartegrise: 'البطاقة الرمادية',
    dt_permis: 'رخصة السياقة', dt_extincteur: 'طفاية الحريق', dt_autre: 'أخرى',
    car_add: 'إضافة سيارة', car_edit: 'تعديل السيارة', car_name: 'العلامة والطراز', car_engine: 'المحرك', car_reg: 'رقم التسجيل (اختياري)',
    car_km: 'العداد الحالي (كم)', car_date: 'تاريخ قراءة العداد', cars_title: 'سياراتي', choose: 'اختيار', active: 'المعروضة',
    edit: 'تعديل', del: 'حذف', empty: 'لا توجد بيانات بعد.', no_alerts: 'لا توجد مواعيد مسجّلة. أضف «الموعد القادم» عند تسجيل الصيانة، أو أضف وثيقة بتاريخ انتهاء.',
    transfer_title: 'نقل البيانات بين الهاتف والكمبيوتر',
    transfer_intro: 'البيانات محفوظة داخل كل جهاز على حدة. لنقلها، صدّر ملف نسخة من جهاز واستورده في الجهاز الآخر. الاستيراد يدمج البيانات: يضيف الجديد ويحتفظ بالأحدث، ولا يحذف شيئًا سجّلته على الجهاز الآخر.',
    export_btn: '📤 تصدير / إرسال نسخة', import_btn: '📥 استيراد نسخة', import_replace: 'استبدال كل البيانات بدل الدمج',
    import_replace_hint: 'لا تفعّل هذا الخيار إلا إذا أردت أن يصبح هذا الجهاز نسخة مطابقة للملف تمامًا.',
    last_backup: 'آخر تصدير من هذا الجهاز: {d}', never_backup: 'لم تُصدَّر أي نسخة من هذا الجهاز بعد.',
    howto_title: 'كيف أنقل البيانات؟', howto_p2c: 'من الهاتف إلى الكمبيوتر', howto_c2p: 'من الكمبيوتر إلى الهاتف',
    p2c: ['في الهاتف: صفحة «النقل» ← «تصدير / إرسال نسخة».', 'اختر وسيلة إرسال إلى نفسك: بريدك، أو واتساب (رسالة إلى نفسك)، أو Quick Share / البلوتوث، أو احفظ الملف في Google Drive.', 'في الكمبيوتر: نزّل الملف، ثم افتح AutoCare ← «النقل» ← «استيراد نسخة» واختر الملف.'],
    c2p: ['في الكمبيوتر: «تصدير / إرسال نسخة» فيُحفظ الملف في مجلد التنزيلات.', 'أرسله إلى هاتفك (بريدك، واتساب ويب، Google Drive، أو كابل USB).', 'في الهاتف: افتح AutoCare ← «النقل» ← «استيراد نسخة» واختر الملف من التنزيلات.'],
    howto_note: 'نصيحة: صدّر نسخة بعد كل مجموعة تعديلات مهمة، واحتفظ بآخر ملف في مكان آمن. إذا مُسحت بيانات المتصفح يمكنك استرجاع كل شيء من هذا الملف.',
    settings_title: 'إعدادات التنبيه', set_km: 'التنبيه قبل (كم)', set_days: 'التنبيه قبل (يوم)',
    storage_ok: 'حماية البيانات: طلبنا من المتصفح عدم مسحها تلقائيًا، ووافق.', storage_no: 'المتصفح لم يضمن حفظ البيانات دائمًا. صدّر نسخة بانتظام.',
    data_title: 'إدارة البيانات', counts: '{c} سيارة · {m} صيانة · {f} تعبئة · {d} وثيقة', reset_btn: 'مسح كل بيانات هذا الجهاز',
    footer: 'AutoCare — بياناتك محفوظة على جهازك',
    backup_now: 'تصدير الآن', backup_warn_never: 'لم تصدّر أي نسخة بعد. صدّر نسخة لحماية بياناتك ولنقلها إلى جهازك الآخر.',
    backup_warn_old: 'آخر نسخة صدّرتها قبل {n} يومًا، وأضفت بيانات بعدها.',
    update_ready: 'يوجد إصدار جديد من التطبيق.', update_btn: 'تحديث الآن',
    saved: 'تم الحفظ ✓', deleted: 'تم الحذف', km_updated: 'تم تحديث العداد',
    c_del_car: 'حذف هذه السيارة وكل صيانتها ووقودها ووثائقها؟', c_keep_one: 'يجب الاحتفاظ بسيارة واحدة على الأقل.',
    c_del: 'حذف هذا السجل؟', c_reset: 'مسح كل بيانات AutoCare من هذا الجهاز نهائيًا؟ صدّر نسخة أولًا إن لم تفعل.',
    c_replace: 'استبدال كل بيانات هذا الجهاز بمحتوى الملف؟',
    imp_orphan: 'في الملف {n} سجلًا لسيارة «{from}» المحذوفة من هذا الجهاز. هل أضيفها إلى سيارتك المعروضة «{to}»؟', imp_bad: 'هذا الملف ليس نسخة AutoCare صالحة.', imp_done: 'تم الاستيراد: {a} جديد، {u} محدَّث.', imp_replaced: 'تم استبدال البيانات بمحتوى الملف.',
    km_lower: 'القراءة الجديدة أقل من العداد الحالي ({k} كم). هل أنت متأكد؟', exported: 'تم حفظ ملف النسخة. لا يُفتح بالنقر عليه، بل من «استيراد نسخة» داخل AutoCare.',
    cost_title: 'تكلفة الوقود حسب المسافة',
    cost_intro: 'يحسب التطبيق الوقود المستهلك منذ امتلاكك للسيارة: الكيلومترات المقطوعة × معدل الاستهلاك × سعر اللتر. كلما قطعت مسافة، حدّث العداد فقط. ولا تضف فترة جديدة إلا عندما يتغيّر سعر اللتر أو معدل الاستهلاك، فتبقى الفترات السابقة بمسافتها وقيمتها، وتُجمع كلها في المجموع.',
    cost_km_label: 'قراءة العداد الآن (كم)', cost_km_btn: 'تحديث العداد',
    total_life: 'المجموع منذ امتلاك السيارة', total_line: '{d} كم · {l} لتر',
    rate_same: 'السعر والمعدل لم يتغيّرا، فلا حاجة لفترة جديدة. حدّثتُ العداد إلى {k} كم.', rate_same_nokm: 'السعر والمعدل لم يتغيّرا، فلا حاجة لفترة جديدة. لتحديث المسافة، حدّث العداد.',
    rate_before: 'الفترة الجديدة يجب أن تبدأ بعد بداية آخر فترة ({k} كم)، حتى لا تتغيّر مسافة الفترات السابقة.',
    rate_bumped: 'تم الحفظ ✓ وحدّثتُ العداد إلى {k} كم.',
    export_hint: 'ملف النسخة ينتهي بـ ‎.json، وهو ليس للفتح بالنقر عليه ولا يحتاج أي برنامج. احتفظ به كما هو، وعلى الجهاز الآخر افتح AutoCare ← «النقل» ← «استيراد نسخة» واختر الملف من مجلد التنزيلات.',
    export_name: 'AutoCare-sauvegarde',
    c_dist: 'المسافة المحسوبة', c_litres: 'الوقود المستهلك', c_cost: 'تكلفة الوقود', c_perkm: 'تكلفة الكيلومتر',
    c_since: 'منذ العداد {k} كم', c_to: 'حتى العداد الحالي {k} كم', c_now: 'حاليًا {v} لكل 100 كم', c_avg_rate: 'بمعدل {v} لتر/100 كم',
    rate_add: 'فترة جديدة (تغيّر السعر أو المعدل)', rate_edit: 'تعديل الفترة', rate_first: 'الفترة الأولى: من أين يبدأ الحساب؟',
    rate_start: 'تبدأ من العداد (كم)', rate_val: 'معدل الاستهلاك (لتر/100 كم)',
    rate_start_first: 'اكتب عداد يوم امتلاكك للسيارة، أو 0 للحساب من أول كيلومتر.',
    rate_start_next: 'عادةً العداد الحالي ({k} كم)، أي يوم تغيّر السعر أو المعدل.',
    use_measured: 'استعمل المعدل المقاس من التعبئات ({v})',
    rate_none: 'لم تُضف أي فترة بعد. أضف الفترة الأولى في النموذج أسفله.',
    period_range: 'من {a} إلى {b} كم', period_dist: '{d} كم مقطوعة', period_current: 'الفترة الحالية', period_future: 'لم تبدأ بعد',
    rate_line: '{r} لتر/100 كم × {p} للتر', rate_res: '{l} لتر', rate_dup: 'توجد فترة أخرى تبدأ من العداد نفسه. عدّلها بدل إضافة فترة جديدة.',
    fuel_per100: '≈ {v} لكل 100 كم', rate_from_period: 'معدل الفترة الحالية',
    print_title: 'سجل صيانة', unit_km: 'كم', unit_month: 'شهر', months_n: '{n} شهر', km_n: '{n} كم'
  },
  fr: {
    subtitle: 'Suivi de votre véhicule, sur téléphone et ordinateur',
    nav_home: 'Accueil', nav_maint: 'Entretien', nav_alerts: 'Alertes', nav_fuel: 'Carburant', nav_docs: 'Papiers', nav_cars: 'Véhicules', nav_backup: 'Transfert',
    home_title: 'Tableau de bord', shown_car: 'Véhicule affiché', m_km: 'Kilométrage actuel', update_km: 'Mettre à jour',
    m_alerts: 'Alertes à suivre', m_fuel: 'Consommation moyenne', cost_year: 'Dépenses enregistrées en {y}', cost_sub: 'Entretien {m} · Papiers {d}', cost_sub_f: ' · Pleins {f}', life_title: "⛽ Carburant depuis l'achat (selon la distance)", life_sub: '{l} L · {d} km parcourus, du compteur {a} à {b} km', cost_none: 'Aucun entretien ni papier avec prix en {y}.',
    alerts_sub: '{o} en retard · {s} bientôt', new_km: 'Nouveau kilométrage (km)', save: 'Enregistrer', cancel: 'Annuler',
    next_due: 'Prochaines échéances', see_all: 'Tout voir',
    maint_add: 'Enregistrer un entretien', maint_edit: "Modifier l'entretien", part: 'Pièce / opération', brand: 'Marque / référence', date: 'Date',
    km_at: 'Kilométrage (km)', part_price: 'Prix de la pièce (DA)', labour: "Main-d'œuvre (DA)",
    next_title: 'Prochaine échéance', int_km: 'Tous les … km', int_months: 'Tous les … mois', next_km: 'Prochain à (km)', next_date: 'Prochaine date',
    next_hint: "Indiquez l'intervalle (km ou mois) : l'échéance se calcule toute seule, et reste modifiable. Référez-vous au carnet du véhicule ou à votre mécanicien.",
    part_hint_prev: 'Dernière fois : {d} à {k} km{i}', part_hint_int: ', intervalle {v}',
    notes: 'Notes', history: 'Historique des entretiens', print: 'Imprimer / PDF', search: "Rechercher dans l'historique…", total_n: '{n} opération(s) · Total {t}',
    alerts_title: 'Alertes et échéances', alerts_hint: "« Bientôt » s'affiche {k} km ou {d} jours avant, et {dd} jours avant pour les papiers. Modifiable dans « Transfert ».",
    alerts_explain: "Rouge : échéance dépassée · Orange : bientôt · Vert : à l'heure. Le bouton « Enregistrer » ouvre le formulaire d'entretien pour cette pièce : enregistrez-le et l'alerte disparaît.",
    f_all: 'Tout', f_over: 'En retard', f_soon: 'Bientôt', f_none: 'Rien dans cette sélection.',
    guide_line: '📘 Repère général : {g}', guide_note: "Repères du plan d'entretien PSA des moteurs BlueHDi (même plateforme que le Berlingo) ; sans durée dans ce plan, c'est un contrôle. En Algérie, les « conditions sévères » (poussière, qualité du carburant) s'appliquent souvent : visez la valeur basse. Vos propres échéances restent celles que vous saisissez.",
    g_oil: 'tous les 15 000 à 25 000 km ou 1 an (conditions sévères : 15 000 km)', g_air: 'tous les 30 000 à 50 000 km ou 4 ans', g_fuel: 'tous les 30 000 à 50 000 km ou 4 ans',
    g_cabin: 'tous les 15 000 à 25 000 km, ou 1 à 2 ans',
    g_pads: 'pas de durée fixe : selon l\'usure, contrôle à chaque révision', g_steer: 'pas de vidange prévue : niveau contrôlé à chaque révision', g_tyres: 'pas de durée fixe : selon l\'usure, contrôlez la pression régulièrement', g_washer: 'contrôlez le niveau chaque mois', g_battery: 'pas de durée fixe : contrôlez la charge, surtout avant l\'hiver', g_brake: 'tous les 2 ans', g_belt: 'tous les 165 000 à 175 000 km ou 10 ans', g_cool: 'contrôle à 120 000–125 000 km ou 4 ans, puis chaque année',
    free_label: 'Gratuit (sans prix)', free_tag: 'gratuit', set_doc_days: 'Alerte papiers avant (jours)',
    km_jump: 'Grand saut du compteur : de {a} à {b} km (+{d} km). Le chiffre est-il correct ?',
    car_dup: "Ce véhicule existe déjà (même immatriculation). Choisissez-le dans la liste au lieu de l'ajouter.", car_dup_name: "Ce véhicule existe déjà (même nom et motorisation). Choisissez-le dans la liste au lieu de l'ajouter.",
    car_pick_label: 'Véhicule affiché', part_all: 'Toutes les pièces',
    ics_btn: '📅 Ajouter au calendrier', ics_none: 'Aucune échéance datée à ajouter.', ics_done: 'Fichier calendrier créé. Ouvrez-le pour ajouter les échéances à votre agenda.',
    st_over: 'En retard', st_soon: 'Bientôt', st_ok: "À l'heure", st_today: "Aujourd'hui",
    left_km: 'Reste {n} km', over_km: 'Dépassé de {n} km', left_days: 'Reste {n} j', over_days: 'En retard de {n} j',
    done_btn: 'Enregistrer', renew_btn: 'Renouveler', due_at: 'à {k} km', due_on: 'le {d}',
    fuel_add: 'Ajouter un plein', fuel_edit: 'Modifier le plein', litres: 'Quantité (litres)', litre_price: 'Prix du litre (DA)', full_tank: 'Plein complet',
    full_hint: 'La consommation se calcule entre deux pleins complets. Décochez pour un plein partiel.',
    fuel_history: 'Historique carburant', fuel_stats: 'Total {l} L · {c} · Moyenne {a} L/100 km', partial: 'partiel',
    doc_add: 'Ajouter un papier', doc_edit: 'Modifier le papier', doc_type: 'Type', doc_label: 'Détail (facultatif)', doc_start: 'Début (facultatif)',
    doc_expiry: "Date d'expiration", doc_cost: 'Coût (DA)', doc_list: 'Papiers du véhicule', expires: 'Expire le {d}',
    dt_assurance: 'Assurance', dt_controle: 'Contrôle technique', dt_vignette: 'Vignette', dt_cartegrise: 'Carte grise',
    dt_permis: 'Permis de conduire', dt_extincteur: 'Extincteur', dt_autre: 'Autre',
    car_add: 'Ajouter un véhicule', car_edit: 'Modifier le véhicule', car_name: 'Marque et modèle', car_engine: 'Motorisation', car_reg: 'Immatriculation (facultatif)',
    car_km: 'Kilométrage actuel (km)', car_date: 'Date du relevé', cars_title: 'Mes véhicules', choose: 'Choisir', active: 'Affiché',
    edit: 'Modifier', del: 'Supprimer', empty: 'Aucun enregistrement.', no_alerts: "Aucune échéance. Indiquez une « prochaine échéance » dans l'entretien, ou ajoutez un papier avec date d'expiration.",
    transfer_title: 'Transfert entre téléphone et ordinateur',
    transfer_intro: "Chaque appareil garde ses propres données. Pour les transférer, exportez une sauvegarde sur un appareil et importez-la sur l'autre. L'import fusionne : il ajoute le nouveau, garde le plus récent et n'efface rien de l'autre appareil.",
    export_btn: '📤 Exporter / envoyer', import_btn: '📥 Importer une sauvegarde', import_replace: 'Remplacer toutes les données au lieu de fusionner',
    import_replace_hint: "À cocher seulement pour rendre cet appareil identique au fichier.",
    last_backup: 'Dernier export depuis cet appareil : {d}', never_backup: "Aucun export depuis cet appareil.",
    howto_title: 'Comment transférer ?', howto_p2c: 'Du téléphone vers l\'ordinateur', howto_c2p: "De l'ordinateur vers le téléphone",
    p2c: ['Téléphone : « Transfert » → « Exporter / envoyer ».', "Envoyez-vous le fichier : e-mail, WhatsApp (à vous-même), Quick Share / Bluetooth ou Google Drive.", "Ordinateur : téléchargez le fichier, ouvrez AutoCare → « Transfert » → « Importer » et choisissez le fichier."],
    c2p: ['Ordinateur : « Exporter / envoyer » (le fichier va dans Téléchargements).', 'Envoyez-le au téléphone (e-mail, WhatsApp Web, Google Drive ou câble USB).', 'Téléphone : AutoCare → « Transfert » → « Importer » et choisissez le fichier.'],
    howto_note: "Conseil : exportez après chaque série de modifications importantes et gardez le dernier fichier en lieu sûr. Si les données du navigateur sont effacées, tout se récupère depuis ce fichier.",
    settings_title: "Réglages des alertes", set_km: 'Alerter avant (km)', set_days: 'Alerter avant (jours)',
    storage_ok: 'Protection : le navigateur a accepté de ne pas effacer ces données automatiquement.', storage_no: "Le navigateur ne garantit pas la conservation. Exportez régulièrement.",
    data_title: 'Gestion des données', counts: '{c} véhicule(s) · {m} entretien(s) · {f} plein(s) · {d} papier(s)', reset_btn: 'Effacer toutes les données de cet appareil',
    footer: 'AutoCare — données conservées sur votre appareil',
    backup_now: 'Exporter', backup_warn_never: "Aucune sauvegarde exportée. Exportez-en une pour protéger vos données et les transférer.",
    backup_warn_old: 'Dernière sauvegarde il y a {n} jours, avec des ajouts depuis.',
    update_ready: "Une nouvelle version de l'application est disponible.", update_btn: 'Mettre à jour',
    saved: 'Enregistré ✓', deleted: 'Supprimé', km_updated: 'Kilométrage mis à jour',
    c_del_car: 'Supprimer ce véhicule et tous ses entretiens, pleins et papiers ?', c_keep_one: 'Conservez au moins un véhicule.',
    c_del: 'Supprimer cet enregistrement ?', c_reset: "Effacer définitivement toutes les données AutoCare de cet appareil ? Exportez d'abord une sauvegarde.",
    c_replace: 'Remplacer toutes les données de cet appareil par le fichier ?',
    imp_orphan: "Le fichier contient {n} enregistrement(s) du véhicule « {from} », supprimé de cet appareil. Les ajouter à votre véhicule affiché « {to} » ?", imp_bad: "Ce fichier n'est pas une sauvegarde AutoCare valide.", imp_done: 'Import terminé : {a} nouveau(x), {u} mis à jour.', imp_replaced: 'Données remplacées par le fichier.',
    km_lower: 'Ce kilométrage est inférieur au compteur actuel ({k} km). Continuer ?', exported: "Sauvegarde créée. Elle s'ouvre avec « Importer » dans AutoCare, pas par double-clic.",
    cost_title: 'Coût du carburant selon la distance',
    cost_intro: "Carburant consommé depuis l'achat : km parcourus × consommation × prix du litre. Quand vous roulez, mettez seulement le compteur à jour. N'ajoutez une période que si le prix ou la consommation change : les périodes précédentes gardent leur distance et leur coût, et tout s'additionne dans le total.",
    cost_km_label: 'Compteur actuel (km)', cost_km_btn: 'Mettre à jour',
    total_life: "Total depuis l'achat", total_line: '{d} km · {l} L',
    rate_same: 'Prix et consommation inchangés : pas de nouvelle période. Compteur mis à jour à {k} km.', rate_same_nokm: 'Prix et consommation inchangés : pas de nouvelle période. Mettez plutôt le compteur à jour.',
    rate_before: 'La nouvelle période doit commencer après le début de la dernière ({k} km), pour ne pas changer les distances précédentes.',
    rate_bumped: 'Enregistré ✓ Compteur mis à jour à {k} km.',
    export_hint: "Le fichier de sauvegarde (.json) ne s'ouvre pas par double-clic et ne demande aucun programme. Gardez-le tel quel ; sur l'autre appareil, ouvrez AutoCare → « Transfert » → « Importer » et choisissez-le dans Téléchargements.",
    export_name: 'AutoCare-sauvegarde',
    c_dist: 'Distance calculée', c_litres: 'Carburant consommé', c_cost: 'Coût du carburant', c_perkm: 'Coût au km',
    c_since: 'depuis {k} km', c_to: "jusqu'au compteur actuel {k} km", c_now: 'Actuellement {v} aux 100 km', c_avg_rate: 'soit {v} L/100 km',
    rate_add: 'Nouvelle période (prix ou consommation)', rate_edit: 'Modifier la période', rate_first: 'Première période : à partir de quel kilométrage ?',
    rate_start: 'À partir du compteur (km)', rate_val: 'Consommation (L/100 km)',
    rate_start_first: "Kilométrage le jour de l'achat, ou 0 pour compter depuis le premier km.",
    rate_start_next: "En général le compteur actuel ({k} km), le jour où le prix ou la consommation a changé.",
    use_measured: 'Utiliser la consommation mesurée ({v})',
    rate_none: 'Aucune période. Ajoutez la première avec le formulaire ci-dessous.',
    period_range: 'De {a} à {b} km', period_dist: '{d} km parcourus', period_current: 'Période en cours', period_future: 'Pas encore commencée',
    rate_line: '{r} L/100 km × {p} le litre', rate_res: '{l} L', rate_dup: 'Une autre période commence au même kilométrage. Modifiez-la plutôt.',
    fuel_per100: '≈ {v} aux 100 km', rate_from_period: 'consommation de la période',
    print_title: "Carnet d'entretien", unit_km: 'km', unit_month: 'mois', months_n: '{n} mois', km_n: '{n} km'
  }
};
let lang = localStorage.getItem(LANG_KEY) || 'ar';
function t(key, vars) {
  let s = (T[lang] && T[lang][key]) ?? T.fr[key] ?? key;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  // espace insécable dans « 30 000 » : sinon, en arabe, les deux moitiés du nombre s'inversent
  if (typeof s === 'string') s = s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00A0');
  return s;
}
const locale = () => lang === 'ar' ? 'fr-DZ' : 'fr-FR'; // chiffres latins dans les deux langues
/* Nombres : espace insécable entre les milliers (400 000), virgule décimale (6,5). */
const GROUP = '\u00A0';
const groupInt = i => i.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP);
function fmtFixed(n, dec) { const v = Number(n) || 0; const [i, d] = Math.abs(v).toFixed(dec).split('.'); return (v < 0 ? '-' : '') + groupInt(i) + (d ? ',' + d : ''); }
function fmtNum(n, maxDec = 2) { const v = Number(n) || 0; let [i, d] = Math.abs(v).toFixed(maxDec).split('.'); d = (d || '').replace(/0+$/, ''); return (v < 0 ? '-' : '') + groupInt(i) + (d ? ',' + d : ''); }
const num = n => fmtNum(n);
/* Champs numériques : mise en forme pendant la saisie, lecture sans espaces. */
function parseNum(str) { const t0 = String(str ?? '').replace(/[\s\u00A0\u202F]/g, '').replace(',', '.'); if (t0 === '') return null; const n = Number(t0); return Number.isFinite(n) ? n : null; }
function fmtInputStr(raw, dec) {
  let s = String(raw).replace(/[^\d,.]/g, '');
  if (!dec) s = s.replace(/[.,]/g, '');
  else { s = s.replace(/\./g, ','); const k = s.indexOf(','); if (k >= 0) s = s.slice(0, k + 1) + s.slice(k + 1).replace(/,/g, '').slice(0, 3); }
  let [i, d] = s.split(','); i = groupInt(i.replace(/^0+(?=\d)/, ''));
  return d !== undefined ? (i || '0') + ',' + d : i;
}
const isDecInput = el => el.inputMode === 'decimal';
const getN = id => parseNum($(id).value);
function setN(id, v) { const el = $(id); el.value = (v === null || v === undefined || v === '') ? '' : fmtInputStr(String(v).replace('.', ','), isDecInput(el)); }
document.addEventListener('input', e => {
  const el = e.target; if (!el.classList || !el.classList.contains('num')) return;
  const pos = el.selectionStart ?? el.value.length, before = el.value.slice(0, pos).replace(/[^\d,.]/g, '').length;
  const f = fmtInputStr(el.value, isDecInput(el));
  if (f !== el.value) { el.value = f; let c = 0, i = 0; while (i < f.length && c < before) { if (/[\d,]/.test(f[i])) c++; i++; } try { el.setSelectionRange(i, i); } catch (_) { } }
}, true);
const money = n => num(n) + (lang === 'ar' ? ' دج' : ' DA');
const partLabel = p => lang === 'ar' && PARTS_AR[p] ? `${PARTS_AR[p]} (\u2068${p}\u2069)` : p; // isolation bidi du français
const partHtml = p => lang === 'ar' && PARTS_AR[p] ? `${esc(PARTS_AR[p])} <span class="fr" dir="ltr">${esc(p)}</span>` : esc(p);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- données ---------- */
function defaultData() {
  return {
    app: 'AutoCare', version: DATA_VERSION,
    cars: [{ id: 'berlingo', name: 'Citroën Berlingo 2018', engine: '1.6 HDi', reg: '', km: 400000, kmDate: today(), updatedAt: 1 }],
    maintenance: [], fuel: [], documents: [], fuelRates: [],
    parts: Object.keys(PARTS_AR), activeCar: 'berlingo', deleted: {},
    settings: { alertKm: 1000, alertDays: 30, docDays: 7 }, lastExport: null, lastChange: null
  };
}
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const str = (v, max = 300) => String(v ?? '').slice(0, max);
const numOr = (v, d = 0) => { if (v === null || v === undefined || v === '') return d; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d; };
const numOrNull = v => (v === null || v === undefined || v === '') ? null : (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);
const dateOr = (v, d = null) => isISO(v) ? v : d;
const ts = v => Number.isFinite(Number(v)) ? Number(v) : 1;

/* Nettoie et met au format v2 n'importe quelle donnée (ancienne version ou fichier importé). */
function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cars)) throw new Error('invalid');
  const d = defaultData();
  d.cars = raw.cars.filter(c => c && ID_RE.test(c.id)).map(c => ({
    id: c.id, name: str(c.name, 120) || 'Véhicule', engine: str(c.engine, 80), reg: str(c.reg, 40),
    km: numOr(c.km), kmDate: dateOr(c.kmDate, today()), kmFix: numOr(c.kmFix), updatedAt: ts(c.updatedAt)
  }));
  if (!d.cars.length) throw new Error('invalid');
  const carIds = new Set(d.cars.map(c => c.id));
  d.maintenance = (Array.isArray(raw.maintenance) ? raw.maintenance : []).filter(m => m && ID_RE.test(m.id) && isISO(m.date)).map(m => ({
    id: m.id, carId: carIds.has(m.carId) ? m.carId : d.cars[0].id, part: str(m.part, 120), brand: str(m.brand, 120),
    date: m.date, km: numOr(m.km), partPrice: numOr(m.partPrice), labour: numOr(m.labour),
    intervalKm: numOrNull(m.intervalKm), intervalMonths: numOrNull(m.intervalMonths),
    nextKm: numOrNull(m.nextKm), nextDate: dateOr(m.nextDate), notes: str(m.notes, 2000), free: m.free === true, updatedAt: ts(m.updatedAt)
  }));
  d.fuel = (Array.isArray(raw.fuel) ? raw.fuel : []).filter(f => f && ID_RE.test(f.id) && isISO(f.date)).map(f => ({
    id: f.id, carId: carIds.has(f.carId) ? f.carId : d.cars[0].id, date: f.date, km: numOr(f.km),
    litres: numOr(f.litres), price: numOr(f.price), full: f.full !== false, updatedAt: ts(f.updatedAt)
  }));
  d.documents = (Array.isArray(raw.documents) ? raw.documents : []).filter(x => x && ID_RE.test(x.id) && isISO(x.expiry)).map(x => ({
    id: x.id, carId: carIds.has(x.carId) ? x.carId : d.cars[0].id, type: DOC_TYPES.includes(x.type) ? x.type : 'autre',
    label: str(x.label, 120), start: dateOr(x.start), expiry: x.expiry, cost: numOr(x.cost), notes: str(x.notes, 2000), updatedAt: ts(x.updatedAt)
  }));
  d.fuelRates = (Array.isArray(raw.fuelRates) ? raw.fuelRates : []).filter(r => r && ID_RE.test(r.id)).map(r => ({
    id: r.id, carId: carIds.has(r.carId) ? r.carId : d.cars[0].id, startKm: numOr(r.startKm), rate: numOr(r.rate), price: numOr(r.price),
    note: str(r.note, 300), updatedAt: ts(r.updatedAt)
  }));
  const parts = Array.isArray(raw.parts) ? raw.parts.map(p => str(p, 120).trim()).filter(Boolean) : [];
  d.parts = [...new Set([...Object.keys(PARTS_AR), ...parts])];
  d.activeCar = carIds.has(raw.activeCar) ? raw.activeCar : d.cars[0].id;
  d.deleted = {};
  if (raw.deleted && typeof raw.deleted === 'object') for (const [k, v] of Object.entries(raw.deleted)) if (ID_RE.test(k)) d.deleted[k] = ts(v);
  const s = raw.settings || {};
  d.settings = { alertKm: numOr(s.alertKm, 1000), alertDays: numOr(s.alertDays, 30), docDays: numOr(s.docDays, 7) };
  d.lastExport = Number.isFinite(raw.lastExport) ? raw.lastExport : null;
  d.lastChange = Number.isFinite(raw.lastChange) ? raw.lastChange : null;
  return d;
}

let data;
try { const raw = JSON.parse(localStorage.getItem(STORE_KEY)); data = raw ? normalize(raw) : defaultData(); }
catch (e) { data = defaultData(); }

function persist(changed = true) {
  if (changed) data.lastChange = now();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
  catch (e) { alert('Stockage plein / التخزين ممتلئ'); }
  if (changed && window.onDataChanged) window.onDataChanged();
}
function commit(msg) { persist(true); render(); if (msg) toast(msg); requestPersistentStorage(); }
const car = () => data.cars.find(c => c.id === data.activeCar) || data.cars[0];
function bumpKm(c, km, date) { if (km > c.km) { c.km = km; c.kmDate = date || today(); c.updatedAt = now(); } }
/* Compteur saisi à la main : une baisse est une correction, elle doit l'emporter lors des fusions. */
function setKm(c, km) { if (km < c.km) c.kmFix = now(); c.km = km; c.kmDate = today(); c.updatedAt = now(); }
function markDeleted(id) { data.deleted[id] = now(); }

/* ---------- fusion de deux sauvegardes ---------- */
const RECS = ['maintenance', 'fuel', 'documents', 'fuelRates'];
/* Enregistrements d'un véhicule supprimé sur cet appareil : sans cela ils seraient perdus à l'import.
   Ceux déjà présents gardent leur véhicule ; les nouveaux vont au véhicule affiché si l'utilisateur accepte. */
function adoptOrphans(local, incoming) {
  const localCars = new Set(local.cars.map(c => c.id));
  const orphanCars = incoming.cars.filter(c => !localCars.has(c.id) && local.deleted[c.id] && local.deleted[c.id] >= c.updatedAt);
  if (!orphanCars.length) return;
  const orphanIds = new Set(orphanCars.map(c => c.id)), localRec = new Map();
  for (const k of RECS) for (const r of local[k]) localRec.set(r.id, r);
  const fresh = [];
  for (const k of RECS) for (const r of incoming[k]) {
    if (!orphanIds.has(r.carId)) continue;
    const mine = localRec.get(r.id);
    if (mine) r.carId = mine.carId;
    else if (!(local.deleted[r.id] >= r.updatedAt)) fresh.push(r);
  }
  const target = local.cars.find(c => c.id === local.activeCar) || local.cars[0];
  if (fresh.length && confirm(t('imp_orphan', { n: fresh.length, from: orphanCars.map(c => c.name).join('، '), to: target.name })))
    fresh.forEach(r => { r.carId = target.id; });
}
function mergeInto(local, incoming) {
  adoptOrphans(local, incoming);
  const before = new Map(), mineCars = new Map(local.cars.map(c => [c.id, { ...c }]));
  for (const coll of ['cars', ...RECS]) for (const r of local[coll]) before.set(coll + ':' + r.id, r.updatedAt);
  const deleted = { ...local.deleted };
  for (const [k, v] of Object.entries(incoming.deleted)) deleted[k] = Math.max(deleted[k] || 0, v);
  for (const coll of ['cars', 'maintenance', 'fuel', 'documents', 'fuelRates']) {
    const map = new Map(local[coll].map(r => [r.id, r]));
    for (const r of incoming[coll]) {
      const mine = map.get(r.id);
      if (!mine || r.updatedAt > mine.updatedAt) map.set(r.id, r);
    }
    local[coll] = [...map.values()].filter(r => !(deleted[r.id] && deleted[r.id] >= r.updatedAt));
  }
  if (!local.cars.length) local.cars = incoming.cars.slice(0, 1);
  const carIds = new Set(local.cars.map(c => c.id));
  for (const coll of ['maintenance', 'fuel', 'documents', 'fuelRates']) local[coll] = local[coll].filter(r => carIds.has(r.carId));
  for (const c of local.cars) { // le compteur garde la plus grande valeur connue
    // (sauf si le compteur a été corrigé à la baisse : la dernière correction l'emporte)
    const seen = [mineCars.get(c.id), incoming.cars.find(x => x.id === c.id)].filter(Boolean);
    const fix = Math.max(...seen.map(x => x.kmFix || 0)), ok = seen.filter(x => (x.kmFix || 0) === fix);
    const best = ok.reduce((a, b) => b.km > a.km || (b.km === a.km && b.kmDate > a.kmDate) ? b : a);
    c.km = best.km; c.kmDate = best.kmDate; c.kmFix = fix;
  }
  local.deleted = deleted;
  local.parts = [...new Set([...local.parts, ...incoming.parts])];
  if (!carIds.has(local.activeCar)) local.activeCar = local.cars[0].id;
  // compter ce qui a vraiment été gardé (pas ce que contenait le fichier)
  let added = 0, updated = 0;
  for (const coll of ['cars', ...RECS]) for (const r of local[coll]) {
    const k = coll + ':' + r.id;
    if (!before.has(k)) added++; else if (before.get(k) !== r.updatedAt) updated++;
  }
  return { added, updated };
}

/* ---------- calculs ---------- */
const keyOf = s => String(s || '').trim().toLowerCase();
/* Recherche tolérante : sans accents, sans casse, arabe normalisé (hamza, ta marbouta, tashkil). */
const normText = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
/* Repères généraux (plan PSA BlueHDi) selon le nom de la pièce. */
const GUIDES = [[/huile moteur|^vidange/, 'g_oil'], [/filtre a huile/, 'g_oil'], [/filtre a air/, 'g_air'], [/filtre a (carburant|gasoil|gazole)/, 'g_fuel'],
  [/habitacle|pollen/, 'g_cabin'], [/liquide de frein/, 'g_brake'], [/courroie|kit de distribution/, 'g_belt'], [/refroidissement/, 'g_cool'],
  [/plaquette/, 'g_pads'], [/direction assistee|huile de direction/, 'g_steer'], [/^pneu/, 'g_tyres'], [/lave-?glace/, 'g_washer'], [/^batterie/, 'g_battery']];
const guideFor = part => { const n = normText(part); const g = GUIDES.find(([re]) => re.test(n)); return g ? t(g[1]) : ''; };
/* Intervalles par défaut choisis par l'utilisateur (vidange : +10 000 km, 3 mois). */
const DEFAULT_INT = [[/huile moteur|filtre a huile/, 10000, 3]];
const defaultInt = part => { const n = normText(part); const d = DEFAULT_INT.find(([re]) => re.test(n)); return d ? { km: d[1], months: d[2] } : null; };
/* Garde-fou : un saut de plus de 30 000 km d'un coup est sans doute une faute de frappe. */
function kmOk(c, km) { return !(km > c.km + 30000) || confirm(t('km_jump', { a: num(c.km), b: num(km), d: num(km - c.km) })); }
function statusFor(remKm, remDays, days) {
  const S = data.settings; if (days === undefined) days = S.alertDays;
  if ((remKm !== null && remKm <= 0) || (remDays !== null && remDays < 0)) return 'over';
  if ((remKm !== null && remKm <= S.alertKm) || (remDays !== null && remDays <= days)) return 'soon';
  return 'ok';
}
/* Une seule échéance par pièce : celle du dernier entretien de cette pièce. */
function dueItems(c) {
  const items = [], latest = new Map(), nowD = today();
  for (const m of data.maintenance.filter(m => m.carId === c.id)) {
    const k = keyOf(m.part), cur = latest.get(k);
    if (!cur || m.date > cur.date || (m.date === cur.date && m.km >= cur.km)) latest.set(k, m);
  }
  for (const m of latest.values()) {
    if (m.nextKm === null && !m.nextDate) continue;
    const remKm = m.nextKm !== null ? m.nextKm - c.km : null;
    const remDays = m.nextDate ? daysBetween(nowD, m.nextDate) : null;
    items.push({ kind: 'm', rec: m, title: partLabel(m.part), html: partHtml(m.part), remKm, remDays, status: statusFor(remKm, remDays) });
  }
  const latestDoc = new Map();
  for (const d of data.documents.filter(d => d.carId === c.id)) {
    const k = d.type + '|' + keyOf(d.label), cur = latestDoc.get(k);
    if (!cur || d.expiry > cur.expiry) latestDoc.set(k, d);
  }
  for (const d of latestDoc.values()) {
    const remDays = daysBetween(nowD, d.expiry);
    items.push({ kind: 'd', rec: d, title: docTitle(d), html: esc(docTitle(d)), remKm: null, remDays, status: statusFor(null, remDays, data.settings.docDays) });
  }
  const rank = { over: 0, soon: 1, ok: 2 };
  const urgency = i => Math.min(i.remDays ?? 1e9, i.remKm !== null ? i.remKm / 50 : 1e9); // ~50 km/jour pour comparer
  return items.sort((a, b) => rank[a.status] - rank[b.status] || urgency(a) - urgency(b));
}
const docTitle = d => t('dt_' + d.type) + (d.label ? ' — ' + d.label : '');
function fuelStats(fs) { // méthode plein à plein
  const sorted = fs.slice().sort((a, b) => a.km - b.km || a.date.localeCompare(b.date));
  const per = new Map(); let lastFull = null, acc = 0, sumL = 0, sumKm = 0;
  for (const f of sorted) {
    acc += f.litres;
    if (f.full) {
      if (lastFull && f.km > lastFull.km) { const dist = f.km - lastFull.km; per.set(f.id, acc / dist * 100); sumL += acc; sumKm += dist; }
      lastFull = f; acc = 0;
    }
  }
  return { per, avg: sumKm > 0 ? sumL / sumKm * 100 : null };
}
const maintCost = m => m.partPrice + m.labour;
// année d'un papier : sa date de début, sinon l'année où il a été enregistré
const docYear = d => d.start ? d.start.slice(0, 4) : String(new Date(d.updatedAt > 1 ? d.updatedAt : Date.now()).getFullYear());
/* Coût selon la distance : chaque période garde son prix et sa consommation. */
function costPeriods(c) {
  const ps = data.fuelRates.filter(r => r.carId === c.id).sort((a, b) => a.startKm - b.startKm);
  const rows = ps.map((r, i) => {
    const next = ps[i + 1], end = next ? next.startKm : c.km;
    const dist = Math.max(0, Math.min(end, c.km) - r.startKm), litres = dist * r.rate / 100;
    return { r, end, dist, litres, cost: litres * r.price, future: r.startKm > c.km, current: !next && r.startKm <= c.km };
  });
  const tot = rows.reduce((a, x) => ({ dist: a.dist + x.dist, litres: a.litres + x.litres, cost: a.cost + x.cost }), { dist: 0, litres: 0, cost: 0 });
  const cur = rows.slice().reverse().find(x => !x.future) || null;
  return { rows, tot, cur, start: ps.length ? ps[0].startKm : null };
}

/* ---------- affichage ---------- */
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('language').value = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('maintSearch').placeholder = t('search');
  $('docType').innerHTML = DOC_TYPES.map(x => `<option value="${x}">${esc(t('dt_' + x))}</option>`).join('');
  $('stepsP2C').innerHTML = t('p2c').map(s => `<li>${esc(s)}</li>`).join('');
  $('stepsC2P').innerHTML = t('c2p').map(s => `<li>${esc(s)}</li>`).join('');
  render();
  if (typeof resetRate === 'function' && $('rateId') && !$('rateId').value) resetRate();
}

function render() {
  const c = car();
  $('homeCar').innerHTML = data.cars.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  $('homeCar').value = c.id;
  $('currentCar').textContent = [c.name, c.engine, c.reg].filter(Boolean).join(' · ');
  $('dashKm').textContent = num(c.km) + ' km';
  const due = dueItems(c), over = due.filter(i => i.status === 'over').length, soon = due.filter(i => i.status === 'soon').length;
  $('dashAlerts').textContent = over + soon;
  $('dashAlerts').style.color = over ? 'var(--red)' : soon ? 'var(--orange)' : 'var(--green)';
  $('dashAlertsSub').textContent = t('alerts_sub', { o: over, s: soon });
  const fs = data.fuel.filter(f => f.carId === c.id), st = fuelStats(fs);
  const cp = costPeriods(c);
  $('dashFuel').textContent = st.avg !== null ? fmtFixed(st.avg, 1) : cp.cur ? fmtFixed(cp.cur.r.rate, 1) : '—';
  $('dashFuelSub').textContent = cp.cur ? t('fuel_per100', { v: money(cp.cur.r.rate * cp.cur.r.price) }) : '';
  const y = String(new Date().getFullYear());
  const mY = data.maintenance.filter(m => m.carId === c.id && m.date.startsWith(y)).reduce((s, m) => s + maintCost(m), 0);
  const fY = fs.filter(f => f.date.startsWith(y)).reduce((s, f) => s + f.litres * f.price, 0);
  const dY = data.documents.filter(d => d.carId === c.id && docYear(d) === y).reduce((s, d) => s + d.cost, 0);
  $('dashCostLabel').textContent = t('cost_year', { y });
  $('dashCost').textContent = money(mY + fY + dY);
  $('dashCostSub').textContent = (mY + fY + dY) ? t('cost_sub', { m: money(mY), d: money(dY) }) + (fY ? t('cost_sub_f', { f: money(fY) }) : '') : t('cost_none', { y });
  // coût du carburant calculé selon la distance (périodes de la page Carburant)
  $('lifeCard').classList.toggle('hidden', !cp.rows.length);
  if (cp.rows.length) {
    $('lifeTitle').textContent = t('life_title');
    $('lifeCost').textContent = money(Math.round(cp.tot.cost));
    $('lifeSub').textContent = t('life_sub', { l: fmtNum(cp.tot.litres, 1), d: num(cp.tot.dist), a: num(cp.start), b: num(c.km) });
  }
  $('homeAlerts').innerHTML = dueHtml(due.filter(i => i.status !== 'ok').concat(due.filter(i => i.status === 'ok')).slice(0, 5), true);
  const shown = alertFilter === 'all' ? due : due.filter(i => i.status === alertFilter);
  $('alertList').innerHTML = due.length && !shown.length ? `<div class="empty">${esc(t('f_none'))}</div>` : dueHtml(shown, false);
  document.querySelectorAll('#alertFilters [data-af]').forEach(b => {
    b.classList.toggle('on', b.dataset.af === alertFilter);
    const n = b.dataset.af === 'all' ? due.length : due.filter(i => i.status === b.dataset.af).length;
    b.textContent = t('f_' + b.dataset.af) + ' (' + n + ')';
  });
  $('navAlertCount').textContent = over; $('navAlertCount').classList.toggle('hidden', !over);
  $('guideNote').textContent = t('guide_note'); $('alertsExplain').textContent = t('alerts_explain');
  $('alertsHint').textContent = t('alerts_hint', { k: num(data.settings.alertKm), d: data.settings.alertDays, dd: data.settings.docDays });
  renderMaint(c); renderCost(c, st, cp); renderFuel(c, fs, st); renderDocs(c); renderCars(c); renderBackup();
  $('partsList').innerHTML = data.parts.map(p => `<option value="${esc(p)}"${lang === 'ar' && PARTS_AR[p] ? ` label="${esc(PARTS_AR[p])}"` : ''}></option>`).join('');
  $('printCar').textContent = c.name + ' — ' + t('print_title');
}

function dueHtml(items, compact) {
  if (!items.length) return `<div class="empty">${esc(t('no_alerts'))}</div>`;
  return items.map(i => {
    const parts = [];
    if (i.remKm !== null) parts.push(i.remKm > 0 ? t('left_km', { n: num(i.remKm) }) : t('over_km', { n: num(-i.remKm) }));
    if (i.remDays !== null) parts.push(i.remDays === 0 ? t('st_today') : i.remDays > 0 ? t('left_days', { n: i.remDays }) : t('over_days', { n: -i.remDays }));
    const when = [];
    if (i.kind === 'm' && i.rec.nextKm !== null) when.push(t('due_at', { k: num(i.rec.nextKm) }));
    const dd = i.kind === 'm' ? i.rec.nextDate : i.rec.expiry;
    if (dd) when.push(t('due_on', { d: fmtDate(dd) }));
    const label = { over: t('st_over'), soon: t('st_soon'), ok: t('st_ok') }[i.status];
    const btn = i.kind === 'm' ? `<button class="small" data-act="done-m" data-id="${esc(i.rec.id)}">✓ ${esc(t('done_btn'))}</button>`
      : `<button class="small" data-act="renew-d" data-id="${esc(i.rec.id)}">↻ ${esc(t('renew_btn'))}</button>`;
    const g = i.kind === 'm' ? guideFor(i.rec.part) : '';
    return `<div class="item ${i.status}"><div class="main"><div class="title">${i.kind === 'd' ? '📄 ' : '🔧 '}${i.html}</div>
      <div class="sub">${esc(when.join(' · '))}</div><div class="sub">${esc(parts.join(' · '))}</div>${g ? `<div class="guide">${esc(t('guide_line', { g }))}</div>` : ''}</div>
      <div class="side"><span class="badge b-${i.status}">${esc(label)}</span>${compact && i.status === 'ok' ? '' : `<div class="btns noprint">${btn}</div>`}</div></div>`;
  }).join('');
}

function renderMaint(c) {
  const words = normText($('maintSearch').value).split(' ').filter(Boolean), pf = $('maintPartFilter').value;
  const all = data.maintenance.filter(m => m.carId === c.id);
  const partsHere = [...new Map(all.map(m => [keyOf(m.part), m.part])).entries()].sort((a, b) => partLabel(a[1]).localeCompare(partLabel(b[1])));
  $('maintPartFilter').innerHTML = `<option value="">${esc(t('part_all'))}</option>` + partsHere.map(([k, p]) => `<option value="${esc(k)}"${k === pf ? ' selected' : ''}>${esc(partLabel(p))}</option>`).join('');
  const ms = all.filter(m => !pf || keyOf(m.part) === pf)
    .filter(m => { if (!words.length) return true; const h = normText([m.part, PARTS_AR[m.part] || '', m.brand, m.notes, fmtDate(m.date), m.free ? t('free_tag') : ''].join(' ')); return words.every(w => h.includes(w)); })
    .sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
  $('maintTotal').textContent = ms.length ? t('total_n', { n: ms.length, t: money(ms.reduce((s, m) => s + maintCost(m), 0)) }) : '';
  $('maintList').innerHTML = ms.length ? ms.map(m => {
    const next = [m.nextKm !== null ? t('due_at', { k: num(m.nextKm) }) : '', m.nextDate ? t('due_on', { d: fmtDate(m.nextDate) }) : ''].filter(Boolean).join(' · ');
    return `<div class="item"><div class="main"><div class="title">${partHtml(m.part)}</div>
      <div class="sub">${esc(fmtDate(m.date))} · <span class="ltr">${esc(num(m.km))} km</span>${m.brand ? ' · ' + esc(m.brand) : ''}</div>
      ${next ? `<div class="sub">➜ ${esc(t('next_title'))} ${esc(next)}</div>` : ''}
      ${m.notes ? `<div class="sub">${esc(m.notes)}</div>` : ''}</div>
      <div class="side"><span class="amount">${esc(m.free && !maintCost(m) ? t('free_tag') : money(maintCost(m)))}</span><div class="btns noprint">
      <button class="small secondary" data-act="edit-m" data-id="${esc(m.id)}">${esc(t('edit'))}</button>
      <button class="small danger" data-act="del-m" data-id="${esc(m.id)}">${esc(t('del'))}</button></div></div></div>`;
  }).join('') : `<div class="empty">${esc(t('empty'))}</div>`;
}

function renderCost(c, st, cp) {
  const T0 = cp.tot, metric = (label, value, sub) => `<div class="card"><div class="muted">${esc(label)}</div><div class="metric">${esc(value)}</div><div class="muted">${esc(sub || '')}</div></div>`;
  $('costMetrics').classList.toggle('hidden', !cp.rows.length);
  $('costMetrics').innerHTML = cp.rows.length ? [
    metric(t('c_dist'), num(T0.dist) + ' km', t('c_since', { k: num(cp.start) })),
    metric(t('c_litres'), fmtNum(T0.litres, 1) + ' L', T0.dist ? t('c_avg_rate', { v: fmtFixed(T0.litres / T0.dist * 100, 2) }) : ''),
    metric(t('c_cost'), money(Math.round(T0.cost)), t('c_to', { k: num(c.km) })),
    metric(t('c_perkm'), T0.dist ? money(fmtRound(T0.cost / T0.dist, 2)) : '—', cp.cur ? t('c_now', { v: money(Math.round(cp.cur.r.rate * cp.cur.r.price)) }) : '')
  ].join('') : '';
  $('rateList').innerHTML = cp.rows.length ? cp.rows.map(x => `<div class="item ${x.current ? 'ok' : ''}"><div class="main">
      <div class="title"><span class="ltr">${esc(t('period_range', { a: num(x.r.startKm), b: num(x.end) }))}</span>${x.current ? ` <span class="badge b-ok">${esc(t('period_current'))}</span>` : ''}${x.future ? ` <span class="badge b-soon">${esc(t('period_future'))}</span>` : ''}</div>
      <div class="sub">${esc(t('period_dist', { d: num(x.dist) }))} · ${esc(t('rate_line', { r: fmtNum(x.r.rate, 2), p: money(x.r.price) }))}</div>
      ${x.r.note ? `<div class="sub">${esc(x.r.note)}</div>` : ''}</div>
      <div class="side"><span class="amount">${esc(money(Math.round(x.cost)))}</span><span class="sub ltr">${esc(t('rate_res', { l: fmtNum(x.litres, 1) }))}</span><div class="btns">
      <button class="small secondary" data-act="edit-r" data-id="${esc(x.r.id)}">${esc(t('edit'))}</button>
      <button class="small danger" data-act="del-r" data-id="${esc(x.r.id)}">${esc(t('del'))}</button></div></div></div>`).join('')
    + `<div class="item total"><div class="main"><div class="title">Σ ${esc(t('total_life'))}</div><div class="sub">${esc(t('total_line', { d: num(T0.dist), l: fmtNum(T0.litres, 1) }))}</div></div>
      <div class="side"><span class="amount">${esc(money(Math.round(T0.cost)))}</span></div></div>`
    : `<div class="empty">${esc(t('rate_none'))}</div>`;
  if (document.activeElement !== $('costKmInput')) setN('costKmInput', c.km);
  const btn = $('useMeasured');
  btn.classList.toggle('hidden', st.avg === null);
  if (st.avg !== null) { btn.textContent = t('use_measured', { v: fmtFixed(st.avg, 1) }); btn.dataset.v = st.avg.toFixed(2); }
}
const fmtRound = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

function renderFuel(c, fs, st) {
  const totalL = fs.reduce((s, f) => s + f.litres, 0), totalC = fs.reduce((s, f) => s + f.litres * f.price, 0);
  $('fuelStats').textContent = fs.length ? t('fuel_stats', { l: num(totalL), c: money(totalC), a: st.avg !== null ? fmtFixed(st.avg, 1) : '—' }) : '';
  const sorted = fs.slice().sort((a, b) => b.km - a.km || b.date.localeCompare(a.date));
  $('fuelList').innerHTML = sorted.length ? sorted.map(f => {
    const con = st.per.get(f.id);
    return `<div class="item"><div class="main"><div class="title">${esc(fmtDate(f.date))} · <span class="ltr">${esc(num(f.km))} km</span></div>
      <div class="sub"><span class="ltr">${esc(num(f.litres))} L × ${esc(money(f.price))}</span>${f.full ? '' : ' · ' + esc(t('partial'))}${con ? ` · <b class="ltr">${fmtFixed(con, 1)} L/100 km</b>` : ''}</div></div>
      <div class="side"><span class="amount">${esc(money(f.litres * f.price))}</span><div class="btns">
      <button class="small secondary" data-act="edit-f" data-id="${esc(f.id)}">${esc(t('edit'))}</button>
      <button class="small danger" data-act="del-f" data-id="${esc(f.id)}">${esc(t('del'))}</button></div></div></div>`;
  }).join('') : `<div class="empty">${esc(t('empty'))}</div>`;
}

function renderDocs(c) {
  const ds = data.documents.filter(d => d.carId === c.id).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const nowD = today();
  $('docList').innerHTML = ds.length ? ds.map(d => {
    const s = statusFor(null, daysBetween(nowD, d.expiry), data.settings.docDays);
    return `<div class="item ${s}"><div class="main"><div class="title">📄 ${esc(docTitle(d))}</div>
      <div class="sub">${esc(t('expires', { d: fmtDate(d.expiry) }))}${d.cost ? ' · <span class="ltr">' + esc(money(d.cost)) + '</span>' : ''}</div>
      ${d.notes ? `<div class="sub">${esc(d.notes)}</div>` : ''}</div>
      <div class="side"><span class="badge b-${s}">${esc({ over: t('st_over'), soon: t('st_soon'), ok: t('st_ok') }[s])}</span><div class="btns">
      <button class="small secondary" data-act="edit-d" data-id="${esc(d.id)}">${esc(t('edit'))}</button>
      <button class="small danger" data-act="del-d" data-id="${esc(d.id)}">${esc(t('del'))}</button></div></div></div>`;
  }).join('') : `<div class="empty">${esc(t('empty'))}</div>`;
}

function renderCars(c) {
  const many = data.cars.length > 1;
  $('carPickWrap').classList.toggle('hidden', !many);
  if (many) { $('carPick').innerHTML = data.cars.map(x => `<option value="${esc(x.id)}">${esc(x.name)}${x.reg ? ' · ' + esc(x.reg) : ''}</option>`).join(''); $('carPick').value = c.id; }
  $('carList').innerHTML = data.cars.filter(x => !many || x.id === c.id).map(x => `<div class="item"><div class="main"><div class="title">🚙 ${esc(x.name)}</div>
    <div class="sub">${esc([x.engine, x.reg].filter(Boolean).join(' · '))}</div><div class="sub"><span class="ltr">${esc(num(x.km))} km</span> · ${esc(fmtDate(x.kmDate))}</div></div>
    <div class="side">${x.id === c.id ? `<span class="badge b-ok">${esc(t('active'))}</span>` : ''}<div class="btns">
    ${x.id === c.id ? '' : `<button class="small" data-act="pick-c" data-id="${esc(x.id)}">${esc(t('choose'))}</button>`}
    <button class="small secondary" data-act="edit-c" data-id="${esc(x.id)}">${esc(t('edit'))}</button>
    <button class="small danger" data-act="del-c" data-id="${esc(x.id)}">${esc(t('del'))}</button></div></div></div>`).join('');
}

function renderBackup() {
  $('lastBackup').textContent = data.lastExport ? t('last_backup', { d: new Date(data.lastExport).toLocaleString(locale()) }) : t('never_backup');
  setN('setKm', data.settings.alertKm); setN('setDays', data.settings.alertDays); setN('setDocDays', data.settings.docDays);
  $('dataCounts').textContent = t('counts', { c: data.cars.length, m: data.maintenance.length, f: data.fuel.length, d: data.documents.length });
  const hasData = data.maintenance.length + data.fuel.length + data.documents.length > 0;
  const safe = Math.max(data.lastExport || 0, window.lastSyncAt || 0); // copie exportée ou synchronisée
  const changedSince = data.lastChange && data.lastChange > safe;
  let msg = '';
  if (hasData && !safe) msg = t('backup_warn_never');
  else if (hasData && changedSince) { const n = Math.floor((now() - safe) / 86400000); if (n >= 14) msg = t('backup_warn_old', { n }); }
  $('backupBanner').classList.toggle('hidden', !msg);
  $('backupBannerText').textContent = msg;
}

/* ---------- navigation ---------- */
function showPage(p) {
  document.querySelectorAll('.page').forEach(x => x.classList.toggle('hidden', x.id !== p));
  document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('active', x.dataset.page === p));
  // formulaires vides : reprendre le compteur et le prix les plus récents
  if (p === 'maintenance' && !$('maintId').value && !val('part')) resetMaint();
  if (p === 'fuel') { if (!$('fuelId').value && !val('fuelKm')) resetFuel(); if (!$('rateId').value) resetRate(); }
  if (location.hash !== '#' + p) history.replaceState(null, '', '#' + p);
  window.scrollTo({ top: 0 });
}
$('nav').addEventListener('click', e => { const b = e.target.closest('button[data-page]'); if (b) showPage(b.dataset.page); });
document.addEventListener('click', e => { const g = e.target.closest('[data-goto]'); if (g) showPage(g.dataset.goto); });
$('language').onchange = e => { lang = e.target.value; localStorage.setItem(LANG_KEY, lang); applyLang(); };
$('homeCar').onchange = e => { data.activeCar = e.target.value; persist(false); render(); resetRate(); resetFuel(); resetMaint(); };

let alertFilter = 'all';
$('alertFilters').addEventListener('click', e => { const b = e.target.closest('[data-af]'); if (b) { alertFilter = b.dataset.af; render(); } });
$('dashAlertsCard').addEventListener('click', () => { alertFilter = 'over'; render(); showPage('alerts'); });
let toastTimer;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
const val = id => $(id).value.trim();
const numVal = id => getN(id);
function scrollToForm(id) { $(id).scrollIntoView({ behavior: 'smooth', block: 'start' }); }

/* ---------- actions sur les listes ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const id = b.dataset.id, act = b.dataset.act;
  const find = coll => data[coll].find(x => x.id === id);
  const del = (coll, msgKey = 'c_del') => { if (!confirm(t(msgKey))) return; data[coll] = data[coll].filter(x => x.id !== id); markDeleted(id); commit(t('deleted')); };
  switch (act) {
    case 'edit-m': fillMaint(find('maintenance')); break;
    case 'del-m': del('maintenance'); break;
    case 'done-m': { const m = find('maintenance'); if (m) newMaintFrom(m); break; }
    case 'edit-f': fillFuel(find('fuel')); break;
    case 'del-f': del('fuel'); break;
    case 'edit-d': fillDoc(find('documents')); break;
    case 'del-d': del('documents'); break;
    case 'renew-d': { const d = find('documents'); if (d) renewDoc(d); break; }
    case 'edit-c': fillCar(find('cars')); break;
    case 'edit-r': fillRate(find('fuelRates')); break;
    case 'del-r': del('fuelRates'); resetRate(); break;
    case 'pick-c': data.activeCar = id; persist(false); render(); resetRate(); resetFuel(); showPage('home'); break;
    case 'del-c': {
      if (data.cars.length < 2) return alert(t('c_keep_one'));
      if (!confirm(t('c_del_car'))) return;
      for (const coll of ['maintenance', 'fuel', 'documents', 'fuelRates']) { data[coll].filter(r => r.carId === id).forEach(r => markDeleted(r.id)); data[coll] = data[coll].filter(r => r.carId !== id); }
      data.cars = data.cars.filter(c => c.id !== id); markDeleted(id);
      if (data.activeCar === id) data.activeCar = data.cars[0].id;
      commit(t('deleted')); break;
    }
  }
});

/* ---------- compteur rapide ---------- */
$('kmQuickBtn').onclick = () => { $('kmQuick').classList.remove('hidden'); setN('kmQuickInput', car().km); $('kmQuickInput').focus(); $('kmQuickInput').select(); };
$('kmQuickCancel').onclick = () => $('kmQuick').classList.add('hidden');
$('kmForm').onsubmit = e => {
  e.preventDefault(); const c = car(), km = getN('kmQuickInput') ?? 0;
  if (km < c.km && !confirm(t('km_lower', { k: num(c.km) }))) return;
  if (!kmOk(c, km)) return;
  setKm(c, km); $('kmQuick').classList.add('hidden'); commit(t('km_updated'));
};

/* ---------- entretien ---------- */
function resetMaint() {
  $('maintForm').reset(); $('maintId').value = ''; $('maintDate').value = today(); setN('maintKm', car().km);
  $('maintFormTitle').textContent = t('maint_add'); $('partHint').textContent = '';
}
function lastOfPart(part, exceptId) {
  const k = keyOf(part);
  return data.maintenance.filter(m => m.carId === car().id && keyOf(m.part) === k && m.id !== exceptId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km)[0];
}
function intervalText(m) { return [m.intervalKm ? t('km_n', { n: num(m.intervalKm) }) : '', m.intervalMonths ? t('months_n', { n: m.intervalMonths }) : ''].filter(Boolean).join(' / '); }
function onPartChange() {
  const p = val('part'); if (!p) { $('partHint').textContent = ''; return; }
  const prev = lastOfPart(p, $('maintId').value);
  const g = guideFor(p), gTxt = g ? ' · ' + t('guide_line', { g }) : '';
  if (!prev) {
    $('partHint').textContent = (lang === 'ar' && PARTS_AR[p] ? PARTS_AR[p] : '') + gTxt;
    const di = defaultInt(p);
    if (di && !$('maintId').value) { if ($('intKm').value === '') setN('intKm', di.km); if ($('intMonths').value === '') setN('intMonths', di.months); computeNext(); }
    return;
  }
  const it = intervalText(prev);
  $('partHint').textContent = t('part_hint_prev', { d: fmtDate(prev.date), k: num(prev.km), i: it ? t('part_hint_int', { v: it }) : '' }) + gTxt;
  if (!$('maintId').value) { // reprendre l'intervalle utilisé la dernière fois
    if ($('intKm').value === '' && prev.intervalKm) setN('intKm', prev.intervalKm);
    if ($('intMonths').value === '' && prev.intervalMonths) setN('intMonths', prev.intervalMonths);
    const di = defaultInt(p);
    if (di && $('intKm').value === '') setN('intKm', di.km);
    if (di && $('intMonths').value === '') setN('intMonths', di.months);
    if (!$('brand').value && prev.brand) $('brand').value = prev.brand;
    computeNext();
  }
}
function computeNext() {
  const km = numVal('maintKm'), ik = numVal('intKm'), im = numVal('intMonths'), d = $('maintDate').value;
  if (ik && km !== null) setN('nextKm', km + ik);
  if (im && isISO(d)) $('nextDate').value = addMonths(d, im);
}
$('part').addEventListener('change', onPartChange);
$('part').addEventListener('blur', onPartChange);
['maintKm', 'intKm', 'intMonths', 'maintDate'].forEach(id => $(id).addEventListener('input', computeNext));
function fillMaint(m) {
  if (!m) return; showPage('maintenance');
  $('maintId').value = m.id; $('part').value = m.part; $('brand').value = m.brand; $('maintDate').value = m.date; setN('maintKm', m.km);
  setN('partPrice', m.partPrice || ''); setN('labour', m.labour || ''); setN('intKm', m.intervalKm ?? ''); setN('intMonths', m.intervalMonths ?? '');
  setN('nextKm', m.nextKm ?? ''); $('nextDate').value = m.nextDate ?? ''; $('notes').value = m.notes; $('maintFree').checked = !!m.free;
  $('maintFormTitle').textContent = t('maint_edit'); onPartChange(); scrollToForm('maintForm');
}
function newMaintFrom(m) {
  showPage('maintenance'); resetMaint();
  $('part').value = m.part; $('brand').value = m.brand;
  const di = defaultInt(m.part);
  if (m.intervalKm || di) setN('intKm', m.intervalKm || di.km); if (m.intervalMonths || di) setN('intMonths', m.intervalMonths || di.months);
  computeNext(); onPartChange(); scrollToForm('maintForm'); $('maintKm').focus();
}
$('cancelMaint').onclick = resetMaint;
$('maintForm').onsubmit = e => {
  e.preventDefault();
  const id = $('maintId').value || uid(), part = val('part');
  if (part && !data.parts.some(p => keyOf(p) === keyOf(part))) data.parts.push(part);
  const obj = {
    id, carId: car().id, part, brand: val('brand'), date: $('maintDate').value, km: numOr(getN('maintKm')),
    partPrice: numOr(getN('partPrice')), labour: numOr(getN('labour')), intervalKm: numVal('intKm'), intervalMonths: numVal('intMonths'),
    nextKm: numVal('nextKm'), nextDate: $('nextDate').value || null, notes: $('notes').value.trim(), free: $('maintFree').checked, updatedAt: now()
  };
  const old = data.maintenance.find(m => m.id === id); if (old) obj.carId = old.carId;
  const theCar = data.cars.find(c => c.id === obj.carId) || car();
  if (!kmOk(theCar, obj.km)) return;
  data.maintenance = data.maintenance.filter(m => m.id !== id).concat(obj);
  bumpKm(data.cars.find(c => c.id === obj.carId) || car(), obj.km, obj.date);
  resetMaint(); commit(t('saved'));
};
$('maintSearch').addEventListener('input', () => renderMaint(car()));
$('maintPartFilter').addEventListener('change', () => renderMaint(car()));
$('printBtn').onclick = () => { $('maintSearch').value = ''; $('maintPartFilter').value = ''; renderMaint(car()); window.print(); };

/* ---------- carburant ---------- */
function resetFuel() {
  $('fuelForm').reset(); $('fuelId').value = ''; $('fuelDate').value = today(); $('fullTank').checked = true;
  const last = data.fuel.filter(f => f.carId === car().id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const curP = costPeriods(car()).cur;
  if (last) setN('litrePrice', last.price); else if (curP) setN('litrePrice', curP.r.price); // le prix du litre change rarement
  $('fuelFormTitle').textContent = t('fuel_add');
}
function fillFuel(f) {
  if (!f) return; showPage('fuel');
  $('fuelId').value = f.id; $('fuelDate').value = f.date; setN('fuelKm', f.km); setN('litres', f.litres); setN('litrePrice', f.price); $('fullTank').checked = f.full;
  $('fuelFormTitle').textContent = t('fuel_edit'); scrollToForm('fuelForm');
}
$('cancelFuel').onclick = resetFuel;
$('fuelForm').onsubmit = e => {
  e.preventDefault();
  const id = $('fuelId').value || uid(), old = data.fuel.find(f => f.id === id);
  const obj = { id, carId: old ? old.carId : car().id, date: $('fuelDate').value, km: numOr(getN('fuelKm')), litres: numOr(getN('litres')), price: numOr(getN('litrePrice')), full: $('fullTank').checked, updatedAt: now() };
  if (!kmOk(data.cars.find(c => c.id === obj.carId) || car(), obj.km)) return;
  data.fuel = data.fuel.filter(f => f.id !== id).concat(obj);
  bumpKm(data.cars.find(c => c.id === obj.carId) || car(), obj.km, obj.date);
  resetFuel(); commit(t('saved')); if (!$('rateId').value) resetRate();
};

/* ---------- périodes prix / consommation ---------- */
function resetRate() {
  const c = car(), cp = costPeriods(c), first = !cp.rows.length;
  $('rateForm').reset(); $('rateId').value = '';
  $('rateFormTitle').textContent = first ? t('rate_first') : t('rate_add');
  $('rateStartHint').textContent = first ? t('rate_start_first') : t('rate_start_next', { k: num(c.km) });
  if (!first) setN('rateStart', c.km);
  if (cp.cur) { setN('rateVal', cp.cur.r.rate); setN('ratePrice', cp.cur.r.price); }
  else { const lastF = data.fuel.filter(f => f.carId === c.id).sort((a, b) => b.date.localeCompare(a.date))[0]; if (lastF) setN('ratePrice', lastF.price); }
}
function fillRate(r) {
  if (!r) return; showPage('fuel');
  $('rateId').value = r.id; setN('rateStart', r.startKm); setN('rateVal', r.rate); setN('ratePrice', r.price); $('rateNote').value = r.note;
  $('rateFormTitle').textContent = t('rate_edit'); $('rateStartHint').textContent = ''; scrollToForm('rateForm');
}
$('cancelRate').onclick = resetRate;
$('costKmForm').onsubmit = e => {
  e.preventDefault(); const c = car(), km = getN('costKmInput');
  if (km === null) return;
  if (km < c.km && !confirm(t('km_lower', { k: num(c.km) }))) return;
  if (!kmOk(c, km)) return;
  setKm(c, km); commit(t('km_updated')); setN('costKmInput', c.km);
};
$('useMeasured').onclick = () => setN('rateVal', $('useMeasured').dataset.v);
$('rateForm').onsubmit = e => {
  e.preventDefault();
  const id = $('rateId').value || uid(), old = data.fuelRates.find(r => r.id === id), carId = old ? old.carId : car().id;
  const startKm = numOr(getN('rateStart')), rate = numOr(getN('rateVal')), price = numOr(getN('ratePrice'));
  const theCar = data.cars.find(c => c.id === carId) || car();
  if (!kmOk(theCar, startKm)) return;
  const others = data.fuelRates.filter(r => r.carId === carId && r.id !== id).sort((a, b) => a.startKm - b.startKm), last = others[others.length - 1];
  if (others.some(r => r.startKm === startKm)) return alert(t('rate_dup'));
  if (!old && last) {
    // une nouvelle période seulement si le prix ou la consommation change
    if (last.rate === rate && last.price === price) {
      if (startKm > theCar.km) { bumpKm(theCar, startKm); commit(t('rate_same', { k: num(startKm) })); } else toast(t('rate_same_nokm'));
      resetRate(); return;
    }
    if (startKm < last.startKm) return alert(t('rate_before', { k: num(last.startKm) }));
  }
  data.fuelRates = data.fuelRates.filter(r => r.id !== id).concat({ id, carId, startKm, rate, price, note: val('rateNote'), updatedAt: now() });
  // la période commence à ce compteur : le véhicule l'a donc atteint
  const bumped = startKm > theCar.km; if (bumped) bumpKm(theCar, startKm);
  commit(bumped ? t('rate_bumped', { k: num(startKm) }) : t('saved')); resetRate();
};

/* ---------- papiers ---------- */
function resetDoc() { $('docForm').reset(); $('docId').value = ''; $('docFormTitle').textContent = t('doc_add'); }
function fillDoc(d) {
  if (!d) return; showPage('docs');
  $('docId').value = d.id; $('docType').value = d.type; $('docLabel').value = d.label; $('docStart').value = d.start || ''; $('docExpiry').value = d.expiry;
  setN('docCost', d.cost || ''); $('docNotes').value = d.notes; $('docFormTitle').textContent = t('doc_edit'); scrollToForm('docForm');
}
function renewDoc(d) { // nouveau papier : même type, début = ancienne expiration
  showPage('docs'); resetDoc(); $('docType').value = d.type; $('docLabel').value = d.label; $('docStart').value = d.expiry;
  scrollToForm('docForm'); $('docExpiry').focus();
}
$('cancelDoc').onclick = resetDoc;
$('docForm').onsubmit = e => {
  e.preventDefault();
  const id = $('docId').value || uid(), old = data.documents.find(d => d.id === id);
  const obj = { id, carId: old ? old.carId : car().id, type: $('docType').value, label: val('docLabel'), start: $('docStart').value || null, expiry: $('docExpiry').value, cost: numOr(getN('docCost')), notes: $('docNotes').value.trim(), updatedAt: now() };
  data.documents = data.documents.filter(d => d.id !== id).concat(obj);
  resetDoc(); commit(t('saved'));
};

/* ---------- véhicules ---------- */
function resetCar() { $('carForm').reset(); $('carId').value = ''; $('carDate').value = today(); $('carFormTitle').textContent = t('car_add'); }
function fillCar(c) {
  if (!c) return; showPage('cars');
  $('carId').value = c.id; $('carName').value = c.name; $('carEngine').value = c.engine; $('carReg').value = c.reg; setN('carKm', c.km); $('carDate').value = c.kmDate;
  $('carFormTitle').textContent = t('car_edit'); scrollToForm('carForm');
}
$('cancelCar').onclick = resetCar;
$('carPick').onchange = e => { data.activeCar = e.target.value; persist(false); render(); resetRate(); resetFuel(); resetMaint(); };
$('carForm').onsubmit = e => {
  e.preventDefault();
  const id = $('carId').value || uid();
  const obj = { id, name: val('carName'), engine: val('carEngine'), reg: val('carReg'), km: numOr(getN('carKm')), kmDate: $('carDate').value || today(), updatedAt: now() };
  const normReg = r => normText(r).replace(/[\s.\-_/]/g, ''), others = data.cars.filter(c => c.id !== id);
  if (obj.reg && others.some(c => normReg(c.reg) && normReg(c.reg) === normReg(obj.reg))) return alert(t('car_dup'));
  if (!obj.reg && others.some(c => !c.reg && normText(c.name) === normText(obj.name) && normText(c.engine) === normText(obj.engine))) return alert(t('car_dup_name'));
  const prevCar = data.cars.find(c => c.id === id);
  if (prevCar && !kmOk(prevCar, obj.km)) return;
  obj.kmFix = prevCar ? (obj.km < prevCar.km ? now() : prevCar.kmFix || 0) : 0;
  data.cars = data.cars.filter(c => c.id !== id).concat(obj);
  if (!$('carId').value) data.activeCar = id;
  resetCar(); commit(t('saved'));
};

/* ---------- sauvegarde, import, calendrier ---------- */
async function shareOrDownload(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  const mobile = matchMedia('(pointer:coarse)').matches;
  if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return true; }
    catch (err) { if (err && err.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
$('exportBtn').onclick = async () => {
  const d = new Date(), stamp = `${isoOf(d)}_${pad(d.getHours())}h${pad(d.getMinutes())}`;
  const out = { ...data, exportedAt: d.toISOString() }; delete out.lastExport; delete out.lastChange;
  const ok = await shareOrDownload(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), `${t('export_name')}-${stamp}.json`);
  if (ok) { data.lastExport = now(); persist(false); render(); toast(t('exported')); }
};
$('importFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let incoming;
  try { if (f.size > 20e6) throw new Error('big'); incoming = normalize(JSON.parse(await f.text())); }
  catch (err) { alert(t('imp_bad')); return; }
  if ($('importReplace').checked) {
    if (!confirm(t('c_replace'))) return;
    incoming.lastExport = data.lastExport; incoming.settings = data.settings; data = incoming; $('importReplace').checked = false;
    commit(t('imp_replaced'));
  } else {
    const r = mergeInto(data, incoming); commit(t('imp_done', { a: r.added, u: r.updated }));
  }
};
$('saveSettings').onclick = () => { data.settings.alertKm = numOr(getN('setKm'), 1000); data.settings.alertDays = numOr(getN('setDays'), 30); data.settings.docDays = numOr(getN('setDocDays'), 7); commit(t('saved')); };
$('resetBtn').onclick = () => { if (confirm(t('c_reset'))) { data = defaultData(); localStorage.removeItem(STORE_KEY); persist(false); if (window.onDataReset) window.onDataReset(); render(); toast(t('deleted')); } };

function icsEscape(s) { return String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n'); }
$('icsBtn').onclick = () => {
  const c = car(), items = dueItems(c).filter(i => i.kind === 'd' || i.rec.nextDate);
  if (!items.length) return toast(t('ics_none'));
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AutoCare//FR', 'CALSCALE:GREGORIAN'];
  for (const i of items) {
    const day = (i.kind === 'm' ? i.rec.nextDate : i.rec.expiry).replace(/-/g, '');
    const end = isoOf(new Date(parseISO(i.kind === 'm' ? i.rec.nextDate : i.rec.expiry).getTime() + 86400000)).replace(/-/g, '');
    const summary = `AutoCare — ${c.name} : ${i.title}`;
    lines.push('BEGIN:VEVENT', `UID:${i.rec.id}@autocare`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${icsEscape(summary)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(summary)}`, 'TRIGGER:-P7D', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(summary)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  shareOrDownload(new Blob([lines.join('\r\n')], { type: 'text/calendar' }), `AutoCare-echeances-${today()}.ics`).then(ok => ok && toast(t('ics_done')));
};

/* ---------- stockage durable et mise à jour ---------- */
let persistAsked = false;
async function requestPersistentStorage() {
  if (persistAsked || !navigator.storage || !navigator.storage.persist) return; persistAsked = true;
  try { const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist()); $('storageInfo').textContent = ok ? t('storage_ok') : t('storage_no'); } catch (e) { }
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = w => { $('updateBanner').classList.remove('hidden'); $('updateBtn').onclick = () => w.postMessage('skipWaiting'); };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(() => { });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading && $('updateBanner') && !$('updateBanner').classList.contains('hidden')) { reloading = true; location.reload(); } });
}

/* ---------- démarrage ---------- */
// Données de l'ancienne version (v1) : migrées et enregistrées au nouveau format.
if (localStorage.getItem(STORE_KEY)) persist(false);
resetMaint(); resetFuel(); resetDoc(); resetCar(); resetRate();
applyLang();
requestPersistentStorage();
const startPage = location.hash.slice(1);
if (startPage && $(startPage) && $(startPage).classList.contains('page')) showPage(startPage);
