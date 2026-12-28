export type FleetItem = {
  id: string;
  category: "excavator" | "truck";
  title: string;
  model: string;
  year: number;
  image: string;
  specs: string[];
};

export const fleet: FleetItem[] = [
  {
    id: "sunward-135",
    category: "excavator",
    title: "Экскаватор с гидровращателем",
    model: "SUNWARD SWE135E-3H",
    year: 2022,
    image: "/assets/fleet/sunward-135.jpg",
    specs: ["Глубина бурения 11 м", "Диаметр бура до 630 мм", "Металлические гусеницы"],
  },
  {
    id: "sunward-90",
    category: "excavator",
    title: "Компактный экскаватор",
    model: "SUNWARD SWE90UF",
    year: 2024,
    image: "/assets/fleet/sunward-90.jpg",
    specs: ["Планирующая плита", "Резиновые гусеницы"],
  },
  {
    id: "kamaz",
    category: "truck",
    title: "Кран-манипулятор",
    model: "КАМАЗ 53215-15",
    year: 2007,
    image: "/assets/fleet/kamaz.jpg",
    specs: ["Грузоподъёмность крана до 3 т", "Бортовой кузов"],
  },
  {
    id: "sitrak",
    category: "truck",
    title: "Тягач с прицепом",
    model: "SITRAK C7H ZZ4186V391HE",
    year: 2023,
    image: "/assets/fleet/sitrak.jpg",
    specs: ["Грузоподъёмность 20 т", "Открытая бортовая площадка 13,6 м", "Прицеп KOLUMAN S-3"],
  },
  {
    id: "gazelle",
    category: "truck",
    title: "Бортовой грузовик",
    model: "ГАЗ ГАЗель NEXT",
    year: 2022,
    image: "/assets/fleet/gazelle.jpg",
    specs: ["Открытый кузов длиной 3 м"],
  },
  {
    id: "sobol",
    category: "truck",
    title: "Тентованный грузовик",
    model: "ГАЗ Соболь",
    year: 2024,
    image: "/assets/fleet/sobol.jpg",
    specs: ["Грузоподъёмность до 1 т", "Тентованный кузов длиной 2,4 м"],
  },
];

export const filters: { key: string; label: string; match: (item: FleetItem) => boolean }[] = [
  { key: "all", label: "Вся техника", match: () => true },
  { key: "earth", label: "Земляные работы", match: (m) => m.category === "excavator" },
  { key: "drilling", label: "Бурение", match: (m) => m.id === "sunward-135" },
  { key: "loading", label: "Погрузка", match: (m) => m.id === "kamaz" },
  { key: "transport", label: "Перевозка", match: (m) => m.category === "truck" },
];
