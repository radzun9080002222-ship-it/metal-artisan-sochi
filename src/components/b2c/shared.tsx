import { type ReactNode } from "react";
import { Contact, Layout, Order } from "@/components/site/shell";
import { InsideHero, RentalLink } from "@/components/site/sections";
export { Faq, Gallery, Steps } from "@/components/site/sections";

const services: Record<string, string> = {
  chastnym: "Частным лицам",
  metalloobrabotka: "Металлообработка",
  "svarochnye-raboty": "Сварные изделия для дома",
};

export function B2CLayout({ children, page }: { children: ReactNode; page: string }) {
  return <Layout page={page}>{children}</Layout>;
}

export function Hero({
  page,
  title,
  lead,
  image,
  eyebrow,
}: {
  page: string;
  title: ReactNode;
  lead: string;
  image: string;
  eyebrow: string;
}) {
  return (
    <InsideHero
      crumb={eyebrow}
      title={title}
      lead={lead}
      img={image}
      service={services[page]}
      page={page}
    />
  );
}

export type ServiceItem = {
  title: string;
  desc: string;
  price?: string;
  Illustration: (props: { className?: string }) => ReactNode;
};

export function ServiceGrid({
  eyebrow,
  title,
  items,
  page,
}: {
  eyebrow: string;
  title: string;
  items: ServiceItem[];
  page: string;
}) {
  return (
    <section className="wrap band">
      <p className="kicker">{eyebrow}</p>
      <h2>{title}</h2>
      <div className="triplet">
        {items.map((item) => (
          <article key={item.title} className="service-item drawing">
            <item.Illustration className="private-icon" />
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
            {item.price && <b>{item.price}</b>}
            <Order
              className="more"
              page={page}
              place={item.title}
              service={services[page] + " — " + item.title}
            >
              Узнать цену
            </Order>
          </article>
        ))}
      </div>
    </section>
  );
}

export type PriceRow = { name: string; unit: string; price: string };
export function PriceTable({
  id,
  eyebrow,
  title,
  lead,
  rows,
  note,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead: string;
  rows: PriceRow[];
  note: string;
}) {
  return (
    <section id={id} className="band wrap">
      <p className="kicker">{eyebrow}</p>
      <h2>{title}</h2>
      <p>{lead}</p>
      <table className="my-6 w-full text-left text-sm">
        <thead>
          <tr>
            <th>Наименование</th>
            <th>Ед.</th>
            <th>Цена</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-t">
              <th scope="row" className="py-3">
                {row.name}
              </th>
              <td>{row.unit}</td>
              <td>{row.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{note}</p>
    </section>
  );
}

export function LeadSection({
  priceAnchor,
  ...props
}: {
  priceAnchor?: boolean;
  page: string;
  service: string;
  title: ReactNode;
  lead: string;
}) {
  return (
    <>
      <RentalLink />
      <div id={priceAnchor ? "ceny" : undefined}>
        <Contact {...props} />
      </div>
    </>
  );
}
