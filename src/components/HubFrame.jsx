// Nối bộ dùng chung (hub/) với Buddini: ngôn ngữ, đường dẫn, nơi nhận góp ý.
import { useMemo } from "react";
import { HubProvider } from "../../hub/context.tsx";
import { href } from "../lib/router.js";

const APP = { id: "buddini", name: "Buddini", repo: "Congrender/houdini-interactive-hub", build: __BUILD__, software: "Houdini 22.0.459" };
// "/" là "toàn bộ app"; liên kết ra ngoài (trang SideFX) mở ở tab mới.
const Link = ({ href: to, ...p }) => /^https?:/.test(to) ? <a href={to} target="_blank" rel="noopener" {...p} /> : <a href={to === "/" ? href.overview : to} {...p} />;

export default function HubFrame({ lang, path, children }) {
  const value = useMemo(() => ({ lang, app: APP, path, Link }), [lang, path]);
  return <HubProvider value={value}>{children}</HubProvider>;
}
