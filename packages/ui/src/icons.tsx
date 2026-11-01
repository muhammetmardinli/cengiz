import React, { type SVGProps } from "react";
const paths = {
  home: "m3 10 9-7 9 7v11h-6v-7H9v7H3Z",
  orders: "M7 3H4v18h16V3h-3M9 2h6v4H9ZM8 11h8M8 15h6",
  products: "m3 7 9-4 9 4-9 4Zm0 0v10l9 4 9-4V7M12 11v10M7 5l10 4",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  tag: "M20 13 11 22 2 13V3h10l8 8a1.5 1.5 0 0 1 0 2ZM7 7h.01",
  chart: "M3 3v18h18M7 15v3M12 10v8M17 5v13",
  content: "M14 2H4v20h16V8ZM14 2v6h6M8 12h8M8 16h6",
  payment: "M3 5h18v14H3ZM3 10h18M7 15h3",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM9 3l1-2h4l1 2 3 2 2 1v4l-2 1v3l2 1v4l-2 1-3 2h-6l-3-2-2-1v-4l2-1v-3l-2-1V6l2-1Z",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m6 6 12 12M6 18 18 6",
  chevron: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  plus: "M12 5v14M5 12h14",
  globe: "M3 12h18M12 2c6 6 6 14 0 20-6-6-6-14 0-20ZM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  help: "M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 18h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  calendar: "M3 5h18v16H3ZM7 2v6M17 2v6M3 11h18",
  refund: "M3 8h12a6 6 0 0 1 0 12H9M7 4 3 8l4 4",
  check: "m5 12 4 4L19 6",
  alert: "m12 3 10 18H2ZM12 9v5M12 17h.01",
  lock: "M5 10h14v11H5ZM8 10V6a4 4 0 0 1 8 0v4M12 14v3",
  logout: "M9 3H3v18h6M10 12h11m-5-5 5 5-5 5",
  tools: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z",
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20, ...props }: SVGProps<SVGSVGElement> & { name: IconName; size?: number }): React.JSX.Element {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}><path d={paths[name]} /></svg>;
}
