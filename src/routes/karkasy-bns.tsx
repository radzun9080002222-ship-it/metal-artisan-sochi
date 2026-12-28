import { createFileRoute } from "@tanstack/react-router";
import { Contact, Layout } from "@/components/site/shell";
import { Faq, InsideHero, RentalLink, Gallery } from "@/components/site/sections";

export const Route = createFileRoute("/karkasy-bns")({
  head: () => ({
    meta: [
      { title: "Арматурные каркасы БНС в Сочи — Каркас Инвест" },
      {
        name: "description",
        content:
          "Каркасы для буронабивных свай диаметром 650–1500 мм по КЖ и КМ. Производство в Адлере и отгрузка на объект.",
      },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/karkasy-bns/" }],
  }),
  component: Bns,
});
function Bns() {
  return (
    <Layout>
      <InsideHero
        crumb="Каркасы БНС"
        title={
          <>
            Арматурные каркасы
            <br />
            для буронабивных свай
          </>
        }
        lead="В цехе в Адлере собираем каркасы БНС для фундаментов, мостов и эстакад. Отгружаем секциями по графику строительства."
        img="/assets/hero-karkas.webp"
        service="Арматурные каркасы БНС"
      >
        <a href="#specs" className="movie-link">
          Параметры секций ↓
        </a>
      </InsideHero>
      <section className="wrap band" id="specs">
        <p className="kicker">Параметры производства</p>
        <div className="stats">
          <div>
            <strong>650–1500 мм</strong>Диаметр сваи
          </div>
          <div>
            <strong>до 12 м</strong>Длина секции
          </div>
          <div>
            <strong>до 5,5 т</strong>Масса секции
          </div>
        </div>
      </section>
      <Gallery
        items={[
          { src: "/assets/karkas-yard.webp", alt: "Секции на площадке" },
          { src: "/assets/karkas-production.webp", alt: "Собранные каркасы" },
          { src: "/assets/hero-karkas.webp", alt: "Продольная арматура каркаса" },
        ]}
      />
      <Faq
        items={[
          {
            q: "Что прислать для расчёта партии?",
            a: "Приложите КЖ или КМ, укажите диаметр и длину свай, армирование, объём партии, график и адрес поставки. Стоимость и срок уточним по документации.",
          },
          {
            q: "Как проверяете изделия?",
            a: "Сверяем геометрию, арматуру и сварные соединения с проектом. Перед отгрузкой маркируем партию.",
          },
          {
            q: "Можно заказать отдельно кольца и хомуты?",
            a: "Да. Укажите размеры, марку стали и количество. Для нестандартного изделия приложите эскиз.",
          },
        ]}
      />
      <RentalLink />
      <Contact
        service="Арматурные каркасы БНС"
        title="Рассчитаем партию каркасов"
        lead="Приложите чертёж КЖ или КМ. Укажите количество секций, график поставки и адрес объекта."
      />
    </Layout>
  );
}
