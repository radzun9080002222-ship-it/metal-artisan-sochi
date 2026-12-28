export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Каркас Инвест — на главную">
      <svg viewBox="0 0 62 48" fill="none" aria-hidden="true">
        <path d="M29 2 0 45h28V17L17 39h-6z" fill="currentColor" />
        <path d="M32 2v44h6V15l15 24H40v6h23z" fill="var(--fire)" />
      </svg>
      <span>
        КАРКАС
        <br />
        <b>ИНВЕСТ</b>
      </span>
    </a>
  );
}

export function Profile({ type }: { type: "steel" | "cage" | "digger" | "house" }) {
  return (
    <svg
      className="profile"
      viewBox="0 0 68 54"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {type === "steel" && (
        <g>
          <path d="m5 17 20 7v5l-8-3v17l8 3v5L5 44v-5l8 2.7V25l-8-3z" />
          <path d="M5 17 42 3l20 7v5L25 29m0-5 37-14M17 37l27-10M54 18v12l8 2v5L25 51m0-5 37-14M5 39l8-3" />
        </g>
      )}
      {type === "cage" && (
        <g transform="rotate(-26 34 27)">
          {[0, 9, 18, 27, 36, 45].map((x) => (
            <ellipse key={x} cx={12 + x} cy="27" rx="8.5" ry="15" />
          ))}
          <path d="M12 12h45M5 19h45M3.5 27h45M5 35h45M12 42h45M18 38h45M20.5 27h45M18 16h45" />
        </g>
      )}
      {type === "digger" && (
        <g>
          <rect x="4" y="40" width="38" height="10" rx="5" />
          <path d="M9 45h28M13 40v-4h18v4M3 36v-9h13V16h10l4 11v9ZM16 27h14M21 16v11M3 31h9M26 16l12-12 5 1 11 8 7 22-4 1-8-19-9-5-10 15M28 31l9-15M42 8l7 1 5 4M57 35l-7 6h-6l9 5q9 2 10-5l-2-6M41 49h24" />
        </g>
      )}
      {type === "house" && (
        <g>
          <path d="M4 23 25 6l21 17v25H4ZM25 6h18l21 17v25H46M46 23h18M10 48V27h29v21M10 32h29M10 37h29M10 42h29M52 29h7v10h-7zM20 21l5-5 5 5z" />
        </g>
      )}
    </svg>
  );
}
