import type { Lang, TranslationSchema } from '../types/domain';

export type { TranslationSchema } from '../types/domain';

export const SUPPORTED_LANGS: readonly Lang[] = ['tk', 'ru', 'en'] as const;

export function resolveInitialLang(stored: string | null | undefined): Lang {
  if (stored === 'tk' || stored === 'ru' || stored === 'en') {
    return stored;
  }
  return 'tk';
}

export const TRANSLATIONS: Record<Lang, TranslationSchema> = {
  tk: {
    meta: {
      title: 'HAZAR LINE — Hazar deňzi we dünýä boýunça multimodal ýük daşamalar',
      description:
        'Türkmenbaşy Halkara Deňiz Porty we Aşgabat logistika merkezi arkaly ýerli, halkara we deňiz ýük daşamalary.',
    },
    nav: {
      directions: 'Ugurlar',
      corridors: 'Koridorlar',
      workflow: 'Iş tertibi',
      calculator: 'Hasaplaýjy',
      cta: 'Ýük bahasyny hasapla',
      openMenu: 'Menýuny açmak',
      closeMenu: 'Menýuny ýapmak',
    },
    modes: {
      all: 'Ählisi',
      auto: 'Awtomatiki saýlaw (Maslahat berilýär)',
      local: 'Ýerli daşamalar',
      international: 'Halkara daşamalar',
      maritime: 'Deňiz daşamalary',
      localShort: 'Ýerli',
      internationalShort: 'Halkara',
      maritimeShort: 'Deňiz',
    },
    cargoTypes: {
      general: 'Adaty ýük (General)',
      container: 'Konteýner 20ft / 40ft',
      reefer: 'Refrižerator (Temperatur režimi)',
      oversized: 'Gabaritsiz / Taslama ýüki (OOG)',
    },
    hero: {
      eyebrow: 'CASPIAN MULTIMODAL HUB · 40.02°N 52.95°E',
      title: 'Hazar deňzinden dünýäniň ähli nokatlaryna',
      subtitle:
        'Türkmenbaşy porty we Aşgabat merkezi arkaly ýerli, halkara we deňiz konteýner daşamalary. Ýeke-täk konosament, takyk möhlet we 24/7 gözegçilik.',
      ctaPrimary: 'Ýük bahasyny hasapla',
      ctaSecondary: 'Daşama ugurlary',
      layerLabel: 'Ugur gatlagy',
      hudRoutesLabel: 'Işjeň ugurlar',
      hudPrimaryHubLabel: 'Esasy port',
      hudPrimaryHubValue: 'Türkmenbaşy · Aşgabat',
      hudDragHint: 'Globusy aýlamak üçin süýşüriň',
    },
    directions: {
      eyebrow: '01 / DAŞAMA UGURLARY',
      title: 'Üç ugur — bitewi logistika ulgamy',
      subtitle:
        'Türkmenistanyň bäş welaýatyndan başlap Hazar deňzi, Orta koridor we dünýä portlaryna çenli multimodal çözgütler.',
      stageHudLabel: '3D TEHNIKI STEND',
      ctaCalculate: 'Şu ugry hasapla',
      items: {
        local: {
          code: '01 / LOCAL',
          title: 'Ýerli daşamalar',
          subtitle: 'Türkmenistanyň ähli welaýatlary boýunça FTL we LTL',
          description:
            'Aşgabat, Türkmenbaşy, Mary, Türkmenabat, Daşoguz we Balkanabat arasynda gündelik awtoulag gatnawlary. GPS gözegçiligi we kepillendirilen gowşuryş wagty.',
          metrics: [
            { label: 'Ortaça möhlet', value: '24–48 sag' },
            { label: 'Ýük göterijiligi', value: '0.5–22 t' },
            { label: 'Gurşaw', value: '5 welaýat' },
          ],
        },
        international: {
          code: '02 / INTL',
          title: 'Halkara daşamalar',
          subtitle: 'Merkezi Aziýa, Eýran, Kawkaz, Türkiýe we Ýewropa',
          description:
            '40ft HC we TIR awtoulag hem-de awto+demir ýol koridorlary. Gümrük resminamalary, tranzit plombirlemesi we temperatur režimli refrižerator daşamalary.',
          metrics: [
            { label: 'Tranzit möhleti', value: '3–11 gün' },
            { label: 'Enjamlaşdyryş', value: '40ft HC / TIR' },
            { label: 'Koridorlar', value: '8 ýurt' },
          ],
        },
        maritime: {
          code: '03 / SEA',
          title: 'Deňiz daşamalary',
          subtitle: 'Hazar fider liniýalary we dünýä okean portlary',
          description:
            'Türkmenbaşy portundan Baku, Aktau we Astrahan ugurlaryna yzygiderli konteýner we Ro-Ro fiderleri. Stambul, Jebel Ali, Rotterdam we Şanhaý portlaryna bir bitewi konosament.',
          metrics: [
            { label: 'Hazar fideri', value: '48 sag' },
            { label: 'Konteýnerler', value: '20ft / 40ft' },
            { label: 'Port birikmeleri', value: '14+ port' },
          ],
        },
      },
    },
    corridors: {
      eyebrow: '02 / METRIKALAR WE KORIDORLAR',
      title: 'Hazar merkezinden esasy söwda ugurlary',
      subtitle:
        'Durnukly ugratma tertibi, aç-açan tranzit möhletleri we göni hasaplaýja geçmek mümkinçiligi.',
      kpis: [
        { value: '14+', label: 'Portlar we gury ýer logistika merkezleri' },
        { value: '48h', label: 'Türkmenbaşy ↔ Baku yzygiderli fideri' },
        { value: '98.4%', label: 'Tranzit möhletiniň ýerine ýetirilişi (SLA)' },
        { value: '24/7', label: 'Aşgabat we Türkmenbaşy dispetçer gözegçiligi' },
      ],
      filterLabel: 'Koridor görnüşi boýunça süzgüç',
      columns: {
        route: 'Ugur',
        mode: 'Görnüşi',
        transit: 'Tranzit wagty',
        frequency: 'Ýygylygy',
        action: 'Hereket',
      },
      daysUnit: 'gün',
      toCalculator: 'Hasaplaýja',
    },
    workflow: {
      eyebrow: '03 / IŞ TERTIBI',
      title: 'Gapy — Port — Deňiz — Gapy zynjyry',
      subtitle:
        'Ýüküňiziň her tapgyry ýeke-täk şertnama we bir jogapkär topar tarapyndan dolandyrylýar.',
      steps: [
        {
          code: '01',
          tag: 'DOOR / AŞGABAT HUB',
          title: 'Ýük alnyşy we konsolidasiýa',
          description:
            'Müşderiniň ammaryna awtoulag ibermek, takyk ölçeg we agram barlagy, eksport resminamalaryny taýýarlamak hem-de ýüki gaplamak.',
          highlight: 'Awtoulag 4 sagadyň dowamynda berilýär',
        },
        {
          code: '02',
          tag: 'PORT / TÜRKMENBAŞY',
          title: 'Port terminaly we gümrük',
          description:
            'Türkmenbaşy Halkara Deňiz Portunda kabul ediş, gümrük resmileşdirmesi, 20ft/40ft konteýnerlere ýa-da Ro-Ro gämisinde ýerleşdirmek.',
          highlight: 'Terminal B-04 · Ýöriteleşdirilen işleniş',
        },
        {
          code: '03',
          tag: 'SEA / CORRIDOR',
          title: 'Deňiz we tranzit geçişi',
          description:
            'Hazar deňzi boýunça fider gatnawy hem-de Baku, Poti ýa-da Bender-Abbas üsti bilen halkara deňiz we gury ýer liniýalaryna birikme.',
          highlight: 'Ýeke-täk konosament we onlaýn status',
        },
        {
          code: '04',
          tag: 'DOOR / DESTINATION',
          title: 'Alyja gowşuryş',
          description:
            'Baryş portunda ýüki boşatmak, import resminamalaryny tamamlamak we alyjynyň ammaryna çenli soňky mil eltip bermek.',
          highlight: 'Resminamalaryň doly toplumy bilen tabşyryş',
        },
      ],
    },
    calculator: {
      eyebrow: '04 / UGUR HASAPLAÝJYSY',
      title: 'Ýük daşamanyň deslapky hasaby',
      subtitle:
        'Ugradyş we baryş nokatlaryny, ýük görnüşini we agramyny saýlaň — ulgam amatly ugry, möhleti we takmynan bahany derrew hasaplar.',
      originLabel: 'Nireden (Ugradyş nokady)',
      destinationLabel: 'Nirä (Baryş nokady)',
      modeLabel: 'Daşama görnüşi',
      modeAutoHint: 'Awtomatiki saýlaw iň amatly koridory we port birikmesini kesgitleýär.',
      modeUnavailableHint: 'Saýlanan şäher jübüti üçin elýeterli däl',
      cargoTypeLabel: 'Ýük görnüşi',
      weightLabel: 'Ýüküň agramy',
      weightUnit: 't',
      resultTitle: 'Hasaplamanyň netijesi',
      routeChainLabel: 'Ugur zynjyry',
      resolvedModeLabel: 'Saýlanan görnüş',
      equipmentLabel: 'Maslahat berilýän ulag / konteýner',
      distanceLabel: 'Umumy aralyk',
      distanceUnit: 'km',
      transitLabel: 'Takmynan möhlet',
      daysUnit: 'gün',
      estimateLabel: 'Deslapky baha aralygy (USD)',
      disclaimer:
        'Indikatiw hasaplama bolup, jemgyýetçilik ofertasy däldir. Takyk nyrh ýüküň ölçeglerine we senesine görä tassyklanýar.',
      openInquiryCta: 'Şu hasap boýunça ýüzlenme ibermek',
    },
    form: {
      title: 'Ýüzlenme resmileşdirmek',
      subtitle: 'Hasaplanan ugur ýüzlenmäňize awtomatiki birikdiriler.',
      nameLabel: 'Adyňyz we familiýaňyz',
      namePlaceholder: 'Meselem: Merdan Ataýew',
      companyLabel: 'Kompaniýa (hökmany däl)',
      companyPlaceholder: 'Kompaniýanyň ady',
      contactLabel: 'Telefon ýa-da Email',
      contactPlaceholder: '+993 65 00-00-00 ýa-da name@company.tm',
      commentLabel: 'Goşmaça bellik (hökmany däl)',
      commentPlaceholder: 'Ýük ölçegleri, ugradyş senesi ýa-da aýratyn talaplar',
      submit: 'Ýüzlenme ibermek',
      submitting: 'Ugradylýar...',
      errors: {
        nameRequired: 'Adyňyzy giriziň (azda-kände 2 harp).',
        contactInvalid: 'Dogry telefon belgisini ýa-da email salgysyny giriziň.',
      },
      success: {
        badge: 'ÝÜZLENME KABUL EDILDI',
        title: 'Ýüzlenmäňiz üstünlikli hasaba alyndy',
        requestIdLabel: 'Ýüzlenme belgisi',
        routeSummaryLabel: 'Birikdirilen ugur',
        demoNotice:
          'Üns beriň: bu sahypa statiki görkezme (demo) režiminde işleýär, hakyky ulgam ibermesi amala aşyrylmaýar.',
        newCalculation: 'Täze hasaplama başlamak',
      },
    },
    footer: {
      descriptor: 'Hazar deňzi we dünýä boýunça multimodal ýük daşamalar',
      officesTitle: 'Ofisler',
      hqLabel: 'Baş ofis (Aşgabat)',
      hqAddress: 'Arçabil şaýoly 142, Aşgabat 744000, Türkmenistan',
      portLabel: 'Port terminaly (Türkmenbaşy)',
      portAddress: 'Türkmenbaşy Halkara Deňiz Porty, Terminal B-04, Balkan welaýaty',
      contactsTitle: 'Habarlaşmak',
      dispatchHoursLabel: 'Dispetçer gullugy',
      dispatchHoursValue: '24/7 üznüksiz',
      navigationTitle: 'Bölümler',
      copyright: '© 2026 HAZAR LINE. Ähli hukuklar goralan.',
      demoNotice: 'Görkezilen salgylar we telefonlar diňe görkezme (demo) maksatlydyr.',
    },
    a11y: {
      skipToContent: 'Esasy mazmuna geçmek',
      langSwitcherLabel: 'Interfeýs dilini saýlamak',
      heroGlobeFallbackLabel: 'Hazar merkezi we dünýä ugurlarynyň 2D shemasy',
      directionsStageFallbackLabel: 'Daşama görnüşiniň tehniki shemasy',
      mainNavLabel: 'Esasy nawigasiýa',
      corridorFilterLabel: 'Koridorlary süzmek',
      workflowStepsLabel: 'Daşama tapgyrlary',
    },
  },

  ru: {
    meta: {
      title: 'HAZAR LINE — Локальные, международные и морские перевозки через Каспий',
      description:
        'Мультимодальный логистический оператор в Туркменистане: порт Туркменбаши, Ашхабад, Каспийские фидеры и международные коридоры.',
    },
    nav: {
      directions: 'Направления',
      corridors: 'Коридоры',
      workflow: 'Как мы работаем',
      calculator: 'Калькулятор',
      cta: 'Расчёт фрахта',
      openMenu: 'Открыть меню',
      closeMenu: 'Закрыть меню',
    },
    modes: {
      all: 'Все',
      auto: 'Авто-подбор (Рекомендуемый)',
      local: 'Локальные',
      international: 'Международные',
      maritime: 'Морские',
      localShort: 'Локальные',
      internationalShort: 'Международные',
      maritimeShort: 'Морские',
    },
    cargoTypes: {
      general: 'Генеральный груз (General)',
      container: 'Контейнер 20ft / 40ft',
      reefer: 'Рефрижератор (Reefer)',
      oversized: 'Негабаритный / Проектный (OOG)',
    },
    hero: {
      eyebrow: 'CASPIAN MULTIMODAL HUB · 40.02°N 52.95°E',
      title: 'От Каспия — к ключевым портам мира',
      subtitle:
        'Локальные магистрали Туркменистана, международные мультимодальные коридоры и морские линии через порт Туркменбаши под единым коносаментом.',
      ctaPrimary: 'Рассчитать маршрут',
      ctaSecondary: 'Направления перевозок',
      layerLabel: 'Слой маршрутов',
      hudRoutesLabel: 'Активных линий',
      hudPrimaryHubLabel: 'Опорный хаб',
      hudPrimaryHubValue: 'Туркменбаши · Ашхабад',
      hudDragHint: 'Потяните, чтобы повернуть глобус',
    },
    directions: {
      eyebrow: '01 / НАПРАВЛЕНИЯ ПЕРЕВОЗОК',
      title: 'Три модальности в едином контуре',
      subtitle:
        'Выстраиваем бесшовную доставку от внутренних магистралей Туркменистана до портов Европы, Ближнего Востока и Восточной Азии.',
      stageHudLabel: '3D ТЕХНИЧЕСКИЙ СТЕНД',
      ctaCalculate: 'Рассчитать этот тип',
      items: {
        local: {
          code: '01 / LOCAL',
          title: 'Локальные перевозки',
          subtitle: 'FTL и LTL по всем 5 велаятам Туркменистана',
          description:
            'Регулярные магистральные рейсы между Ашхабадом, Туркменбаши, Мары, Туркменабатом, Дашогузом и Балканабатом. GPS-мониторинг и прогнозируемое окно подачи.',
          metrics: [
            { label: 'Срок доставки', value: '24–48 ч' },
            { label: 'Тоннаж', value: '0.5–22 т' },
            { label: 'Покрытие', value: '5 велаятов' },
          ],
        },
        international: {
          code: '02 / INTL',
          title: 'Международные перевозки',
          subtitle: 'Центральная Азия, Иран, Кавказ, Турция и ЕС',
          description:
            'Контейнерные 40ft HC, тентованные автопоезда TIR и комбинированные авто+жд маршруты. Таможенное сопровождение, пломбировка и рефрижераторный контроль.',
          metrics: [
            { label: 'Транзит', value: '3–11 дн' },
            { label: 'Подвижной состав', value: '40ft HC / TIR' },
            { label: 'География', value: '8 стран' },
          ],
        },
        maritime: {
          code: '03 / SEA',
          title: 'Морские перевозки',
          subtitle: 'Каспийские фидеры и океанские контейнерные стыковки',
          description:
            'Фидерные и Ro-Ro отправки из порта Туркменбаши в Баку, Актау и Астрахань со сквозным коносаментом до Стамбула, Джебель-Али, Роттердама и Шанхая.',
          metrics: [
            { label: 'Каспийский фидер', value: '48 ч' },
            { label: 'Контейнеры', value: '20ft / 40ft' },
            { label: 'Сеть портов', value: '14+ портов' },
          ],
        },
      },
    },
    corridors: {
      eyebrow: '02 / МЕТРИКИ И ПОРТОВЫЕ КОРИДОРЫ',
      title: 'Ключевые маршруты через Каспийский хаб',
      subtitle:
        'Регулярное расписание отправок, расчётные транзитные окна и мгновенный переход к расчёту фрахта.',
      kpis: [
        { value: '14+', label: 'Портов и сухопутных логистических хабов' },
        { value: '48h', label: 'Регулярный фидер Туркменбаши ↔ Баку' },
        { value: '98.4%', label: 'Соблюдение транзитного окна (SLA)' },
        { value: '24/7', label: 'Диспетчерский контроль в Ашхабаде и порту' },
      ],
      filterLabel: 'Фильтр коридоров по типу перевозки',
      columns: {
        route: 'Маршрут',
        mode: 'Модальность',
        transit: 'Транзит',
        frequency: 'Частота',
        action: 'Расчёт',
      },
      daysUnit: 'дн.',
      toCalculator: 'В калькулятор',
    },
    workflow: {
      eyebrow: '03 / КАК МЫ РАБОТАЕМ',
      title: 'Цепочка «Дверь — Порт — Море — Дверь»',
      subtitle:
        'Каждый этап перевозки контролируется единой диспетчерской командой в Ашхабаде и порту Туркменбаши.',
      steps: [
        {
          code: '01',
          tag: 'DOOR / ASHGABAT HUB',
          title: 'Забор и консолидация',
          description:
            'Подача тягача на склад отправителя, взвешивание, упаковка, маркировка и подготовка экспортного пакета документов.',
          highlight: 'Подача транспорта в течение 4 часов',
        },
        {
          code: '02',
          tag: 'PORT / TURKMENBASHI',
          title: 'Портовый терминал',
          description:
            'Приёмка в Международном морском порту Туркменбаши, таможенная очистка, стаффировка 20ft/40ft контейнеров или погрузка Ro-Ro.',
          highlight: 'Терминал B-04 · Выделенная обработка',
        },
        {
          code: '03',
          tag: 'SEA / CORRIDOR',
          title: 'Морское и транзитное плечо',
          description:
            'Переход по Каспию и стыковка в Баку, Поти или Бендер-Аббасе с международной океанской или сухопутной линией.',
          highlight: 'Единый коносамент и контроль статуса',
        },
        {
          code: '04',
          tag: 'DOOR / DESTINATION',
          title: 'Выдача получателю',
          description:
            'Раскредитация в порту назначения, импортная очистка и финальная доставка до склада получателя.',
          highlight: 'Передача с полным комплектом документов',
        },
      ],
    },
    calculator: {
      eyebrow: '04 / КАЛЬКУЛЯТОР МАРШРУТА',
      title: 'Индикативный расчёт фрахта и сроков',
      subtitle:
        'Выберите пункты отправления и назначения, тип и вес груза — расчёт покажет оптимальный коридор, оборудование и вилку стоимости.',
      originLabel: 'Откуда (Пункт отправления)',
      destinationLabel: 'Куда (Пункт назначения)',
      modeLabel: 'Модальность перевозки',
      modeAutoHint: 'Авто-подбор выбирает оптимальный коридор и приоритет порта Туркменбаши.',
      modeUnavailableHint: 'Недоступно для выбранной пары городов',
      cargoTypeLabel: 'Тип груза',
      weightLabel: 'Вес груза',
      weightUnit: 'т',
      resultTitle: 'Результат расчёта',
      routeChainLabel: 'Цепочка маршрута',
      resolvedModeLabel: 'Выбранный режим',
      equipmentLabel: 'Рекомендуемое оборудование',
      distanceLabel: 'Общая дистанция',
      distanceUnit: 'км',
      transitLabel: 'Ориентировочный срок',
      daysUnit: 'дн.',
      estimateLabel: 'Ориентировочная стоимость (USD)',
      disclaimer:
        'Индикативный расчёт, не является публичной офертой. Итоговая ставка подтверждается с учётом габаритов и даты отгрузки.',
      openInquiryCta: 'Оформить заявку по расчёту',
    },
    form: {
      title: 'Заявка на перевозку',
      subtitle: 'Параметры рассчитанного маршрута автоматически прикрепятся к обращению.',
      nameLabel: 'Ваше имя',
      namePlaceholder: 'Например: Алексей Смирнов',
      companyLabel: 'Компания (необязательно)',
      companyPlaceholder: 'Название компании',
      contactLabel: 'Телефон или Email',
      contactPlaceholder: '+993 65 00-00-00 или name@company.tm',
      commentLabel: 'Комментарий (необязательно)',
      commentPlaceholder: 'Габариты груза, желаемая дата отгрузки или особые требования',
      submit: 'Отправить заявку',
      submitting: 'Обработка...',
      errors: {
        nameRequired: 'Укажите имя (минимум 2 символа).',
        contactInvalid: 'Введите корректный номер телефона или email.',
      },
      success: {
        badge: 'ЗАЯВКА ПРИНЯТА',
        title: 'Обращение успешно зарегистрировано',
        requestIdLabel: 'Номер обращения',
        routeSummaryLabel: 'Прикреплённый маршрут',
        demoNotice:
          'Обратите внимание: сайт работает в демонстрационном статическом режиме, сетевая отправка не выполняется.',
        newCalculation: 'Новый расчёт',
      },
    },
    footer: {
      descriptor: 'Локальные, международные и морские перевозки через Каспий',
      officesTitle: 'Офисы',
      hqLabel: 'Штаб-квартира (Ашхабад)',
      hqAddress: 'Arçabil şaýoly 142, Aşgabat 744000, Türkmenistan',
      portLabel: 'Портовый терминал (Туркменбаши)',
      portAddress: 'Türkmenbaşy Halkara Deňiz Porty, Terminal B-04, Balkan welaýaty',
      contactsTitle: 'Контакты',
      dispatchHoursLabel: 'Диспетчерская',
      dispatchHoursValue: '24/7 без выходных',
      navigationTitle: 'Навигация',
      copyright: '© 2026 HAZAR LINE. Все права защищены.',
      demoNotice: 'Указанные адреса и контакты носят демонстрационный характер.',
    },
    a11y: {
      skipToContent: 'Перейти к основному содержимому',
      langSwitcherLabel: 'Выбор языка интерфейса',
      heroGlobeFallbackLabel: '2D-схема маршрутов Каспийского хаба',
      directionsStageFallbackLabel: 'Техническая иллюстрация направления перевозки',
      mainNavLabel: 'Основная навигация',
      corridorFilterLabel: 'Фильтр коридоров',
      workflowStepsLabel: 'Этапы цепочки доставки',
    },
  },

  en: {
    meta: {
      title: 'HAZAR LINE — Local, International & Maritime Freight via the Caspian Hub',
      description:
        'Multimodal B2B logistics operator in Turkmenistan connecting Turkmenbashi International Seaport and Ashgabat with global trade corridors.',
    },
    nav: {
      directions: 'Services',
      corridors: 'Corridors',
      workflow: 'Process',
      calculator: 'Calculator',
      cta: 'Get a Quote',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    modes: {
      all: 'All',
      auto: 'Auto-select (Recommended)',
      local: 'Local',
      international: 'International',
      maritime: 'Maritime',
      localShort: 'Local',
      internationalShort: 'Intl',
      maritimeShort: 'Maritime',
    },
    cargoTypes: {
      general: 'General Cargo',
      container: 'Container 20ft / 40ft',
      reefer: 'Temperature-Controlled (Reefer)',
      oversized: 'Oversized / Project Cargo (OOG)',
    },
    hero: {
      eyebrow: 'CASPIAN MULTIMODAL HUB · 40.02°N 52.95°E',
      title: 'From the Caspian Hub to Global Ports',
      subtitle:
        'Domestic Turkmenistan highways, Middle Corridor overland freight, and Caspian container feeders through Turkmenbashi Port under a single through bill of lading.',
      ctaPrimary: 'Calculate Freight',
      ctaSecondary: 'Explore Services',
      layerLabel: 'Route Layer',
      hudRoutesLabel: 'Active Corridors',
      hudPrimaryHubLabel: 'Primary Hub',
      hudPrimaryHubValue: 'Turkmenbashi · Ashgabat',
      hudDragHint: 'Drag to rotate globe',
    },
    directions: {
      eyebrow: '01 / FREIGHT SERVICES',
      title: 'Three transport modes, one operating network',
      subtitle:
        'Engineered multimodal connectivity linking all five provinces of Turkmenistan with Central Asia, the Caucasus, Europe, and global ocean terminals.',
      stageHudLabel: '3D TECHNICAL STAGE',
      ctaCalculate: 'Calculate this mode',
      items: {
        local: {
          code: '01 / LOCAL',
          title: 'Local Freight',
          subtitle: 'FTL & LTL trucking across all 5 provinces of Turkmenistan',
          description:
            'Daily linehaul departures linking Ashgabat, Turkmenbashi, Mary, Turkmenabat, Dashoguz, and Balkanabat with GPS visibility and predictable delivery windows.',
          metrics: [
            { label: 'Lead Time', value: '24–48h' },
            { label: 'Payload', value: '0.5–22 t' },
            { label: 'Coverage', value: '5 regions' },
          ],
        },
        international: {
          code: '02 / INTL',
          title: 'International Freight',
          subtitle: 'Central Asia, Iran, Caucasus, Türkiye & Europe',
          description:
            '40ft HC container trucking, TIR curtain-siders, and road-rail corridors with customs brokerage, transit sealing, and active reefer monitoring.',
          metrics: [
            { label: 'Transit', value: '3–11 days' },
            { label: 'Equipment', value: '40ft HC / TIR' },
            { label: 'Reach', value: '8 countries' },
          ],
        },
        maritime: {
          code: '03 / SEA',
          title: 'Maritime Freight',
          subtitle: 'Caspian feeder lines & global ocean connections',
          description:
            'Scheduled container and Ro-Ro feeders from Turkmenbashi Port to Baku, Aktau, and Astrakhan with seamless through-bills to Istanbul, Jebel Ali, Rotterdam, and Shanghai.',
          metrics: [
            { label: 'Caspian Feeder', value: '48h' },
            { label: 'Containers', value: '20ft / 40ft' },
            { label: 'Port Network', value: '14+ ports' },
          ],
        },
      },
    },
    corridors: {
      eyebrow: '02 / METRICS & PORT CORRIDORS',
      title: 'Active trade lanes from the Caspian hub',
      subtitle:
        'Published transit windows, weekly sailing frequencies, and one-click prefill into the freight calculator.',
      kpis: [
        { value: '14+', label: 'Connected ports and inland logistics hubs' },
        { value: '48h', label: 'Scheduled Turkmenbashi ↔ Baku feeder' },
        { value: '98.4%', label: 'On-time transit window compliance (SLA)' },
        { value: '24/7', label: 'Dispatch control in Ashgabat & Port Terminal' },
      ],
      filterLabel: 'Filter corridors by transport mode',
      columns: {
        route: 'Corridor',
        mode: 'Mode',
        transit: 'Transit Time',
        frequency: 'Frequency',
        action: 'Quote',
      },
      daysUnit: 'days',
      toCalculator: 'To Calculator',
    },
    workflow: {
      eyebrow: '03 / PROCESS',
      title: 'Door — Port — Sea — Door execution',
      subtitle:
        'Single point of accountability from inland pickup in Turkmenistan to final warehouse handover abroad.',
      steps: [
        {
          code: '01',
          tag: 'DOOR / ASHGABAT HUB',
          title: 'Pickup & Consolidation',
          description:
            'Truck positioning at shipper facility, certified weighing, export crating, and full commercial documentation.',
          highlight: 'Truck dispatch within 4 hours',
        },
        {
          code: '02',
          tag: 'PORT / TURKMENBASHI',
          title: 'Port Terminal Handling',
          description:
            'Gate-in at Turkmenbashi International Seaport, export customs clearance, 20ft/40ft container stuffing or Ro-Ro loading.',
          highlight: 'Terminal B-04 · Dedicated berth slot',
        },
        {
          code: '03',
          tag: 'SEA / CORRIDOR',
          title: 'Caspian & Transit Leg',
          description:
            'Caspian feeder crossing and intermodal transfer via Baku, Poti, or Bandar Abbas onto mainline ocean or overland services.',
          highlight: 'Single through bill of lading',
        },
        {
          code: '04',
          tag: 'DOOR / DESTINATION',
          title: 'Final Mile Delivery',
          description:
            'Destination port release, import clearance coordination, and scheduled delivery to consignee warehouse.',
          highlight: 'Verified POD & closing documents',
        },
      ],
    },
    calculator: {
      eyebrow: '04 / ROUTE CALCULATOR',
      title: 'Instant indicative freight estimate',
      subtitle:
        'Select origin, destination, cargo profile, and tonnage to preview the recommended corridor, equipment, transit window, and USD estimate.',
      originLabel: 'Origin Hub',
      destinationLabel: 'Destination Hub',
      modeLabel: 'Transport Mode',
      modeAutoHint: 'Auto-select prioritizes the optimal corridor and Turkmenbashi port link.',
      modeUnavailableHint: 'Unavailable for the selected city pair',
      cargoTypeLabel: 'Cargo Type',
      weightLabel: 'Cargo Weight',
      weightUnit: 't',
      resultTitle: 'Estimated Route Summary',
      routeChainLabel: 'Route Chain',
      resolvedModeLabel: 'Resolved Mode',
      equipmentLabel: 'Recommended Equipment',
      distanceLabel: 'Total Distance',
      distanceUnit: 'km',
      transitLabel: 'Estimated Transit',
      daysUnit: 'days',
      estimateLabel: 'Indicative Freight Range (USD)',
      disclaimer:
        'Indicative estimate only; not a binding public offer. Final rate is confirmed based on dimensions and departure date.',
      openInquiryCta: 'Submit Inquiry for This Route',
    },
    form: {
      title: 'Freight Inquiry',
      subtitle: 'Your calculated route summary will be attached automatically.',
      nameLabel: 'Full Name',
      namePlaceholder: 'e.g. Alex Morgan',
      companyLabel: 'Company (optional)',
      companyPlaceholder: 'Company name',
      contactLabel: 'Phone or Email',
      contactPlaceholder: '+993 65 00-00-00 or name@company.tm',
      commentLabel: 'Comments (optional)',
      commentPlaceholder: 'Cargo dimensions, target shipping date, or special handling notes',
      submit: 'Submit Inquiry',
      submitting: 'Submitting...',
      errors: {
        nameRequired: 'Please enter your name (at least 2 characters).',
        contactInvalid: 'Please provide a valid phone number or email address.',
      },
      success: {
        badge: 'INQUIRY RECEIVED',
        title: 'Your inquiry has been recorded',
        requestIdLabel: 'Reference ID',
        routeSummaryLabel: 'Attached Route',
        demoNotice:
          'Note: this static site runs in demonstration mode — no external network submission is performed.',
        newCalculation: 'Start New Calculation',
      },
    },
    footer: {
      descriptor: 'Local, International & Maritime Freight via the Caspian Hub',
      officesTitle: 'Offices',
      hqLabel: 'Headquarters (Ashgabat)',
      hqAddress: 'Arçabil şaýoly 142, Aşgabat 744000, Türkmenistan',
      portLabel: 'Port Terminal (Turkmenbashi)',
      portAddress: 'Türkmenbaşy Halkara Deňiz Porty, Terminal B-04, Balkan welaýaty',
      contactsTitle: 'Contacts',
      dispatchHoursLabel: 'Dispatch Desk',
      dispatchHoursValue: '24/7 Operations',
      navigationTitle: 'Navigation',
      copyright: '© 2026 HAZAR LINE. All rights reserved.',
      demoNotice: 'Addresses and contact details shown are fictional for demonstration purposes.',
    },
    a11y: {
      skipToContent: 'Skip to main content',
      langSwitcherLabel: 'Select interface language',
      heroGlobeFallbackLabel: '2D schematic of Caspian hub and global freight routes',
      directionsStageFallbackLabel: 'Technical illustration of selected transport mode',
      mainNavLabel: 'Primary navigation',
      corridorFilterLabel: 'Filter freight corridors',
      workflowStepsLabel: 'Delivery workflow stages',
    },
  },
};
