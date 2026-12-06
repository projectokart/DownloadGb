(function () {
  const translations = {
    en: {
      subtitle: 'Paste any URL, any website, any file, any video link like YouTube, Instagram, Snapchat, any type of video, image and download with DownloadGb.',
      placeholder: 'Paste any video, image, PDF, file, or website URL...',
      whyTitle: 'Why Use DownloadGb',
      whySub: 'Save any video, story, reel, image, PDF, or file from YouTube, Instagram, Snapchat, X, and any website directly in your browser.',
      howTitle: 'How to Download with DownloadGb',
      howSub: 'Follow three simple steps to download any video, image, or file for free.',
      faqTitle: 'Frequently Asked Questions',
      faqSub: 'Everything you need to know about downloading videos, images, and files with DownloadGb.',
      navFeatures: 'Features',
      navHow: 'How to Download',
      navFaq: 'FAQ'
    },
    hi: {
      subtitle: 'कोई भी URL, वेबसाइट, फ़ाइल, या YouTube, Instagram, Snapchat का वीडियो या इमेज लिंक पेस्ट करें और DownloadGb से तुरंत डाउनलोड करें।',
      placeholder: 'कोई भी वीडियो, इमेज, PDF, फ़ाइल या वेबसाइट URL पेस्ट करें...',
      whyTitle: 'DownloadGb क्यों इस्तेमाल करें',
      whySub: 'YouTube, Instagram, Snapchat, X और किसी भी वेबसाइट से वीडियो, स्टोरी, रील, इमेज, PDF या फ़ाइल सीधे ब्राउज़र में सेव करें।',
      howTitle: 'DownloadGb से डाउनलोड कैसे करें',
      howSub: 'किसी भी वीडियो, इमेज या फ़ाइल को मुफ्त में डाउनलोड करने के लिए 3 आसान स्टेप्स फॉलो करें।',
      faqTitle: 'अक्सर पूछे जाने वाले सवाल (FAQ)',
      faqSub: 'DownloadGb से वीडियो, इमेज और फ़ाइलें डाउनलोड करने से जुड़ी सभी जानकारी।',
      navFeatures: 'फीचर्स',
      navHow: 'डाउनलोड कैसे करें',
      navFaq: 'FAQ'
    },
    es: {
      subtitle: 'Pega cualquier URL, sitio web, archivo o enlace de video como YouTube, Instagram, Snapchat y descarga con DownloadGb.',
      placeholder: 'Pega cualquier URL de video, imagen, PDF o archivo...',
      whyTitle: 'Por qué usar DownloadGb',
      whySub: 'Guarda cualquier video, historia, reel, imagen, PDF o archivo directamente desde tu navegador.',
      howTitle: 'Cómo descargar con DownloadGb',
      howSub: 'Sigue tres sencillos pasos para descargar cualquier video, imagen o archivo gratis.',
      faqTitle: 'Preguntas Frecuentes',
      faqSub: 'Todo lo que necesitas saber sobre cómo descargar con DownloadGb.',
      navFeatures: 'Características',
      navHow: 'Cómo descargar',
      navFaq: 'FAQ'
    },
    fr: {
      subtitle: 'Collez n’importe quelle URL, site web, fichier ou lien vidéo comme YouTube, Instagram, Snapchat et téléchargez avec DownloadGb.',
      placeholder: 'Collez une URL de vidéo, image, PDF ou fichier...',
      whyTitle: 'Pourquoi utiliser DownloadGb',
      whySub: 'Enregistrez n’importe quelle vidéo, story, reel, image, PDF ou fichier directement depuis votre navigateur.',
      howTitle: 'Comment télécharger avec DownloadGb',
      howSub: 'Suivez trois étapes simples pour télécharger gratuitement.',
      faqTitle: 'Questions Fréquentes',
      faqSub: 'Tout ce que vous devez savoir sur DownloadGb.',
      navFeatures: 'Fonctionnalités',
      navHow: 'Comment télécharger',
      navFaq: 'FAQ'
    },
    de: {
      subtitle: 'Fügen Sie eine beliebige URL, Website, Datei oder einen Videolink wie YouTube, Instagram, Snapchat ein und laden Sie mit DownloadGb herunter.',
      placeholder: 'Video-, Bild-, PDF- oder Website-URL einfügen...',
      whyTitle: 'Warum DownloadGb verwenden',
      whySub: 'Speichern Sie Videos, Stories, Reels, Bilder, PDFs oder Dateien direkt im Browser.',
      howTitle: 'So laden Sie mit DownloadGb herunter',
      howSub: 'Folgen Sie drei einfachen Schritten zum kostenlosen Download.',
      faqTitle: 'Häufig gestellte Fragen',
      faqSub: 'Alles, was Sie über DownloadGb wissen müssen.',
      navFeatures: 'Funktionen',
      navHow: 'Anleitung',
      navFaq: 'FAQ'
    },
    ar: {
      subtitle: 'الصق أي رابط أو موقع ويب أو ملف أو رابط فيديو مثل YouTube وInstagram وSnapchat وقم بالتنزيل عبر DownloadGb.',
      placeholder: 'الصق رابط الفيديو أو الصورة أو ملف PDF أو الموقع...',
      whyTitle: 'لماذا تستخدم DownloadGb',
      whySub: 'احفظ أي فيديو أو قصة أو صورة أو ملف PDF مباشرة من متصفحك مجانًا.',
      howTitle: 'كيفية التنزيل باستخدام DownloadGb',
      howSub: 'اتبع ثلاث خطوات بسيطة للتنزيل مجانًا.',
      faqTitle: 'الأسئلة الشائعة',
      faqSub: 'كل ما تحتاج معرفته حول التنزيل عبر DownloadGb.',
      navFeatures: 'المميزات',
      navHow: 'كيفية التنزيل',
      navFaq: 'الأسئلة الشائعة'
    }
  };

  function applyLanguage(lang) {
    const t = translations[lang] || translations.en;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t[key]) el.textContent = t[key];
    });

    const input = document.getElementById('url-input');
    if (input && t.placeholder) input.placeholder = t.placeholder;
    localStorage.setItem('downloadgb_lang', lang);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('downloadgb_lang') || 'en';
    document.querySelectorAll('#lang-menu [data-lang]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const lang = link.getAttribute('data-lang');
        applyLanguage(lang);
        const menu = document.getElementById('downloadgb-menu');
        if (menu) menu.classList.remove('is-active');
      });
    });
    applyLanguage(saved);
  });
})();
