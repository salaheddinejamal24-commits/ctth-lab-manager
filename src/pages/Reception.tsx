// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Réception des échantillons : référence manuelle (RA-XXXX/26), identifiant LIMS
// généré côté base, sélection des essais depuis le référentiel centralisé,
// et notification au laboratoire à l'arrivée d'un nouvel échantillon.
// ============================================================================

import React, { useState } from "react";
import { Plus, CheckCircle2, BellRing, Search } from "lucide-react";
import type {
  Language,
  LabMethod,
  LabSample,
  SampleStatus,
  SampleType,
} from "../types/lab";

type NewSamplePayload = {
  referenceCode: string;
  clientName: string;
  designation: string;
  sampleType: SampleType;
  matrix: string;
  requestCategory: string;
  dueAt: string | null;
  observations: string | null;
  selectedMethodIds: string[];
};

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  methods: LabMethod[];
  onCreateSample: (payload: NewSamplePayload) => Promise<void> | void;
  onChangeSampleStatus: (sampleId: string, nextStatus: SampleStatus) => Promise<void> | void;
};

const SAMPLE_TYPES: SampleType[] = [
  "Tissu",
  "Article habillement",
  "Article chaussant",
];

const REQUEST_CATEGORIES = [
  "Obligatoire",
  "Volontaire",
  "Client",
  "Contrôle interne",
];

export default function Reception({
  language,
  dark,
  samples,
  methods,
  onCreateSample,
  onChangeSampleStatus,
}: Props) {
  const fr = language === "fr";
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    referenceCode: "",
    clientName: "",
    designation: "",
    sampleType: "Tissu" as SampleType,
    requestCategory: "Obligatoire",
    dueAt: "",
    observations: "",
    selectedMethodIds: [] as string[],
  });

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  const activeMethods = methods.filter((m) => m.status === "active");

  function toggleMethodSelection(methodId: string) {
    setForm((prev) => ({
      ...prev,
      selectedMethodIds: prev.selectedMethodIds.includes(methodId)
        ? prev.selectedMethodIds.filter((id) => id !== methodId)
        : [...prev.selectedMethodIds, methodId],
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanRef = form.referenceCode.trim().toUpperCase();
    // Vérification simple du format RA-XXXX/26 (ou RA-XXXXX/26)
    const refPattern = /^RA-\d{4,6}\/\d{2}$/;
    if (!refPattern.test(cleanRef)) {
      setErrorMsg(
        fr
          ? "Format invalide : utilisez RA-XXXX/26 (ex: RA-0001/26)."
          : "Invalid format: use RA-XXXX/26 (e.g. RA-0001/26)."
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

    setSubmitting(true);
    try {
      await onCreateSample({
        referenceCode: cleanRef,
        clientName: form.clientName.trim(),
        designation: form.designation.trim(),
        sampleType: form.sampleType,
        matrix: "Textile",
        requestCategory: form.requestCategory,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
        observations: form.observations.trim() || null,
        selectedMethodIds: form.selectedMethodIds,
      });

      setForm({
        referenceCode: "",
        clientName: "",
        designation: "",
        sampleType: "Tissu",
        requestCategory: "Obligatoire",
        dueAt: "",
        observations: "",
        selectedMethodIds: [],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : fr ? "Erreur lors de l'enregistrement." : "Error saving sample."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const filteredSamples = samples.filter((s) =>
    `${s.referenceCode} ${s.limsCode} ${s.clientName} ${s.designation} ${s.sampleType}`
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
            ? "Référence saisie manuellement (RA-XXXX/26), identifiant LIMS généré automatiquement (XXXXX/26) et notification au laboratoire"
            : "Manual reference (RA-XXXX/26), automatic sequential LIMS ID (XXXXX/26) and lab notification"}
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

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Référence échantillon (manuel) *" : "Sample reference (manual) *"}
          </label>
          <input
            required
            placeholder="RA-0001/26"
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

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Type d'échantillon" : "Sample type"}
          </label>
          <select
            value={form.sampleType}
            onChange={(e) =>
              setForm({ ...form, sampleType: e.target.value as SampleType })
            }
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          >
            {SAMPLE_TYPES.map((t) => (
              <option key={t} value={t} className="text-black">
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Type de demande" : "Request type"}
          </label>
          <select
            value={form.requestCategory}
            onChange={(e) =>
              setForm({ ...form, requestCategory: e.target.value })
            }
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          >
            {REQUEST_CATEGORIES.map((c) => (
              <option key={c} value={c} className="text-black">
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Date limite / Échéance" : "Due date"}
          </label>
          <input
            type="date"
            value={form.dueAt}
            onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        {/* Sélection des essais depuis le référentiel centralisé */}
        <div className="md:col-span-3">
          <label className="mb-2 block text-xs font-medium">
            {fr
              ? "Essais demandés (depuis le référentiel centralisé)"
              : "Requested tests (from centralized register)"}
          </label>
          <div className="flex flex-wrap gap-2">
            {activeMethods.map((m) => {
              const selected = form.selectedMethodIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMethodSelection(m.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-[#1F6E5D] bg-[#1F6E5D] text-white"
                      : "border-gray-300/50 hover:bg-emerald-500/10"
                  }`}
                >
                  <strong>{m.shortCode}</strong> — {m.name}
                </button>
              );
            })}
          </div>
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
              ? fr ? "Enregistrement..." : "Saving..."
              : fr ? "Enregistrer l'échantillon" : "Save sample"}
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
              ? "Rechercher par référence RA, ID LIMS, client ou désignation..."
              : "Search by RA ref, LIMS ID, client or designation..."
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
                <th className="p-4">{fr ? "Type" : "Type"}</th>
                <th className="p-4">{fr ? "Statut" : "Status"}</th>
                <th className="p-4">{fr ? "Autorisation client" : "Client approval"}</th>
              </tr>
            </thead>
            <tbody>
              {filteredSamples.map((sample) => (
                <tr key={sample.id} className="border-t border-gray-200/20">
                  <td className="p-4 font-bold">{sample.referenceCode}</td>
                  <td className="p-4 font-mono text-xs text-[#1F6E5D]">
                    {sample.limsCode}
                  </td>
                  <td className="p-4">{sample.clientName}</td>
                  <td className="p-4">{sample.designation}</td>
                  <td className="p-4">{sample.sampleType}</td>
                  <td className="p-4">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      {sample.status}
                    </span>
                  </td>
                  <td className="p-4">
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
                  <td colSpan={7} className={`p-10 text-center ${muted}`}>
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