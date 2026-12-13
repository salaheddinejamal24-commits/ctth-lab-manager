// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Page Validation & vérification : registre des études de validation et de
// vérification des méthodes rattachées aux essais.
// ============================================================================

import { useMemo, useState } from "react";
import { ShieldCheck, Plus, Search, FileCheck, Clock, CheckCircle2 } from "lucide-react";
import type { Language, LabSample, LabTest } from "../types/lab";

type StudyStatus = "draft" | "in_review" | "approved" | "rejected";
type StudyType = "validation" | "verification";

type Study = {
  id: string;
  testId: string;
  type: StudyType;
  title: string;
  responsible: string;
  status: StudyStatus;
  createdAt: string;
  conclusion: string;
};

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  tests: LabTest[];
};

const STORAGE_KEY = "lab-manager-validation-studies";

function readStudies(): Study[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as Study[];
  } catch {
    return [];
  }
}

const labels: Record<StudyStatus, { fr: string; en: string }> = {
  draft: { fr: "Brouillon", en: "Draft" },
  in_review: { fr: "En vérification", en: "Under review" },
  approved: { fr: "Approuvée", en: "Approved" },
  rejected: { fr: "Rejetée", en: "Rejected" },
};

export default function Validation({ language, dark, samples, tests }: Props) {
  const en = language === "en";
  const [studies, setStudies] = useState<Study[]>(readStudies);
  const [search, setSearch] = useState("");
  const [testId, setTestId] = useState("");
  const [type, setType] = useState<StudyType>("verification");
  const [title, setTitle] = useState("");
  const [responsible, setResponsible] = useState("");
  const [conclusion, setConclusion] = useState("");

  const card = dark
    ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]"
    : "border border-[#e0e8e5] bg-white text-[#333C3A]";
  const input = dark
    ? "w-full rounded-lg border border-[#46534f] bg-[#293431] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2BA89B]"
    : "w-full rounded-lg border border-[#d8e2de] bg-white px-3 py-2.5 text-sm text-[#333C3A] outline-none focus:border-[#2BA89B]";
  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return studies.filter((study) => {
      const test = tests.find((item) => item.id === study.testId);
      const testLabel = test?.name ?? test?.methodName ?? "";
      return (
        !q ||
        [study.id, study.title, study.testId, study.responsible, testLabel].some(
          (v) => v.toLowerCase().includes(q)
        )
      );
    });
  }, [studies, tests, search]);

  function save(next: Study[]) {
    setStudies(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function addStudy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!testId || !title.trim() || !responsible.trim()) return;

    const study: Study = {
      id: `VAL-${new Date().getFullYear()}-${String(studies.length + 1).padStart(3, "0")}`,
      testId,
      type,
      title: title.trim(),
      responsible: responsible.trim(),
      status: "draft",
      createdAt: new Date().toISOString(),
      conclusion: conclusion.trim(),
    };

    save([study, ...studies]);
    setTestId("");
    setTitle("");
    setResponsible("");
    setConclusion("");
  }

  function updateStatus(id: string, status: StudyStatus) {
    save(
      studies.map((study) => (study.id === id ? { ...study, status } : study))
    );
  }

  const count = (status: StudyStatus) =>
    studies.filter((study) => study.status === status).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {en ? "Validation & verification" : "Validation & vérification"}
        </h1>
        <p className={`mt-1 text-sm ${muted}`}>
          {en
            ? "Manage method validation and verification studies."
            : "Gérer les études de validation et de vérification des méthodes."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { title: en ? "Drafts" : "Brouillons", value: count("draft"), icon: Clock },
          {
            title: en ? "Under review" : "En vérification",
            value: count("in_review"),
            icon: FileCheck,
          },
          {
            title: en ? "Approved" : "Approuvées",
            value: count("approved"),
            icon: CheckCircle2,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={`rounded-xl p-4 ${card}`}>
              <Icon className="h-5 w-5 text-[#2BA89B]" />
              <p className={`mt-3 text-sm ${muted}`}>{item.title}</p>
              <p className="mt-1 text-2xl font-semibold">{item.value}</p>
            </div>
          );
        })}
      </div>

      <section className={`rounded-xl p-5 ${card}`}>
        <h2 className="mb-4 text-lg font-semibold">
          {en ? "Create a study" : "Créer une étude"}
        </h2>
        <form onSubmit={addStudy} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span>{en ? "Related test" : "Essai concerné"} *</span>
            <select
              className={input}
              value={testId}
              onChange={(e) => setTestId(e.target.value)}
              required
            >
              <option value="">
                {en ? "Select a test" : "Sélectionner un essai"}
              </option>
              {tests.map((test) => {
                const sample = samples.find((item) => item.id === test.sampleId);
                const testLabel = test.name ?? test.methodName;
                return (
                  <option key={test.id} value={test.id}>
                    {test.id} — {testLabel} ({sample?.id ?? test.sampleId})
                  </option>
                );
              })}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>{en ? "Study type" : "Type d’étude"}</span>
            <select
              className={input}
              value={type}
              onChange={(e) => setType(e.target.value as StudyType)}
            >
              <option value="verification">
                {en ? "Verification" : "Vérification"}
              </option>
              <option value="validation">
                {en ? "Validation" : "Validation"}
              </option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>{en ? "Study title" : "Titre de l’étude"} *</span>
            <input
              className={input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span>{en ? "Responsible person" : "Responsable"} *</span>
            <input
              className={input}
              value={responsible}
              onChange={(e) => setResponsible(e.target.value)}
              required
            />
          </label>
          <label className="space-y-1.5 text-sm md:col-span-2">
            <span>{en ? "Conclusion (optional)" : "Conclusion (facultative)"}</span>
            <textarea
              className={`${input} min-h-20`}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
            />
          </label>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F6E5D] px-4 py-2.5 text-sm font-medium text-white md:col-span-2">
            <Plus className="h-4 w-4" />
            {en ? "Create study" : "Créer l’étude"}
          </button>
        </form>
        {tests.length === 0 && (
          <p className={`mt-3 text-xs ${muted}`}>
            {en ? "Create a test first." : "Créez d’abord un essai."}
          </p>
        )}
      </section>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <h2 className="text-lg font-semibold">
            {en ? "Studies register" : "Registre des études"}
          </h2>
          <div className="relative sm:w-72">
            <Search
              className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`}
            />
            <input
              className={`${input} pl-9`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={en ? "Search..." : "Rechercher..."}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className={muted}>
              <tr>
                <th className="px-3 py-3">{en ? "Study" : "Étude"}</th>
                <th className="px-3 py-3">{en ? "Test" : "Essai"}</th>
                <th className="px-3 py-3">{en ? "Type" : "Type"}</th>
                <th className="px-3 py-3">{en ? "Responsible" : "Responsable"}</th>
                <th className="px-3 py-3">{en ? "Status" : "Statut"}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((study) => (
                <tr
                  key={study.id}
                  className={
                    dark ? "border-t border-[#3d4946]" : "border-t border-[#edf1ef]"
                  }
                >
                  <td className="px-3 py-3">
                    <div className="font-semibold text-[#2BA89B]">{study.id}</div>
                    <div>{study.title}</div>
                  </td>
                  <td className="px-3 py-3">{study.testId}</td>
                  <td className="px-3 py-3">
                    {study.type === "validation"
                      ? en
                        ? "Validation"
                        : "Validation"
                      : en
                        ? "Verification"
                        : "Vérification"}
                  </td>
                  <td className="px-3 py-3">{study.responsible}</td>
                  <td className="px-3 py-3">
                    <select
                      className={`${input} min-w-[145px]`}
                      value={study.status}
                      onChange={(e) =>
                        updateStatus(study.id, e.target.value as StudyStatus)
                      }
                    >
                      {(Object.keys(labels) as StudyStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {labels[s][language]}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className={`px-3 py-8 text-center ${muted}`}>
                    {en ? "No studies found." : "Aucune étude trouvée."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <div className={`rounded-xl p-4 text-sm ${card}`}>
        <ShieldCheck className="mb-2 h-5 w-5 text-[#2BA89B]" />
        {en
          ? "This is the study register only. Statistical calculations, raw data, acceptance criteria, review and approval records will be implemented in the detailed study workspace."
          : "Ce module constitue uniquement le registre des études. Les données brutes, calculs statistiques, critères d’acceptation, revue et approbation seront développés dans l’espace détaillé de chaque étude."}
      </div>
    </div>
  );
}