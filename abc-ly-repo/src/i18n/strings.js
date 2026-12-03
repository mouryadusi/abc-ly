// Interface strings for the four app languages. DRAFT TRANSLATIONS: written by an AI model, not yet reviewed
// by native speakers. Do not describe them as verified until a reviewer has signed off (see docs/I18N.md).
// Keys must exist in every language (tested). `{n}` style placeholders must match across languages (tested).
import { APP } from './strings.app.js';
import { V1 } from './strings.v1.js';
import { LANGSTR } from './strings.lang.js';
export const UI_LANGS = ['en', 'te', 'hi', 'ar'];
export const NATIVE = { en: 'English', te: 'తెలుగు', hi: 'हिन्दी', ar: 'العربية' };
export const DIR = { en: 'ltr', te: 'ltr', hi: 'ltr', ar: 'rtl' };
export const STRINGS = {
  en: {
    'app.tagline': 'One app. Every language. Every letter.',
    'app.lead': 'Choose a language, tap a letter, then listen, trace, write with a guide and write from memory.',
    'nav.learn': 'Learn', 'nav.play': 'Play', 'nav.parent': 'Grown-ups',
    'welcome.learnTitle': 'What would you like to learn?', 'welcome.start': 'Start learning',
    'welcome.privacy': 'No account and no name needed. Progress stays on this device.',
    'stage.discover': 'Discover', 'stage.trace': 'Trace', 'stage.guided': 'Guided', 'stage.memory': 'From memory',
    'tool.listen': 'Listen', 'tool.slow': 'Slow', 'tool.undo': 'Undo', 'tool.redo': 'Redo', 'tool.eraser': 'Eraser',
    'tool.clear': 'Clear', 'tool.check': 'Check', 'tool.wrote': 'I wrote it', 'tool.again': 'Try again',
    'tool.back': 'All letters', 'tool.prev': 'Previous letter', 'tool.next': 'Next letter',
    'play.title': 'Find the missing letter', 'play.next': 'Next puzzle',
    'gate.title': 'Grown-ups only', 'gate.lead': 'Answer this to open the parent area. It keeps young children out; it is not a security lock.',
    'gate.open': 'Open', 'gate.wrong': 'Not quite. Here is a new one.',
    'parent.title': 'Progress', 'parent.uiLang': 'App language', 'parent.delete': 'Delete progress on this device',
    'rev.title': 'Practice today', 'rev.one': '{n} letter is ready to revisit. You will write it from memory.',
    'rev.other': '{n} letters are ready to revisit. You will write each one from memory.',
    'rev.none': 'Nothing to revisit yet. Letters you practise come back after a few days.', 'rev.start': 'Start revision',
  },
  te: {
    'app.tagline': 'ఒకే యాప్. ప్రతి భాష. ప్రతి అక్షరం.',
    'app.lead': 'భాషను ఎంచుకోండి, అక్షరాన్ని తాకండి. తర్వాత వినండి, గీతలపై గీయండి, సహాయంతో రాయండి, చూడకుండా రాయండి.',
    'nav.learn': 'నేర్చుకోండి', 'nav.play': 'ఆడండి', 'nav.parent': 'పెద్దలు',
    'welcome.learnTitle': 'మీరు ఏ భాష నేర్చుకోవాలనుకుంటున్నారు?', 'welcome.start': 'నేర్చుకోవడం మొదలుపెట్టండి',
    'welcome.privacy': 'ఖాతా లేదా పేరు అవసరం లేదు. పురోగతి ఈ పరికరంలోనే ఉంటుంది.',
    'stage.discover': 'పరిచయం', 'stage.trace': 'గీతలపై గీయండి', 'stage.guided': 'సహాయంతో', 'stage.memory': 'చూడకుండా',
    'tool.listen': 'వినండి', 'tool.slow': 'నెమ్మదిగా', 'tool.undo': 'వెనక్కి', 'tool.redo': 'మళ్లీ', 'tool.eraser': 'రబ్బరు',
    'tool.clear': 'తుడిపేయండి', 'tool.check': 'తనిఖీ', 'tool.wrote': 'రాశాను', 'tool.again': 'మళ్లీ ప్రయత్నించండి',
    'tool.back': 'అన్ని అక్షరాలు', 'tool.prev': 'ముందు అక్షరం', 'tool.next': 'తర్వాతి అక్షరం',
    'play.title': 'తప్పిపోయిన అక్షరాన్ని కనుగొనండి', 'play.next': 'తర్వాతి పజిల్',
    'gate.title': 'పెద్దలకు మాత్రమే', 'gate.lead': 'తల్లిదండ్రుల విభాగం తెరవడానికి దీన్ని పరిష్కరించండి. ఇది చిన్న పిల్లలను దూరంగా ఉంచే సాధారణ అడ్డంకి మాత్రమే, భద్రతా ఏర్పాటు కాదు.',
    'gate.open': 'తెరవండి', 'gate.wrong': 'సరిగ్గా లేదు. ఇదిగో కొత్త ప్రశ్న.',
    'parent.title': 'పురోగతి', 'parent.uiLang': 'యాప్ భాష', 'parent.delete': 'ఈ పరికరంలో పురోగతిని తొలగించండి',
    'rev.title': 'ఈ రోజు సాధన', 'rev.one': '{n} అక్షరం మళ్లీ చూడడానికి సిద్ధంగా ఉంది. మీరు దాన్ని చూడకుండా రాస్తారు.',
    'rev.other': '{n} అక్షరాలు మళ్లీ చూడడానికి సిద్ధంగా ఉన్నాయి. మీరు ప్రతిదాన్ని చూడకుండా రాస్తారు.',
    'rev.none': 'ఇప్పుడు పునఃసమీక్షకు ఏమీ లేదు. మీరు సాధన చేసిన అక్షరాలు కొన్ని రోజుల తర్వాత ఇక్కడికి తిరిగి వస్తాయి.', 'rev.start': 'పునఃసమీక్ష మొదలుపెట్టండి',
  },
  hi: {
    'app.tagline': 'एक ऐप। हर भाषा। हर अक्षर।',
    'app.lead': 'भाषा चुनें, अक्षर छुएँ, फिर सुनें, लकीरों पर चलाएँ, मदद के साथ लिखें और याद से लिखें।',
    'nav.learn': 'सीखें', 'nav.play': 'खेलें', 'nav.parent': 'बड़े',
    'welcome.learnTitle': 'आप कौन-सी भाषा सीखना चाहते हैं?', 'welcome.start': 'सीखना शुरू करें',
    'welcome.privacy': 'खाते या नाम की ज़रूरत नहीं। प्रगति इसी डिवाइस पर रहती है।',
    'stage.discover': 'जानें', 'stage.trace': 'ट्रेस करें', 'stage.guided': 'मदद के साथ', 'stage.memory': 'याद से',
    'tool.listen': 'सुनें', 'tool.slow': 'धीरे', 'tool.undo': 'पीछे', 'tool.redo': 'दोबारा', 'tool.eraser': 'रबर',
    'tool.clear': 'साफ़ करें', 'tool.check': 'जाँचें', 'tool.wrote': 'मैंने लिख लिया', 'tool.again': 'फिर कोशिश करें',
    'tool.back': 'सभी अक्षर', 'tool.prev': 'पिछला अक्षर', 'tool.next': 'अगला अक्षर',
    'play.title': 'छूटा हुआ अक्षर ढूँढ़ें', 'play.next': 'अगली पहेली',
    'gate.title': 'सिर्फ़ बड़ों के लिए', 'gate.lead': 'अभिभावक क्षेत्र खोलने के लिए इसे हल करें। यह छोटे बच्चों को दूर रखने का साधारण द्वार है, सुरक्षा व्यवस्था नहीं।',
    'gate.open': 'खोलें', 'gate.wrong': 'ठीक नहीं है। यह नया सवाल है।',
    'parent.title': 'प्रगति', 'parent.uiLang': 'ऐप की भाषा', 'parent.delete': 'इस डिवाइस से प्रगति हटाएँ',
    'rev.title': 'आज का अभ्यास', 'rev.one': '{n} अक्षर दोहराने के लिए तैयार है। आप इसे याद से लिखेंगे।',
    'rev.other': '{n} अक्षर दोहराने के लिए तैयार हैं। आप हर एक को याद से लिखेंगे।',
    'rev.none': 'अभी दोहराने के लिए कुछ नहीं है। आपने जिन अक्षरों का अभ्यास किया है वे कुछ दिनों बाद यहाँ लौट आएँगे।', 'rev.start': 'दोहराना शुरू करें',
  },
  ar: {
    'app.tagline': 'تطبيق واحد. كل لغة. كل حرف.',
    'app.lead': 'اختر لغة، المس حرفًا، ثم استمع وتتبّع واكتب بمساعدة واكتب من الذاكرة.',
    'nav.learn': 'تعلّم', 'nav.play': 'العب', 'nav.parent': 'الكبار',
    'welcome.learnTitle': 'ماذا تريد أن تتعلّم؟', 'welcome.start': 'ابدأ التعلّم',
    'welcome.privacy': 'لا حاجة إلى حساب أو اسم. يبقى التقدّم على هذا الجهاز.',
    'stage.discover': 'اكتشف', 'stage.trace': 'تتبّع', 'stage.guided': 'بإرشاد', 'stage.memory': 'من الذاكرة',
    'tool.listen': 'استمع', 'tool.slow': 'ببطء', 'tool.undo': 'تراجع', 'tool.redo': 'إعادة', 'tool.eraser': 'ممحاة',
    'tool.clear': 'مسح', 'tool.check': 'تحقّق', 'tool.wrote': 'كتبته', 'tool.again': 'حاول مرة أخرى',
    'tool.back': 'كل الحروف', 'tool.prev': 'الحرف السابق', 'tool.next': 'الحرف التالي',
    'play.title': 'جِد الحرف الناقص', 'play.next': 'اللغز التالي',
    'gate.title': 'للكبار فقط', 'gate.lead': 'حلّ هذه المسألة لفتح منطقة الوالدين. هذه بوابة بسيطة لإبعاد الأطفال الصغار وليست ميزة أمان.',
    'gate.open': 'افتح', 'gate.wrong': 'ليس تمامًا. إليك مسألة جديدة.',
    'parent.title': 'التقدّم', 'parent.uiLang': 'لغة التطبيق', 'parent.delete': 'احذف التقدّم على هذا الجهاز',
    'rev.title': 'تدريب اليوم', 'rev.one': 'حرف واحد ({n}) جاهز للمراجعة. ستكتبه من الذاكرة.',
    'rev.other': '{n} حرف جاهز للمراجعة. ستكتب كل حرف منها من الذاكرة.',
    'rev.zero': 'لا توجد حروف جاهزة للمراجعة.', 'rev.two': 'حرفان جاهزان للمراجعة. ستكتب كلًّا منهما من الذاكرة.',
    'rev.few': '{n} حروف جاهزة للمراجعة. ستكتب كل حرف منها من الذاكرة.', 'rev.many': '{n} حرفًا جاهزًا للمراجعة. ستكتب كل حرف منها من الذاكرة.',
    'rev.none': 'لا شيء مستحق للمراجعة الآن. الحروف التي تتدرّب عليها تعود إلى هنا بعد أيام قليلة.', 'rev.start': 'ابدأ المراجعة',
  },
};
for (const l of UI_LANGS) Object.assign(STRINGS[l], APP[l], V1[l], LANGSTR[l]);
// Plural-aware lookup. Messages that depend on a count are stored as key.zero/one/two/few/many/other and the
// category comes from the language's own CLDR rules (Intl.PluralRules), so Arabic gets its six forms and
// Telugu/Hindi/English get two. Falls back to ".other", then to English.
export const PLURAL_CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'];
const rules = new Map();
const cat = (lang, n) => { if (!rules.has(lang)) { try { rules.set(lang, new Intl.PluralRules(lang)); } catch { rules.set(lang, new Intl.PluralRules('en')); } } return rules.get(lang).select(n); };
export const requiredCategories = lang => { try { return new Intl.PluralRules(lang).resolvedOptions().pluralCategories; } catch { return ['one', 'other']; } };
export const tp = (lang, key, n, vars = {}) => {
  for (const l of [lang, 'en']) {
    const c = cat(l, n), k = [`${key}.${c}`, `${key}.other`].find(x => STRINGS[l] && x in STRINGS[l]);
    if (k) return t(l, k, { n, ...vars });
  }
  return key;
};
export const t = (lang, key, vars = {}) => {
  const s = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
};
