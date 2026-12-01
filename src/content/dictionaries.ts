import { services } from './site';

export type Locale = 'en' | 'ar';
export const isLocale = (value: string): value is Locale =>
  value === 'en' || value === 'ar';

const en = {
  meta: {
    title: 'KAIROS | Interface Tech — From Design to Experience',
    description:
      'Every great idea has its moment. Chadi, the independent frontend developer behind KAIROS, turns Figma and Adobe XD designs into responsive, interactive websites.',
    social: 'Every great idea has its moment. From Design to Experience.',
  },
  a11y: {
    skip: 'Skip to content',
    home: 'KAIROS home',
    primary: 'Primary',
    footer: 'Footer',
    language: 'Choose language',
    menu: 'Menu',
    close: 'Close',
    artwork: 'KAIROS — the luminous hourglass-shaped K',
  },
  nav: {
    work: 'Work',
    services: 'Services',
    process: 'Process',
    about: 'About',
    faq: 'FAQ',
    contact: 'Contact',
  },
  talk: 'Let’s Talk',
  hero: {
    eyebrow: 'INDEPENDENT FRONTEND DEVELOPER',
    title: 'Every great idea',
    continuation: 'has its',
    accent: 'moment.',
    description:
      'I turn designs into responsive, interactive websites built with precision and care.',
    explore: 'Explore My Work',
    signature: 'Your vision. My craft. The right moment.',
    caption: 'A moment of possibility.',
    baseline: 'FROM DESIGN TO EXPERIENCE.',
    discover: 'Discover the work',
  },
  work: {
    eyebrow: 'SELECTED WORK',
    title: 'Built to be experienced.',
    description:
      'A selection of projects exploring thoughtful interfaces, practical solutions, and the details behind each build.',
    projectLabel: 'PROJECT',
    selected: 'Selected project',
    pending: 'Preview pending',
    available: 'View case study',
    posDetails: 'Checkout, inventory & reporting',
    imagery: 'Project imagery to be added',
    details: 'Project details coming soon',
    next: 'The next chapter',
    future: 'Future client projects will appear here.',
    more: 'MORE TO COME',
  },
  services: {
    eyebrow: 'WHAT I DO',
    title: 'Your vision. Every detail.',
    description:
      'From responsive layouts to polished interactions, I build interfaces that feel as good as they function.',
    note: 'Your vision. Thoughtfully developed.',
    technical: 'FIGMA / ADOBE XD → WEB',
    items: services,
  },
  process: {
    eyebrow: 'HOW I WORK',
    title: 'A clear path from start to finish.',
    description:
      'A straightforward, collaborative process built around clear expectations, regular communication, and careful execution.',
    items: [
      {
        number: '01',
        title: 'Let’s Talk',
        description:
          'Tell me what you need and share your design or project requirements.',
        code: 'arrow-up-right',
      },
      {
        number: '02',
        title: 'Review & Plan',
        description:
          'Together, we clarify the scope, expectations, timeline, and pricing before work begins.',
        code: '—',
      },
      {
        number: '03',
        title: 'Build & Refine',
        description:
          'I develop the frontend, share progress, and refine the details with your feedback.',
        code: '</>',
      },
      {
        number: '04',
        title: 'Deliver',
        description:
          'You receive the responsive frontend and the deliverables we agreed on.',
        code: '✓',
      },
    ],
  },
  about: {
    eyebrow: 'BEHIND KAIROS',
    title: 'A personal approach.',
    portraitAlt:
      'Chadi wearing glasses, a light-blue suit and a white shirt against a dark navy-purple background.',
    profilesLabel: 'Professional profiles',
    newTab: 'opens in a new tab',
    intro: "Hi, I'm Chadi.",
    role: 'The developer behind KAIROS.',
    paragraphs: [
      "I'm a computer science graduate and independent frontend developer based in Lebanon. I enjoy building digital experiences where thoughtful visuals meet clean, functional code.",
      'My work spans responsive websites, interactive interfaces, and full-stack applications. I approach every project with attention to the details that shape how something looks, feels, and works.',
      'Through KAIROS, I work directly with clients to turn their ideas and visual concepts into polished web experiences, with clear communication and a collaborative approach from start to finish.',
    ],
    why: 'WHY KAIROS?',
    meaning:
      "KAIROS is inspired by the Greek idea of the right moment. To me, it's about recognizing the opportunity to create something meaningful and having the skills to make it happen.",
  },
  faq: {
    eyebrow: 'A FEW ANSWERS',
    title: 'Before we begin.',
    description: 'A little clarity for your next step.',
    items: [
      {
        question: 'Do I need a Figma or Adobe XD file before contacting you?',
        answer:
          "Not necessarily. I specialize in turning existing Figma and Adobe XD designs into working websites, but you're welcome to reach out with an idea. Depending on the project's scope, I may also be able to help with the interface design before development begins.",
      },
      {
        question: 'Can you improve an existing website?',
        answer:
          "Absolutely. I can help refine layouts, improve responsiveness, polish interactions, and create a more consistent user experience. We'll review your website together to determine what needs attention.",
      },
      {
        question: 'How long does a typical project take?',
        answer:
          "It depends on the scope, complexity, and readiness of your materials. Once we've discussed your requirements, I'll provide a realistic timeline before development begins.",
      },
      {
        question: 'Do you work with international clients?',
        answer:
          "Yes! I'm based in Lebanon and open to working with clients internationally. We can discuss communication, availability, and project arrangements before getting started.",
      },
      {
        question: 'Do you handle hosting and deployment?',
        answer:
          "My primary focus is frontend development. If your project requires hosting or deployment, let me know so we can discuss the options and agree on what's included before starting.",
      },
    ],
  },
  contact: {
    eyebrow: 'LET’S CONNECT',
    title: 'Your next idea.',
    accent: 'Its next moment.',
    intro:
      "Have a project in mind? Tell me what you're looking to build, and let's see how we can make it happen.",
    notice: 'Contact details will be added soon.',
    unavailable: 'Details coming soon',
    available: 'Start a conversation',
    items: [
      {
        kind: 'instagram' as const,
        label: 'Instagram',
        description: 'Quick questions and project inquiries.',
      },
      {
        kind: 'whatsapp' as const,
        label: 'WhatsApp',
        description: 'Discuss your project directly.',
      },
      {
        kind: 'email' as const,
        label: 'Email',
        description: 'Detailed briefs and business inquiries.',
      },
    ],
  },
  footer: {
    tagline: 'Every great idea has its moment.',
    back: 'Back to top',
    rights: 'All rights reserved.',
    crafted: 'CRAFTED WITH INTENT.',
  },
};

export type Dictionary = typeof en;

const ar: Dictionary = {
  meta: {
    title: 'KAIROS | من التصميم إلى التجربة',
    description:
      'لكل فكرة مميزة لحظتها. شادي، مطوّر الواجهات المستقل وراء KAIROS، يحوّل تصاميم Figma وAdobe XD إلى مواقع متجاوبة وتفاعلية بعناية ودقة.',
    social: 'لكل فكرة مميزة لحظتها. من التصميم إلى التجربة.',
  },
  a11y: {
    skip: 'انتقل إلى المحتوى',
    home: 'الصفحة الرئيسية لـ KAIROS',
    primary: 'التنقل الرئيسي',
    footer: 'روابط التذييل',
    language: 'اختر اللغة',
    menu: 'القائمة',
    close: 'إغلاق',
    artwork: 'رمز KAIROS المضيء: حرف K على هيئة ساعة رملية',
  },
  nav: {
    work: 'الأعمال',
    services: 'الخدمات',
    process: 'كيف أعمل',
    about: 'عن كايروس',
    faq: 'الأسئلة الشائعة',
    contact: 'تواصل',
  },
  talk: 'لنتحدث',
  hero: {
    eyebrow: 'تطوير واجهات أمامية مستقل',
    title: 'لكل فكرة مميزة',
    continuation: '',
    accent: 'لحظتها.',
    description:
      'أحوّل تصاميمك إلى مواقع متجاوبة وتفاعلية، بدقة واهتمام بكل تفصيل.',
    explore: 'استكشف أعمالي',
    signature: 'رؤيتك. حرفتي. واللحظة المناسبة.',
    caption: 'لحظة تفتح باب الإمكانات.',
    baseline: 'من التصميم إلى التجربة.',
    discover: 'تعرّف إلى الأعمال',
  },
  work: {
    eyebrow: 'أعمال مختارة',
    title: 'مشاريع تستحق التجربة.',
    description:
      'مجموعة من المشاريع تجمع بين واجهات مدروسة وحلول عملية، مع نظرة إلى تفاصيل تنفيذ كل منها.',
    projectLabel: 'مشروع',
    selected: 'مشروع مختار',
    pending: 'المعاينة قريباً',
    available: 'عرض دراسة الحالة',
    posDetails: 'المبيعات والمخزون والتقارير',
    imagery: 'ستُضاف صور المشروع لاحقاً',
    details: 'تفاصيل المشروع قريباً',
    next: 'الفصل القادم',
    future: 'ستظهر مشاريع العملاء القادمة هنا.',
    more: 'المزيد قريباً',
  },
  services: {
    eyebrow: 'ما أقدّمه',
    title: 'رؤيتك. بكل تفاصيلها.',
    description:
      'من التخطيطات المتجاوبة إلى التفاعلات المتقنة، أبني واجهات تجمع بين جودة المظهر وسلاسة الاستخدام.',
    note: 'رؤيتك. نطوّرها بعناية.',
    technical: 'من FIGMA / ADOBE XD إلى الويب',
    items: [
      {
        number: '01',
        title: 'تحويل تصاميم Figma وAdobe XD إلى كود',
        description:
          'أحوّل المخططات الجاهزة إلى مواقع متجاوبة وتفاعلية، مع الحفاظ على التوجّه البصري الأصلي.',
        code: '</>',
      },
      {
        number: '02',
        title: 'تطوير مواقع متجاوبة',
        description:
          'أبني مواقع تتكيّف مع مختلف الشاشات، بتفاعلات متقنة ومكوّنات قابلة لإعادة الاستخدام واهتمام بالأداء.',
        code: '↔',
      },
      {
        number: '03',
        title: 'تصميم المواقع وتطويرها',
        description:
          'لم تجهّز مخططات الموقع بعد؟ يمكنني مساعدتك في بلورة الواجهة وبناء الموقع، بحسب نطاق المشروع.',
        code: '{ }',
      },
      {
        number: '04',
        title: 'تحسين واجهات المواقع',
        description:
          'أحسّن المواقع القائمة من خلال تعزيز سهولة الاستخدام واتساق التخطيط والتجاوب مع الشاشات وتفاصيل التفاعل.',
        code: '⌘',
      },
    ],
  },
  process: {
    eyebrow: 'كيف أعمل',
    title: 'خطوات واضحة من البداية إلى التسليم.',
    description:
      'آلية عمل بسيطة وتعاونية، تقوم على توقعات واضحة وتواصل منتظم وتنفيذ متأنٍّ.',
    items: [
      {
        number: '01',
        title: 'لنتحدث',
        description: 'أخبرني بما تحتاجه وشاركني التصميم أو متطلبات المشروع.',
        code: 'arrow-up-right',
      },
      {
        number: '02',
        title: 'نراجع ونخطّط',
        description:
          'نحدّد معاً نطاق العمل والتوقعات والمدة والتكلفة قبل البدء.',
        code: '—',
      },
      {
        number: '03',
        title: 'أطوّر ونراجع',
        description:
          'أنفّذ الواجهة وأشاركك التقدّم، ثم أصقل التفاصيل بناءً على ملاحظاتك.',
        code: '</>',
      },
      {
        number: '04',
        title: 'التسليم',
        description:
          'تستلم الواجهة المتجاوبة والملفات والمخرجات التي اتفقنا عليها.',
        code: '✓',
      },
    ],
  },
  about: {
    eyebrow: 'وراء KAIROS',
    title: 'تعاون بطابع شخصي.',
    portraitAlt:
      'شادي يرتدي نظارة وبدلة زرقاء فاتحة وقميصاً أبيض أمام خلفية داكنة باللونين الكحلي والبنفسجي.',
    profilesLabel: 'الملفات المهنية',
    newTab: 'يفتح في علامة تبويب جديدة',
    intro: 'مرحباً، أنا شادي.',
    role: 'المطوّر وراء KAIROS.',
    paragraphs: [
      'أنا خريج علوم حاسوب ومطوّر واجهات أمامية مستقل مقيم في لبنان. أستمتع ببناء تجارب رقمية تجمع بين عناصر بصرية مدروسة وكود منظّم وعملي.',
      'يشمل عملي المواقع المتجاوبة والواجهات التفاعلية والتطبيقات المتكاملة بواجهاتها الأمامية والخلفية. أتعامل مع كل مشروع باهتمام بالتفاصيل التي تحدّد مظهره وطريقة التفاعل معه وكيفية عمله.',
      'من خلال KAIROS، أعمل مباشرةً مع العملاء لتحويل أفكارهم وتصوراتهم البصرية إلى تجارب ويب متقنة، مع تواصل واضح وتعاون مستمر من البداية إلى التسليم.',
    ],
    why: 'لماذا KAIROS؟',
    meaning:
      'يستلهم اسم KAIROS معناه من المفهوم اليوناني للحظة المناسبة. بالنسبة إليّ، هو إدراك الفرصة لصنع شيء ذي معنى، وامتلاك المهارات اللازمة لتحقيقه.',
  },
  faq: {
    eyebrow: 'أسئلة شائعة',
    title: 'قبل أن نبدأ.',
    description: 'إجابات تساعدك على اتخاذ الخطوة التالية.',
    items: [
      {
        question: 'هل أحتاج إلى ملف Figma أو Adobe XD قبل التواصل معك؟',
        answer:
          'ليس بالضرورة. أتخصّص في تحويل تصاميم Figma وAdobe XD الجاهزة إلى مواقع فعلية، لكن يمكنك التواصل معي حتى لو كانت لديك فكرة فقط. وبحسب نطاق المشروع، قد أتمكّن أيضاً من مساعدتك في تصميم الواجهة قبل بدء التطوير.',
      },
      {
        question: 'هل يمكنك تحسين موقع قائم؟',
        answer:
          'بالتأكيد. يمكنني تحسين التخطيطات والتجاوب مع الشاشات، وصقل التفاعلات، وتعزيز اتساق تجربة المستخدم. نراجع موقعك معاً لتحديد الجوانب التي تحتاج إلى اهتمام.',
      },
      {
        question: 'كم يستغرق المشروع عادةً؟',
        answer:
          'تعتمد المدة على نطاق المشروع وتعقيده وجاهزية المواد المطلوبة. بعد مناقشة متطلباتك، أقدّم لك جدولاً زمنياً واقعياً قبل بدء التطوير.',
      },
      {
        question: 'هل تعمل مع عملاء من دول أخرى؟',
        answer:
          'نعم! أنا مقيم في لبنان وأرحّب بالتعاون مع عملاء من مختلف الدول. يمكننا مناقشة آلية التواصل والتفرّغ وترتيبات المشروع قبل البدء.',
      },
      {
        question: 'هل تشمل الخدمة الاستضافة والنشر؟',
        answer:
          'أركّز بشكل أساسي على تطوير الواجهات الأمامية. إذا كان مشروعك يحتاج إلى استضافة أو نشر، أخبرني لنناقش الخيارات ونتفق على ما يشمله العمل قبل البدء.',
      },
    ],
  },
  contact: {
    eyebrow: 'لنبقَ على تواصل',
    title: 'فكرتك القادمة.',
    accent: 'لحظتها القادمة.',
    intro:
      'لديك مشروع في ذهنك؟ أخبرني بما ترغب في بنائه، ولنرَ كيف يمكننا تحقيقه معاً.',
    notice: 'ستُضاف معلومات التواصل قريباً.',
    unavailable: 'معلومات التواصل قريباً',
    available: 'ابدأ المحادثة',
    items: [
      {
        kind: 'instagram',
        label: 'إنستغرام',
        description: 'للأسئلة السريعة والاستفسار عن المشاريع.',
      },
      {
        kind: 'whatsapp',
        label: 'واتساب',
        description: 'لنتحدث مباشرةً عن مشروعك.',
      },
      {
        kind: 'email',
        label: 'البريد الإلكتروني',
        description: 'لتفاصيل المشروع والاستفسارات المهنية.',
      },
    ],
  },
  footer: {
    tagline: 'لكل فكرة مميزة لحظتها.',
    back: 'العودة إلى الأعلى',
    rights: 'جميع الحقوق محفوظة.',
    crafted: 'صُنع بعناية.',
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, ar };
