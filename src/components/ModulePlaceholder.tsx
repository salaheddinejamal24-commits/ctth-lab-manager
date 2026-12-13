// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Composant d'attente simple pour les sections Métrologie et Stockage
// ============================================================================

import { Construction } from "lucide-react";
import type { Language } from "../types/lab";

type Props = {
  language: Language;
  dark: boolean;
  groupLabel: string;
  titleFr: string;
  titleEn: string;
};

export default function ModulePlaceholder({
  language,
  dark,
  groupLabel,
  titleFr,
  titleEn,
}: Props) {
  const fr = language === "fr";

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  return (
    <div className={`rounded-xl border p-8 ${card}`}>
      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#1F6E5D]">
        {groupLabel}
      </div>
      <h1 className="text-2xl font-bold">{fr ? titleFr : titleEn}</h1>
      <p className={`mt-2 max-w-2xl text-sm ${muted}`}>
        {fr
          ? "Section prévue dans l'organisation du laboratoire. Sa structuration détaillée sera intégrée après consolidation du périmètre opérationnel actuel."
          : "Section included in the laboratory structure. Detailed workflows will be integrated after consolidating the current operational scope."}
      </p>

      <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-600 dark:text-amber-300">
        <Construction size={15} />
        <span>
          {fr
            ? "Module préliminaire (à compléter ultérieurement)"
            : "Preliminary module (to be completed later)"}
        </span>
      </div>
    </div>
  );
}