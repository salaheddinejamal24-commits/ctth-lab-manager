import React, { useMemo, useState } from "react";
import { Plus, CheckCircle2, BellRing, Search, Trash2 } from "lucide-react";
import {
  CATEGORY_ESSAYS,
  SAMPLE_CATEGORIES,
  type DemandType,
  type Language,
  type LabMethod,
  type LabSample,
  type SampleCategory,
  type SampleStatus,
  type SampleType,
} from "../types/lab";

export type NewSamplePayload = {
  referenceCode: string;
  clientName: string;
  designation: string;
  sampleType: SampleType;
  category: SampleCategory;
  matrix: string;
  requestCategory: DemandType;
  turnaround: "2 jours ouvrés";
  dueAt: string | null;
  observations: string | null;
  selectedMethodIds: string[];
  selectedEssays: string[];
  customGeneralEssays: string[];
};

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  methods: LabMethod[];
  onCreateSample: (payload: NewSamplePayload) => Promise<void> | void;
  onChangeSampleStatus: (sampleId: string, nextStatus: SampleStatus) => Promise<void> | void;
  onSelectSample?: (sampleId: string) => void;
};

const DEMAND_TYPES: DemandType[] = ["Obligatoire", "Volontaire", "Interne"];

function mapCategoryToSampleType(category: SampleCategory): SampleType {
  if (category === "Article chaussant") return "Article chaussant";
  if (category === "Tissu - Tapis") return "Tissu";
  return "Article habillement";
}

export default function Reception({
  language,
  dark,
  samples,
  methods,
  onCreateSample,
  onChangeSampleStatus,
  onSelectSample,
}: Props) {
  const fr = language === "fr";
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customEssayText, setCustomEssayText] = useState("");
  const [customGeneralEssays, setCustomGeneralEssays] = useState<string[]>([]);

  const [form, setForm] = useState({
    referenceCode: "",
    clientName: "",
    designation: "",
    category: "Article habillement" as SampleCategory,
    requestCategory: "Obligatoire" as DemandType,
    observations: "",
    selectedMethodIds: [] as string[],
    selectedEssays: [] as string[],
  });

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  const activeMethods = useMemo(
    () => methods.filter((m) => m.status === "active"),
    [methods]
  );

  // مطابقة اختبارات الفئة المختارة مع المرجع المركزي (methods) إن وجدت، أو عرض أسماء الفئة مباشرة
  const categoryEssayOptions = useMemo(() => {
    if (form.category === "Général") return [];
    const baseNames = CATEGORY_ESSAYS[form.category] || [];
    return baseNames.map((label) => {
      const matched = activeMethods.find(
        (m) =>
          m.name.toLowerCase().includes(label.toLowerCase()) ||
          m.shortCode.toLowerCase() === label.toLowerCase()
      );
      return {
        label,
        method: matched ?? null,
      };
    });
  }, [form.category, activeMethods]);

  function handleCategoryChange(nextCategory: SampleCategory) {
    setForm((prev) => ({
      ...prev,
      category: nextCategory,
      selectedMethodIds: [],
      selectedEssays: [],
    }));
    setCustomGeneralEssays([]);
    setCustomEssayText("");
  }

  function toggleCategoryEssay(label: string, methodId?: string) {
    setForm((prev) => {
      const exists = prev.selectedEssays.includes(label);
      const nextEssays = exists
        ? prev.selectedEssays.filter((item) => item !== label)
        : [...prev.selectedEssays, label];

      let nextMethodIds = prev.selectedMethodIds;
      if (methodId) {
        nextMethodIds = exists
          ? prev.selectedMethodIds.filter((id) => id !== methodId)
          : Array.from(new Set([...prev.selectedMethodIds, methodId]));
      }

      return {
        ...prev,
        selectedEssays: nextEssays,
        selectedMethodIds: nextMethodIds,
      };
    });
  }

  function handleAddCustomEssay() {
    const clean = customEssayText.trim();
    if (!clean) return;
    if (!customGeneralEssays.includes(clean)) {
      setCustomGeneralEssays((prev) => [...prev, clean]);
    }
    setForm((prev) => ({
      ...prev,
      selectedEssays: prev.selectedEssays.includes(clean)
        ? prev.selectedEssays
        : [...prev.selectedEssays, clean],
    }));
    setCustomEssayText("");
  }

  function handleRemoveCustomEssay(essay: string) {
    setCustomGeneralEssays((prev) => prev.filter((item) => item !== essay));
    setForm((prev) => ({
      ...prev,
      selectedEssays: prev.selectedEssays.filter((item) => item !== essay),
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    // صيغة مرنة: بدون تيري إجباري وبدون حد 4 أرقام (مثال: RA7507/26 أو RA9500/26 أو RA-0001/26)
    const cleanRef = form.referenceCode.trim().toUpperCase();
    if (!cleanRef || cleanRef.length < 3) {
      setErrorMsg(
        fr
          ? "Veuillez saisir une référence d'échantillon valide."
          : "Please enter a valid sample reference."
      );
      return;
    }

    const duplicate = samples.some(
      (s) => s.referenceCode.trim().toUpperCase() === cleanRef
    );
    if (duplicate) {
      setErrorMsg(
        fr
          ? `La référence ${cleanRef} existe déjà.`
          : `Reference ${cleanRef} already exists.`
      );
      return;
    }

    if (!form.clientName.trim() || !form.designation.trim()) {
      setErrorMsg(
        fr
          ? "Veuillez renseigner le client et la désignation."
          : "Please enter client and sample designation."
      );
      return;
    }

    const allSelectedEssays = Array.from(
      new Set([...form.selectedEssays, ...customGeneralEssays])
    );

    const twoBusinessDaysIso = new Date(
      Date.now() + 2 * 24 * 60 * 60 * 1000
    ).toISOString();

    setSubmitting(true);
    try {
      await onCreateSample({
        referenceCode: cleanRef,
        clientName: form.clientName.trim(),
        designation: form.designation.trim(),
        sampleType: mapCategoryToSampleType(form.category),
        category: form.category,
        matrix: form.category === "Eaux" ? "Eau" : "Textile",
        requestCategory: form.requestCategory,
        turnaround: "2 jours ouvrés",
        dueAt: twoBusinessDaysIso,
        observations: form.observations.trim() || null,
        selectedMethodIds: form.selectedMethodIds,
        selectedEssays: allSelectedEssays,
        customGeneralEssays,
      });

      setForm({
        referenceCode: "",
        clientName: "",
        designation: "",
        category: "Article habillement",
        requestCategory: "Obligatoire",
        observations: "",
        selectedMethodIds: [],
        selectedEssays: [],
      });
      setCustomGeneralEssays([]);
      setCustomEssayText("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : fr
          ? "Erreur lors de l'enregistrement."
          : "Error saving sample."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const filteredSamples = samples.filter((s) =>
    `${s.referenceCode} ${s.limsCode} ${s.clientName} ${s.designation} ${
      s.category ?? s.sampleType
    }`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {fr ? "Réception des échantillons" : "Sample reception"}
        </h1>
        <p className={`mt-1 text-sm ${muted}`}>
          {fr
            ? "Enregistrement de la référence, identifiant LIMS généré côté base et suivi vers le laboratoire"
            : "Sample reference entry, database-generated LIMS ID and lab follow-up"}
        </p>
      </div>

      {/* Formulaire d'enregistrement d'un échantillon */}
      <form
        onSubmit={handleSubmit}
        className={`grid gap-4 rounded-xl border p-5 md:grid-cols-3 ${card}`}
      >
        <div className="flex items-center justify-between md:col-span-3">
          <h2 className="font-semibold">
            {fr ? "Nouvel échantillon" : "New sample"}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#1F6E5D]">
            <BellRing size={14} />
            {fr
              ? "Notifie automatiquement le laboratoire"
              : "Automatically notifies the lab"}
          </span>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300 md:col-span-3">
            {errorMsg}
          </div>
        )}

        {/* Référence échantillon بدون (manuel) وبدون قيود التيري أو حد 4 أرقام */}
        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Référence échantillon *" : "Sample reference *"}
          </label>
          <input
            required
            placeholder="Ex: RA7507/26 ou RA9500/26"
            value={form.referenceCode}
            onChange={(e) => setForm({ ...form, referenceCode: e.target.value })}
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm uppercase"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Client *" : "Client *"}
          </label>
          <input
            required
            placeholder={fr ? "Nom du client" : "Client name"}
            value={form.clientName}
            onChange={(e) => setForm({ ...form, clientName: e.target.value })}
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Désignation / Description *" : "Designation *"}
          </label>
          <input
            required
            placeholder={fr ? "Ex: Chemise coton bleue" : "Ex: Blue cotton shirt"}
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        {/* Catégorie عوض Type d'échantillon */}
        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Catégorie" : "Category"}
          </label>
          <select
            value={form.category}
            onChange={(e) =>
              handleCategoryChange(e.target.value as SampleCategory)
            }
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          >
            {SAMPLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="text-black">
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Type de demande: Obligatoire, Volontaire, Interne */}
        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Type de demande" : "Request type"}
          </label>
          <select
            value={form.requestCategory}
            onChange={(e) =>
              setForm({ ...form, requestCategory: e.target.value as DemandType })
            }
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          >
            {DEMAND_TYPES.map((type) => (
              <option key={type} value={type} className="text-black">
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Délai: 2 jours ouvrés حالياً */}
        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Délai de réalisation" : "Turnaround"}
          </label>
          <div className="rounded-lg border border-gray-300/60 bg-gray-500/5 px-3 py-2 text-sm font-medium">
            2 jours ouvrés
          </div>
        </div>

        {/* Essais demandés: تتغير حسب Catégorie، اختيارية في الاستقبال، وتدعم الكتابة الحرة في Général */}
        <div className="md:col-span-3">
          <label className="mb-2 block text-xs font-medium">
            {fr
              ? `Essais demandés (${form.category}) — optionnel à la réception`
              : `Requested tests (${form.category}) — optional at reception`}
          </label>

          {form.category === "Général" ? (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customEssayText}
                  onChange={(e) => setCustomEssayText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomEssay();
                    }
                  }}
                  placeholder={
                    fr
                      ? "Saisir un essai manuellement et cliquer sur Ajouter..."
                      : "Type a custom test and click Add..."
                  }
                  className="flex-1 rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddCustomEssay}
                  className="rounded-lg bg-[#1F6E5D] px-4 py-2 text-xs font-medium text-white hover:bg-[#18584A]"
                >
                  + {fr ? "Ajouter essai" : "Add test"}
                </button>
              </div>

              {customGeneralEssays.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customGeneralEssays.map((essay) => (
                    <span
                      key={essay}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#1F6E5D] bg-[#1F6E5D] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {essay}
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomEssay(essay)}
                        className="hover:text-rose-200"
                        aria-label={`Remove ${essay}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {categoryEssayOptions.map(({ label, method }) => {
                const selected = form.selectedEssays.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleCategoryEssay(label, method?.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-[#1F6E5D] bg-[#1F6E5D] text-white"
                        : "border-gray-300/50 hover:bg-emerald-500/10"
                    }`}
                  >
                    {method ? (
                      <>
                        <strong>{method.shortCode}</strong> — {label}
                      </>
                    ) : (
                      label
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Observations" : "Observations"}
          </label>
          <input
            placeholder={fr ? "Remarques à la réception..." : "Reception notes..."}
            value={form.observations}
            onChange={(e) => setForm({ ...form, observations: e.target.value })}
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1F6E5D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#18584A] disabled:opacity-50"
          >
            <Plus size={17} />
            {submitting
              ? fr
                ? "Enregistrement..."
                : "Saving..."
              : fr
              ? "Enregistrer l'échantillon"
              : "Save sample"}
          </button>
        </div>
      </form>

      {/* Recherche */}
      <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${card}`}>
        <Search size={18} className={muted} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            fr
              ? "Rechercher par référence, ID LIMS, client, catégorie ou désignation..."
              : "Search by ref, LIMS ID, client, category or designation..."
          }
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      {/* Tableau des échantillons */}
      <div className={`overflow-hidden rounded-xl border ${card}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={dark ? "bg-[#293632]" : "bg-gray-50"}>
              <tr>
                <th className="p-4">{fr ? "Réf. Échantillon" : "Sample Ref"}</th>
                <th className="p-4">{fr ? "ID LIMS" : "LIMS ID"}</th>
                <th className="p-4">{fr ? "Client" : "Client"}</th>
                <th className="p-4">{fr ? "Désignation" : "Designation"}</th>
                <th className="p-4">{fr ? "Catégorie" : "Category"}</th>
                <th className="p-4">{fr ? "Délai" : "Turnaround"}</th>
                <th className="p-4">{fr ? "Statut" : "Status"}</th>
                <th className="p-4">{fr ? "Autorisation client" : "Client approval"}</th>
              </tr>
            </thead>
            <tbody>
              {filteredSamples.map((sample) => (
                <tr
                  key={sample.id}
                  onClick={() => onSelectSample?.(sample.id)}
                  className={`border-t border-gray-200/20 ${
                    onSelectSample ? "cursor-pointer hover:bg-emerald-500/5" : ""
                  }`}
                >
                  <td className="p-4 font-bold">{sample.referenceCode}</td>
                  <td className="p-4 font-mono text-xs text-[#1F6E5D]">
                    {sample.limsCode}
                  </td>
                  <td className="p-4">{sample.clientName}</td>
                  <td className="p-4">{sample.designation}</td>
                  <td className="p-4">{sample.category ?? sample.sampleType}</td>
                  <td className="p-4 text-xs">{sample.turnaround ?? "2 jours ouvrés"}</td>
                  <td className="p-4">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      {sample.status}
                    </span>
                  </td>
                  <td
                    className="p-4"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    {sample.status !== "authorized" && sample.status !== "cancelled" ? (
                      <button
                        type="button"
                        onClick={() => onChangeSampleStatus(sample.id, "authorized")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F6E5D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#18584A]"
                      >
                        <CheckCircle2 size={14} />
                        {fr ? "Marquer Autorisé" : "Mark Authorized"}
                      </button>
                    ) : (
                      <span className={`text-xs ${muted}`}>—</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredSamples.length === 0 && (
                <tr>
                  <td colSpan={8} className={`p-10 text-center ${muted}`}>
                    {fr ? "Aucun échantillon enregistré." : "No samples registered."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}