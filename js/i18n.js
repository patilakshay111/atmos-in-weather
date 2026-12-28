// Tiny i18n: English (source) + Hindi for static UI labels.
// Dynamic weather condition names remain English (Open-Meteo labels).
const DICT = {
  hi: {
    'My location': 'मेरा स्थान',
    'Sun path': 'सूर्य पथ',
    Sunrise: 'सूर्योदय',
    Sunset: 'सूर्यास्त',
    'Daylight length': 'दिन की लंबाई',
    'Atmos insight': 'Atmos जानकारी',
    'Next 24 hours': 'अगले 24 घंटे',
    'Hover or tap a point for details': 'विवरण के लिए किसी बिंदु पर टैप करें',
    '7-day outlook': '7-दिन का पूर्वानुमान',
    'Air quality · US AQI': 'वायु गुणवत्ता · US AQI',
    'Today, outdoors': 'आज, बाहर',
    'Feels like': 'जैसा महसूस होता है',
    Humidity: 'आर्द्रता',
    Wind: 'हवा',
    Pressure: 'दबाव',
    'UV index': 'UV सूचकांक',
    Visibility: 'दृश्यता',
    'Cloud cover': 'बादल छाए',
    Precipitation: 'वर्षा',
    'Rain radar': 'वर्षा रडार',
    'Compare places': 'स्थानों की तुलना',
    Animate: 'एनिमेट',
    Pause: 'रोकें',
    'Live precipitation': 'लाइव वर्षा',
    'Radar unavailable right now': 'रडार अभी उपलब्ध नहीं है',
    'Finding place': 'स्थान खोजा जा रहा है',
    'Civil dawn → dusk': 'नागरिक भोर → शाम',
    'Sunshine today': 'आज धूप',
    Moon: 'चन्द्रमा',
    'Search any city on Earth…': 'पृथ्वी पर कोई भी शहर खोजें…',
    'Smart alerts': 'स्मार्ट अलर्ट',
    'Rain start/stop alerts': 'बारिश शुरू/बंद अलर्ट',
    'UV-rise alerts': 'UV बढ़ने पर अलर्ट',
    'Morning brief at': 'सुबह की जानकारी',
    Home: 'घर',
    Work: 'कार्यस्थल',
    'Use current': 'वर्तमान उपयोग करें',
    'Leave time (commute brief)': 'निकलने का समय (कम्यूट जानकारी)',
    'Save preferences': 'प्राथमिकताएँ सहेजें',
    'Trip weather & packing': 'यात्रा मौसम और पैकिंग',
    'Destination city…': 'गंतव्य शहर…',
    'Pack for this trip': 'इस यात्रा के लिए पैक करें',
    'Type a city…': 'शहर लिखें…',
    'Local time': 'स्थानीय समय',
    'Continue with Google': 'Google से जारी रखें',
    'signed up': 'साइन अप',
    'Sign out': 'साइन आउट',
    Set: 'सेट करें',
    Clear: 'साफ़ करें'
  }
};

let lang = 'en';
try {
  lang = localStorage.getItem('atmos-lang') || ((navigator.language || '').startsWith('hi') ? 'hi' : 'en');
} catch (e) {
  /* storage unavailable */
}
if (lang !== 'hi') lang = 'en';

export function getLang() {
  return lang;
}

export function setLang(l) {
  lang = l === 'hi' ? 'hi' : 'en';
  try {
    localStorage.setItem('atmos-lang', lang);
  } catch (e) {
    /* storage unavailable */
  }
}

export function t(key) {
  return (DICT[lang] && DICT[lang][key]) || key;
}

export function applyI18n() {
  document.documentElement.lang = lang;
  const dict = DICT[lang] || {};
  if (lang !== 'en') {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const key = node.nodeValue.trim();
      if (key && dict[key]) node.nodeValue = node.nodeValue.replace(key, dict[key]);
    }
  }
  const search = document.getElementById('search');
  if (search) search.placeholder = t('Search any city on Earth…');
  const tripCity = document.getElementById('tripCity');
  if (tripCity) tripCity.placeholder = t('Destination city…');
  for (const id of ['homeCity', 'workCity']) {
    const el = document.getElementById(id);
    if (el) el.placeholder = t('Type a city…');
  }
  const sel = document.getElementById('langSel');
  if (sel) sel.value = lang;
}
