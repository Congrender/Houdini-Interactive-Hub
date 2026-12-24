import { tr, getLang } from "../lib/i18n.js";
import {
  Search, X, Check, ChevronDown, ChevronUp, ChevronRight, ChevronLeft, ExternalLink, Clock, FileText, Workflow, BookOpen, BookMarked,
  Keyboard, LifeBuoy, Sparkles, Lightbulb, Terminal, FlaskConical, Download, Copy, Library, MousePointerClick, BookOpenText, Hexagon,
  Menu, Settings, LayoutDashboard, Route, Sprout, Repeat, CodeXml, LayoutGrid, Box, Flame, Aperture, PersonStanding, Languages,
  ArrowRight, ArrowLeft, Plus, Minus, Zap, Ear, RotateCcw, CornerDownLeft, Wind, Target, Trophy, CircleCheck, Circle, ListChecks,
  GraduationCap, Network, Compass, History, Star, Info, CircleHelp, Play, FileCheck, PartyPopper, Eye, EyeOff, Layers, TriangleAlert,
  Sun, Moon, Monitor, PanelLeftClose, PanelLeftOpen, ChartNoAxesColumn, MessageSquareText,
} from "lucide-react";

const ICONS = {
  Search, X, Check, ChevronDown, ChevronUp, ChevronRight, ChevronLeft, ExternalLink, Clock, FileText, Workflow, BookOpen, BookMarked,
  Keyboard, LifeBuoy, Sparkles, Lightbulb, Terminal, FlaskConical, Download, Copy, Library, MousePointerClick, BookOpenText, Hexagon,
  Menu, Settings, LayoutDashboard, Route, Sprout, Repeat, Code2: CodeXml, CodeXml, LayoutGrid, Box, Flame, Aperture, PersonStanding, Languages,
  ArrowRight, ArrowLeft, Plus, Minus, Zap, Ear, RotateCcw, CornerDownLeft, Wind, Target, Trophy, CircleCheck, Circle, ListChecks,
  GraduationCap, Network, Compass, History, Star, Info, CircleHelp, Play, FileCheck, PartyPopper, Eye, EyeOff, Layers, TriangleAlert,
  Sun, Moon, Monitor, PanelLeftClose, PanelLeftOpen, ChartNoAxesColumn, MessageSquareText,
};
export function Icon({ n, className = "w-4 h-4", ...p }) {
  const C = ICONS[n];
  return C ? <C className={className} aria-hidden="true" {...p} /> : <span className={"inline-block rounded-sm bg-current opacity-30 " + className} />;
}

export const Card = ({ children, className = "", ...p }) => <div className={"bg-card border border-line rounded-2xl " + className} {...p}>{children}</div>;
export const Chip = ({ active, onClick, children, small, className = "" }) => (
  <button onClick={onClick} className={(small ? "min-h-[36px] px-3 text-xs" : "min-h-[44px] px-4 text-sm") + " rounded-xl font-medium border transition shrink-0 " + (active ? "bg-hou border-hou text-white" : "bg-card border-line text-mute hover:text-fg hover:border-line2 ") + className}>{children}</button>
);
export const NewBadge = () => <span className="inline-flex items-center text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-hou/15 text-hou align-middle whitespace-nowrap">{tr("Mới 22", "New in 22")}</span>;
export const Tag = ({ children, color }) => <span className="inline-flex items-center text-[11px] px-2 py-0.5 rounded-md bg-ink border border-line text-mute whitespace-nowrap" style={color ? { color, borderColor: color + "55" } : null}>{children}</span>;
export const Ext = ({ href, children, className = "" }) => <a href={href} target="_blank" rel="noopener" className={"inline-flex items-center gap-1 text-hou hover:underline " + className}>{children}<Icon n="ExternalLink" className="w-3.5 h-3.5 shrink-0" /></a>;
// Báo nội dung chưa có bản tiếng Anh (chỉ hiện khi đang ở tiếng Anh).
export const NotTranslated = ({ what = "page" }) => getLang() === "en" ? <div lang="en" className="flex gap-2 items-start text-sm rounded-xl border border-line bg-card px-4 py-3 text-fg2"><Icon n="Languages" className="w-4 h-4 text-hou shrink-0 mt-0.5" /><span>The English version of this {what} is not ready yet, so the text below is in Vietnamese. Node, parameter, menu and key names are the same as in Houdini.</span></div> : null;
export const PageHead = ({ eyebrow, title, desc, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="max-w-3xl">
      {eyebrow && <div className="text-hou text-sm font-semibold mb-2">{eyebrow}</div>}
      <h1 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.08] tracking-tight" style={{ textWrap: "balance" }}>{title}</h1>
      {desc && <p className="text-mute mt-3 text-[16px] leading-relaxed">{desc}</p>}
    </div>
    {children}
  </div>
);
export const SectionTitle = ({ icon, children, right }) => (
  <div className="flex items-center justify-between gap-3 mb-3"><h2 className="font-bold text-lg flex items-center gap-2">{icon && <Icon n={icon} className="w-5 h-5 text-hou" />}{children}</h2>{right}</div>
);
export function Ring({ pct, size = 72, stroke = 3.5, label }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" style={{ stroke: "var(--color-line)" }} strokeWidth={stroke} /><circle cx="18" cy="18" r="15.5" fill="none" stroke="#FF4E1B" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} style={{ transition: "stroke-dasharray .5s" }} /></svg>
      <span className="absolute inset-0 grid place-items-center font-mono font-bold text-sm">{label ?? pct + "%"}</span>
    </div>
  );
}
export const Bar = ({ pct }) => <div className="h-2 rounded-full bg-ink overflow-hidden"><div className="h-full bg-hou transition-all duration-500" style={{ width: pct + "%" }} /></div>;
export const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.round(n / 1024) + " KB";
