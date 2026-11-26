import type { Locale } from './dictionaries';

export type ProjectScreen = {
  id: string;
  title: string;
  description: string;
  /** Public asset path, e.g. /projects/bon-marche-pos/checkout.webp. */
  src?: string;
  alt: string;
  width: number;
  height: number;
};
type EditorialSection = { title: string; text: string };
export type CaseStudyCopy = {
  title: string;
  eyebrow: string;
  description: string;
  overview: EditorialSection;
  screenshotNote?: string;
  challenge?: EditorialSection;
  solution?: EditorialSection;
  facts: { label: string; value: string }[];
  screens: ProjectScreen[];
  technical?: EditorialSection & { items: { title: string; text: string }[] };
};
export type CaseStudy = {
  slug: string;
  technologies: readonly string[];
  heroScreenId: string;
  nextSlug?: string;
  content: Record<Locale, CaseStudyCopy>;
};

export function projectHref(locale: Locale, slug: string) {
  return `${locale === 'ar' ? '/ar' : ''}/work/${slug}`;
}

export const caseStudyLabels = {
  en: {
    back: 'Back to all work',
    screens: 'Product walkthrough',
    screen: 'Screen',
    screenIntro: 'A closer look at the everyday retail workflows.',
    placeholder: 'Screenshot placeholder',
    placeholderNote: 'Actual application capture to be added',
    next: 'Next project',
    overview: 'Overview & challenge',
    overviewOnly: 'Project overview',
    challenge: 'The challenge',
    solution: 'The solution',
    solutionIndex: '02 /',
    overviewIndex: '01 /',
    screensIndex: '03 /',
    technicalIndex: '04 /',
    technical: 'Technical highlights',
    navigation: 'Project navigation',
    contact: 'Have a project in mind?',
    talk: 'Let’s talk',
  },
  ar: {
    back: 'العودة إلى جميع الأعمال',
    screens: 'جولة داخل النظام',
    screen: 'شاشة',
    screenIntro: 'نظرة أقرب إلى سير العمل اليومي في المتجر.',
    placeholder: 'مساحة مخصصة للقطة شاشة',
    placeholderNote: 'ستُضاف لقطة فعلية من التطبيق لاحقًا',
    next: 'المشروع التالي',
    overview: 'نظرة عامة والتحدي',
    overviewOnly: 'نظرة عامة',
    challenge: 'التحدي',
    solution: 'الحل',
    solutionIndex: '٠٢ /',
    overviewIndex: '٠١ /',
    screensIndex: '٠٣ /',
    technicalIndex: '٠٤ /',
    technical: 'أبرز الجوانب التقنية',
    navigation: 'التنقل بين المشاريع',
    contact: 'هل لديك مشروع في بالك؟',
    talk: 'لنتحدث',
  },
} satisfies Record<Locale, Record<string, string>>;

const dimensions = { width: 1366, height: 768 };

export const caseStudies: readonly CaseStudy[] = [
  {
    slug: 'bon-marche-pos',
    // Stack confirmed by the project owner during milestone 1.8.
    technologies: ['React', 'Electron', 'NestJS', 'PostgreSQL'],
    heroScreenId: 'checkout',
    content: {
      en: {
        title: 'Bon Marché POS',
        eyebrow: 'Selected work / Desktop application',
        description:
          'A desktop point-of-sale and store management system built for Bon Marché, bringing checkout, inventory, order management and financial reporting into one connected workspace.',
        screenshotNote:
          'The application is real. Screenshots use representative data to illustrate its workflows.',
        overview: {
          title: 'From everyday checkout to complete store management.',
          text: 'Bon Marché POS was developed to support the day-to-day operations of our supermarket. The application brings together the tools needed to manage products, inventory, transactions and financial records.\n\nThe goal was to bring these workflows together without sacrificing the speed and simplicity needed at the checkout counter.',
        },
        facts: [
          { label: 'Project type', value: 'Desktop POS application' },
          { label: 'Role', value: 'Development & interface implementation' },
          { label: 'Platform', value: 'Windows desktop' },
        ],
        challenge: {
          title: 'Different workflows, one connected system.',
          text: 'A retail application has to serve different needs throughout the day. Cashiers need quick product lookup, accurate totals and straightforward payment handling. Store management needs reliable stock information, transaction history and a clear view of financial performance.\n\nAt Bon Marché, an additional consideration is handling payments in both US dollars and Lebanese pounds, including transactions involving both currencies.\n\nThe challenge was to accommodate these requirements within one consistent interface, keeping everyday tasks accessible without overwhelming the people using it.',
        },
        solution: {
          title: 'A focused checkout, connected to everything behind it.',
          text: 'The checkout workspace keeps product selection, the active cart and payment controls visible together. Cashiers can move from finding an item to completing a sale without losing sight of the transaction.\n\nInventory, orders and accounting have their own dedicated views, allowing more detailed tasks to happen without crowding the checkout interface. These workflows share the same underlying records, keeping daily operations connected across the application.',
        },
        screens: [
          {
            id: 'checkout',
            title: 'The checkout workspace',
            description:
              'Products, the active cart and payment controls remain visible in one workspace, helping cashiers complete sales while keeping quantities, totals and USD/LBP payment details in view.',
            alt: 'Main Bon Marché POS checkout interface with products and the current transaction',
            src: '/projects/bon-marche-pos/pos-checkout.png',
            ...dimensions,
          },
          {
            id: 'reporting',
            title: 'Dashboard / Sales activity',
            description:
              'A single dashboard brings sales activity, inventory alerts and payment breakdowns together, making it easier to review store performance without navigating between multiple reports.',
            alt: 'Bon Marché POS sales reporting interface',
            src: '/projects/bon-marche-pos/dashboard.png',
            ...dimensions,
          },
          {
            id: 'inventory',
            title: 'Products, prices & stock',
            description:
              'A searchable product catalog keeps images, identifiers, categories, prices and stock quantities organized, supporting everyday product updates and inventory management.',
            alt: 'Bon Marché POS product and inventory management interface',
            src: '/projects/bon-marche-pos/inventory.png',
            ...dimensions,
          },
          {
            id: 'transactions',
            title: 'Orders / Transaction history',
            description:
              'Search and filtering tools make past transactions easier to locate and review, with order status, payment method and cashier information available directly from the transaction list.',
            alt: 'Bon Marché POS order and transaction management interface',
            src: '/projects/bon-marche-pos/orders.png',
            ...dimensions,
          },
          {
            id: 'receipt',
            title: 'Order details / Receipt',
            description:
              'Each order brings its purchased items, totals, payment amounts and exchange-rate details into one record. The receipt makes the final transaction breakdown clear, including payments involving USD and LBP.',
            alt: 'Bon Marché POS order details with a receipt and mixed USD and LBP payment',
            src: '/projects/bon-marche-pos/order-receipt.png',
            ...dimensions,
          },
          {
            id: 'accounting',
            title: 'Accounting',
            description:
              'Sales, returns, cost of goods and operating expenses are presented in a structured financial overview, with dedicated areas for VAT, other taxes, payables and owner consumption.',
            alt: 'Bon Marché POS accounting overview with sales, costs and profit figures',
            src: '/projects/bon-marche-pos/accounting.png',
            ...dimensions,
          },
        ],
        technical: {
          title: 'Engineering a connected retail experience.',
          text: 'Bon Marché POS combines a React-based desktop interface with backend services and persistent data. The implementation focuses on keeping everyday retail tasks accessible while supporting the more detailed workflows behind checkout, inventory and financial management.',
          items: [
            {
              title: 'A task-focused desktop interface',
              text: 'React powers the application interface, while Electron delivers it as a Windows desktop application. Checkout keeps the product grid, cart and payment controls together, while management screens use searchable tables, filters and clear status indicators to organize more detailed tasks.',
            },
            {
              title: 'USD/LBP checkout and payment records',
              text: 'The checkout supports payments in US dollars, Lebanese pounds or a combination of both. Transaction details and receipts retain the relevant totals, amounts received and exchange-rate information, making each payment easier to review and trace.',
            },
            {
              title: 'Connected workflows and persistent records',
              text: "The React interface communicates with a NestJS backend backed by PostgreSQL. Product information, inventory quantities and transaction records remain available across the application's workflows, connecting checkout activity with the information needed for store management and later review.",
            },
            {
              title: 'Financial reporting beyond the sale',
              text: 'The accounting interface separates sales, returns, cost of goods, operating expenses and profit into readable financial summaries. Dedicated views for VAT, other taxes, payables and owner consumption provide additional detail without reducing financial reporting to a single sales figure.',
            },
          ],
        },
      },
      ar: {
        title: 'Bon Marché POS',
        eyebrow: 'أعمال مختارة / تطبيق سطح مكتب',
        description:
          'نظام نقاط بيع وإدارة متجر لسطح المكتب، طُوّر لمتجر Bon Marché ليجمع إتمام البيع والمخزون وإدارة الطلبات والتقارير المالية في مساحة عمل مترابطة.',
        screenshotNote:
          'التطبيق فعلي، وتستخدم لقطات الشاشة بيانات توضيحية لعرض وظائفه.',
        overview: {
          title: 'من البيع اليومي إلى إدارة المتجر بالكامل.',
          text: 'طُوّر Bon Marché POS لدعم العمل اليومي في السوبرماركت الخاص بنا. يجمع التطبيق الأدوات اللازمة لإدارة المنتجات والمخزون والمعاملات والسجلات المالية.\n\nكان الهدف ربط هذه المهام مع الحفاظ على السرعة والبساطة اللازمتين عند صندوق البيع.',
        },
        facts: [
          { label: 'نوع المشروع', value: 'تطبيق نقاط بيع لسطح المكتب' },
          { label: 'الدور', value: 'التطوير وتنفيذ الواجهة' },
          { label: 'المنصة', value: 'سطح مكتب Windows' },
        ],
        challenge: {
          title: 'مهام مختلفة، ونظام واحد مترابط.',
          text: 'يحتاج تطبيق المتجر إلى تلبية احتياجات مختلفة على مدار اليوم. يحتاج الكاشير إلى البحث السريع عن المنتجات، وإجماليات دقيقة، وخطوات دفع واضحة. وتحتاج إدارة المتجر إلى معلومات موثوقة عن المخزون، وسجل للمعاملات، وصورة واضحة عن الأداء المالي.\n\nوفي Bon Marché، يجب أيضًا التعامل مع الدفع بالدولار الأميركي والليرة اللبنانية، بما في ذلك استخدام العملتين في عملية دفع واحدة.\n\nكان التحدي استيعاب هذه المتطلبات ضمن واجهة متناسقة، تُبقي المهام اليومية في متناول المستخدمين من دون إرباكهم بكثرة التفاصيل.',
        },
        solution: {
          title: 'واجهة بيع مركّزة، مرتبطة بكل ما يجري خلفها.',
          text: 'تجمع واجهة البيع بين اختيار المنتجات وسلة المشتريات الحالية وخيارات الدفع ضمن مساحة عمل واحدة. وبذلك، يستطيع أمين الصندوق الانتقال من البحث عن منتج إلى إتمام عملية البيع مع إبقاء تفاصيل المعاملة أمامه.\n\nخُصّصت واجهات مستقلة للمخزون والطلبات والمحاسبة، لتوفير مساحة للمهام التفصيلية من دون ازدحام شاشة البيع. وتعتمد هذه الواجهات على سجلات مترابطة، ما يساعد على تنظيم العمليات اليومية ضمن نظام واحد.',
        },
        screens: [
          {
            id: 'checkout',
            title: 'واجهة البيع',
            description:
              'تظهر المنتجات وسلة المشتريات وخيارات الدفع ضمن مساحة عمل واحدة، ما يساعد أمين الصندوق على إتمام المبيعات مع متابعة الكميات والإجمالي وتفاصيل الدفع بالدولار الأميركي والليرة اللبنانية.',
            alt: 'واجهة إتمام البيع الرئيسية في التطبيق، مع المنتجات والمعاملة الحالية',
            src: '/projects/bon-marche-pos/pos-checkout.png',
            ...dimensions,
          },
          {
            id: 'reporting',
            title: 'لوحة التحكم / نشاط المبيعات',
            description:
              'تجمع لوحة التحكم نشاط المبيعات وتنبيهات المخزون وتوزيع المدفوعات في مكان واحد، ما يسهّل متابعة أداء المتجر من دون الحاجة إلى التنقّل بين تقارير متعددة.',
            alt: 'واجهة تقارير المبيعات في التطبيق',
            src: '/projects/bon-marche-pos/dashboard.png',
            ...dimensions,
          },
          {
            id: 'inventory',
            title: 'المنتجات والأسعار والمخزون',
            description:
              'ينظّم دليل المنتجات القابل للبحث الصور والرموز التعريفية والفئات والأسعار والكميات المتوفرة، ما يسهّل تحديث بيانات المنتجات وإدارة المخزون يومياً.',
            alt: 'واجهة إدارة المنتجات والمخزون في التطبيق',
            src: '/projects/bon-marche-pos/inventory.png',
            ...dimensions,
          },
          {
            id: 'transactions',
            title: 'الطلبات / سجل المعاملات',
            description:
              'تسهّل أدوات البحث والتصفية العثور على المعاملات السابقة ومراجعتها، مع عرض حالة الطلب وطريقة الدفع واسم أمين الصندوق مباشرةً ضمن سجل المعاملات.',
            alt: 'واجهة إدارة الطلبات والمعاملات في التطبيق',
            src: '/projects/bon-marche-pos/orders.png',
            ...dimensions,
          },
          {
            id: 'receipt',
            title: 'تفاصيل الطلب / الإيصال',
            description:
              'يجمع سجل كل طلب المنتجات المشتراة والإجماليات والمبالغ المدفوعة وتفاصيل سعر الصرف. ويوضّح الإيصال تفاصيل المعاملة النهائية، بما فيها المدفوعات بالدولار الأميركي والليرة اللبنانية.',
            alt: 'تفاصيل طلب في التطبيق مع إيصال ودفعة بالدولار والليرة اللبنانية',
            src: '/projects/bon-marche-pos/order-receipt.png',
            ...dimensions,
          },
          {
            id: 'accounting',
            title: 'المحاسبة',
            description:
              'تُعرض المبيعات والمرتجعات وتكلفة البضاعة والمصاريف التشغيلية ضمن ملخّص مالي منظّم، مع أقسام مستقلة لضريبة القيمة المضافة والضرائب الأخرى والمبالغ المستحقة واستهلاك المالك.',
            alt: 'واجهة المحاسبة في التطبيق تعرض المبيعات والتكاليف والأرباح',
            src: '/projects/bon-marche-pos/accounting.png',
            ...dimensions,
          },
        ],
        technical: {
          title: 'بناء تجربة مترابطة لإدارة المتجر.',
          text: 'يجمع نظام Bon Marché POS بين واجهة مكتبية مبنية باستخدام React وخدمات خلفية وبيانات محفوظة في قاعدة بيانات. ويركّز التنفيذ على تسهيل المهام اليومية داخل المتجر، مع دعم العمليات الأكثر تفصيلاً المرتبطة بالبيع والمخزون والإدارة المالية.',
          items: [
            {
              title: 'واجهة مكتبية مصمّمة حول المهام',
              text: 'تُستخدم React لبناء واجهة التطبيق، فيما يتيح Electron تشغيلها كتطبيق مكتبي على Windows. تجمع شاشة البيع المنتجات وسلة المشتريات وخيارات الدفع، بينما تعتمد شاشات الإدارة على الجداول القابلة للبحث وأدوات التصفية ومؤشرات الحالة لتنظيم المهام الأكثر تفصيلاً.',
            },
            {
              title: 'الدفع بالدولار والليرة وتوثيق المعاملات',
              text: 'يدعم نظام البيع الدفع بالدولار الأميركي أو الليرة اللبنانية أو باستخدام العملتين معاً. وتحتفظ تفاصيل المعاملة والإيصالات بالإجماليات والمبالغ المستلمة ومعلومات سعر الصرف، ما يسهّل مراجعة كل عملية دفع وتتبع تفاصيلها.',
            },
            {
              title: 'عمليات مترابطة وسجلات محفوظة',
              text: 'تتواصل واجهة React مع خدمات خلفية مبنية باستخدام NestJS وقاعدة بيانات PostgreSQL. وتبقى معلومات المنتجات وكميات المخزون وسجلات المعاملات متاحة عبر أقسام التطبيق، ما يربط عمليات البيع بالمعلومات اللازمة لإدارة المتجر ومراجعة سجلاته لاحقاً.',
            },
            {
              title: 'تقارير مالية تتجاوز إجمالي المبيعات',
              text: 'تفصل واجهة المحاسبة بين المبيعات والمرتجعات وتكلفة البضاعة والمصاريف التشغيلية والأرباح ضمن ملخّصات مالية واضحة. كما توفّر أقساماً مستقلة لضريبة القيمة المضافة والضرائب الأخرى والمبالغ المستحقة واستهلاك المالك، لتقديم صورة مالية أشمل من مجرد إجمالي المبيعات.',
            },
          ],
        },
      },
    },
  },
];

export function getCaseStudy(slug: string) {
  return caseStudies.find((project) => project.slug === slug);
}
