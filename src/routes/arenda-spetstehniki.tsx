import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Expand } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Layout, Order, Contact } from "@/components/site/shell";
import { Connection, Faq } from "@/components/site/sections";
import { fleet, filters, type FleetItem } from "@/lib/fleet";
import { reachGoal } from "@/lib/analytics";

export const Route = createFileRoute("/arenda-spetstehniki")({
  head: () => ({
    meta: [
      { title: "Аренда спецтехники в Сочи и Адлере — Каркас Инвест" },
      {
        name: "description",
        content:
          "Экскаваторы SUNWARD, манипулятор КАМАЗ, SITRAK с прицепом, ГАЗель и Соболь. Выбор машины и запрос стоимости на нужную дату.",
      },
    ],
    links: [{ rel: "canonical", href: "https://karkas-invest.ru/arenda-spetstehniki/" }],
  }),
  component: Rental,
});

function MachinePhoto({ machine }: { machine: FleetItem }) {
  const [original, setOriginal] = useState(false);
  const base = `/assets/fleet/${machine.id}`;
  const name = `${machine.title} ${machine.model}`;
  return (
    <Dialog onOpenChange={(open) => open && setOriginal(false)}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="machine-photo"
          aria-label={`Посмотреть фото — ${name}, ${machine.year} г.`}
        >
          <img
            src={`${base}.webp`}
            srcSet={`${base}-600.webp 600w, ${base}.webp 1200w`}
            sizes="(max-width: 740px) 90vw, (max-width: 900px) 45vw, min(30vw, 460px)"
            loading="lazy"
            decoding="async"
            alt={name}
          />
          <span>{machine.year} г.</span>
          <Expand size={18} aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent className="media-popup machine-preview" aria-describedby={undefined}>
        <DialogTitle>
          {machine.model} · {machine.year} г.
        </DialogTitle>
        <img
          src={original ? machine.image : `${base}.webp`}
          alt={`${name} — ${original ? "исходное фото" : "визуализация"}`}
        />
        <div className="photo-switch" role="group" aria-label="Вариант изображения">
          <button type="button" aria-pressed={!original} onClick={() => setOriginal(false)}>
            Визуализация
          </button>
          <button type="button" aria-pressed={original} onClick={() => setOriginal(true)}>
            Исходное фото
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Rental() {
  const [selected, setSelected] = useState(() => {
    const key =
      typeof window === "undefined" ? null : new URLSearchParams(location.search).get("task");
    return Math.max(
      0,
      filters.findIndex((filter) => filter.key === key),
    );
  });
  function choose(i: number) {
    const url = new URL(location.href);
    if (i === 0) url.searchParams.delete("task");
    else url.searchParams.set("task", filters[i].key);
    history.replaceState(history.state, "", url);
    setSelected(i);
    reachGoal("rental_filter", { task: filters[i].label });
  }
  const machines = fleet.filter(filters[selected].match);
  return (
    <Layout>
      <div className="rent-head">
        <img src="/assets/excavator-hero.webp" alt="" fetchPriority="high" />
        <div className="wrap">
          <div className="crumb">
            <a href="/">Главная</a> / Аренда в Сочи и Адлере
          </div>
          <div className="rent-row">
            <div>
              <h1>Аренда спецтехники</h1>
              <p>
                Выберите машину и укажите дату подачи. Проверим, свободна ли техника, и рассчитаем
                стоимость.
              </p>
            </div>
            <Order rent service="Подбор спецтехники">
              Подобрать технику
            </Order>
          </div>
        </div>
      </div>
      <section className="wrap fleet" id="catalog" aria-label="Каталог техники">
        <div className="filters" role="group" aria-label="Задача">
          {filters.map((f, i) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={i === selected}
              onClick={() => choose(i)}
            >
              {f.label}
              <span>{fleet.filter(f.match).length}</span>
            </button>
          ))}
        </div>
        <div className="triplet" aria-live="polite">
          {machines.map((m) => (
            <article className="machine" key={m.id} id={m.id}>
              <MachinePhoto machine={m} />
              <div className="machine-body">
                <h2>{m.title}</h2>
                <p>{m.model}</p>
                <ul>
                  {m.specs.map((s) => (
                    <li key={s}>
                      <Check size={17} />
                      {s}
                    </li>
                  ))}
                </ul>
                <Order rent className="more" service={"Аренда — " + m.model}>
                  Узнать стоимость
                </Order>
              </div>
            </article>
          ))}
        </div>
      </section>
      <Connection
        title="Заказываете металлоконструкции?"
        text="Изготовим изделия по чертежам и включим в расчёт доставку на ваш объект."
        href="/metallokonstruktsii/"
        label="Перейти к производству"
      />
      <Faq
        items={[
          {
            q: "От чего зависит стоимость аренды?",
            a: "Для расчёта нужны тип техники, место и дата подачи, длительность и характер работы. Стоимость подачи, минимальный срок и условия работы согласуем до заказа.",
          },
          {
            q: "Какие данные нужны для перевозки?",
            a: "Укажите адреса погрузки и выгрузки, размеры и вес каждого изделия, общий объём груза и условия подъезда. Сообщите, если для разгрузки нужен манипулятор.",
          },
          {
            q: "Как узнать, свободна ли техника?",
            a: "Выберите машину и отправьте запрос на конкретную дату. Менеджер проверит график. Бронирование возможно после согласования условий.",
          },
          {
            q: "Что указать для бурения?",
            a: "Сообщите диаметр и глубину скважин, их количество, особенности грунта и подъезда. У экскаватора SUNWARD SWE135E-3H диаметр бура до 630 мм.",
          },
        ]}
      />
      <Contact service="Подбор спецтехники" rent />
    </Layout>
  );
}
