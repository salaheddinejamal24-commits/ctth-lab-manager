// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Gestion des essais :
// - Définition flexible du nombre de parties (0, 1, 2, 5...) par essai
// - Notification automatique vers Réception dès que les parties sont fixées
// - Saisie des résultats par partie et par essai (Essai 1, Essai 2...)
// - Calcul automatique de la moyenne lorsqu'il y a plusieurs essais/réplicats
// - Filtrage par technicien connecté (ne voit que ses essais assignés)
// ============================================================================

import { useMemo, useState } from "react";
import {
  FlaskConical,
  BellRing,
  Plus,
  CheckCircle2,
  UserCheck,
  Calculator,
} from "lucide-react";
import type {
  Language,
  LabSample,
  LabSampleTest,
  LabTestPartResult,
  SampleTestStatus,
} from "../types/lab";

export type TechnicianProfile = {
  id: string;
  fullName: string;
  username: string;
};

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  sampleTests: LabSampleTest[];
  partResults: LabTestPartResult[];
  technicians: TechnicianProfile[];
  currentUserId: string | null;
  currentUserRoles: string[];
  onUpdateTestSetup: (
    testId: string,
    partsCount: number,
    assignedTo: string | null,
    notifyReception: boolean
  ) => Promise<void> | void;
  onSavePartResult: (payload: {
    sampleTestId: string;
    partNumber: number;
    replicateNumber: number;
    resultValue: string;
    unit: string | null;
    observations: string | null;
  }) => Promise<void> | void;
  onChangeTestStatus: (
    testId: string,
    nextStatus: SampleTestStatus
  ) => Promise<void> | void;
};

export default function Tests({
  language,
  dark,
  samples,
  sampleTests,
  partResults,
  technicians,
  currentUserId,
  currentUserRoles,
  onUpdateTestSetup,
  onSavePartResult,
  onChangeTestStatus,
}: Props) {
  const fr = language === "fr";

  const [selectedSampleId, setSelectedSampleId] = useState<string>("all");
  const [partsDraft, setPartsDraft] = useState<Record<string, number>>({});
  const [assigneeDraft, setAssigneeDraft] = useState<Record<string, string>>({});
  const [replicatesPerPart, setReplicatesPerPart] = useState<Record<string, number>>({});
  const [resultDraft, setResultDraft] = useState<Record<string, string>>({});
  const [unitDraft, setUnitDraft] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  const isStrictTechnician =
    currentUserRoles.includes("technicien") &&
    !currentUserRoles.some((r) =>
      ["admin", "responsable_laboratoire", "verificateur", "controle_qualite"].includes(r)
    );

  const sampleById = useMemo(() => {
    const map = new Map<string, LabSample>();
    samples.forEach((s) => map.set(s.id, s));
    return map;
  }, [samples]);

  const visibleTests = useMemo(() => {
    return sampleTests.filter((t) => {
      if (isStrictTechnician && currentUserId && t.assignedTo !== currentUserId) {
        return false;
      }
      if (selectedSampleId !== "all" && t.sampleId !== selectedSampleId) {
        return false;
      }
      return true;
    });
  }, [sampleTests, isStrictTechnician, currentUserId, selectedSampleId]);

  function computePartAverage(testId: string, partNumber: number): string | null {
    const rows = partResults.filter(
      (r) =>
        r.sampleTestId === testId &&
        r.partNumber === partNumber &&
        r.resultValue.trim() !== ""
    );
    if (rows.length < 2) return null;

    const nums = rows
      .map((r) => Number(r.resultValue.replace(",", ".")))
      .filter((n) => !Number.isNaN(n));

    if (nums.length !== rows.length || nums.length === 0) return null;

    const avg = nums.reduce((acc, v) => acc + v, 0) / nums.length;
    return avg.toFixed(2);
  }

  function findExistingResult(
    testId: string,
    partNumber: number,
    replicateNumber: number
  ): LabTestPartResult | undefined {
    return partResults.find(
      (r) =>
        r.sampleTestId === testId &&
        r.partNumber === partNumber &&
        r.replicateNumber === replicateNumber
    );
  }

  async function handleSaveSetup(test: LabSampleTest) {
    const nextParts =
      partsDraft[test.id] !== undefined ? partsDraft[test.id] : test.partsCount;
    const nextAssignee =
      assigneeDraft[test.id] !== undefined
        ? assigneeDraft[test.id] || null
        : test.assignedTo;

    setBusyId(test.id);
    try {
      const shouldNotifyReception = nextParts > 0 && nextParts !== test.partsCount;
      await onUpdateTestSetup(test.id, nextParts, nextAssignee, shouldNotifyReception);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveSingleResult(
    test: LabSampleTest,
    partNumber: number,
    replicateNumber: number
  ) {
    const key = `${test.id}_${partNumber}_${replicateNumber}`;
    const existing = findExistingResult(test.id, partNumber, replicateNumber);
    const val =
      resultDraft[key] !== undefined ? resultDraft[key] : existing?.resultValue ?? "";
    const unitVal =
      unitDraft[test.id] !== undefined ? unitDraft[test.id] : existing?.unit ?? "";

    if (!val.trim()) return;

    setBusyId(key);
    try {
      await onSavePartResult({
        sampleTestId: test.id,
        partNumber,
        replicateNumber,
        resultValue: val.trim(),
        unit: unitVal.trim() || null,
        observations: null,
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {fr ? "Gestion des essais & Parties" : "Test & Parts management"}
          </h1>
          <p className={`mt-1 text-sm ${muted}`}>
            {fr
              ? "Définition manuelle du nombre de parties, notification à la Réception, saisie des essais (Essai 1 / Essai 2) et calcul de moyenne"
              : "Manual parts definition, Reception notification, replicate entry (Test 1 / Test 2) and average calculation"}
          </p>
        </div>

        <select
          value={selectedSampleId}
          onChange={(e) => setSelectedSampleId(e.target.value)}
          className={`rounded-lg border px-3 py-2 text-sm ${card}`}
        >
          <option value="all">
            {fr ? "Tous les échantillons" : "All samples"}
          </option>
          {samples.map((s) => (
            <option key={s.id} value={s.id}>
              {s.referenceCode} ({s.limsCode}) — {s.clientName}
            </option>
          ))}
        </select>
      </div>

      {visibleTests.length === 0 && (
        <div className={`rounded-xl border p-10 text-center ${card}`}>
          <FlaskConical className={`mx-auto mb-2 ${muted}`} />
          <p className={`text-sm ${muted}`}>
            {fr
              ? "Aucun essai à afficher pour ce périmètre."
              : "No tests to display for this scope."}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {visibleTests.map((test) => {
          const sample = sampleById.get(test.sampleId);
          const currentParts =
            partsDraft[test.id] !== undefined ? partsDraft[test.id] : test.partsCount;
          const currentAssignee =
            assigneeDraft[test.id] !== undefined
              ? assigneeDraft[test.id]
              : test.assignedTo ?? "";

          const defaultReps = test.methodShortCode.toUpperCase() === "PCP" ? 1 : 2;
          const numReps = replicatesPerPart[test.id] ?? defaultReps;

          const isAuthorized = sample?.status === "authorized" || sample?.status === "completed";

          return (
            <div key={test.id} className={`rounded-xl border p-5 space-y-4 ${card}`}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200/20 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#1F6E5D]/15 px-2 py-0.5 text-xs font-bold text-[#1F6E5D]">
                      {test.methodShortCode}
                    </span>
                    <span className="font-semibold">{test.methodName}</span>
                    {sample && (
                      <span className={`text-xs ${muted}`}>
                        • {sample.referenceCode} ({sample.limsCode}) — {sample.clientName}
                      </span>
                    )}
                  </div>
                  <div className={`mt-1 text-xs ${muted}`}>
                    {test.methodStandard || "—"} {test.methodVersion ? `(${test.methodVersion})` : ""}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sample && (
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        isAuthorized
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isAuthorized
                        ? fr ? "Échantillon Autorisé" : "Sample Authorized"
                        : fr ? "En attente d'autorisation" : "Awaiting authorization"}
                    </span>
                  )}

                  {test.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onChangeTestStatus(test.id, "completed")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/40 px-3 py-1 text-xs font-medium text-emerald-600 hover:bg-emerald-500/10"
                    >
                      <CheckCircle2 size={14} />
                      {fr ? "Clôturer l'essai" : "Complete test"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    {fr ? "Nombre de parties (manuel)" : "Number of parts (manual)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={currentParts}
                    onChange={(e) =>
                      setPartsDraft({
                        ...partsDraft,
                        [test.id]: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    {fr ? "Technicien assigné" : "Assigned technician"}
                  </label>
                  <select
                    value={currentAssignee}
                    onChange={(e) =>
                      setAssigneeDraft({
                        ...assigneeDraft,
                        [test.id]: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
                  >
                    <option value="" className="text-black">
                      {fr ? "— Non assigné —" : "— Unassigned —"}
                    </option>
                    {technicians.map((tech) => (
                      <option key={tech.id} value={tech.id} className="text-black">
                        {tech.fullName || tech.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    {fr ? "Unité de mesure" : "Measurement unit"}
                  </label>
                  <input
                    placeholder="Ex: mg/kg, pH, %..."
                    value={unitDraft[test.id] ?? ""}
                    onChange={(e) =>
                      setUnitDraft({ ...unitDraft, [test.id]: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={busyId === test.id}
                    onClick={() => handleSaveSetup(test)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F6E5D] px-3 py-2 text-xs font-medium text-white hover:bg-[#18584A] disabled:opacity-50"
                  >
                    <BellRing size={14} />
                    {fr ? "Valider parties & Notifier Réception" : "Save parts & Notify Reception"}
                  </button>
                </div>
              </div>

              {test.partsCount > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#1F6E5D]">
                      {fr
                        ? `Résultats par partie (${test.partsCount} partie(s))`
                        : `Results per part (${test.partsCount} part(s))`}
                    </span>

                    {test.methodShortCode.toUpperCase() !== "PCP" && (
                      <button
                        type="button"
                        onClick={() =>
                          setReplicatesPerPart({
                            ...replicatesPerPart,
                            [test.id]: numReps === 1 ? 2 : 1,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-gray-300/40 px-2.5 py-1 text-xs hover:bg-emerald-500/10"
                      >
                        <Plus size={13} />
                        {numReps === 1
                          ? fr ? "Activer Essai 1 / Essai 2" : "Enable Test 1 / Test 2"
                          : fr ? "Mode Essai unique" : "Single test mode"}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {Array.from({ length: test.partsCount }, (_, idx) => idx + 1).map(
                      (partNum) => {
                        const avg = computePartAverage(test.id, partNum);

                        return (
                          <div
                            key={partNum}
                            className="rounded-lg border border-gray-300/30 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">
                                {fr ? `Partie ${partNum}` : `Part ${partNum}`}
                              </span>

                              {avg !== null && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#1F6E5D]/15 px-2 py-0.5 text-xs font-semibold text-[#1F6E5D]">
                                  <Calculator size={12} />
                                  {fr ? `Moyenne : ${avg}` : `Average: ${avg}`}
                                </span>
                              )}
                            </div>

                            {Array.from({ length: numReps }, (_, rIdx) => rIdx + 1).map(
                              (repNum) => {
                                const key = `${test.id}_${partNum}_${repNum}`;
                                const existing = findExistingResult(
                                  test.id,
                                  partNum,
                                  repNum
                                );
                                const currentVal =
                                  resultDraft[key] !== undefined
                                    ? resultDraft[key]
                                    : existing?.resultValue ?? "";

                                return (
                                  <div key={repNum} className="flex items-center gap-2">
                                    <span className={`w-16 text-xs ${muted}`}>
                                      {fr ? `Essai ${repNum}` : `Test ${repNum}`}
                                    </span>
                                    <input
                                      placeholder={fr ? "Valeur..." : "Value..."}
                                      value={currentVal}
                                      onChange={(e) =>
                                        setResultDraft({
                                          ...resultDraft,
                                          [key]: e.target.value,
                                        })
                                      }
                                      className="flex-1 rounded border border-gray-300/60 bg-transparent px-2.5 py-1 text-xs"
                                    />
                                    <button
                                      type="button"
                                      disabled={busyId === key}
                                      onClick={() =>
                                        handleSaveSingleResult(test, partNum, repNum)
                                      }
                                      className="rounded bg-[#1F6E5D] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#18584A] disabled:opacity-50"
                                    >
                                      OK
                                    </button>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {test.assignedTo && (
                <div className={`flex items-center gap-1.5 text-xs ${muted}`}>
                  <UserCheck size={13} />
                  <span>
                    {fr ? "Assigné à :" : "Assigned to:"}{" "}
                    {technicians.find((t) => t.id === test.assignedTo)?.fullName ||
                      test.assignedTo}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}