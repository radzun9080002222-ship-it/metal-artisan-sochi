import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Menu,
  MessageCircle,
  X,
  Phone,
  ArrowUpRight,
  ArrowUp,
  ChevronDown,
  MapPin,
  ArrowRight,
  Play,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { reachGoal } from "@/lib/analytics";
import { phone, tel, maxLink, channels } from "@/lib/channels";
import { Brand } from "./identity";
import { TelegramIcon, WhatsAppIcon } from "./messenger-icons";

const services = [
  ["Каркасы БНС", "/karkasy-bns/"],
  ["Металлоконструкции", "/metallokonstruktsii/"],
  ["Металлообработка", "/metalloobrabotka/"],
  ["Сварочные работы", "/svarochnye-raboty/"],
  ["Частным лицам", "/chastnym/"],
];
const nav = [
  ["Аренда спецтехники", "/arenda-spetstehniki/"],
  ["О компании", "/#about"],
  ["Вакансии", "/vacancies/"],
  ["Контакты", "#contacts"],
];
const channelIcons = { MAX: MessageCircle, WhatsApp: WhatsAppIcon, Telegram: TelegramIcon };

export function FormFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(590);
  useEffect(() => {
    function resize(e: MessageEvent) {
      if (
        e.origin === location.origin &&
        e.source === ref.current?.contentWindow &&
        e.data?.type === "form-height" &&
        Number.isFinite(e.data.height)
      ) {
        setHeight(Math.ceil(e.data.height) + 2);
      }
    }
    window.addEventListener("message", resize);
    return () => window.removeEventListener("message", resize);
  }, []);
  return (
    <iframe
      ref={ref}
      title={title}
      src={src}
      style={{ width: "100%", height, border: 0, display: "block" }}
      onLoad={() => {
        const body = ref.current?.contentDocument?.body;
        if (body && body.offsetHeight > 0) setHeight(body.offsetHeight + 2);
        if (ref.current?.closest('[role="dialog"]')) {
          body?.ownerDocument.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
              document.dispatchEvent(
                new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
              );
            }
          });
        }
      }}
    />
  );
}

export function EstimateLink({ service, page }: { service: string; page?: string }) {
  return (
    <a
      className="action"
      href={maxLink}
      target="_blank"
      rel="noreferrer"
      title="Открыть чат в MAX"
      aria-label="Рассчитать стоимость в MAX"
      data-estimate-service={service}
      onClick={() => {
        if (page) reachGoal("b2c_cta_click", { page, place: "hero" });
        trackMessenger(page, "max");
      }}
    >
      Рассчитать стоимость
      <ArrowUpRight size={19} aria-hidden />
    </a>
  );
}

export function Order({
  service,
  children,
  className = "action",
  rent = false,
  page,
  place = "hero",
}: {
  service: string;
  children: ReactNode;
  className?: string;
  rent?: boolean;
  page?: string;
  place?: string;
}) {
  const params = new URLSearchParams({
    service,
    mode: rent ? "rent" : "order",
    page: page || (rent ? "rent" : "index"),
  });
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={className}
          onClick={() => {
            if (page) reachGoal("b2c_cta_click", { page, place });
            if (rent) reachGoal("rental_request_click", { service });
          }}
        >
          {children}
          <ArrowUpRight size={19} />
        </button>
      </DialogTrigger>
      <DialogContent className="order-popup" aria-describedby={undefined}>
        <DialogTitle className="display">
          {rent
            ? "Запрос на аренду"
            : service === "Обратный звонок"
              ? "Заказать звонок"
              : "Заявка на расчёт"}
        </DialogTitle>
        <FormFrame
          src={"/request/?" + params.toString()}
          title={rent ? "Заявка на аренду" : "Заявка на расчёт"}
        />
      </DialogContent>
    </Dialog>
  );
}

export function Film({ className = "movie-link" }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={className} aria-label="Видео производства">
          <span>
            <Play size={15} strokeWidth={1.6} fill="currentColor" />
          </span>
          <strong>
            Видео <em>производства</em>
          </strong>
        </button>
      </DialogTrigger>
      <DialogContent className="media-popup" aria-describedby={undefined}>
        <DialogTitle>Сварочный участок</DialogTitle>
        <video
          controls
          playsInline
          autoPlay
          muted
          src="/assets/welding-area.mp4"
          aria-label="Сварка металла в производственном цехе"
        />
      </DialogContent>
    </Dialog>
  );
}

function Header({ page }: { page?: string }) {
  const [menu, setMenu] = useState<"services" | "mobile" | null>(null);
  const head = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const dropdown = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (e: Event) => {
      if (!head.current?.contains(e.target as Node) && !document.querySelector('[role="dialog"]'))
        setMenu(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        (menu === "mobile" ? toggle : dropdown).current?.focus();
        setMenu(null);
      }
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [menu]);
  const link = ([title, path]: string[]) => (
    <a key={path} href={path} onClick={() => setMenu(null)}>
      {title}
    </a>
  );
  return (
    <header className="topline" ref={head}>
      <div className="wrap header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Основная навигация">
          <div
            className="drop"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
            }}
          >
            <button
              type="button"
              ref={dropdown}
              aria-expanded={menu === "services"}
              onClick={() => setMenu(menu ? null : "services")}
            >
              Услуги <ChevronDown size={16} />
            </button>
            {menu === "services" && <div className="drop-list">{services.map(link)}</div>}
          </div>
          {nav.map(link)}
        </nav>
        <a className="top-phone" href={tel} aria-label={"Позвонить " + phone}>
          <Phone size={18} />
          <span>{phone}</span>
        </a>
        <Order service="Обратный звонок" className="callback">
          Заказать звонок
        </Order>
        <button
          type="button"
          ref={toggle}
          className="hamburger"
          aria-label={menu ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={menu === "mobile"}
          onClick={() => setMenu(menu ? null : "mobile")}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
      {menu === "mobile" && (
        <nav aria-label="Мобильное меню" className="mobile-nav">
          {[...services, ...nav].map(link)}
          <a href={tel}>{phone}</a>
          <Messengers page={page} />
          <Order service="Обратный звонок">Заказать звонок</Order>
        </nav>
      )}
    </header>
  );
}

function trackMessenger(page: string | undefined, channel: string) {
  if (page) reachGoal("b2c_messenger_click", { page, channel: channel.toLowerCase() });
}

function QuickContact({ page }: { page?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      if (ref.current) ref.current.hidden = visible.size > 0;
    });
    document
      .querySelectorAll("footer, #apply, .contact .messengers")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return (
    <nav ref={ref} className="quick-contact" aria-label="Быстрая связь">
      <a
        href={maxLink}
        target="_blank"
        rel="noreferrer"
        onClick={() => trackMessenger(page, "max")}
      >
        <MessageCircle size={16} aria-hidden /> MAX
      </a>
      <a href={tel}>
        <Phone size={16} aria-hidden /> Позвонить
      </a>
    </nav>
  );
}

function Messengers({ page }: { page?: string }) {
  return (
    <div className="messengers">
      {channels.map(([name, url]) => {
        const Icon = channelIcons[name];
        return (
          <a
            href={url}
            key={name}
            target="_blank"
            rel="noreferrer"
            data-channel={name.toLowerCase()}
            onClick={() => trackMessenger(page, name)}
          >
            <Icon aria-hidden /> {name}
          </a>
        );
      })}
    </div>
  );
}

function Footer({ page }: { page?: string }) {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-main">
          <div>
            <Brand />
            <p>
              ООО «Каркас Инвест»
              <br />
              ИНН 2367031991
              <br />
              ОГРН 1232300040026
            </p>
          </div>
          <div className="foot-links">
            <b>Направления</b>
            {[...services, nav[0]].map(([label, url]) => (
              <a href={url} key={url}>
                {label}
              </a>
            ))}
          </div>
          <div className="foot-links">
            <b>Компания</b>
            <a href="/#about">О компании</a>
            <a href="/#gallery">Наши работы</a>
            <a href="/#faq">Вопросы и ответы</a>
            <a href="/vacancies/">Вакансии</a>
          </div>
          <div>
            <a className="foot-phone" href={tel}>
              {phone}
            </a>
            <p className="address">
              <MapPin size={19} />
              Сочи, Адлерский район,
              <br />
              ул. Гастелло
            </p>
            <Messengers page={page} />
          </div>
        </div>
        <div className="legal">
          <a href="/privacy/">Политика обработки персональных данных</a>
          <a href="#top">
            Наверх <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children, page }: { children: ReactNode; page?: string }) {
  return (
    <div id="top">
      <a className="skip" href="#content">
        К содержанию
      </a>
      <Header page={page} />
      <main id="content">{children}</main>
      <Footer page={page} />
      <QuickContact page={page} />
    </div>
  );
}

export function Contact({
  service = "Металлоконструкции и каркасы БНС",
  rent = false,
  page,
  title,
  lead,
}: {
  service?: string;
  rent?: boolean;
  page?: string;
  title?: ReactNode;
  lead?: string;
}) {
  return (
    <section className="contact band" id="contacts">
      <div className="wrap contact-inner" id="zayavka">
        <div>
          <p className="kicker">Связаться с нами</p>
          <h2>{title || (rent ? "Нужна помощь с выбором?" : "Обсудим ваш проект")}</h2>
          <p>
            {lead ||
              (rent
                ? "Расскажите о площадке или грузе. Подберём технику и уточним условия подачи."
                : "Приложите к заявке чертёж, эскиз или фото с размерами. Можно отправить их в мессенджере. Укажите количество изделий, город и срок поставки.")}
          </p>
          <Messengers page={page} />
        </div>
        <div>
          <Order rent={rent} page={page} place="contact" service={service}>
            {rent ? "Подобрать технику" : "Оставить заявку"}
          </Order>
          <a className="contact-phone" href={tel}>
            {phone}
          </a>
        </div>
      </div>
    </section>
  );
}

export function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="more" href={href}>
      {children} <ArrowRight size={19} />
    </a>
  );
}
