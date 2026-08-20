import type { ThemePalette } from "../types";

export interface PaletteDefinition {
  id: ThemePalette;
  label: string;
  colors: string[];
  previewGradient: string;
}

export const PALETTES: Record<ThemePalette, PaletteDefinition> = {
  indigo: {
    id: "indigo",
    label: "Classic Indigo",
    colors: ["#6366f1", "#818cf8", "#a5b4fc", "#4f46e5", "#4338ca", "#3730a3"],
    previewGradient: "from-indigo-500 to-blue-600",
  },
  emerald: {
    id: "emerald",
    label: "Emerald Mint",
    colors: ["#10b981", "#34d399", "#6ee7b7", "#059669", "#047857", "#065f46"],
    previewGradient: "from-emerald-400 to-teal-600",
  },
  cyberpunk: {
    id: "cyberpunk",
    label: "Cyberpunk Neon",
    colors: ["#f43f5e", "#ec4899", "#8b5cf6", "#06b6d4", "#eab308", "#10b981"],
    previewGradient: "from-pink-500 via-purple-500 to-cyan-400",
  },
  sunset: {
    id: "sunset",
    label: "Sunset Glow",
    colors: ["#f97316", "#fb923c", "#f43f5e", "#fb7185", "#e11d48", "#be123c"],
    previewGradient: "from-orange-500 to-rose-600",
  },
  ocean: {
    id: "ocean",
    label: "Deep Ocean",
    colors: ["#0284c7", "#38bdf8", "#0ea5e9", "#0369a1", "#075985", "#0c4a6e"],
    previewGradient: "from-sky-400 to-blue-800",
  },
  nordic: {
    id: "nordic",
    label: "Nordic Frost",
    colors: ["#64748b", "#94a3b8", "#38bdf8", "#818cf8", "#a855f7", "#475569"],
    previewGradient: "from-slate-400 via-sky-400 to-indigo-500",
  },
  crimson: {
    id: "crimson",
    label: "Crimson Flame",
    colors: ["#dc2626", "#ef4444", "#f87171", "#b91c1c", "#991b1b", "#7f1d1d"],
    previewGradient: "from-red-500 to-rose-700",
  },
  aurora: {
    id: "aurora",
    label: "Aurora Borealis",
    colors: ["#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#10b981"],
    previewGradient: "from-teal-400 via-cyan-500 to-purple-600",
  },
  amber: {
    id: "amber",
    label: "Warm Amber",
    colors: ["#f59e0b", "#fbbf24", "#d97706", "#b45309", "#92400e", "#78350f"],
    previewGradient: "from-amber-400 to-yellow-600",
  },
  tokyoNight: {
    id: "tokyoNight",
    label: "Tokyo Night",
    colors: ["#7aa2f7", "#bb9af7", "#7dcfff", "#ff007c", "#9ece6a", "#e0af68"],
    previewGradient: "from-blue-400 via-fuchsia-500 to-emerald-400",
  },
  monochrome: {
    id: "monochrome",
    label: "Slate Monochrome",
    colors: ["#64748b", "#94a3b8", "#cbd5e1", "#475569", "#334155", "#1e293b"],
    previewGradient: "from-slate-300 to-slate-700",
  },
  highContrast: {
    id: "highContrast",
    label: "High Contrast (A11y)",
    colors: ["#2563eb", "#dc2626", "#16a34a", "#ca8a04", "#9333ea", "#0891b2"],
    previewGradient: "from-blue-600 via-red-600 to-green-600",
  },
};

export const PALETTE_LIST = Object.values(PALETTES);