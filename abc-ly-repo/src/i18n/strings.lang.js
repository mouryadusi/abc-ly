// Interface strings for the language directory. Telugu, Hindi and Arabic are DRAFTS written by an AI model and
// have not been read by a native speaker (see review.json). One row per key: [English, Telugu, Hindi, Arabic].
const ROWS = {
  'lang.title': ['Languages', 'భాషలు', 'भाषाएँ', 'اللغات'],
  'lang.lede': ['Pick the app language, or see which languages are planned. Learning languages are chosen for each child.', 'యాప్ భాషను ఎంచుకోండి, లేదా ప్లాన్ చేసిన భాషలను చూడండి. నేర్చుకునే భాషను ప్రతి చిన్నారికి విడిగా ఎంచుకుంటారు.', 'ऐप की भाषा चुनें, या देखें कि कौन-सी भाषाएँ आने वाली हैं। सीखने की भाषा हर बच्चे के लिए अलग चुनी जाती है।', 'اختر لغة التطبيق، أو اطّلع على اللغات المخطط لها. تُختار لغة التعلّم لكل طفل على حدة.'],
  'lang.note': ['Only languages marked as a learning preview can be learned today. The rest are planned and are not translated yet.', 'ప్రివ్యూగా గుర్తించిన భాషలను మాత్రమే ఇప్పుడు నేర్చుకోవచ్చు. మిగతావి ప్రణాళికలో ఉన్నాయి, ఇంకా అనువదించలేదు.', 'अभी केवल "सीखने का प्रीव्यू" वाली भाषाएँ ही सीखी जा सकती हैं। बाकी योजना में हैं और अभी अनुवादित नहीं हैं।', 'اللغات المعلَّمة بـ«معاينة التعلّم» وحدها يمكن تعلّمها اليوم. أما البقية فمخطط لها ولم تُترجم بعد.'],
  'lang.search': ['Search languages', 'భాషను వెతకండి', 'भाषा खोजें', 'ابحث عن لغة'],
  'lang.count.one': ['{n} language', '{n} భాష', '{n} भाषा', 'لغة واحدة'],
  'lang.count.other': ['{n} languages', '{n} భాషలు', '{n} भाषाएँ', '{n} لغة'],
  'lang.none': ['No language matches your search.', 'మీ శోధనకు సరిపడే భాష లేదు.', 'आपकी खोज से कोई भाषा मेल नहीं खाती।', 'لا توجد لغة تطابق بحثك.'],
  'lang.fav': ['Add to favourites', 'ఇష్టమైన వాటిలో చేర్చండి', 'पसंदीदा में जोड़ें', 'أضف إلى المفضّلة'],
  'lang.unfav': ['Remove from favourites', 'ఇష్టమైన వాటి నుండి తీసేయండి', 'पसंदीदा से हटाएँ', 'أزل من المفضّلة'],
  'lang.use': ['Use for the app', 'యాప్‌కు వాడండి', 'ऐप के लिए चुनें', 'استخدمها للتطبيق'],
  'lang.current': ['App language', 'యాప్ భాష', 'ऐप की भाषा', 'لغة التطبيق'],
  'lang.tag.fav': ['Favourite', 'ఇష్టమైనది', 'पसंदीदा', 'مفضّلة'],
  'lang.tag.recent': ['Recently used', 'ఇటీవల వాడినది', 'हाल में उपयोग की गई', 'استُخدمت مؤخرًا'],
  'lang.tier.preview': ['Learning preview: not verified yet', 'నేర్చుకునే ప్రివ్యూ: ఇంకా నిర్ధారణ కాలేదు', 'सीखने का प्रीव्यू: अभी सत्यापित नहीं', 'معاينة التعلّم: لم يُتحقَّق منها بعد'],
  'lang.tier.planned': ['Planned: not available yet', 'ప్రణాళికలో ఉంది: ఇంకా అందుబాటులో లేదు', 'योजना में: अभी उपलब्ध नहीं', 'مخطط لها: غير متاحة بعد'],
  'storage.restored': ['Saved progress was damaged, so the last good copy was restored. Please check your children\'s progress.', 'సేవ్ చేసిన పురోగతి పాడైంది, అందుకే చివరి మంచి కాపీని పునరుద్ధరించాం. దయచేసి మీ పిల్లల పురోగతిని చూడండి.', 'सहेजी हुई प्रगति खराब हो गई थी, इसलिए आख़िरी सही प्रति वापस लाई गई है। कृपया अपने बच्चों की प्रगति जाँच लें।', 'تعرّض التقدّم المحفوظ للتلف، فاستُعيدت آخر نسخة سليمة. يُرجى مراجعة تقدّم أطفالك.'],
  'storage.lost': ['Saved progress could not be read and no good copy was found. The damaged copy was kept on this device. You can start again, or restore from a backup file.', 'సేవ్ చేసిన పురోగతిని చదవలేకపోయాం, మంచి కాపీ కూడా దొరకలేదు. పాడైన కాపీని ఈ పరికరంలో భద్రపరిచాం. మళ్లీ మొదలుపెట్టవచ్చు, లేదా బ్యాకప్ ఫైల్ నుండి పునరుద్ధరించవచ్చు.', 'सहेजी हुई प्रगति पढ़ी नहीं जा सकी और कोई सही प्रति नहीं मिली। खराब प्रति इस डिवाइस पर रखी गई है। आप फिर से शुरू कर सकते हैं, या बैकअप फ़ाइल से वापस ला सकते हैं।', 'تعذّرت قراءة التقدّم المحفوظ ولم تُوجد نسخة سليمة. حُفظت النسخة التالفة على هذا الجهاز. يمكنك البدء من جديد أو الاستعادة من ملف نسخة احتياطية.'],
  'storage.newer': ['This device holds data saved by a newer version of ABC LY. It was left untouched and nothing new will be saved. Please update the app.', 'ఈ పరికరంలో ABC LY కొత్త వెర్షన్ సేవ్ చేసిన డేటా ఉంది. దాన్ని ముట్టుకోలేదు, కొత్తగా ఏదీ సేవ్ కాదు. దయచేసి యాప్‌ను అప్‌డేట్ చేయండి.', 'इस डिवाइस पर ABC LY के नए संस्करण का सहेजा हुआ डेटा है। उसे छुआ नहीं गया है और कुछ नया सहेजा नहीं जाएगा। कृपया ऐप अपडेट करें।', 'يحتوي هذا الجهاز على بيانات حفظها إصدار أحدث من ABC LY. لم تُمَسّ ولن يُحفظ أي جديد. يُرجى تحديث التطبيق.'],
  'trust.storage.yes': ['This device protects ABC LY data from being cleared automatically.', 'ఈ పరికరం ABC LY డేటా ఆటోమేటిక్‌గా తొలగిపోకుండా కాపాడుతుంది.', 'यह डिवाइस ABC LY के डेटा को अपने-आप मिटने से बचाता है।', 'يحمي هذا الجهاز بيانات ABC LY من المسح التلقائي.'],
  'trust.storage.no': ['This device may clear ABC LY data if it runs low on space. Export a backup now and then.', 'స్థలం తక్కువైతే ఈ పరికరం ABC LY డేటాను తొలగించవచ్చు. అప్పుడప్పుడు బ్యాకప్ ఎగుమతి చేయండి.', 'जगह कम होने पर यह डिवाइस ABC LY का डेटा मिटा सकता है। समय-समय पर बैकअप निर्यात करें।', 'قد يمسح هذا الجهاز بيانات ABC LY إذا قلّت المساحة. صدِّر نسخة احتياطية من حين لآخر.'],
  'gate.recoverWait': ['A PIN reset has started. Come back in at least 10 minutes and answer one more question. Your children\'s progress is not affected.', 'పిన్ రీసెట్ మొదలైంది. కనీసం 10 నిమిషాల తర్వాత తిరిగి వచ్చి మరో ప్రశ్నకు జవాబు ఇవ్వండి. మీ పిల్లల పురోగతికి ఏ ఇబ్బందీ లేదు.', 'पिन रीसेट शुरू हो गया है। कम से कम 10 मिनट बाद लौटें और एक और सवाल का जवाब दें। आपके बच्चों की प्रगति पर कोई असर नहीं पड़ेगा।', 'بدأت إعادة تعيين الرقم السري. عُد بعد 10 دقائق على الأقل وأجب عن سؤال آخر. تقدّم أطفالك لن يتأثر.'],
  'err.title': ['Something went wrong', 'ఏదో తప్పు జరిగింది', 'कुछ गड़बड़ हो गई', 'حدث خطأ ما'],
  'err.body': ['ABC LY ran into a problem. Your children\'s progress is safe. Please try again.', 'ABC LY లో సమస్య వచ్చింది. మీ పిల్లల పురోగతి భద్రంగా ఉంది. దయచేసి మళ్లీ ప్రయత్నించండి.', 'ABC LY में समस्या आ गई। आपके बच्चों की प्रगति सुरक्षित है। कृपया फिर से कोशिश करें।', 'واجه ABC LY مشكلة. تقدّم أطفالك في أمان. يُرجى المحاولة مرة أخرى.'],
  'err.retry': ['Try again', 'మళ్లీ ప్రయత్నించండి', 'फिर से कोशिश करें', 'حاول مرة أخرى'],
  'diag.title': ['Problem reports', 'సమస్య నివేదికలు', 'समस्या रिपोर्ट', 'تقارير المشكلات'],
  'diag.lede': ['If something goes wrong, a short note is kept on this device. Children\'s names are removed. Nothing is sent anywhere.', 'ఏదైనా తప్పు జరిగితే, ఈ పరికరంలో ఒక చిన్న గమనిక ఉంచబడుతుంది. పిల్లల పేర్లు తొలగించబడతాయి. ఏదీ ఎక్కడికీ పంపబడదు.', 'अगर कुछ गड़बड़ होती है, तो इस डिवाइस पर एक छोटा नोट रखा जाता है। बच्चों के नाम हटा दिए जाते हैं। कुछ भी कहीं नहीं भेजा जाता।', 'إذا حدث خطأ، يُحفظ ملخص قصير على هذا الجهاز. تُحذف أسماء الأطفال. لا يُرسل أي شيء إلى أي مكان.'],
  'diag.none': ['No problems have been recorded.', 'ఎలాంటి సమస్యలు నమోదు కాలేదు.', 'कोई समस्या दर्ज नहीं हुई है।', 'لم تُسجَّل أي مشكلات.'],
  'diag.clear': ['Clear reports', 'నివేదికలను తొలగించండి', 'रिपोर्ट हटाएँ', 'مسح التقارير'],
  'forms.title': ['Shapes in a word', 'పదంలో రూపాలు', 'शब्द में रूप', 'أشكال الحرف في الكلمة'],
  'forms.isolated': ['Alone', 'ఒంటరిగా', 'अकेला', 'منفصل'],
  'forms.initial': ['Start', 'ప్రారంభం', 'शुरू', 'أول الكلمة'],
  'forms.medial': ['Middle', 'మధ్య', 'बीच', 'وسط الكلمة'],
  'forms.final': ['End', 'చివర', 'अंत', 'آخر الكلمة'],
  'forms.note': ['Arabic letters change shape inside a word. The font draws these shapes; tracing them is not available yet.', 'అరబిక్ అక్షరాలు పదంలో రూపం మారుతాయి. ఈ రూపాలను ఫాంట్ గీస్తుంది; వీటిని ట్రేస్ చేయడం ఇంకా అందుబాటులో లేదు.', 'अरबी अक्षर शब्द के भीतर अपना रूप बदलते हैं। ये रूप फ़ॉन्ट बनाता है; इन्हें ट्रेस करना अभी उपलब्ध नहीं है।', 'تتغيّر أشكال الحروف العربية داخل الكلمة. الخط هو الذي يرسم هذه الأشكال؛ والتتبّع عليها غير متاح بعد.'],
  'forms.nojoin': ['This letter does not join to the letter after it, so it has no start or middle shape.', 'ఈ అక్షరం తర్వాతి అక్షరానికి కలవదు, కాబట్టి దీనికి ప్రారంభ లేదా మధ్య రూపం లేదు.', 'यह अक्षर अपने बाद वाले अक्षर से नहीं जुड़ता, इसलिए इसका शुरू या बीच का रूप नहीं होता।', 'لا يتّصل هذا الحرف بما بعده، لذا ليس له شكل في أول الكلمة أو وسطها.'],
};
// Categories only some languages need (Arabic has six plural forms). Written for Arabic; en/te/hi do not use them.
const AR_ONLY = { 'lang.count.zero': 'لا لغات', 'lang.count.two': 'لغتان', 'lang.count.few': '{n} لغات', 'lang.count.many': '{n} لغة' };
const out = { en: {}, te: {}, hi: {}, ar: {} };
for (const [k, r] of Object.entries(ROWS)) ['en', 'te', 'hi', 'ar'].forEach((l, i) => { out[l][k] = r[i]; });
Object.assign(out.ar, AR_ONLY);
export const LANGSTR = out;
