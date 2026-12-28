import { createFileRoute } from "@tanstack/react-router";

import {
  B2CLayout,
  Faq,
  Gallery,
  Hero,
  LeadSection,
  PriceTable,
  ServiceGrid,
  Steps,
  type PriceRow,
  type ServiceItem,
} from "@/components/b2c/shared";
import {
  CanopyIllustration,
  CarportIllustration,
  GateIllustration,
  GrillIllustration,
  RailingIllustration,
  StairsIllustration,
} from "@/components/b2c/illustrations";

// Цены и фотографии частных заказов добавляются после получения от клиента.

export const Route = createFileRoute("/svarochnye-raboty")({
  head: () => ({
    meta: [
      { title: "Навесы, ворота, ограждения и лестницы на заказ в Сочи — Каркас Инвест" },
      {
        name: "description",
        content:
          "Изготовление и монтаж навесов, ворот, калиток, ограждений, перил, лестниц, козырьков и мангальных зон в Сочи и Адлере. Свой цех, выезд на замер, расчёт по вашим размерам.",
      },
      {
        property: "og:title",
        content: "Навесы, ворота и ограждения на заказ в Сочи — Каркас Инвест",
      },
      {
        property: "og:description",
        content:
          "Сварные изделия для дома и участка с монтажом: навесы, ворота, перила, лестницы. Производство в Адлере.",
      },
      { property: "og:url", content: "https://karkas-invest.ru/svarochnye-raboty/" },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/svarochnye-raboty/" }],
  }),
  component: SvarochnyeRabotyPage,
});

// Прайс скрыт до согласования цен с клиентом: поставить true, когда в
// priceRows появятся реальные цифры вместо «по запросу».
const SHOW_PRICES = false;

const PAGE = "svarochnye-raboty";

const priceRows: PriceRow[] = [
  { name: "Навес для машины", unit: "м²", price: "по запросу" },
  { name: "Козырёк над входом", unit: "шт", price: "по запросу" },
  { name: "Откатные ворота с зашивкой", unit: "комплект", price: "по запросу" },
  { name: "Распашные ворота и калитка", unit: "комплект", price: "по запросу" },
  { name: "Ограждение или забор", unit: "м. п.", price: "по запросу" },
  { name: "Перила и лестничные ограждения", unit: "м. п.", price: "по запросу" },
  { name: "Лестница на косоуре", unit: "марш", price: "по запросу" },
  { name: "Решётка на окно", unit: "шт", price: "по запросу" },
  { name: "Мангал или каркас барбекю-зоны", unit: "шт", price: "по запросу" },
  { name: "Замер по Сочи и Адлеру — по согласованию", unit: "выезд", price: "по запросу" },
];

const priceNote =
  "Цены носят информационный характер и не являются публичной офертой: итог зависит от размеров, сечения металла, типа зашивки и покрытия. Точную сумму называем после замера.";

const services: ServiceItem[] = [
  {
    title: "Навесы",
    desc: "Навесы для машины, над террасой и зоной отдыха: односкатные, двускатные, арочные. Зашивка поликарбонатом или профнастилом.",
    Illustration: CarportIllustration,
  },
  {
    title: "Ворота и калитки",
    desc: "Откатные и распашные ворота, калитки, зашивка профлистом или жалюзи, автоматика — по согласованию.",
    Illustration: GateIllustration,
  },
  {
    title: "Ограждения и перила",
    desc: "Заборы, балконные и лестничные ограждения, перила для крыльца, отбойники и ограждения парковки.",
    Illustration: RailingIllustration,
  },
  {
    title: "Лестницы",
    desc: "Уличные и внутренние лестницы на косоуре, пожарные и эвакуационные марши, площадки обслуживания.",
    Illustration: StairsIllustration,
  },
  {
    title: "Козырьки и решётки",
    desc: "Козырьки над входом и окнами, решётки на окна и приямки, ограждения кондиционеров.",
    Illustration: CanopyIllustration,
  },
  {
    title: "Мангальные зоны",
    desc: "Мангалы, смокеры, каркасы беседок и барбекю-зон по вашему эскизу или по фотографии.",
    Illustration: GrillIllustration,
  },
];

const gallery = [
  { src: "/assets/welding.webp", alt: "Сварка металлоконструкции в цехе Каркас Инвест" },
  { src: "/assets/montazh.webp", alt: "Монтаж металлоконструкции на объекте в Сочи" },
  { src: "/assets/montazh2.webp", alt: "Монтажная бригада на объекте" },
  { src: "/assets/tank-welding.webp", alt: "Сварка ответственных швов на производстве" },
  { src: "/assets/bending.webp", alt: "Гибка профильной трубы для изделия" },
  { src: "/assets/rezka.webp", alt: "Резка металла под изготовление конструкции" },
];

const steps = [
  {
    n: "01",
    title: "Фото места и размеры",
    desc: "Пришлите снимок двора, крыльца или проёма. Точные размеры не обязательны — важно понять задачу.",
  },
  {
    n: "02",
    title: "Замер и расчёт",
    desc: "Уточняем размеры, согласуем необходимость замера, стоимость и срок.",
  },
  {
    n: "03",
    title: "Изготовление и монтаж",
    desc: "Изготавливаем в своём цехе. Доставку и монтаж согласуем до начала работ.",
  },
];

const faq = [
  {
    q: "Выезжаете на замер?",
    a: "Возможность и стоимость выезда по Сочи и Адлеру согласуем при обращении. Для навесов, ворот и лестниц нужны точные размеры.",
  },
  {
    q: "Можно заказать монтаж?",
    a: "Возможность, состав и стоимость монтажных работ согласуем при расчёте заказа.",
  },
  {
    q: "Чем красите?",
    a: "Грунт и эмаль под условия Сочи — рядом море, поэтому антикоррозийная обработка обязательна. Вариант покрытия обсуждаем при расчёте.",
  },
  {
    q: "Сколько ждать?",
    a: "Зависит от изделия и загрузки цеха. Срок называем вместе с ценой после замера и держим его.",
  },
  {
    q: "Можно по своему эскизу или по фото из интернета?",
    a: "Да. Приносите картинку понравившегося изделия — повторим и скажем, во что это обойдётся.",
  },
  {
    q: "Работаете с частными лицами?",
    a: "Да. Стоимость, порядок оплаты и документы согласуем перед началом работ.",
  },
];

function SvarochnyeRabotyPage() {
  return (
    <B2CLayout page={PAGE}>
      <Hero
        page={PAGE}
        eyebrow="Сварные изделия · Сочи и Адлер"
        title={
          <>
            Навесы, ворота, <span className="text-ember">перила и лестницы</span>
          </>
        }
        lead="Изготовление и монтаж сварных изделий для дома, двора и гостевого дома. Свой цех в Адлере. Замер и монтаж — по согласованию."
        image="/assets/welding.webp"
      />

      {SHOW_PRICES ? (
        <PriceTable
          id="ceny"
          eyebrow="Прайс"
          title="Сколько это стоит"
          lead="Ориентир по основным изделиям. Уточним сумму после замера."
          rows={priceRows}
          note={priceNote}
        />
      ) : null}

      <ServiceGrid
        page={PAGE}
        eyebrow="Изделия"
        title="Изделия для дома и участка"
        items={services}
      />

      <Steps items={steps} />

      <Gallery items={gallery} />

      <Faq items={faq} />

      <LeadSection
        priceAnchor={!SHOW_PRICES}
        page={PAGE}
        service="Сварные изделия для дома"
        title={
          <>
            Пришлите фото места — <span className="text-ember">обсудим ваш заказ</span>
          </>
        }
        lead="Опишите задачу своими словами. Перезвоним, уточним детали и при необходимости обсудим замер."
      />
    </B2CLayout>
  );
}
