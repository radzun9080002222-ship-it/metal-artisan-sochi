import { createFileRoute } from "@tanstack/react-router";
import { Contact, Layout } from "@/components/site/shell";
import { InsideHero, PhotoGrid, RentalLink } from "@/components/site/sections";

export const Route = createFileRoute("/metallokonstruktsii")({
  head: () => ({
    meta: [
      { title: "Изготовление металлоконструкций в Сочи — Каркас Инвест" },
      {
        name: "description",
        content:
          "Изготовление и монтаж стальных конструкций, закладные детали, ёмкости и обечайки из листа. Расчёт по вашему проекту.",
      },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/metallokonstruktsii/" }],
  }),
  component: Steel,
});
function Steel() {
  return (
    <Layout>
      <InsideHero
        crumb="Металлоконструкции"
        title={
          <>
            Изготовление
            <br />
            металлоконструкций
          </>
        }
        lead="Работаем по чертежам КМ, КМД и эскизам. Изготавливаем детали и собираем конструкции в цехе в Адлере. Доставку и монтаж согласуем по проекту."
        img="/assets/vacancy-crane-rigger.webp"
        service="Изготовление металлоконструкций"
      />
      <section className="band wrap">
        <p className="kicker">Продукция и услуги</p>
        <h2>Что можно заказать</h2>
        <PhotoGrid
          items={[
            {
              title: "Стальные конструкции",
              desc: "Фермы, площадки, опоры и каркасы для ангаров и складов. Для расчёта укажите габариты, нагрузки и место монтажа.",
              image: "montazh2",
            },
            {
              title: "Каркасы БНС",
              desc: "Арматурные каркасы для буронабивных свай. Изготавливаем секции длиной до 12 м и массой до 5,5 т.",
              image: "karkas-yard",
              href: "/karkasy-bns/",
            },
            {
              title: "Ёмкости, кольца и трубы",
              desc: "Изделия из листа диаметром до 2 м. Укажите диаметр, толщину стенки и требования к покрытию.",
              image: "tank-welding",
            },
            {
              title: "Закладные детали",
              desc: "Анкерные плиты, шайбы и закладные для монолита. Работаем по чертежам и спецификации заказчика.",
              image: "truba",
            },
            {
              title: "Резка, гибка и вальцовка",
              desc: "Раскрой листа и профиля, гибка труб и арматуры. Принимаем файлы DXF и эскизы с размерами.",
              image: "rezka",
              href: "/metalloobrabotka/",
            },
            {
              title: "Сварка и монтаж",
              desc: "Свариваем узлы конструкций в цехе и выполняем монтаж на объекте. Приложите схему узлов и график работ.",
              image: "welding",
            },
          ]}
        />
      </section>
      <RentalLink />
      <Contact service="Изготовление металлоконструкций" />
    </Layout>
  );
}
