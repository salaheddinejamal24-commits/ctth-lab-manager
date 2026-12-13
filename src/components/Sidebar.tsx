// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Barre latérale organisée en 6 groupes : GÉNÉRAL, OPÉRATIONS, QUALITÉ,
// MÉTROLOGIE, STOCKAGE, SUIVI & PILOTAGE (FR / EN + Light / Dark)
// ============================================================================

import React from "react";
import {
  LayoutDashboard,
  PackagePlus,
  FlaskConical,
  CalendarRange,
  FileSpreadsheet,
  BookOpenCheck,
  ShieldCheck,
  Scale,
  Wrench,
  Gauge,
  Boxes,
  Beaker,
  Archive,
  BarChart3,
  History,
  Users,
  Bell,
} from "lucide-react";
import type { Language, NavGroupKey, NavPageKey } from "../types/lab";

type SidebarItemConfig = {
  key: NavPageKey;
  labelFr: string;
  labelEn: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  placeholder?: boolean;
};

type SidebarGroupConfig = {
  key: NavGroupKey;
  titleFr: string;
  titleEn: string;
  items: SidebarItemConfig[];
};

const SIDEBAR_GROUPS: SidebarGroupConfig[] = [
  {
    key: "GENERAL",
    titleFr: "GÉNÉRAL",
    titleEn: "GENERAL",
    items: [
      {
        key: "dashboard",
        labelFr: "Tableau de bord",
        labelEn: "Dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    key: "OPERATIONS",
    titleFr: "OPÉRATIONS",
    titleEn: "OPERATIONS",
    items: [
      {
        key: "reception",
        labelFr: "Réception",
        labelEn: "Reception",
        icon: PackagePlus,
      },
      {
        key: "tests",
        labelFr: "Gestion des essais",
        labelEn: "Test management",
        icon: FlaskConical,
      },
      {
        key: "planning",
        labelFr: "Planification",
        labelEn: "Planning",
        icon: CalendarRange,
      },
      {
        key: "reports",
        labelFr: "Génération de rapports",
        labelEn: "Report generation",
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    key: "QUALITE",
    titleFr: "QUALITÉ",
    titleEn: "QUALITY",
    items: [
      {
        key: "methods",
        labelFr: "Méthodes d'essai",
        labelEn: "Test methods",
        icon: BookOpenCheck,
      },
      {
        key: "validation",
        labelFr: "Validation & Vérification",
        labelEn: "Validation & Verification",
        icon: ShieldCheck,
      },
    ],
  },
  {
    key: "METROLOGIE",
    titleFr: "MÉTROLOGIE",
    titleEn: "METROLOGY",
    items: [
      {
        key: "metrology_overview",
        labelFr: "Aperçu métrologie",
        labelEn: "Metrology overview",
        icon: Scale,
        placeholder: true,
      },
      {
        key: "metrology_equipment",
        labelFr: "Équipements & Balances",
        labelEn: "Equipment & Balances",
        icon: Wrench,
        placeholder: true,
      },
      {
        key: "metrology_calibration",
        labelFr: "Étalonnages & Vérifications",
        labelEn: "Calibrations & Checks",
        icon: Gauge,
        placeholder: true,
      },
    ],
  },
  {
    key: "STOCKAGE",
    titleFr: "STOCKAGE",
    titleEn: "STORAGE",
    items: [
      {
        key: "storage_overview",
        labelFr: "Aperçu stockage",
        labelEn: "Storage overview",
        icon: Boxes,
        placeholder: true,
      },
      {
        key: "storage_reagents",
        labelFr: "Réactifs & Consommables",
        labelEn: "Reagents & Consumables",
        icon: Beaker,
        placeholder: true,
      },
      {
        key: "storage_archives",
        labelFr: "Échantillons & Archives",
        labelEn: "Samples & Archives",
        icon: Archive,
        placeholder: true,
      },
    ],
  },
  {
    key: "SUIVI_PILOTAGE",
    titleFr: "SUIVI & PILOTAGE",
    titleEn: "MONITORING & GOVERNANCE",
    items: [
      {
        key: "analytics",
        labelFr: "Analyse & Statistiques",
        labelEn: "Analytics & Statistics",
        icon: BarChart3,
      },
      {
        key: "audit",
        labelFr: "Audit & Traçabilité",
        labelEn: "Audit & Traceability",
        icon: History,
      },
      {
        key: "users",
        labelFr: "Utilisateurs",
        labelEn: "Users",
        icon: Users,
      },
    ],
  },
];

type SidebarProps = {
  language: Language;
  dark: boolean;
  activePage: NavPageKey;
  onSelectPage: (page: NavPageKey) => void;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
};

export default function Sidebar({
  language,
  dark,
  activePage,
  onSelectPage,
  unreadNotificationsCount = 0,
  onOpenNotifications,
}: SidebarProps) {
  const fr = language === "fr";

  const shellClass = dark
    ? "bg-[#1B2421] border-[#31413C] text-gray-100"
    : "bg-white border-gray-200 text-[#263230]";

  return (
    <aside className={`flex w-72 shrink-0 flex-col border-r ${shellClass}`}>
      {/* En-tête du laboratoire */}
      <div className="flex items-center justify-between border-b border-gray-200/15 px-4 py-4">
        <div>
          <div className="text-xs font-bold tracking-wider text-[#1F6E5D]">
            CTTH • LABOCHIMIE
          </div>
          <div className="text-sm font-semibold">LAB MANAGER</div>
        </div>

        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            title={fr ? "Notifications" : "Notifications"}
            className="relative rounded-lg border border-gray-300/30 p-2 hover:bg-emerald-500/10"
          >
            <Bell size={17} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Liste des 6 groupes */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.key}>
            <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-gray-400">
              {fr ? group.titleFr : group.titleEn}
            </div>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.key;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelectPage(item.key)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
                      isActive
                        ? "bg-[#1F6E5D] font-medium text-white"
                        : dark
                          ? "text-gray-300 hover:bg-white/5"
                          : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon size={16} className="shrink-0" />
                      <span className="truncate">
                        {fr ? item.labelFr : item.labelEn}
                      </span>
                    </span>

                    {item.placeholder && (
                      <span
                        className={`ml-2 rounded px-1.5 py-0.5 text-[10px] ${
                          isActive
                            ? "bg-white/20 text-white"
                            : dark
                              ? "bg-white/10 text-gray-400"
                              : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {fr ? "À venir" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
