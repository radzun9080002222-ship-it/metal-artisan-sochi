import { type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Plus, Expand } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EstimateLink, Order } from "./shell";

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="band">
      <div className="wrap qa">
        <div>
          <p className="kicker">Вопросы и ответы</p>
          <h2>Частые вопросы</h2>
        </div>
        <div>
          {items.map(({ q, a }) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={22} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Steps({ items }: { items: { n: string; title: string; desc: string }[] }) {
  return (
    <section className="band steps" id="workflow">
      <div className="wrap">
        <h2>Как мы работаем</h2>
        <ol className="triplet">
          {items.map((s) => (
            <li key={s.n}>
              <span className="display">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Gallery({ items }: { items: { src: string; alt: string }[] }) {
  return (
    <section className="band gallery" id="gallery">
      <div className="wrap">
        <p className="kicker">Фотографии производства</p>
        <h2>Наши работы</h2>
        <div className="gallery-grid">
          {items.map((img) => (
            <Dialog key={img.src}>
              <DialogTrigger asChild>
                <button type="button" aria-label={"Увеличить фото — " + img.alt}>
                  <img {...img} loading="lazy" />
                  <span>
                    <Expand size={18} />
                  </span>
                </button>
              </DialogTrigger>
              <DialogContent className="media-popup" aria-describedby={undefined}>
                <DialogTitle>{img.alt}</DialogTitle>
                <img {...img} />
              </DialogContent>
            </Dialog>
          ))}
        </div>
      </div>
    </section>
  );
}

export function InsideHero({
  crumb,
  title,
  lead,
  img,
  service,
  page,
  children,
}: {
  crumb: string;
  title: ReactNode;
  lead: string;
  img: string;
  service?: string;
  page?: string;
  children?: ReactNode;
}) {
  return (
    <section className="inside">
      <img src={img} alt="" fetchPriority="high" />
      <div className="wrap">
        <div className="crumb">
          <a href="/">Главная</a> / {crumb}
        </div>
        <h1>{title}</h1>
        <p>{lead}</p>
        <div className="controls">
          {service && <EstimateLink page={page} service={service} />}
          {children}
        </div>
      </div>
    </section>
  );
}

export function Connection({
  href,
  title,
  text,
  label,
}: {
  href: string;
  title: string;
  text: string;
  label: string;
}) {
  return (
    <section className="connection">
      <div className="wrap">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <a className="more" href={href}>
          {label} <ArrowRight size={19} />
        </a>
      </div>
    </section>
  );
}

export function RentalLink() {
  return (
    <Connection
      href="/arenda-spetstehniki/?task=transport#catalog"
      title="Нужна доставка или разгрузка?"
      text="Выберите грузовик или манипулятор. Согласуем машину с учётом массы груза и подъезда к объекту."
      label="Аренда спецтехники"
    />
  );
}

export function PhotoGrid({
  items,
}: {
  items: { title: string; desc: string; image: string; href?: string }[];
}) {
  return (
    <div className="triplet">
      {items.map((item) => (
        <article key={item.title} className="service-item">
          <img src={"/assets/" + item.image + ".webp"} alt="" loading="lazy" />
          <h3>{item.title}</h3>
          <p>{item.desc}</p>
          {item.href ? (
            <a href={item.href} className="more">
              Подробнее <ArrowUpRight size={18} />
            </a>
          ) : (
            <Order className="more" service={item.title}>
              Запросить расчёт
            </Order>
          )}
        </article>
      ))}
    </div>
  );
}
