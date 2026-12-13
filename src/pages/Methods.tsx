// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Référentiel centralisé des méthodes d'essai (section QUALITÉ)
// Utilisé par Réception, Gestion des essais et Validation & Vérification
// ============================================================================

import React, { useState } from "react";
import { Plus, Search, FlaskConical, Archive } from "lucide-react";
import type { Language, LabMethod } from "../types/lab";

type Props = {
  language: Language;
  dark: boolean;
  methods: LabMethod[];
  onAddMethod: (method: Omit<LabMethod, "id" | "createdAt">) => Promise<void> | void;
  onToggleMethod: (id: string) => Promise<void> | void;
};

const CATEGORIES = [
  "Textile",
  "Article chaussant",
  "Article habillement",
  "Eau",
  "Céramique",
  "Cuir",
  "Autre",
];

export default function Methods({
  language,
  dark,
  methods,
  onAddMethod,
  onToggleMethod,
}: Props) {
  const fr = language === "fr";
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Champs essentiels demandés : abréviation fixe, nom, norme/référence, version, catégorie
  const [form, setForm] = useState({
    shortCode: "",
    name: "",
    standardReference: "",
    version: "",
    category: "Textile",
  });

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  const filtered = methods.filter((m) =>
    `${m.shortCode} ${m.name} ${m.standardReference} ${m.category} ${m.version || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.shortCode.trim() || !form.name.trim()) return;

    setSaving(true);
    try {
      await onAddMethod({
        shortCode: form.shortCode.trim(),
        name: form.name.trim(),
        standardReference: form.standardReference.trim(),
        version: form.version.trim() || null,
        category: form.category.trim() || "Textile",
        status: "active",
      });

      setForm({
        shortCode: "",
        name: "",
        standardReference: "",
        version: "",
        category: "Textile",
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Titre et bouton d'ajout */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {fr ? "Méthodes d'essai" : "Test methods"}
          </h1>
          <p className={`mt-1 text-sm ${muted}`}>
            {fr
              ? "Référentiel centralisé des essais du laboratoire (partagé avec Réception, Essais et Validation)"
              : "Centralized laboratory test register (shared with Reception, Tests and Validation)"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 rounded-lg bg-[#1F6E5D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#18584A]"
        >
          <Plus size={17} />
          {fr ? "Ajouter une méthode" : "Add method"}
        </button>
      </div>

      {/* Formulaire simplifié de création */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className={`grid gap-4 rounded-xl border p-5 md:grid-cols-2 ${card}`}
        >
          <h2 className="font-semibold md:col-span-2">
            {fr ? "Nouvelle méthode / essai" : "New method / test"}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Abréviation / Code court *" : "Short code *"}
            </label>
            <input
              required
              placeholder="Ex: pH, FM, CAZ, PHT, PCP..."
              value={form.shortCode}
              onChange={(e) => setForm({ ...form, shortCode: e.target.value })}
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Nom de l'essai *" : "Test name *"}
            </label>
            <input
              required
              placeholder={fr ? "Ex: pH extrait aqueux - Textile" : "Ex: Aqueous extract pH - Textile"}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Norme / Référence / Fiche" : "Standard / Reference / Sheet"}
            </label>
            <input
              placeholder="Ex: FP/03/DF — NM ISO 3071 / ISO 3071"
              value={form.standardReference}
              onChange={(e) => setForm({ ...form, standardReference: e.target.value })}
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Version (si présente)" : "Version (if applicable)"}
            </label>
            <input
              placeholder="Ex: v10, v08..."
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Catégorie / Matrice" : "Category / Matrix"}
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="text-black">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1F6E5D] px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving
                ? fr ? "Enregistrement..." : "Saving..."
                : fr ? "Enregistrer" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-gray-300/40 px-5 py-2 text-sm"
            >
              {fr ? "Annuler" : "Cancel"}
            </button>
          </div>
        </form>
      )}

      {/* Barre de recherche */}
      <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${card}`}>
        <Search size={18} className={muted} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            fr
              ? "Rechercher par abréviation, nom, norme ou catégorie..."
              : "Search by short code, name, standard or category..."
          }
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      {/* Tableau du référentiel */}
      <div className={`overflow-hidden rounded-xl border ${card}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={dark ? "bg-[#293632]" : "bg-gray-50"}>
              <tr>
                <th className="p-4">{fr ? "Abréviation" : "Code"}</th>
                <th className="p-4">{fr ? "Essai / Méthode" : "Method"}</th>
                <th className="p-4">{fr ? "Référence / Norme" : "Standard"}</th>
                <th className="p-4">{fr ? "Version" : "Version"}</th>
                <th className="p-4">{fr ? "Catégorie" : "Category"}</th>
                <th className="p-4">{fr ? "Statut" : "Status"}</th>
                <th className="p-4">{fr ? "Action" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((method) => (
                <tr key={method.id} className="border-t border-gray-200/20">
                  <td className="p-4 font-bold text-[#1F6E5D]">
                    {method.shortCode}
                  </td>
                  <td className="p-4 font-medium">{method.name}</td>
                  <td className="p-4">{method.standardReference || "—"}</td>
                  <td className="p-4">{method.version || "—"}</td>
                  <td className="p-4">{method.category}</td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        method.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {method.status === "active"
                        ? fr ? "Active" : "Active"
                        : fr ? "Inactive" : "Inactive"}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => onToggleMethod(method.id)}
                      title={fr ? "Activer / Désactiver" : "Activate / Deactivate"}
                      className="rounded-lg p-2 hover:bg-gray-100/10"
                    >
                      <Archive size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className={`p-10 text-center ${muted}`}>
                    <FlaskConical className="mx-auto mb-2" />
                    {fr ? "Aucune méthode enregistrée." : "No methods registered."}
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