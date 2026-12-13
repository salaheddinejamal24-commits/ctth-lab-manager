// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Page Affectation & Planification : suivi des essais, affectation aux
// techniciens et consultation des échéances d'échantillons.
// ============================================================================

import { useMemo, useState } from "react";
import { CalendarDays, Search, UserRound, Clock, ClipboardList } from "lucide-react";
import type { Language, LabSample, LabTest, TestStatus } from "../types/lab";

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  tests: LabTest[];
  onAssignTest: (id: string, technician: string) => void;
  onUpdateTest: (id: string, status: TestStatus) => void;
};

export default function Planning({
  language,
  dark,
  samples,
  tests,
  onAssignTest,
  onUpdateTest,
}: Props) {
  const en = language === "en";
  const [search, setSearch] = useState("");
  const [technicians, setTechnicians] = useState<Record<string, string>>({});

  const card = dark
    ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]"
    : "border border-[#e0e8e5] bg-white text-[#333C3A]";

  const input = dark
    ? "w-full rounded-lg border border-[#46534f] bg-[#293431] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2BA89B]"
    : "w-full rounded-lg border border-[#d8e2de] bg-white px-3 py-2.5 text-sm text-[#333C3A] outline-none focus:border-[#2BA89B]";

  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tests.filter((test) => {
      const sample = samples.find((item) => item.id === test.sampleId);
      const testLabel = test.name ?? test.methodName ?? "";
      const assigneeLabel = test.assignedTo ?? "";
      const clientLabel = sample?.clientName ?? sample?.client ?? "";
      return (
        !term ||
        [test.id, testLabel, assigneeLabel, sample?.id ?? "", clientLabel].some((value) =>
          value.toLowerCase().includes(term),
        )
      );
    });
  }, [tests, samples, search]);

  const unassigned = tests.filter((test) => !(test.assignedTo ?? "").trim()).length;
  const active = tests.filter((test) => test.status === "in_progress").length;
  const completed = tests.filter((test) => test.status === "completed").length;

  function sampleDeadline(sampleId: string) {
    const sample = samples.find((item) => item.id === sampleId);
    if (!sample || !sample.dueAt) return "—";
    return new Date(sample.dueAt).toLocaleString(en ? "en-GB" : "fr-FR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {en ? "Assignment & planning" : "Affectation & planification"}
        </h1>
        <p className={`mt-1 text-sm ${muted}`}>
          {en
            ? "Assign tests to technicians and monitor their deadlines."
            : "Affecter les essais aux techniciens et suivre leurs échéances."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-4 ${card}`}>
          <UserRound className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>
            {en ? "Unassigned tests" : "Essais non affectés"}
          </p>
          <p className="mt-1 text-2xl font-semibold">{unassigned}</p>
        </div>
        <div className={`rounded-xl p-4 ${card}`}>
          <Clock className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>{en ? "In progress" : "En cours"}</p>
          <p className="mt-1 text-2xl font-semibold">{active}</p>
        </div>
        <div className={`rounded-xl p-4 ${card}`}>
          <ClipboardList className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>{en ? "Completed" : "Terminés"}</p>
          <p className="mt-1 text-2xl font-semibold">{completed}</p>
        </div>
      </div>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-[#2BA89B]" />
            <h2 className="text-lg font-semibold">
              {en ? "Work planning" : "Planning des travaux"}
            </h2>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search
              className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`}
            />
            <input
              className={`${input} pl-9`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={en ? "Search tests..." : "Rechercher un essai..."}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead
              className={
                dark
                  ? "border-b border-[#3d4946] text-[#aab8b3]"
                  : "border-b border-[#e0e8e5] text-[#687570]"
              }
            >
              <tr>
                <th className="px-3 py-3 font-medium">{en ? "Test" : "Essai"}</th>
                <th className="px-3 py-3 font-medium">{en ? "Sample" : "Échantillon"}</th>
                <th className="px-3 py-3 font-medium">{en ? "Deadline" : "Échéance"}</th>
                <th className="px-3 py-3 font-medium">
                  {en ? "Technician" : "Technicien"}
                </th>
                <th className="px-3 py-3 font-medium">{en ? "Status" : "Statut"}</th>
                <th className="px-3 py-3 font-medium">
                  {en ? "Assignment" : "Affectation"}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((test) => {
                const sample = samples.find((item) => item.id === test.sampleId);
                const currentAssignee = technicians[test.id] ?? test.assignedTo ?? "";
                const hasAssignee = Boolean((test.assignedTo ?? "").trim());

                return (
                  <tr
                    key={test.id}
                    className={
                      dark ? "border-b border-[#34413d]" : "border-b border-[#edf1ef]"
                    }
                  >
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[#2BA89B]">
                        {test.methodShortCode || test.id}
                      </div>
                      <div>{test.name ?? test.methodName}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div>{sample?.referenceCode || test.sampleId}</div>
                      <div className={`text-xs ${muted}`}>
                        {sample?.clientName ?? sample?.client ?? "—"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {sampleDeadline(test.sampleId)}
                    </td>
                    <td className="px-3 py-3">
                      <input
                        className={`${input} min-w-[150px]`}
                        value={currentAssignee}
                        placeholder={en ? "Technician name" : "Nom du technicien"}
                        onChange={(event) =>
                          setTechnicians({
                            ...technicians,
                            [test.id]: event.target.value,
                          })
                        }
                        onBlur={() => {
                          const value = currentAssignee.trim();
                          if (value && value !== (test.assignedTo ?? "")) {
                            onAssignTest(test.id, value);
                          }
                        }}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <select
                        className={`${input} min-w-[140px]`}
                        value={test.status}
                        onChange={(event) =>
                          onUpdateTest(test.id, event.target.value as TestStatus)
                        }
                      >
                        <option value="planned">{en ? "Planned" : "Planifié"}</option>
                        <option value="in_progress">
                          {en ? "In progress" : "En cours"}
                        </option>
                        <option value="completed">{en ? "Completed" : "Terminé"}</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      {hasAssignee ? (
                        <span className="text-emerald-600">
                          {en ? "Assigned" : "Affecté"}
                        </span>
                      ) : (
                        <span className="text-amber-600">
                          {en ? "Pending" : "En attente"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className={`px-3 py-10 text-center ${muted}`}>
                    {en ? "No tests available." : "Aucun essai disponible."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}