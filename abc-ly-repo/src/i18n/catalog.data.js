// The language catalog: every language ABC LY plans to support. This is a PRODUCT TARGET, not a claim that any
// language other than the four with lesson content has been translated or validated. Identity data only
// (tag, names, script, direction); support status is derived in catalog.js from what actually exists.
// Tags are BCP 47. Script is ISO 15924. Native names were written by a developer and have not been checked by speakers.
// Row: [tag, English name, native name, script, direction, group, note?]
export const GROUPS = { in: 'Indian languages', eu: 'European languages', me: 'Middle Eastern and Central Asian languages', ea: 'East Asian languages', sea: 'Southeast Asian languages', af: 'African languages', intl: 'Additional international languages' };
export const ROWS = [
  ['en', 'English', 'English', 'Latn', 'ltr', 'in'], ['te', 'Telugu', 'తెలుగు', 'Telu', 'ltr', 'in'], ['hi', 'Hindi', 'हिन्दी', 'Deva', 'ltr', 'in'],
  ['ta', 'Tamil', 'தமிழ்', 'Taml', 'ltr', 'in'], ['kn', 'Kannada', 'ಕನ್ನಡ', 'Knda', 'ltr', 'in'], ['ml', 'Malayalam', 'മലയാളം', 'Mlym', 'ltr', 'in'],
  ['bn', 'Bengali', 'বাংলা', 'Beng', 'ltr', 'in'], ['mr', 'Marathi', 'मराठी', 'Deva', 'ltr', 'in'], ['gu', 'Gujarati', 'ગુજરાતી', 'Gujr', 'ltr', 'in'],
  ['pa', 'Punjabi', 'ਪੰਜਾਬੀ', 'Guru', 'ltr', 'in', 'Gurmukhi script (India). Shahmukhi (Arabic script) is a separate decision.'], ['or', 'Odia', 'ଓଡ଼ିଆ', 'Orya', 'ltr', 'in'],
  ['as', 'Assamese', 'অসমীয়া', 'Beng', 'ltr', 'in'], ['ur', 'Urdu', 'اردو', 'Arab', 'rtl', 'in', 'Nastaliq is the usual handwriting style; font support needs care.'],
  ['sa', 'Sanskrit', 'संस्कृतम्', 'Deva', 'ltr', 'in'], ['ks', 'Kashmiri', 'كٲشُر', 'Arab', 'rtl', 'in', 'Perso-Arabic script; Devanagari is also used.'],
  ['kok', 'Konkani', 'कोंकणी', 'Deva', 'ltr', 'in', 'Also written in Roman, Kannada and Malayalam scripts.'], ['ne', 'Nepali', 'नेपाली', 'Deva', 'ltr', 'in'],
  ['sd', 'Sindhi', 'سنڌي', 'Arab', 'rtl', 'in', 'Devanagari is also used in India.'], ['mni-Mtei', 'Manipuri (Meitei)', 'ꯃꯩꯇꯩꯂꯣꯟ', 'Mtei', 'ltr', 'in', 'Meitei Mayek script; Bengali script is also used.'],
  ['brx', 'Bodo', 'बड़ो', 'Deva', 'ltr', 'in'], ['doi', 'Dogri', 'डोगरी', 'Deva', 'ltr', 'in'], ['sat', 'Santali', 'ᱥᱟᱱᱛᱟᱲᱤ', 'Olck', 'ltr', 'in', 'Ol Chiki script.'], ['mai', 'Maithili', 'मैथिली', 'Deva', 'ltr', 'in'],

  ['es', 'Spanish', 'Español', 'Latn', 'ltr', 'eu'], ['fr', 'French', 'Français', 'Latn', 'ltr', 'eu'], ['de', 'German', 'Deutsch', 'Latn', 'ltr', 'eu'],
  ['it', 'Italian', 'Italiano', 'Latn', 'ltr', 'eu'], ['pt', 'Portuguese', 'Português', 'Latn', 'ltr', 'eu', 'Brazilian (pt-BR) and European (pt-PT) variants to be decided.'],
  ['en-GB', 'British English', 'English (UK)', 'Latn', 'ltr', 'eu'], ['nl', 'Dutch', 'Nederlands', 'Latn', 'ltr', 'eu'], ['sv', 'Swedish', 'Svenska', 'Latn', 'ltr', 'eu'],
  ['nb', 'Norwegian (Bokmål)', 'Norsk bokmål', 'Latn', 'ltr', 'eu', 'Nynorsk (nn) is a separate variant.'], ['da', 'Danish', 'Dansk', 'Latn', 'ltr', 'eu'],
  ['fi', 'Finnish', 'Suomi', 'Latn', 'ltr', 'eu'], ['is', 'Icelandic', 'Íslenska', 'Latn', 'ltr', 'eu'], ['ga', 'Irish', 'Gaeilge', 'Latn', 'ltr', 'eu'],
  ['cy', 'Welsh', 'Cymraeg', 'Latn', 'ltr', 'eu'], ['pl', 'Polish', 'Polski', 'Latn', 'ltr', 'eu'], ['cs', 'Czech', 'Čeština', 'Latn', 'ltr', 'eu'],
  ['sk', 'Slovak', 'Slovenčina', 'Latn', 'ltr', 'eu'], ['hu', 'Hungarian', 'Magyar', 'Latn', 'ltr', 'eu'], ['ro', 'Romanian', 'Română', 'Latn', 'ltr', 'eu'],
  ['bg', 'Bulgarian', 'Български', 'Cyrl', 'ltr', 'eu'], ['el', 'Greek', 'Ελληνικά', 'Grek', 'ltr', 'eu'], ['hr', 'Croatian', 'Hrvatski', 'Latn', 'ltr', 'eu'],
  ['sr-Cyrl', 'Serbian', 'Српски', 'Cyrl', 'ltr', 'eu', 'Serbian is written in Cyrillic and Latin (sr-Latn); both are in official use.'], ['sl', 'Slovenian', 'Slovenščina', 'Latn', 'ltr', 'eu'],
  ['uk', 'Ukrainian', 'Українська', 'Cyrl', 'ltr', 'eu'], ['ru', 'Russian', 'Русский', 'Cyrl', 'ltr', 'eu'], ['lt', 'Lithuanian', 'Lietuvių', 'Latn', 'ltr', 'eu'],
  ['lv', 'Latvian', 'Latviešu', 'Latn', 'ltr', 'eu'], ['et', 'Estonian', 'Eesti', 'Latn', 'ltr', 'eu'], ['sq', 'Albanian', 'Shqip', 'Latn', 'ltr', 'eu'],
  ['eu', 'Basque', 'Euskara', 'Latn', 'ltr', 'eu'], ['ca', 'Catalan', 'Català', 'Latn', 'ltr', 'eu'], ['gl', 'Galician', 'Galego', 'Latn', 'ltr', 'eu'], ['tr', 'Turkish', 'Türkçe', 'Latn', 'ltr', 'eu'],

  ['ar', 'Arabic', 'العربية', 'Arab', 'rtl', 'me'], ['fa', 'Persian (Farsi)', 'فارسی', 'Arab', 'rtl', 'me'], ['he', 'Hebrew', 'עברית', 'Hebr', 'rtl', 'me'],
  ['ckb', 'Kurdish (Sorani)', 'کوردیی ناوەندی', 'Arab', 'rtl', 'me', 'Kurmanji (ku, Latin script) is a separate variant.'], ['ps', 'Pashto', 'پښتو', 'Arab', 'rtl', 'me'],
  ['az', 'Azerbaijani', 'Azərbaycanca', 'Latn', 'ltr', 'me'], ['kk', 'Kazakh', 'Қазақша', 'Cyrl', 'ltr', 'me', 'A move to a Latin alphabet is under way.'],
  ['uz', 'Uzbek', 'Oʻzbekcha', 'Latn', 'ltr', 'me'], ['ky', 'Kyrgyz', 'Кыргызча', 'Cyrl', 'ltr', 'me'], ['tg', 'Tajik', 'Тоҷикӣ', 'Cyrl', 'ltr', 'me'],
  ['hy', 'Armenian', 'Հայերեն', 'Armn', 'ltr', 'me'], ['ka', 'Georgian', 'ქართული', 'Geor', 'ltr', 'me'],

  ['zh-Hans', 'Chinese (Simplified)', '简体中文', 'Hans', 'ltr', 'ea'], ['zh-Hant', 'Chinese (Traditional)', '繁體中文', 'Hant', 'ltr', 'ea'],
  ['ja', 'Japanese', '日本語', 'Jpan', 'ltr', 'ea', 'Hiragana, katakana and kanji are separate learning inventories.'], ['ko', 'Korean', '한국어', 'Kore', 'ltr', 'ea'],
  ['mn', 'Mongolian', 'Монгол', 'Cyrl', 'ltr', 'ea', 'Cyrillic. Traditional Mongolian script is not planned yet.'],

  ['id', 'Indonesian', 'Bahasa Indonesia', 'Latn', 'ltr', 'sea'], ['ms', 'Malay', 'Bahasa Melayu', 'Latn', 'ltr', 'sea'], ['vi', 'Vietnamese', 'Tiếng Việt', 'Latn', 'ltr', 'sea'],
  ['th', 'Thai', 'ไทย', 'Thai', 'ltr', 'sea'], ['my', 'Burmese', 'မြန်မာ', 'Mymr', 'ltr', 'sea'], ['km', 'Khmer', 'ខ្មែរ', 'Khmr', 'ltr', 'sea'],
  ['lo', 'Lao', 'ລາວ', 'Laoo', 'ltr', 'sea'], ['fil', 'Filipino', 'Filipino', 'Latn', 'ltr', 'sea'], ['ceb', 'Cebuano', 'Cebuano', 'Latn', 'ltr', 'sea'],

  ['sw', 'Swahili', 'Kiswahili', 'Latn', 'ltr', 'af'], ['am', 'Amharic', 'አማርኛ', 'Ethi', 'ltr', 'af'], ['yo', 'Yoruba', 'Yorùbá', 'Latn', 'ltr', 'af'],
  ['ig', 'Igbo', 'Igbo', 'Latn', 'ltr', 'af'], ['ha', 'Hausa', 'Hausa', 'Latn', 'ltr', 'af'], ['so', 'Somali', 'Soomaali', 'Latn', 'ltr', 'af'],
  ['zu', 'Zulu', 'isiZulu', 'Latn', 'ltr', 'af'], ['xh', 'Xhosa', 'isiXhosa', 'Latn', 'ltr', 'af'], ['af', 'Afrikaans', 'Afrikaans', 'Latn', 'ltr', 'af'],
  ['sn', 'Shona', 'chiShona', 'Latn', 'ltr', 'af'], ['rw', 'Kinyarwanda', 'Ikinyarwanda', 'Latn', 'ltr', 'af'], ['mg', 'Malagasy', 'Malagasy', 'Latn', 'ltr', 'af'],
  ['st', 'Sesotho', 'Sesotho', 'Latn', 'ltr', 'af'], ['tn', 'Setswana', 'Setswana', 'Latn', 'ltr', 'af'], ['wo', 'Wolof', 'Wolof', 'Latn', 'ltr', 'af'],

  ['ht', 'Haitian Creole', 'Kreyòl ayisyen', 'Latn', 'ltr', 'intl'], ['eo', 'Esperanto', 'Esperanto', 'Latn', 'ltr', 'intl'], ['la', 'Latin', 'Latina', 'Latn', 'ltr', 'intl'],
  ['lb', 'Luxembourgish', 'Lëtzebuergesch', 'Latn', 'ltr', 'intl'], ['mt', 'Maltese', 'Malti', 'Latn', 'ltr', 'intl'], ['mi', 'Māori', 'Māori', 'Latn', 'ltr', 'intl'],
  ['sm', 'Samoan', 'Gagana Sāmoa', 'Latn', 'ltr', 'intl'], ['to', 'Tongan', 'Lea faka-Tonga', 'Latn', 'ltr', 'intl'], ['fj', 'Fijian', 'Na Vosa Vakaviti', 'Latn', 'ltr', 'intl'],
];
