<script setup lang="ts">
import { findGuideArticle, guideLink, guideText } from '~/guide'
import type { GuideArticle } from '~/guide/types'

definePageMeta({ layout: false })

const SCREEN_KEYS = ['home', 'work', 'expenses', 'timesheet'] as const
const STEP_KEYS = ['setup', 'daily', 'weekly', 'result'] as const
const FACT_ICONS = {
  phone: 'i-lucide-smartphone',
  languages: 'i-lucide-languages',
  team: 'i-lucide-users',
  workers: 'i-lucide-hard-hat',
} as const
const INSIDE_SLUGS = ['work', 'expenses', 'orders', 'charges', 'money', 'debts', 'payroll', 'home']

const { t, locale } = useI18n({ useScope: 'local' })

const steps = computed(() => STEP_KEYS.map((key, index) => ({
  number: index + 1,
  title: t(`steps.${key}.title`),
  text: t(`steps.${key}.text`),
})))

const insideCards = computed(() => INSIDE_SLUGS
  .map(slug => findGuideArticle(slug))
  .filter((article): article is GuideArticle => Boolean(article))
  .map((article) => {
    const content = guideText(article, locale.value)
    return { to: sitePath(guideLink(article.slug), locale.value), icon: article.icon, title: content.title, summary: content.summary }
  }))

// The pictures are real screens of the demo company, one set per language (public/screens).
const screens = computed(() => SCREEN_KEYS.map(key => ({
  src: `/screens/${key}-${locale.value}.jpg`,
  title: t(`screens.${key}.title`),
  text: t(`screens.${key}.text`),
})))

const guidePath = computed(() => sitePath('/guide', locale.value))

const facts = computed(() => Object.entries(FACT_ICONS).map(([key, icon]) => ({ icon, text: t(`facts.${key}`) })))

useSiteSeo({
  title: () => t('seoTitle'),
  description: () => t('seoDescription'),
  schema: () => [
    { '@type': 'Organization', 'name': 'Tonlog', 'url': SITE_URL, 'logo': siteUrl('/icons/icon-512.png') },
    { '@type': 'WebSite', 'name': 'Tonlog', 'url': siteUrl(sitePath('/', locale.value)), 'inLanguage': locale.value },
    {
      '@type': 'SoftwareApplication',
      'name': 'Tonlog',
      'applicationCategory': 'BusinessApplication',
      'operatingSystem': 'Web',
      'description': t('seoDescription'),
      'url': siteUrl(sitePath('/', locale.value)),
      'inLanguage': SITE_LOCALES,
      // Early access is free; change the price here when paid plans appear.
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
    },
  ],
})
</script>

<template>
  <div class="site-shell">
    <a class="skip-link" href="#main">{{ t('skip') }}</a>
    <header class="site-header container">
      <a href="#" aria-label="Tonlog">
        <BrandLogo />
      </a>
      <div class="header-actions">
        <LocaleSwitch />
        <NuxtLink :to="guidePath" class="signin-link hidden sm:inline">{{ t('guide') }}</NuxtLink>
        <NuxtLink to="/auth/login" class="signin-link">{{ t('signIn') }}</NuxtLink>
      </div>
    </header>

    <main id="main" class="main-content">
      <section class="hero container" aria-labelledby="hero-title">
        <div class="eyebrow">{{ t('eyebrow') }}</div>
        <h1 id="hero-title">{{ t('heroFirst') }}<br>{{ t('heroSecond') }} <span class="highlight">{{ t('heroHighlight') }}</span></h1>
        <p class="hero-description">{{ t('heroText') }}</p>
        <div class="flex flex-wrap justify-center gap-3">
          <NuxtLink to="/auth/signup" class="cta cta-primary">
            {{ t('try') }} <UIcon name="i-lucide-arrow-up-right" class="size-4" />
          </NuxtLink>
          <NuxtLink :to="guidePath" class="cta cta-secondary">{{ t('howItWorks') }}</NuxtLink>
        </div>
        <p class="hero-caption"><span class="status-dot" aria-hidden="true" /> {{ t('caption') }}</p>
      </section>

      <section class="about" aria-labelledby="screens-title">
        <div class="about-inner container">
          <h2 id="screens-title">{{ t('screensTitle') }}</h2>
          <ul class="screens">
            <li v-for="screen in screens" :key="screen.src">
              <img :src="screen.src" :alt="screen.title" width="734" height="1480" loading="lazy">
              <h3 class="mt-3 text-base font-bold">{{ screen.title }}</h3>
              <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ screen.text }}</p>
            </li>
          </ul>
        </div>
      </section>

      <section class="about" aria-labelledby="steps-title">
        <div class="about-inner container">
          <h2 id="steps-title">{{ t('stepsTitle') }}</h2>
          <p class="about-lead">{{ t('stepsLead') }}</p>
          <ol class="grid gap-4 sm:grid-cols-2">
            <li v-for="step in steps" :key="step.number" class="rounded-[10px] border border-[var(--line)] bg-white p-5">
              <span class="flex size-8 items-center justify-center rounded-full bg-[var(--fill)] text-sm font-bold">{{ step.number }}</span>
              <h3 class="mt-3 text-base font-bold">{{ step.title }}</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{{ step.text }}</p>
            </li>
          </ol>
          <NuxtLink :to="guidePath" class="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink)] underline">
            {{ t('readGuide') }} <UIcon name="i-lucide-arrow-right" class="size-4" />
          </NuxtLink>
        </div>
      </section>

      <section class="about" aria-labelledby="inside-title">
        <div class="about-inner container">
          <h2 id="inside-title">{{ t('insideTitle') }}</h2>
          <p class="about-lead">{{ t('insideLead') }}</p>
          <ul class="grid gap-3 sm:grid-cols-2">
            <li v-for="card in insideCards" :key="card.to">
              <NuxtLink :to="card.to" class="flex h-full gap-3 rounded-[10px] border border-[var(--line)] bg-white p-4 hover:border-[var(--ink)]">
                <UIcon :name="card.icon" class="mt-0.5 size-5 shrink-0 text-[var(--muted)]" />
                <span>
                  <span class="block font-bold text-[var(--ink)]">{{ card.title }}</span>
                  <span class="mt-1 block text-sm leading-relaxed text-[var(--muted)]">{{ card.summary }}</span>
                </span>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </section>

      <section class="about" aria-labelledby="facts-title">
        <div class="about-inner container">
          <h2 id="facts-title">{{ t('factsTitle') }}</h2>
          <ul class="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
            <li v-for="fact in facts" :key="fact.icon" class="flex gap-3 text-[15px] leading-relaxed text-[var(--muted)]">
              <UIcon :name="fact.icon" class="mt-1 size-5 shrink-0 text-[var(--muted)]" />
              {{ fact.text }}
            </li>
          </ul>
          <div class="mt-9 flex flex-wrap gap-3">
            <NuxtLink to="/auth/signup" class="cta cta-primary">
              {{ t('try') }} <UIcon name="i-lucide-arrow-up-right" class="size-4" />
            </NuxtLink>
            <NuxtLink :to="sitePath('/guide/getting-started', locale)" class="cta cta-secondary">{{ t('firstSteps') }}</NuxtLink>
          </div>
          <div class="account-note">
            <h3>{{ t('accountTitle') }}</h3>
            <i18n-t keypath="accountText" tag="p" scope="parent">
              <template #privacy>
                <NuxtLink to="/privacy">{{ t('privacy') }}</NuxtLink>
              </template>
              <template #terms>
                <NuxtLink to="/terms">{{ t('terms') }}</NuxtLink>
              </template>
            </i18n-t>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer container">
      <span>© {{ new Date().getFullYear() }} Tonlog · <NuxtLink :to="guidePath">{{ t('guide') }}</NuxtLink> · <NuxtLink to="/privacy">{{ t('privacy') }}</NuxtLink> · <NuxtLink to="/terms">{{ t('terms') }}</NuxtLink></span>
    </footer>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "seoTitle": "Tonlog - work, expenses and money of heavy machines in one place",
    "seoDescription": "Tonlog is for companies that rent out excavators, trucks and tractors. Write down the work and the purchases of the day and see what each machine earns, who owes whom and how much money the company has.",
    "skip": "Skip to content",
    "guide": "Guide",
    "signIn": "Sign in",
    "eyebrow": "FOR COMPANIES THAT RENT OUT HEAVY MACHINES",
    "heroFirst": "Your machines work.",
    "heroSecond": "See the",
    "heroHighlight": "result.",
    "heroText": "Work, expenses, money and salary of the company in one place. Enter the day in a few minutes, and at the end of the week the numbers are ready.",
    "try": "Try Tonlog",
    "howItWorks": "How it works",
    "caption": "Early access. Works in the browser of any phone.",
    "stepsTitle": "How it works",
    "stepsLead": "One person keeps the records. No accounting knowledge is needed: you enter facts, Tonlog counts.",
    "steps": {
      "setup": {
        "title": "Set up once",
        "text": "Add your machines, workers, clients and orders. About half an hour on the first day."
      },
      "daily": {
        "title": "Every day",
        "text": "Write down what the machines did and what was bought. A few minutes from the phone."
      },
      "weekly": {
        "title": "Once a week",
        "text": "Charge the clients in one step, confirm the timesheet and pay the salary."
      },
      "result": {
        "title": "See the result",
        "text": "What each machine earned and cost, who owes whom, and how much money the company has."
      }
    },
    "readGuide": "Read the full guide",
    "insideTitle": "What is inside",
    "insideLead": "Every section has a page in the guide with the steps and examples.",
    "factsTitle": "Good to know",
    "facts": {
      "phone": "Made for the phone. Add Tonlog to the home screen and it opens like an app.",
      "languages": "English, Thai and Russian. Each person chooses their own language.",
      "team": "The owner invites a partner, and both see the same numbers.",
      "workers": "Workers do not need accounts: you keep their timesheet."
    },
    "firstSteps": "First steps",
    "accountTitle": "Signing in and your data",
    "accountText": "You sign in to Tonlog with an email and password or with your Google account. If you choose Google, Tonlog receives only your name, email address and profile picture, and uses them solely to create your account and sign you in. Tonlog does not access your Gmail, Drive, contacts or any other Google data. Details are in the {privacy} and the {terms}.",
    "privacy": "Privacy Policy",
    "terms": "Terms of Service",
    "screensTitle": "How it looks on the phone",
    "screens": {
      "home": {
        "title": "Home",
        "text": "The result, the money and the debts of the company."
      },
      "work": {
        "title": "Work",
        "text": "What each machine did during the day."
      },
      "expenses": {
        "title": "Expenses",
        "text": "Purchases and bills: what, how much and for which machine."
      },
      "timesheet": {
        "title": "Timesheet",
        "text": "Who worked and how much you owe them."
      }
    }
  },
  "th": {
    "seoTitle": "Tonlog - งาน ค่าใช้จ่าย และเงินของเครื่องจักรหนักในที่เดียว",
    "seoDescription": "Tonlog สำหรับบริษัทที่ให้เช่ารถขุด รถบรรทุก และรถแทรกเตอร์ บันทึกงานและการซื้อของแต่ละวัน แล้วดูว่าเครื่องจักรแต่ละคันทำรายได้เท่าไร ใครค้างใคร และบริษัทมีเงินเท่าไร",
    "skip": "ข้ามไปที่เนื้อหา",
    "guide": "คู่มือ",
    "signIn": "เข้าสู่ระบบ",
    "eyebrow": "สำหรับบริษัทที่ให้เช่าเครื่องจักรหนัก",
    "heroFirst": "เครื่องจักรทำงาน",
    "heroSecond": "คุณเห็น",
    "heroHighlight": "ผลลัพธ์",
    "heroText": "งาน ค่าใช้จ่าย เงิน และค่าแรงของบริษัทในที่เดียว บันทึกข้อมูลของวันในไม่กี่นาที พอสิ้นสัปดาห์ตัวเลขก็พร้อม",
    "try": "ลองใช้ Tonlog",
    "howItWorks": "ทำงานอย่างไร",
    "caption": "ช่วงทดลองใช้ ใช้ได้ในเบราว์เซอร์ของโทรศัพท์ทุกเครื่อง",
    "stepsTitle": "ทำงานอย่างไร",
    "stepsLead": "คนเดียวเป็นคนบันทึก ไม่ต้องมีความรู้บัญชี: คุณใส่ข้อมูล Tonlog คำนวณให้",
    "steps": {
      "setup": {
        "title": "ตั้งค่าครั้งเดียว",
        "text": "เพิ่มเครื่องจักร พนักงาน ลูกค้า และออเดอร์ ประมาณครึ่งชั่วโมงในวันแรก"
      },
      "daily": {
        "title": "ทุกวัน",
        "text": "บันทึกว่าเครื่องจักรทำอะไรและซื้ออะไร ไม่กี่นาทีจากโทรศัพท์"
      },
      "weekly": {
        "title": "สัปดาห์ละครั้ง",
        "text": "เรียกเก็บจากลูกค้าในขั้นตอนเดียว ยืนยันตารางลงเวลา แล้วจ่ายค่าแรง"
      },
      "result": {
        "title": "ดูผลลัพธ์",
        "text": "เครื่องจักรแต่ละคันทำรายได้และมีค่าใช้จ่ายเท่าไร ใครค้างใคร และบริษัทมีเงินเท่าไร"
      }
    },
    "readGuide": "อ่านคู่มือฉบับเต็ม",
    "insideTitle": "ข้างในมีอะไร",
    "insideLead": "ทุกส่วนมีหน้าในคู่มือ พร้อมขั้นตอนและตัวอย่าง",
    "factsTitle": "ควรรู้",
    "facts": {
      "phone": "ออกแบบมาสำหรับโทรศัพท์ เพิ่ม Tonlog ไว้ที่หน้าจอหลักแล้วเปิดได้เหมือนแอป",
      "languages": "ภาษาอังกฤษ ภาษาไทย และภาษารัสเซีย แต่ละคนเลือกภาษาของตัวเอง",
      "team": "เจ้าของเชิญหุ้นส่วน แล้วทั้งสองคนเห็นตัวเลขเดียวกัน",
      "workers": "พนักงานไม่ต้องมีบัญชี: คุณเป็นคนลงเวลาให้"
    },
    "firstSteps": "ขั้นตอนแรก",
    "accountTitle": "การเข้าสู่ระบบและข้อมูลของคุณ",
    "accountText": "คุณเข้าสู่ระบบ Tonlog ด้วยอีเมลและรหัสผ่าน หรือด้วยบัญชี Google ถ้าเลือก Google Tonlog จะได้รับเฉพาะชื่อ อีเมล และรูปโปรไฟล์ของคุณ และใช้เพื่อสร้างบัญชีและให้คุณเข้าสู่ระบบเท่านั้น Tonlog ไม่เข้าถึง Gmail, Drive, รายชื่อติดต่อ หรือข้อมูลอื่นใดของ Google รายละเอียดอยู่ใน {privacy} และ {terms}",
    "privacy": "Privacy Policy",
    "terms": "Terms of Service",
    "screensTitle": "หน้าตาบนโทรศัพท์",
    "screens": {
      "home": {
        "title": "หน้าหลัก",
        "text": "ผลลัพธ์ เงิน และยอดค้างของบริษัท"
      },
      "work": {
        "title": "งาน",
        "text": "เครื่องจักรแต่ละคันทำอะไรในแต่ละวัน"
      },
      "expenses": {
        "title": "ค่าใช้จ่าย",
        "text": "การซื้อและบิล: ซื้ออะไร เท่าไร และสำหรับเครื่องจักรคันไหน"
      },
      "timesheet": {
        "title": "ตารางลงเวลา",
        "text": "ใครทำงาน และคุณค้างเขาเท่าไร"
      }
    }
  },
  "ru": {
    "seoTitle": "Tonlog - работа, расходы и деньги тяжелой техники в одном месте",
    "seoDescription": "Tonlog для компаний, которые сдают в аренду экскаваторы, грузовики и тракторы. Записывайте работу и покупки за день и смотрите, сколько зарабатывает каждая машина, кто кому должен и сколько денег у компании.",
    "skip": "Перейти к содержанию",
    "guide": "Руководство",
    "signIn": "Войти",
    "eyebrow": "ДЛЯ КОМПАНИЙ, КОТОРЫЕ СДАЮТ В АРЕНДУ ТЯЖЕЛУЮ ТЕХНИКУ",
    "heroFirst": "Техника работает.",
    "heroSecond": "Вы видите",
    "heroHighlight": "результат.",
    "heroText": "Работа, расходы, деньги и зарплата компании в одном месте. Записывайте день за пару минут, и к концу недели цифры готовы.",
    "try": "Попробовать Tonlog",
    "howItWorks": "Как это устроено",
    "caption": "Ранний доступ. Работает в браузере любого телефона.",
    "stepsTitle": "Как это устроено",
    "stepsLead": "Записи ведет один человек. Знать бухгалтерию не нужно: вы вносите факты, Tonlog считает.",
    "steps": {
      "setup": {
        "title": "Настроить один раз",
        "text": "Добавьте технику, сотрудников, клиентов и заказы. Около получаса в первый день."
      },
      "daily": {
        "title": "Каждый день",
        "text": "Записывайте, что делала техника и что купили. Несколько минут с телефона."
      },
      "weekly": {
        "title": "Раз в неделю",
        "text": "Начислите клиентам в один шаг, подтвердите табель и выплатите зарплату."
      },
      "result": {
        "title": "Смотреть результат",
        "text": "Сколько заработала и во сколько обошлась каждая машина, кто кому должен и сколько денег у компании."
      }
    },
    "readGuide": "Читать полное руководство",
    "insideTitle": "Что внутри",
    "insideLead": "У каждого раздела есть страница в руководстве с шагами и примерами.",
    "factsTitle": "Полезно знать",
    "facts": {
      "phone": "Сделано для телефона. Добавьте Tonlog на главный экран, и он открывается как приложение.",
      "languages": "Английский, тайский и русский. Каждый выбирает свой язык.",
      "team": "Владелец приглашает партнера, и оба видят одни и те же цифры.",
      "workers": "Работникам аккаунты не нужны: табель за них ведете вы."
    },
    "firstSteps": "Первые шаги",
    "accountTitle": "Вход и ваши данные",
    "accountText": "В Tonlog вы входите по email и паролю или через аккаунт Google. Если вы выбираете Google, Tonlog получает только ваше имя, email и фото профиля и использует их только для создания аккаунта и входа. Tonlog не обращается к вашим Gmail, Drive, контактам и любым другим данным Google. Подробности в {privacy} и {terms}.",
    "privacy": "Privacy Policy",
    "terms": "Terms of Service",
    "screensTitle": "Как это выглядит на телефоне",
    "screens": {
      "home": {
        "title": "Главная",
        "text": "Результат, деньги и долги компании."
      },
      "work": {
        "title": "Работа",
        "text": "Что каждая машина делала за день."
      },
      "expenses": {
        "title": "Расходы",
        "text": "Покупки и счета: что, за сколько и для какой машины."
      },
      "timesheet": {
        "title": "Табель",
        "text": "Кто работал и сколько вы ему должны."
      }
    }
  }
}
</i18n>
