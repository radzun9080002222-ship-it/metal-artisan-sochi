import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowDownRight, ChevronDown, Clock3, MapPin, Phone } from "lucide-react";
import { Layout, Film, FormFrame } from "@/components/site/shell";
import { InsideHero, Faq } from "@/components/site/sections";
import { phone, tel } from "@/lib/channels";
import { reachGoal } from "@/lib/analytics";

export const Route = createFileRoute("/vacancies")({
  head: () => ({
    meta: [
      { title: "Вакансии на производстве в Адлере — Каркас Инвест" },
      {
        name: "description",
        content:
          "Работа на производстве металлоконструкций в Адлере на ул. Гастелло. Вакансии крановщика-стропальщика, электрика и сварщика.",
      },
      {
        property: "og:title",
        content: "Работа на производстве в Адлере — Каркас Инвест",
      },
      {
        property: "og:description",
        content:
          "Открытые вакансии на производстве металлоконструкций: крановщик-стропальщик, электрик и сварщик.",
      },
      { property: "og:url", content: "https://karkas-invest.ru/vacancies/" },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/vacancies/" }],
  }),
  component: VacanciesPage,
});

type Vacancy = {
  slug: string;
  title: string;
  shortTitle: string;
  image: string;
  imageAlt: string;
  lead: string;
  salary: string;
  schedule: string;
  tasks: string[];
  requirements: string[];
  conditions: string[];
};

const vacancies: Vacancy[] = [
  {
    slug: "crane-rigger",
    title: "Крановщик-стропальщик на кран-балку",
    shortTitle: "Крановщик-стропальщик",
    image: "/assets/vacancy-crane-rigger.webp",
    imageAlt:
      "Крановщик-стропальщик управляет перемещением металлоконструкции в производственном цехе",
    lead: "Работа с металлом и готовыми конструкциями внутри производственного цеха.",
    salary: "от 80 000 ₽ на руки",
    schedule: "5/2, полная занятость",
    tasks: [
      "Управлять кран-балкой с радиопульта.",
      "Выполнять зацепку, строповку, перемещение, раскладку и погрузку грузов.",
      "Проверять грузоподъёмные механизмы, тросы и чалки перед началом смены.",
      "Контролировать крепление грузов и соблюдать схемы строповки.",
    ],
    requirements: [
      "Действующие удостоверения крановщика для управления кран-балкой с пола и стропальщика.",
      "Опыт на аналогичной должности от 1 года.",
      "Знание правил безопасности, внимательность и дисциплина.",
    ],
    conditions: [
      "Официальное трудоустройство по ТК РФ.",
      "Выплаты два раза в месяц без задержек.",
      "Зимняя и летняя спецодежда, оборудованные бытовые помещения.",
    ],
  },
  {
    slug: "electrician",
    title: "Электрик на производство",
    shortTitle: "Электрик",
    image: "/assets/vacancy-electrician.webp",
    imageAlt: "Промышленный электрик обслуживает электрооборудование металлообрабатывающего цеха",
    lead: "Обслуживание электрооборудования и поддержание стабильной работы производства.",
    salary: "от 80 000 ₽",
    schedule: "Фиксированный, 8 часов в день",
    tasks: [
      "Обслуживать и ремонтировать электрооборудование производства.",
      "Монтировать и заменять кабельные линии, электрощиты и автоматические выключатели.",
      "Диагностировать неисправности, обслуживать автоматику и приводы.",
      "Контролировать заземление и соблюдать правила электробезопасности.",
    ],
    requirements: [
      "Профильное среднее или среднее профессиональное образование.",
      "Удостоверение электромонтёра и допуск по электробезопасности не ниже IV группы.",
      "Опыт работы на производстве от 1–2 лет, знание ПУЭ и чтение электросхем.",
      "Готовность при необходимости выезжать для устранения аварий.",
    ],
    conditions: [
      "Официальное трудоустройство и социальный пакет.",
      "Обучение при вводе в должность и обеспечение СИЗ.",
      "Компенсация ГСМ при наличии личного автомобиля.",
    ],
  },
  {
    slug: "welder",
    title: "Сварщик металлоконструкций",
    shortTitle: "Сварщик",
    image: "/assets/vacancy-welder.webp",
    imageAlt: "Сварщик изготавливает стальную конструкцию в производственном цехе",
    lead: "Изготовление металлоконструкций и изделий по производственным заданиям.",
    salary: "90 000–180 000 ₽",
    schedule: "08:00–17:00, 8 часов в день",
    tasks: [
      "Выполнять ручную дуговую, TIG и MIG/MAG сварку.",
      "Подготавливать сварные соединения и контролировать их качество.",
      "Соблюдать требования техники безопасности.",
    ],
    requirements: [
      "Опыт работы сварщиком от 1 года.",
      "Знание технологий сварки различных материалов.",
      "Ответственность и аккуратность.",
    ],
    conditions: [
      "Официальное трудоустройство и социальные гарантии.",
      "Спецодежда и инструменты предоставляются.",
      "Возможны стажировка и профессиональный рост.",
    ],
  },
];

const questions = [
  {
    q: "Где находится производство?",
    a: "В Сочи, Адлерский район, на ул. Гастелло. Все опубликованные здесь вакансии относятся к этой площадке.",
  },
  {
    q: "Какая зарплата и график?",
    a: "Крановщик-стропальщик — от 80 000 ₽ на руки, график 5/2. Электрик — от 80 000 ₽, фиксированный восьмичасовой график. Сварщик — 90 000–180 000 ₽, с 08:00 до 17:00.",
  },
  {
    q: "Какие документы и допуски нужны?",
    a: "Крановщику-стропальщику нужны действующие удостоверения по обеим специальностям. Электрику — удостоверение электромонтёра и допуск не ниже IV группы. Для сварщика указан опыт от одного года.",
  },
  {
    q: "Можно ли откликнуться без резюме?",
    a: "Да. Достаточно имени, телефона и краткого описания опыта. Резюме на первом этапе не обязательно.",
  },
];

const steps = [
  [
    "Выберите вакансию",
    "Сравните зарплату и график. В каждой карточке есть список обязанностей, требований и условий.",
  ],
  [
    "Оставьте контакты",
    "Укажите имя и телефон. Можно добавить город и кратко описать опыт работы. Отклик получит сотрудник компании.",
  ],
  ["Обсудите условия", "Перезвоним, уточним ваш опыт, подтвердим условия и ответим на вопросы."],
  [
    "Договоритесь о встрече",
    "Если условия подходят, согласуем время встречи на производстве в Адлере.",
  ],
];

function VacanciesPage() {
  const [selectedVacancy, setSelectedVacancy] = useState(vacancies[0].slug);

  useEffect(() => {
    // Let the parent route initialise the counter first.
    const timer = window.setTimeout(() => reachGoal("vacancy_page_view", { page: "vacancies" }), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function chooseVacancy(vacancy: Vacancy) {
    setSelectedVacancy(vacancy.slug);
    reachGoal("vacancy_apply_click", { vacancy: vacancy.slug });
  }

  return (
    <Layout>
      <InsideHero
        crumb="Вакансии"
        title="Работа на производстве в Адлере"
        lead="Ищем крановщика-стропальщика, электрика и сварщика в цех металлоконструкций на улице Гастелло."
        img="/assets/vacancy-crane-rigger.webp"
      >
        <a href="#vacancies" className="action">
          Смотреть вакансии <ArrowDown size={19} />
        </a>
        <a href="#apply" className="movie-link">
          Быстрый отклик <ArrowDownRight size={19} />
        </a>
      </InsideHero>

      <section id="vacancies" className="band">
        <div className="wrap">
          <p className="kicker">Сочи, Адлерский район</p>
          <h2>Открытые вакансии</h2>
          <div className="triplet">
            {vacancies.map((vacancy) => (
              <VacancyCard
                key={vacancy.slug}
                vacancy={vacancy}
                onChoose={() => chooseVacancy(vacancy)}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="workplace" className="connection">
        <div className="wrap">
          <div>
            <p className="kicker">Производственная площадка</p>
            <h2>Работа в Адлере, на Гастелло</h2>
            <p>
              Все три вакансии открыты в одном цехе. Здесь режут и сваривают металл, собирают
              каркасы и готовят конструкции к отгрузке.
            </p>
          </div>
          <Film />
        </div>
      </section>
      <section id="steps" className="band bg-surface">
        <div className="wrap">
          <div className="grid items-start gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-16">
            <div>
              <p className="kicker">Работа в «Каркас Инвест»</p>
              <h2>Как откликнуться</h2>
              <ol className="grid gap-4 py-6">
                {steps.map(([title, text], index) => (
                  <li className="flex items-start gap-4" key={title}>
                    <span aria-hidden="true" className="display shrink-0 text-xl text-[#596169]">
                      0{index + 1}
                    </span>
                    <div className="grid gap-1">
                      <strong>{title}</strong>
                      <p className="max-w-md text-sm leading-relaxed text-[#49545c]">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div id="contacts" className="grid gap-2 border-t border-[#d7dce0] pt-5">
                <p className="flex items-center gap-2 text-sm">
                  <MapPin className="shrink-0" size={18} />
                  Сочи, Адлерский район, ул. Гастелло
                </p>
                <a
                  href={tel}
                  onClick={() =>
                    reachGoal("vacancy_phone_click", {
                      source: "vacancy_apply",
                      vacancy: selectedVacancy,
                    })
                  }
                  className="more"
                >
                  <Phone size={17} /> {phone}
                </a>
              </div>
            </div>

            <div
              id="apply"
              className="min-w-0 scroll-mt-24 rounded-sm border border-[#d7dce0] bg-white p-4 sm:p-8"
            >
              <h3 className="pb-5">Отклик на вакансию</h3>
              <FormFrame
                src={`/vacancy-request/?vacancy=${encodeURIComponent(selectedVacancy)}`}
                title="Форма отклика на вакансию"
              />
            </div>
          </div>
        </div>
      </section>
      <Faq items={questions} />
    </Layout>
  );
}

function VacancyCard({ vacancy, onChoose }: { vacancy: Vacancy; onChoose: () => void }) {
  const groups = [
    { title: "Что делать", items: vacancy.tasks },
    { title: "Требования", items: vacancy.requirements },
    { title: "Условия", items: vacancy.conditions },
  ];
  return (
    <article id={vacancy.slug} className="service-item min-w-0">
      <img src={vacancy.image} alt={vacancy.imageAlt} loading="lazy" decoding="async" />
      <h3 className="hyphens-auto [overflow-wrap:anywhere]">{vacancy.title}</h3>
      <p>{vacancy.lead}</p>
      <dl className="mt-4 grid gap-2">
        <div>
          <dt className="sr-only">Зарплата</dt>
          <dd className="text-lg font-extrabold tabular-nums">{vacancy.salary}</dd>
        </div>
        <div>
          <dt className="sr-only">График</dt>
          <dd className="flex items-center gap-2 text-sm">
            <Clock3 size={16} className="shrink-0" /> {vacancy.schedule}
          </dd>
        </div>
      </dl>
      <details className="group mt-5 mb-4 w-full border-y border-[#d7dce0]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold">
          Обязанности и требования
          <ChevronDown size={18} className="shrink-0 group-open:rotate-180" />
        </summary>
        <div className="grid gap-4 pb-5 text-sm leading-relaxed">
          {groups.map(({ title, items }) => (
            <div key={title}>
              <h4 className="font-bold">{title}</h4>
              <ul className="mt-2 grid list-disc gap-2 pl-4 text-[#49545c] marker:text-[#ff601c]">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>
      <a
        className="more"
        href="#apply"
        onClick={onChoose}
        aria-label={`Откликнуться на вакансию «${vacancy.shortTitle}»`}
      >
        Откликнуться <ArrowDownRight size={18} />
      </a>
    </article>
  );
}
