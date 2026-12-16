import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Printer,
  FileDown,
  Infinity as InfinityIcon,
  Check,
  GitBranch,
} from "lucide-react";
import {
  CATEGORY_ESSAYS,
  type EssayAnalysisGroup,
  type EssayPartAssignment,
  type Language,
  type LabSample,
  type SampleEntity,
  type SamplePart,
} from "../types/lab";

type Props = {
  language: Language;
  dark: boolean;
  sample: LabSample;
  onBack: () => void;
  onUpdateSample: (updated: LabSample) => Promise<void> | void;
};

type PrintMode =
  | "fiche_prelevement"
  | "fiche_echantillonnage"
  | "pdf_client";

export default function SamplePaillasseView({
  language,
  dark,
  sample,
  onBack,
  onUpdateSample,
}: Props) {
  const fr = language === "fr";

  const [parts, setParts] = useState<SamplePart[]>(sample.parts ?? []);
  const [entities, setEntities] = useState<SampleEntity[]>(sample.entities ?? []);
  const [assignments, setAssignments] = useState<EssayPartAssignment[]>(
    sample.essayAssignments ?? []
  );
  const [receivedCount, setReceivedCount] = useState<number | "">(
    parts[0]?.sampleCount ?? ""
  );
  const [etiquetageEnabled, setEtiquetageEnabled] = useState<boolean>(false);
  const [noteText, setNoteText] = useState<string>(sample.observations ?? "");

  // حقول إضافة جزء جديد (-1, -4, -5...) أو مكون فرعي (-2, -3 داخل -1...)
  const [newPartLabel, setNewPartLabel] = useState("");
  const [newPartMass, setNewPartMass] = useState("");
  const [newPartInfinite, setNewPartInfinite] = useState(false);
  const [newPartEssays, setNewPartEssays] = useState<string[]>([]);

  const [parentForSubPart, setParentForSubPart] = useState<string>("");
  const [subPartLabel, setSubPartLabel] = useState("");
  const [subPartMass, setSubPartMass] = useState("");
  const [subPartInfinite, setSubPartInfinite] = useState(false);
  const [subPartEssays, setSubPartEssays] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [activePrintMode, setActivePrintMode] =
    useState<PrintMode>("fiche_prelevement");

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  // قائمة الاختبارات المتاحة حسب الفئة (باستثناء Etiquetage التي لها خانة مستقلة في الأسفل)
  const essayList = useMemo(() => {
    const catList = CATEGORY_ESSAYS[sample.category ?? "Article habillement"] ?? [];
    const reqList = sample.requestedEssays ?? [];
    const assignedNames = assignments.map((a) => a.essayName);
    const merged = Array.from(new Set([...reqList, ...assignedNames, ...catList]));
    return merged.filter((name) => name.toLowerCase() !== "etiquetage");
  }, [sample.category, sample.requestedEssays, assignments]);

  // الأجزاء الرئيسية (التي ليس لها أب)
  const rootParts = useMemo(
    () => parts.filter((p) => !p.note?.startsWith("PARENT:")),
    [parts]
  );

  // استخراج معرف الجزء الأب إن كان مخزناً في note بصيغة PARENT:<id>|<note>
  function getParentId(part: SamplePart): string | null {
    if (!part.note || !part.note.startsWith("PARENT:")) return null;
    const raw = part.note.slice("PARENT:".length);
    const [pid] = raw.split("|");
    return pid || null;
  }

  function getCleanNote(part: SamplePart): string {
    if (!part.note) return "";
    if (!part.note.startsWith("PARENT:")) return part.note;
    const raw = part.note.slice("PARENT:".length);
    const idx = raw.indexOf("|");
    return idx === -1 ? "" : raw.slice(idx + 1);
  }

  function encodeParentNote(parentId: string | null, note: string): string | null {
    const clean = note.trim();
    if (!parentId) return clean || null;
    return `PARENT:${parentId}|${clean}`;
  }

  // الاختبارات المرتبطة بجزء معين بناءً على assignments
  function getEssaysForPart(partId: string): string[] {
    return assignments
      .filter((a) => a.groups.some((g) => g.partIds.includes(partId)))
      .map((a) => a.essayName);
  }

  // تحديث ربط جزء معين باختبار معين مع الحفاظ على مجموعات التحليل
  function syncAssignmentsWithPartEssays(
    partId: string,
    nextEssaysForPart: string[]
  ) {
    setAssignments((prev) => {
      const allEssayNames = Array.from(
        new Set([
          ...prev.map((a) => a.essayName),
          ...nextEssaysForPart,
        ])
      );

      return allEssayNames.map((essayName) => {
        const existing = prev.find((a) => a.essayName === essayName);
        const shouldInclude = nextEssaysForPart.includes(essayName);
        const currentGroups: EssayAnalysisGroup[] = existing?.groups ?? [];

        const hasPartAlready = currentGroups.some((g) =>
          g.partIds.includes(partId)
        );

        if (shouldInclude && !hasPartAlready) {
          if (currentGroups.length > 0) {
            const updatedGroups = currentGroups.map((g, idx) =>
              idx === 0 ? { ...g, partIds: [...g.partIds, partId] } : g
            );
            return { essayName, groups: updatedGroups };
          }
          return {
            essayName,
            groups: [
              {
                id: `grp-${crypto.randomUUID()}`,
                groupIndex: 1,
                partIds: [partId],
              },
            ],
          };
        }

        if (!shouldInclude && hasPartAlready) {
          const cleanedGroups = currentGroups
            .map((g) => ({
              ...g,
              partIds: g.partIds.filter((id) => id !== partId),
            }))
            .filter((g) => g.partIds.length > 0);

          return { essayName, groups: cleanedGroups };
        }

        return existing ?? { essayName, groups: [] };
      });
    });
  }

  function applyEssaysToNewlyCreatedPart(partId: string, chosenEssays: string[]) {
    if (chosenEssays.length === 0) return;
    setAssignments((prev) => {
      const next = [...prev];
      chosenEssays.forEach((essayName) => {
        const idx = next.findIndex((a) => a.essayName === essayName);
        if (idx === -1) {
          next.push({
            essayName,
            groups: [
              {
                id: `grp-${crypto.randomUUID()}`,
                groupIndex: 1,
                partIds: [partId],
              },
            ],
          });
        } else {
          const target = next[idx];
          if (target.groups.length === 0) {
            next[idx] = {
              ...target,
              groups: [
                {
                  id: `grp-${crypto.randomUUID()}`,
                  groupIndex: 1,
                  partIds: [partId],
                },
              ],
            };
          } else {
            next[idx] = {
              ...target,
              groups: target.groups.map((g, i) =>
                i === 0 ? { ...g, partIds: [...g.partIds, partId] } : g
              ),
            };
          }
        }
      });
      return next;
    });
  }

  function getNextSequenceIndex(): number {
    const maxExisting = parts.reduce(
      (max, p) => (p.tireIndex > max ? p.tireIndex : max),
      0
    );
    return maxExisting + 1;
  }

  function calcTotalMass(
    unitMassStr: string,
    isInf: boolean,
    countVal: number | ""
  ): number | null {
    if (isInf) return null;
    const u = parseFloat(unitMassStr);
    if (Number.isNaN(u) || u < 0) return null;
    const mult = typeof countVal === "number" && countVal > 0 ? countVal : 1;
    return Number((u * mult).toFixed(3));
  }

  function handleAddMainPart() {
    const label = newPartLabel.trim();
    if (!label) return;
    const nextIdx = getNextSequenceIndex();
    const unitNum = parseFloat(newPartMass);
    const totalVal = calcTotalMass(newPartMass, newPartInfinite, receivedCount);

    let defaultEntity = entities[0];
    if (!defaultEntity) {
      defaultEntity = {
        id: `ent-${crypto.randomUUID()}`,
        sampleId: sample.id,
        name: sample.designation || "Ensemble",
      };
      setEntities([defaultEntity]);
    }

    const partId = `part-${crypto.randomUUID()}`;
    const created: SamplePart = {
      id: partId,
      sampleId: sample.id,
      entityId: defaultEntity.id,
      tireIndex: nextIdx,
      tireLabel: `${sample.limsCode}-${nextIdx}`,
      description: label,
      note: null,
      sampleCount: typeof receivedCount === "number" ? receivedCount : null,
      unitMassG:
        !newPartInfinite && !Number.isNaN(unitNum) && unitNum >= 0
          ? unitNum
          : null,
      totalMassG: totalVal,
      infiniteMass: newPartInfinite,
    };

    setParts((prev) => [...prev, created]);
    applyEssaysToNewlyCreatedPart(partId, newPartEssays);

    setNewPartLabel("");
    setNewPartMass("");
    setNewPartInfinite(false);
    setNewPartEssays([]);
  }

  function handleAddSubPart() {
    const label = subPartLabel.trim();
    if (!label || !parentForSubPart) return;
    const parentPart = parts.find((p) => p.id === parentForSubPart);
    const nextIdx = getNextSequenceIndex();
    const unitNum = parseFloat(subPartMass);
    const totalVal = calcTotalMass(subPartMass, subPartInfinite, receivedCount);

    const partId = `part-${crypto.randomUUID()}`;
    const created: SamplePart = {
      id: partId,
      sampleId: sample.id,
      entityId: parentPart?.entityId ?? entities[0]?.id ?? "ent-default",
      tireIndex: nextIdx,
      tireLabel: `${sample.limsCode}-${nextIdx}`,
      description: label,
      note: encodeParentNote(parentForSubPart, ""),
      sampleCount: typeof receivedCount === "number" ? receivedCount : null,
      unitMassG:
        !subPartInfinite && !Number.isNaN(unitNum) && unitNum >= 0
          ? unitNum
          : null,
      totalMassG: totalVal,
      infiniteMass: subPartInfinite,
    };

    setParts((prev) => [...prev, created]);
    applyEssaysToNewlyCreatedPart(partId, subPartEssays);

    setSubPartLabel("");
    setSubPartMass("");
    setSubPartInfinite(false);
    setSubPartEssays([]);
  }

  function handleReceivedCountChange(val: string) {
    const parsed = val === "" ? "" : Math.max(0, parseInt(val, 10) || 0);
    setReceivedCount(parsed);
    const mult = typeof parsed === "number" && parsed > 0 ? parsed : 1;

    setParts((prev) =>
      prev.map((p) => {
        if (p.infiniteMass) return p;
        const nextTotal =
          typeof p.unitMassG === "number" && p.unitMassG >= 0
            ? Number((p.unitMassG * mult).toFixed(3))
            : p.totalMassG ?? null;
        return {
          ...p,
          sampleCount: typeof parsed === "number" ? parsed : null,
          totalMassG: nextTotal,
        };
      })
    );
  }

  function handleUpdatePartMass(partId: string, rawVal: string) {
    const mult =
      typeof receivedCount === "number" && receivedCount > 0 ? receivedCount : 1;
    const num = parseFloat(rawVal);
    setParts((prev) =>
      prev.map((p) => {
        if (p.id !== partId) return p;
        if (rawVal === "" || Number.isNaN(num)) {
          return { ...p, unitMassG: null, totalMassG: null };
        }
        return {
          ...p,
          infiniteMass: false,
          unitMassG: num,
          totalMassG: Number((num * mult).toFixed(3)),
        };
      })
    );
  }

  function handleTogglePartInfinite(partId: string) {
    const mult =
      typeof receivedCount === "number" && receivedCount > 0 ? receivedCount : 1;
    setParts((prev) =>
      prev.map((p) => {
        if (p.id !== partId) return p;
        const nextInf = !p.infiniteMass;
        return {
          ...p,
          infiniteMass: nextInf,
          totalMassG: nextInf
            ? null
            : typeof p.unitMassG === "number"
            ? Number((p.unitMassG * mult).toFixed(3))
            : p.totalMassG ?? null,
        };
      })
    );
  }

  function handleDeletePart(partId: string) {
    setParts((prev) => prev.filter((p) => p.id !== partId));
    setAssignments((prev) =>
      prev.map((a) => ({
        ...a,
        groups: a.groups
          .map((g) => ({
            ...g,
            partIds: g.partIds.filter((id) => id !== partId),
          }))
          .filter((g) => g.partIds.length > 0),
      }))
    );
    if (parentForSubPart === partId) {
      setParentForSubPart("");
    }
  }

  // ترتيب الأجزاء بحيث يظهر كل جزء رئيسي متبوعاً بمكوناته الفرعية
  const orderedRows = useMemo(() => {
    const rows: { part: SamplePart; isSubPart: boolean; parentLabel?: string }[] =
      [];
    const childrenByParent = new Map<string, SamplePart[]>();

    parts.forEach((p) => {
      const pid = getParentId(p);
      if (pid) {
        const list = childrenByParent.get(pid) ?? [];
        list.push(p);
        childrenByParent.set(pid, list);
      }
    });

    parts.forEach((p) => {
      if (!getParentId(p)) {
        rows.push({ part: p, isSubPart: false });
        const kids = childrenByParent.get(p.id) ?? [];
        kids.forEach((kid) => {
          rows.push({
            part: kid,
            isSubPart: true,
            parentLabel: p.tireLabel,
          });
        });
      }
    });

    return rows;
  }, [parts]);

  const partMap = useMemo(() => {
    const map: Record<string, SamplePart> = {};
    parts.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [parts]);

  // ملخص الاختبارات وحساب Quantité تلقائياً حسب الأجزاء المرتبطة
  const summaryRows = useMemo(() => {
    const rows: {
      essayName: string;
      quantity: number;
      concernedLabels: string[];
      isManualEtiquetage?: boolean;
    }[] = [];

    rows.push({
      essayName: "Etiquetage",
      quantity: etiquetageEnabled ? 1 : 0,
      concernedLabels: etiquetageEnabled ? [sample.limsCode] : [],
      isManualEtiquetage: true,
    });

    essayList.forEach((essayName) => {
      const found = assignments.find((a) => a.essayName === essayName);
      const allPartIds = found
        ? Array.from(new Set(found.groups.flatMap((g) => g.partIds)))
        : [];
      const labels = allPartIds
        .map((id) => partMap[id]?.tireLabel)
        .filter((lbl): lbl is string => Boolean(lbl));

      rows.push({
        essayName,
        quantity: allPartIds.length,
        concernedLabels: labels,
      });
    });

    return rows;
  }, [essayList, assignments, etiquetageEnabled, sample.limsCode, partMap]);

  async function handleSave() {
    setSaving(true);
    setSavedBanner(false);
    try {
      const selectedEssayNames = summaryRows
        .filter((r) => r.quantity > 0)
        .map((r) => r.essayName);

      await onUpdateSample({
        ...sample,
        entities,
        parts,
        essayAssignments: assignments,
        requestedEssays: selectedEssayNames,
        observations: noteText.trim() || null,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  function handlePrint(mode: PrintMode) {
    setActivePrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  }

  const multiplier =
    typeof receivedCount === "number" && receivedCount > 0 ? receivedCount : 1;

  return (
    <div className="space-y-6">
      {/* الشريط العلوي: رجوع + الأزرار الثلاثة للطباعة والتصدير */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300/60 px-3.5 py-2 text-sm font-medium hover:bg-gray-500/10"
        >
          <ArrowLeft size={16} />
          {fr ? "Retour à la réception" : "Back to reception"}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handlePrint("fiche_prelevement")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300/60 px-3.5 py-2 text-xs font-medium hover:bg-gray-500/10"
          >
            <Printer size={14} />
            Impression fiche de prélèvement
          </button>

          <button
            type="button"
            onClick={() => handlePrint("fiche_echantillonnage")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300/60 px-3.5 py-2 text-xs font-medium hover:bg-gray-500/10"
          >
            <Printer size={14} />
            Impression fiche d&apos;échantillonnage
          </button>

          <button
            type="button"
            onClick={() => handlePrint("pdf_client")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F6E5D] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#18584A]"
          >
            <FileDown size={14} />
            Export PDF client
          </button>
        </div>
      </div>

      {/* معلومات العينة + عدد العينات الواردة في الأعلى */}
      <div className={`rounded-xl border p-5 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#1F6E5D]">
                {sample.limsCode}
              </span>
              <span className="text-sm font-semibold">{sample.referenceCode}</span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-[#1F6E5D]">
                {sample.category ?? sample.sampleType}
              </span>
              <span className="text-xs text-gray-400">
                {sample.turnaround ?? "2 jours ouvrés"}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold">{sample.designation}</h1>
            <p className={`text-xs ${muted}`}>Client : {sample.clientName}</p>
          </div>

          <div className="w-full sm:w-52">
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Nombre d'échantillons" : "Samples count"}
            </label>
            <input
              type="number"
              min={0}
              value={receivedCount}
              onChange={(e) => handleReceivedCountChange(e.target.value)}
              placeholder="Ex: 5, 8, 10..."
              className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* 1. جدول التقسيم والاقتطاع (أجزاء رئيسية + مكونات متفرعة + كتلة + اختبارات كل جزء) */}
      <div className={`rounded-xl border p-5 space-y-4 ${card}`}>
        <h2 className="text-base font-bold">
          {fr
            ? "Décomposition de l'échantillon, masses et essais par partie"
            : "Sample breakdown, mass and tests per part"}
        </h2>

        {/* إضافة جزء رئيسي */}
        <div className="rounded-lg border border-gray-300/40 p-3.5 space-y-3">
          <div className="text-xs font-semibold text-[#1F6E5D]">
            {fr ? "Ajouter une partie principale" : "Add main part"}
          </div>
          <div className="grid gap-2 md:grid-cols-12 items-center">
            <input
              type="text"
              value={newPartLabel}
              onChange={(e) => setNewPartLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddMainPart();
                }
              }}
              placeholder="Ex: Tricot blanc, Bande / Col vert, Pantalon..."
              className="md:col-span-6 rounded-lg border border-gray-300/60 bg-transparent px-3 py-1.5 text-xs"
            />
            <input
              type="number"
              step="any"
              min={0}
              disabled={newPartInfinite}
              value={newPartMass}
              onChange={(e) => setNewPartMass(e.target.value)}
              placeholder="Masse 1u (g)"
              className="md:col-span-3 rounded-lg border border-gray-300/60 bg-transparent px-3 py-1.5 text-xs disabled:opacity-40"
            />
            <button
              type="button"
              onClick={() => setNewPartInfinite((v) => !v)}
              title="Masse illimitée / non applicable (∞)"
              className={`md:col-span-1 inline-flex items-center justify-center rounded-lg border py-1.5 text-xs ${
                newPartInfinite
                  ? "border-amber-500 bg-amber-500/15 text-amber-600 font-bold"
                  : "border-gray-300/60"
              }`}
            >
              <InfinityIcon size={15} />
            </button>
            <button
              type="button"
              onClick={handleAddMainPart}
              className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F6E5D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#18584A]"
            >
              <Plus size={14} />
              + Partie
            </button>
          </div>

          {!newPartInfinite &&
            calcTotalMass(newPartMass, false, receivedCount) !== null && (
              <div className={`text-[11px] ${muted}`}>
                Total ({multiplier} × masse) :{" "}
                <strong>
                  {calcTotalMass(newPartMass, false, receivedCount)} g
                </strong>
              </div>
            )}

          {essayList.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {essayList.map((ess) => {
                const active = newPartEssays.includes(ess);
                return (
                  <button
                    key={ess}
                    type="button"
                    onClick={() =>
                      setNewPartEssays((prev) =>
                        prev.includes(ess)
                          ? prev.filter((x) => x !== ess)
                          : [...prev, ess]
                      )
                    }
                    className={`rounded-md border px-2 py-1 text-[11px] transition ${
                      active
                        ? "border-[#1F6E5D] bg-[#1F6E5D] text-white font-medium"
                        : "border-gray-300/50 hover:bg-emerald-500/10"
                    }`}
                  >
                    {ess}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* إضافة مكون فرعي داخل جزء رئيسي (بحال impression vert / rouge داخل tricot، أو tricot bleu / élastique داخل pantalon) */}
        {rootParts.length > 0 && (
          <div className="rounded-lg border border-gray-300/40 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F6E5D]">
              <GitBranch size={14} />
              {fr
                ? "Ajouter un composant / sous-partie rattaché à une partie"
                : "Add sub-part / component inside a part"}
            </div>
            <div className="grid gap-2 md:grid-cols-12 items-center">
              <select
                value={parentForSubPart}
                onChange={(e) => setParentForSubPart(e.target.value)}
                className="md:col-span-3 rounded-lg border border-gray-300/60 bg-transparent px-2.5 py-1.5 text-xs"
              >
                <option value="" className="text-black">
                  -- Choisir partie parente --
                </option>
                {rootParts.map((rp) => (
                  <option key={rp.id} value={rp.id} className="text-black">
                    {rp.tireLabel} — {rp.description}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={subPartLabel}
                onChange={(e) => setSubPartLabel(e.target.value)}
                placeholder="Ex: Impression vert, Impression rouge, Élastique..."
                className="md:col-span-4 rounded-lg border border-gray-300/60 bg-transparent px-3 py-1.5 text-xs"
              />

              <input
                type="number"
                step="any"
                min={0}
                disabled={subPartInfinite}
                value={subPartMass}
                onChange={(e) => setSubPartMass(e.target.value)}
                placeholder="Masse 1u (g)"
                className="md:col-span-2 rounded-lg border border-gray-300/60 bg-transparent px-3 py-1.5 text-xs disabled:opacity-40"
              />

              <button
                type="button"
                onClick={() => setSubPartInfinite((v) => !v)}
                title="Masse illimitée / non applicable (∞)"
                className={`md:col-span-1 inline-flex items-center justify-center rounded-lg border py-1.5 text-xs ${
                  subPartInfinite
                    ? "border-amber-500 bg-amber-500/15 text-amber-600 font-bold"
                    : "border-gray-300/60"
                }`}
              >
                <InfinityIcon size={15} />
              </button>

              <button
                type="button"
                onClick={handleAddSubPart}
                className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F6E5D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#18584A]"
              >
                <Plus size={14} />
                + Composant
              </button>
            </div>

            {essayList.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {essayList.map((ess) => {
                  const active = subPartEssays.includes(ess);
                  return (
                    <button
                      key={ess}
                      type="button"
                      onClick={() =>
                        setSubPartEssays((prev) =>
                          prev.includes(ess)
                            ? prev.filter((x) => x !== ess)
                            : [...prev, ess]
                        )
                      }
                      className={`rounded-md border px-2 py-1 text-[11px] transition ${
                        active
                          ? "border-[#1F6E5D] bg-[#1F6E5D] text-white font-medium"
                          : "border-gray-300/50 hover:bg-emerald-500/10"
                      }`}
                    >
                      {ess}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* جدول الأجزاء والمكونات والاختبارات */}
        {orderedRows.length === 0 ? (
          <p className={`text-xs py-6 text-center ${muted}`}>
            {fr
              ? "Aucune partie ajoutée pour le moment."
              : "No parts added yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={dark ? "bg-[#293632]" : "bg-gray-50"}>
                <tr>
                  <th className="p-3">Code</th>
                  <th className="p-3">Partie / Composant</th>
                  <th className="p-3">Masse 1u (g)</th>
                  <th className="p-3">Masse totale</th>
                  <th className="p-3">Essais</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {orderedRows.map(({ part, isSubPart, parentLabel }) => {
                  const partEssays = getEssaysForPart(part.id);
                  const cleanNote = getCleanNote(part);
                  return (
                    <tr
                      key={part.id}
                      className="border-t border-gray-300/20 align-top"
                    >
                      <td className="p-3 font-mono font-bold text-[#1F6E5D] whitespace-nowrap">
                        {isSubPart ? `└─ ${part.tireLabel}` : part.tireLabel}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{part.description}</div>
                        {parentLabel && (
                          <div className={`text-[11px] ${muted}`}>
                            Dans : {parentLabel}
                          </div>
                        )}
                        {cleanNote && (
                          <div className={`text-[11px] ${muted}`}>{cleanNote}</div>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {part.infiniteMass ? (
                          <span className="font-bold text-amber-600">∞</span>
                        ) : (
                          <input
                            type="number"
                            step="any"
                            min={0}
                            value={part.unitMassG ?? ""}
                            onChange={(e) =>
                              handleUpdatePartMass(part.id, e.target.value)
                            }
                            className="w-20 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                          />
                        )}
                      </td>
                      <td className="p-3 font-mono whitespace-nowrap">
                        {part.infiniteMass ? (
                          <span className="font-bold text-amber-600">∞</span>
                        ) : part.totalMassG !== null &&
                          part.totalMassG !== undefined ? (
                          `${part.totalMassG} g`
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {essayList.map((ess) => {
                            const active = partEssays.includes(ess);
                            return (
                              <button
                                key={ess}
                                type="button"
                                onClick={() => {
                                  const next = active
                                    ? partEssays.filter((x) => x !== ess)
                                    : [...partEssays, ess];
                                  syncAssignmentsWithPartEssays(part.id, next);
                                }}
                                className={`rounded border px-2 py-0.5 text-[11px] transition ${
                                  active
                                    ? "border-[#1F6E5D] bg-[#1F6E5D] text-white font-medium"
                                    : "border-gray-300/40 hover:bg-emerald-500/10"
                                }`}
                              >
                                {ess}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => handleTogglePartInfinite(part.id)}
                          title="Basculer ∞ / masse"
                          className="rounded border border-gray-300/60 px-2 py-1 text-[11px]"
                        >
                          ∞
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePart(part.id)}
                          className="rounded border border-rose-500/40 p-1 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. جدول ملخص الاختبارات والكميات (Quantité محسوبة تلقائياً) */}
      <div className={`rounded-xl border p-5 space-y-4 ${card}`}>
        <h2 className="text-base font-bold">
          {fr
            ? "Récapitulatif des essais et quantités"
            : "Summary of tests and quantities"}
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={dark ? "bg-[#293632]" : "bg-gray-50"}>
              <tr>
                <th className="p-3">Essai</th>
                <th className="p-3">Quantité</th>
                <th className="p-3">Parties concernées</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.map((row) => (
                <tr key={row.essayName} className="border-t border-gray-300/20">
                  <td className="p-3 font-medium">
                    {row.isManualEtiquetage ? (
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={etiquetageEnabled}
                          onChange={(e) => setEtiquetageEnabled(e.target.checked)}
                        />
                        <span>{row.essayName}</span>
                      </label>
                    ) : (
                      row.essayName
                    )}
                  </td>
                  <td className="p-3 font-mono font-bold text-[#1F6E5D]">
                    {row.quantity}
                  </td>
                  <td className="p-3">
                    {row.concernedLabels.length > 0
                      ? row.concernedLabels.join(", ")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {fr ? "Remarque / Note" : "Note / Remark"}
          </label>
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Remarque..."
            className="w-full rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* زر الحفظ */}
      <div className="flex items-center justify-end gap-3 print:hidden">
        {savedBanner && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
            <Check size={15} />
            {fr ? "Enregistré" : "Saved"}
          </span>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="rounded-lg bg-[#1F6E5D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#18584A] disabled:opacity-50"
        >
          {saving
            ? fr ? "Enregistrement..." : "Saving..."
            : fr ? "Enregistrer" : "Save"}
        </button>
      </div>

      {/* نسخة الطباعة / PDF */}
      <div className="hidden print:block space-y-4 text-black bg-white p-6">
        <div className="border-b pb-2 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold">
              {activePrintMode === "fiche_prelevement" && "Fiche de prélèvement"}
              {activePrintMode === "fiche_echantillonnage" &&
                "Fiche d'échantillonnage"}
              {activePrintMode === "pdf_client" && "Essais demandés — Client"}
            </h2>
            <p className="text-xs">
              LIMS : {sample.limsCode} | Réf : {sample.referenceCode} | Catégorie :{" "}
              {sample.category ?? sample.sampleType} | Délai :{" "}
              {sample.turnaround ?? "2 jours ouvrés"}
            </p>
          </div>
          <div className="text-xs font-semibold">Client : {sample.clientName}</div>
        </div>

        {activePrintMode === "fiche_prelevement" && (
          <table className="w-full border-collapse border text-xs">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-2 text-left">Code</th>
                <th className="border p-2 text-left">Partie / Composant</th>
                <th className="border p-2 text-left">Masse totale</th>
                <th className="border p-2 text-left">Essais</th>
              </tr>
            </thead>
            <tbody>
              {orderedRows.map(({ part, isSubPart }) => (
                <tr key={part.id}>
                  <td className="border p-2 font-mono">
                    {isSubPart ? `└─ ${part.tireLabel}` : part.tireLabel}
                  </td>
                  <td className="border p-2">{part.description}</td>
                  <td className="border p-2">
                    {part.infiniteMass
                      ? "∞"
                      : part.totalMassG !== null && part.totalMassG !== undefined
                      ? `${part.totalMassG} g`
                      : "—"}
                  </td>
                  <td className="border p-2">
                    {getEssaysForPart(part.id).join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {(activePrintMode === "fiche_echantillonnage" ||
          activePrintMode === "pdf_client") && (
          <table className="w-full border-collapse border text-xs">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-2 text-left">Essai</th>
                <th className="border p-2 text-left">Quantité</th>
                <th className="border p-2 text-left">Parties concernées</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.map((r) => (
                <tr key={r.essayName}>
                  <td className="border p-2">{r.essayName}</td>
                  <td className="border p-2">{r.quantity}</td>
                  <td className="border p-2">
                    {r.concernedLabels.join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {noteText.trim() && (
          <div className="text-xs pt-2">
            <strong>Remarque :</strong> {noteText.trim()}
          </div>
        )}
      </div>
    </div>
  );
}
