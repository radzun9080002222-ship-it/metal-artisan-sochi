import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { Contact, EstimateLink, Film, Layout, More, Order } from "@/components/site/shell";
import { filters } from "@/lib/fleet";
import { Profile } from "@/components/site/identity";
import { Gallery, Faq, Steps } from "@/components/site/sections";

export const Route = createFileRoute("/")({
  head: () => ({ links: [{ rel: "canonical", href: "https://karkas-invest.ru/" }] }),
  component: Index,
});

const slides = [
  {
    image: "welding-hero",
    first: "Металлоконструкции",
    second: "и каркасы БНС",
    service: "Металлоконструкции и каркасы БНС",
    lead: (
      <>
        Изготавливаем по вашим чертежам, доставляем
        <br className="wide-break" /> и монтируем на объектах по России и СНГ.
      </>
    ),
  },
  {
    image: "karkas-production",
    first: "Каркасы БНС",
    second: "по чертежам",
    service: "Каркасы БНС",
    lead: (
      <>
        Изготавливаем секции длиной до 12 м. Проверяем
        <br className="wide-break" /> геометрию и маркируем каждую партию.
      </>
    ),
    href: "/karkasy-bns/",
  },
  {
    image: "excavator-hero",
    first: "Спецтехника",
    second: "в аренду",
    service: "Подбор спецтехники",
    lead: (
      <>
        Экскаваторы, кран-манипулятор и грузовики.
        <br className="wide-break" /> Поможем подобрать машину и согласуем подачу.
      </>
    ),
    href: "/arenda-spetstehniki/",
  },
];
const directions = [
  {
    type: "cage",
    label: (
      <>
        Арматурные
        <br />
        каркасы БНС
      </>
    ),
    href: "/karkasy-bns/",
  },
  {
    type: "steel",
    label: (
      <>
        Производство
        <br />
        металлоконструкций
      </>
    ),
    href: "/metallokonstruktsii/",
  },
  {
    type: "digger",
    label: (
      <>
        Аренда
        <br />
        спецтехники
      </>
    ),
    href: "/arenda-spetstehniki/",
  },
  {
    type: "house",
    label: (
      <>
        Частным
        <br />
        заказчикам
      </>
    ),
    href: "/chastnym/",
  },
] as const;

function Hero() {
  const [index, setIndex] = useState(0);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const slide = slides[index];
  const move = (step: number) => setIndex((i) => (i + step + slides.length) % slides.length);
  return (
    <>
      <section
        className={"mast slide-" + index}
        aria-label="Основные направления"
        aria-roledescription="Карусель"
        onTouchStart={(e) => {
          const finger = e.touches[0];
          origin.current = e.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
        }}
        onTouchEnd={(e) => {
          if (!origin.current) return;
          const dx = e.changedTouches[0].clientX - origin.current.x;
          const dy = e.changedTouches[0].clientY - origin.current.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
          origin.current = null;
        }}
      >
        <img
          key={slide.image}
          className="mast-image"
          src={"/assets/" + slide.image + ".webp"}
          alt=""
          fetchPriority="high"
        />
        <div className="wrap mast-inner">
          <div className="mast-copy" aria-live="polite" aria-atomic="true">
            <div className="kicker">
              {index === 2 ? "Аренда спецтехники" : "Собственное производство"}{" "}
              <span className="bullet" /> Сочи
            </div>
            <h1 className="display">
              {slide.first}
              <br />
              <span>{slide.second}</span>
            </h1>
            <p>{slide.lead}</p>
            <div className="controls">
              {index === 2 ? (
                <a className="action" href={slide.href}>
                  Выбрать технику
                  <ArrowUpRight size={20} />
                </a>
              ) : (
                <EstimateLink service={slide.service} />
              )}
              {index === 0 ? (
                <Film />
              ) : index === 1 ? (
                <a className="movie-link" href={slide.href}>
                  О каркасах БНС <ArrowRight size={18} />
                </a>
              ) : (
                <Order service={slide.service} rent className="movie-link">
                  Запросить условия
                </Order>
              )}
            </div>
          </div>
          <div className="slide-controls">
            <div className="counter">
              <b>0{index + 1}</b>
              <span>
                <i style={{ transform: "translateX(" + index * 100 + "%)" }} />
              </span>
              0{slides.length}
            </div>
            <button type="button" aria-label="Предыдущий слайд" onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <button type="button" aria-label="Следующий слайд" onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </section>
      <nav id="services" aria-label="Направления работы" className="direction-bar">
        <div className="wrap directions" id="works">
          {directions.map((d) => (
            <a href={d.href} key={d.href}>
              <Profile type={d.type} />
              <span>{d.label}</span>
              <ArrowUpRight className="diag" size={20} />
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}

const gallery = [
  { src: "/assets/hero-karkas.webp", alt: "Сборка каркаса для сваи" },
  { src: "/assets/karkas-yard.webp", alt: "Готовые секции на площадке" },
  { src: "/assets/rezka.webp", alt: "Раскрой листовой стали" },
  { src: "/assets/welding.webp", alt: "Сварка корпуса ёмкости" },
  { src: "/assets/tank-welding.webp", alt: "Ёмкость из листового металла" },
  { src: "/assets/montazh2.webp", alt: "Монтаж на объекте" },
];
function FleetIntro() {
  const hints: Record<string, string> = {
    earth: "Гусеничные экскаваторы",
    drilling: "Бур до 630 мм",
    loading: "Манипулятор до 3 т",
    transport: "Грузовики до 20 т",
  };
  return (
    <section className="band wrap fleet-intro" id="rental">
      <div>
        <p className="kicker">Сочи и Адлер</p>
        <h2>Аренда спецтехники</h2>
        <p>
          Закажите машину отдельно или вместе с изготовлением конструкций. Подберём технику под
          задачу и условия на площадке.
        </p>
        <nav aria-label="Подбор техники по задаче">
          {filters
            .filter((f) => f.key !== "all")
            .map((f) => (
              <a key={f.key} href={"/arenda-spetstehniki/?task=" + f.key + "#catalog"}>
                <b>{f.label}</b>
                <span>{hints[f.key]}</span>
                <ArrowUpRight size={19} />
              </a>
            ))}
        </nav>
        <More href="/arenda-spetstehniki/">Вся техника</More>
      </div>
      <img src="/assets/excavator-hero.webp" alt="Гусеничный экскаватор SUNWARD" loading="lazy" />
    </section>
  );
}

function Index() {
  return (
    <Layout>
      <Hero />
      <section className="band intro" id="about">
        <div className="wrap company">
          <div className="yard">
            <img
              src="/assets/karkas-production.webp"
              alt="Арматурные каркасы на производственной площадке"
              loading="lazy"
            />
            <div>
              <Film />
            </div>
          </div>
          <div>
            <p className="kicker">О компании</p>
            <h2>Производство в Адлере</h2>
            <p id="clients">
              «Каркас Инвест» изготавливает стальные конструкции для стройплощадок, промышленных
              объектов и частных домов. В нашем цехе на улице Гастелло можно заказать партию свайных
              каркасов или одну деталь по эскизу.
            </p>
            <div id="standard">
              <ul id="quality">
                {[
                  "Режем, гнём и свариваем металл по чертежам",
                  "Проверяем размеры изделий и качество швов",
                  "Организуем доставку и монтаж на объекте",
                ].map((t) => (
                  <li key={t}>
                    <Check size={19} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <More href="/metalloobrabotka/">Услуги металлообработки</More>
          </div>
        </div>
      </section>
      <div id="projects">
        <Gallery items={gallery} />
      </div>
      <Steps
        items={[
          {
            n: "01",
            title: "Задача и чертежи",
            desc: "Пришлите проект КМ, КМД, КЖ или эскиз. Укажите количество изделий, адрес объекта и нужную дату.",
          },
          {
            n: "02",
            title: "Расчёт и договор",
            desc: "Посчитаем материалы, работы и доставку. Согласуем график, цену и порядок оплаты в договоре.",
          },
          {
            n: "03",
            title: "Изготовление и отгрузка",
            desc: "Соберём и проверим изделия в цехе. Подготовим документы и передадим заказ вам или доставим на объект.",
          },
        ]}
      />
      <FleetIntro />
      <Faq
        items={[
          {
            q: "Как заказать каркасы для буронабивных свай?",
            a: "Пришлите чертёж КЖ или КМ с диаметром, длиной, схемой армирования и количеством секций. Укажите этапы поставки и город объекта.",
          },
          {
            q: "Можно заказать доставку вместе с изготовлением?",
            a: "Да. Чтобы подобрать транспорт, мы проверим габариты, массу изделий и условия подъезда. Стоимость доставки и разгрузки согласуем отдельно.",
          },
          {
            q: "Можно арендовать технику отдельно?",
            a: "Да. Выберите машину в каталоге и укажите адрес, дату и срок аренды. Менеджер уточнит стоимость и доступность техники.",
          },
          {
            q: "Что делать, если нет чертежа?",
            a: "Для частного заказа подойдёт фотография с размерами или эскиз от руки. Для сложной конструкции уточним, какие документы понадобятся.",
          },
          {
            q: "Какие документы вы предоставляете?",
            a: "Для организаций оформляем договор, спецификацию, счёт и УПД. Потребность в дополнительных документах уточним при расчёте.",
          },
        ]}
      />
      <div id="request">
        <Contact />
      </div>
    </Layout>
  );
}
