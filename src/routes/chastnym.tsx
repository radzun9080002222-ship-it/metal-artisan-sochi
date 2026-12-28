import { createFileRoute } from "@tanstack/react-router";

import {
  B2CLayout,
  Faq,
  Gallery,
  Hero,
  LeadSection,
  ServiceGrid,
  Steps,
  type ServiceItem,
} from "@/components/b2c/shared";
import {
  BendIllustration,
  CanopyIllustration,
  CarportIllustration,
  GateIllustration,
  GrillIllustration,
  RailingIllustration,
  StairsIllustration,
  StirrupIllustration,
} from "@/components/b2c/illustrations";

export const Route = createFileRoute("/chastnym")({
  head: () => ({
    meta: [
      { title: "Изделия из металла на заказ для частных лиц в Сочи — Каркас Инвест" },
      {
        name: "description",
        content:
          "Свой цех в Адлере на ул. Гастелло: навесы, ворота, ограждения, лестницы, хомуты, кольца для свай и гибка металла. Расчёт по вашим размерам, работаем с частными заказчиками.",
      },
      {
        property: "og:title",
        content: "Металл для дома и участка в Сочи — Каркас Инвест",
      },
      {
        property: "og:description",
        content:
          "Навесы, ворота, ограждения, лестницы и мелкая металлообработка. Собственное производство в Адлере, расчёт по вашим размерам.",
      },
      { property: "og:url", content: "https://karkas-invest.ru/chastnym/" },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/chastnym/" }],
  }),
  component: ChastnymPage,
});

const PAGE = "chastnym";

const services: ServiceItem[] = [
  {
    title: "Навесы для машины",
    desc: "Односкатные и арочные навесы во двор, на парковку, над террасой. Профтруба, поликарбонат или профнастил.",
    Illustration: CarportIllustration,
  },
  {
    title: "Ворота и калитки",
    desc: "Откатные и распашные ворота, калитки, зашивка профлистом или жалюзи. Возможность установки автоматики обсудим при расчёте.",
    Illustration: GateIllustration,
  },
  {
    title: "Ограждения и перила",
    desc: "Заборы, балконные и лестничные ограждения, перила для крыльца, отбойники на парковке.",
    Illustration: RailingIllustration,
  },
  {
    title: "Лестницы",
    desc: "Уличные и внутренние лестницы на косоуре, эвакуационные и пожарные марши, площадки обслуживания.",
    Illustration: StairsIllustration,
  },
  {
    title: "Козырьки над входом",
    desc: "Козырьки над крыльцом и калиткой, навесы над окнами, решётки на окна и приямки.",
    Illustration: CanopyIllustration,
  },
  {
    title: "Мангальные зоны",
    desc: "Мангалы, смокеры, каркасы беседок и барбекю-зон. Делаем по вашему эскизу или по фото.",
    Illustration: GrillIllustration,
  },
];

const gallery = [
  { src: "/assets/karkas-yard.webp", alt: "Готовые арматурные каркасы на площадке производства" },
  { src: "/assets/welding.webp", alt: "Сварка металлоконструкции в цехе" },
  { src: "/assets/bending.webp", alt: "Гибка металла на производстве" },
  { src: "/assets/montazh.webp", alt: "Монтаж металлоконструкции на объекте" },
  { src: "/assets/kolco.webp", alt: "Кольца из листового металла собственного производства" },
  { src: "/assets/rezka.webp", alt: "Резка металла в производственном цехе" },
];

const steps = [
  {
    n: "01",
    title: "Пришлите фото или эскиз",
    desc: "Подойдёт снимок места, набросок от руки или ссылка на похожее изделие. Чертёж не нужен.",
  },
  {
    n: "02",
    title: "Согласуем стоимость и срок",
    desc: "Называем стоимость и срок. При необходимости согласуем замер по Сочи и Адлеру.",
  },
  {
    n: "03",
    title: "Делаем и привозим",
    desc: "Изготавливаем в своём цехе, доставляем и монтируем. Условия доставки и монтажа согласуем при заказе.",
  },
];

const faq = [
  {
    q: "Работаете с частными лицами или только с организациями?",
    a: "И с теми, и с другими. Стоимость, порядок оплаты и документы согласуем перед началом работ.",
  },
  {
    q: "Нужен ли чертёж?",
    a: "Нет. Достаточно фотографии места, размеров и эскиза от руки. Если размеров нет, обсудим возможность замера.",
  },
  {
    q: "Выезжаете на замер?",
    a: "Возможность и стоимость выезда по Сочи и Адлеру согласуем при обращении. Для крупных изделий нужны точные размеры.",
  },
  {
    q: "Сколько ждать изделие?",
    a: "Срок зависит от изделия, количества и загрузки цеха. Согласуем его вместе со стоимостью до начала работ.",
  },
  {
    q: "Можно ли забрать самому?",
    a: "Да. Производство в Адлере на ул. Гастелло, забрать можно в рабочее время. Доставку по Сочи тоже организуем.",
  },
  {
    q: "Даёте гарантию?",
    a: "Гарантийные условия зависят от изделия и покрытия. Обсудим и зафиксируем их при оформлении заказа.",
  },
];

function DirectionCards() {
  const directions = [
    {
      to: "/metalloobrabotka" as const,
      Illustration: StirrupIllustration,
      title: "Металлообработка на заказ",
      desc: "Хомуты, кольца для свай, гибка арматуры и трубы, закладные детали, резка.",
    },
    {
      to: "/svarochnye-raboty" as const,
      Illustration: BendIllustration,
      title: "Сварка и изделия под ключ",
      desc: "Навесы, ворота, ограждения, перила, лестницы, козырьки, решётки и мангальные зоны с монтажом.",
    },
  ];

  return (
    <section className="wrap private-links">
      {directions.map((d) => (
        <a href={d.to + "/"} key={d.to}>
          <d.Illustration className="private-icon" />
          <div>
            <h3>{d.title}</h3>
            <p>{d.desc}</p>
          </div>
          <span aria-hidden>↗</span>
        </a>
      ))}
    </section>
  );
}

function ChastnymPage() {
  return (
    <B2CLayout page={PAGE}>
      <Hero
        page={PAGE}
        eyebrow="Частным лицам · Сочи и Адлер"
        title={
          <>
            Металл для дома <span className="text-ember">и участка</span>
          </>
        }
        lead="Изготавливаем навесы, ворота и ограждения в Адлере. Для первого расчёта достаточно фото места и примерных размеров."
        image="/assets/vacancy-welder.webp"
      />

      <DirectionCards />

      <ServiceGrid
        page={PAGE}
        eyebrow="Изделия"
        title="Что делаем для частных заказчиков"
        items={services}
      />

      <Steps items={steps} />

      <Gallery items={gallery} />

      <Faq items={faq} />

      <LeadSection
        page={PAGE}
        service="Частным лицам"
        title={
          <>
            Опишите задачу — <span className="text-ember">рассчитаем стоимость</span>
          </>
        }
        lead="Пришлите фото или эскиз с размерами. Перезвоним и согласуем цену и срок."
      />
    </B2CLayout>
  );
}
