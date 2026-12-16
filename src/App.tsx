// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Composant racine : authentification Supabase, rôles, chargement des données
// métier, notifications croisées Réception <-> Laboratoire, et navigation.
// ============================================================================

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { LogOut, Moon, Sun, Globe, Bell, Check } from "lucide-react";
import { supabase } from "./lib/supabase";
import Sidebar from "./components/Sidebar";
import ModulePlaceholder from "./components/ModulePlaceholder";
import SamplePaillasseView from "./components/SamplePaillasseView";
import Methods from "./pages/Methods";
import Reception, { type NewSamplePayload } from "./pages/Reception";
import Tests, { type TechnicianProfile } from "./pages/Tests";
import Users from "./pages/Users";
import type {
  DemandType,
  Language,
  LabMethod,
  LabNotification,
  LabSample,
  LabSampleTest,
  LabTestPartResult,
  NavPageKey,
  SampleCategory,
  SampleStatus,
  SampleTestStatus,
  SampleType,
} from "./types/lab";

type RoleRow = { role_code: string };
type MethodRow = {
  id: string;
  short_code: string;
  name: string;
  standard_reference: string | null;
  version: string | null;
  category: string | null;
  status: string | null;
  created_at?: string;
};
type SampleRow = {
  id: string;
  reference_code: string;
  lims_code: string;
  client_name: string;
  designation: string;
  sample_type: string;
  matrix: string;
  request_category: string;
  status: string;
  received_at: string;
  received_by: string | null;
  due_at: string | null;
  completed_at: string | null;
  observations: string | null;
  cancelled_reason: string | null;
  cancelled_at: string | null;
};
type SampleTestRow = {
  id: string;
  sample_id: string;
  method_id: string | null;
  method_short_code: string;
  method_name: string;
  method_standard: string | null;
  method_version: string | null;
  parts_count: number | null;
  assigned_to: string | null;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  observations: string | null;
};
type PartResultRow = {
  id: string;
  sample_test_id: string;
  part_number: number;
  replicate_number: number;
  result_value: string | null;
  unit: string | null;
  observations: string | null;
  entered_by: string | null;
  entered_at: string;
};
type NotificationRow = {
  id: string;
  target_area: "lab" | "reception" | "quality" | "admin";
  target_user_id: string | null;
  sample_id: string | null;
  event_type: string;
  title_fr: string;
  title_en: string;
  message_fr: string;
  message_en: string;
  is_read: boolean;
  created_at: string;
};
type ProfileRow = {
  id: string;
  full_name: string | null;
  username: string;
};

export default function App() {
  const [language, setLanguage] = useState<Language>("fr");
  const [dark, setDark] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<NavPageKey>("reception");
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [methods, setMethods] = useState<LabMethod[]>([]);
  const [samples, setSamples] = useState<LabSample[]>([]);
  const [sampleTests, setSampleTests] = useState<LabSampleTest[]>([]);
  const [partResults, setPartResults] = useState<LabTestPartResult[]>([]);
  const [notifications, setNotifications] = useState<LabNotification[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianProfile[]>([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);

  const fr = language === "fr";

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setSessionUserId(user?.id ?? null);
      setUserEmail(user?.email ?? "");
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event: string, session: Session | null) => {
        const user = session?.user ?? null;
        setSessionUserId(user?.id ?? null);
        setUserEmail(user?.email ?? "");
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadLabData = useCallback(async (uid: string) => {
    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("role_code")
      .eq("user_id", uid);
    setUserRoles(((roleRows ?? []) as RoleRow[]).map((r) => r.role_code));

    const { data: methodRows } = await supabase
      .from("test_methods")
      .select("id, short_code, name, standard_reference, version, category, status, created_at")
      .order("short_code", { ascending: true });

    setMethods(
      ((methodRows ?? []) as MethodRow[]).map((m) => ({
        id: m.id,
        shortCode: m.short_code,
        name: m.name,
        standardReference: m.standard_reference ?? "",
        version: m.version ?? null,
        category: m.category ?? "Textile",
        status: m.status === "inactive" ? "inactive" : "active",
        createdAt: m.created_at,
      }))
    );

    const { data: sampleRows } = await supabase
      .from("samples")
      .select("*")
      .order("created_at", { ascending: false });

    setSamples((prevSamples) => {
      const prevById = new Map(prevSamples.map((item) => [item.id, item]));
      return ((sampleRows ?? []) as SampleRow[]).map((s) => {
        const existing = prevById.get(s.id);
        return {
          id: s.id,
          referenceCode: s.reference_code,
          limsCode: s.lims_code,
          clientName: s.client_name,
          designation: s.designation,
          client: s.client_name,
          description: s.designation,
          sampleType: s.sample_type as SampleType,
          category: existing?.category,
          demandType: existing?.demandType,
          turnaround: existing?.turnaround ?? "2 jours ouvrés",
          requestedEssays: existing?.requestedEssays,
          customGeneralEssays: existing?.customGeneralEssays,
          entities: existing?.entities,
          parts: existing?.parts,
          essayAssignments: existing?.essayAssignments,
          matrix: s.matrix,
          requestCategory: s.request_category,
          status: s.status as SampleStatus,
          receivedAt: s.received_at,
          receivedBy: s.received_by,
          dueAt: s.due_at,
          completedAt: s.completed_at,
          observations: s.observations,
          cancelledReason: s.cancelled_reason,
          cancelledAt: s.cancelled_at,
        };
      });
    });

    const { data: testRows } = await supabase
      .from("sample_tests")
      .select("*")
      .order("created_at", { ascending: true });

    setSampleTests(
      ((testRows ?? []) as SampleTestRow[]).map((t) => ({
        id: t.id,
        sampleId: t.sample_id,
        methodId: t.method_id,
        methodShortCode: t.method_short_code,
        methodName: t.method_name,
        methodStandard: t.method_standard,
        methodVersion: t.method_version,
        partsCount: t.parts_count ?? 0,
        assignedTo: t.assigned_to,
        status: t.status as SampleTestStatus,
        startedAt: t.started_at,
        completedAt: t.completed_at,
        observations: t.observations,
      }))
    );

    const { data: resRows } = await supabase
      .from("test_part_results")
      .select("*")
      .order("part_number", { ascending: true })
      .order("replicate_number", { ascending: true });

    setPartResults(
      ((resRows ?? []) as PartResultRow[]).map((r) => ({
        id: r.id,
        sampleTestId: r.sample_test_id,
        partNumber: r.part_number,
        replicateNumber: r.replicate_number,
        resultValue: r.result_value ?? "",
        unit: r.unit,
        observations: r.observations,
        enteredBy: r.entered_by,
        enteredAt: r.entered_at,
      }))
    );

    const { data: notifRows } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);

    setNotifications(
      ((notifRows ?? []) as NotificationRow[]).map((n) => ({
        id: n.id,
        targetArea: n.target_area,
        targetUserId: n.target_user_id,
        sampleId: n.sample_id,
        eventType: n.event_type,
        titleFr: n.title_fr,
        titleEn: n.title_en,
        messageFr: n.message_fr,
        messageEn: n.message_en,
        isRead: n.is_read,
        createdAt: n.created_at,
      }))
    );

    const { data: profileRows } = await supabase
      .from("profiles")
      .select("id, full_name, username")
      .eq("is_active", true);

    setTechnicians(
      ((profileRows ?? []) as ProfileRow[]).map((p) => ({
        id: p.id,
        fullName: p.full_name ?? p.username,
        username: p.username,
      }))
    );
  }, []);

  useEffect(() => {
    if (!sessionUserId) return;
    let active = true;

    const run = async () => {
      if (!active) return;
      await loadLabData(sessionUserId);
    };

    void run();

    return () => {
      active = false;
    };
  }, [sessionUserId, loadLabData]);

  function handleSelectPage(page: NavPageKey) {
    setActivePage(page);
    if (page !== "reception") {
      setSelectedSampleId(null);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    if (error) {
      setLoginError(error.message);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleAddMethod(method: Omit<LabMethod, "id" | "createdAt">) {
    if (!sessionUserId) return;
    await supabase.from("test_methods").insert({
      short_code: method.shortCode,
      name: method.name,
      standard_reference: method.standardReference,
      version: method.version,
      category: method.category,
      status: method.status,
      created_by: sessionUserId,
    });
    await loadLabData(sessionUserId);
  }

  async function handleToggleMethod(id: string) {
    if (!sessionUserId) return;
    const target = methods.find((m) => m.id === id);
    if (!target) return;
    const nextStatus = target.status === "active" ? "inactive" : "active";
    await supabase
      .from("test_methods")
      .update({ status: nextStatus, updated_by: sessionUserId })
      .eq("id", id);
    await loadLabData(sessionUserId);
  }

  async function handleCreateSample(payload: NewSamplePayload) {
    if (!sessionUserId) return;

    const { data: insertedSample, error } = await supabase
      .from("samples")
      .insert({
        reference_code: payload.referenceCode,
        lims_code: "",
        client_name: payload.clientName,
        designation: payload.designation,
        sample_type: payload.sampleType,
        matrix: payload.matrix,
        request_category: payload.requestCategory,
        status: "new",
        received_by: sessionUserId,
        due_at: payload.dueAt,
        observations: payload.observations,
      })
      .select()
      .single();

    if (error || !insertedSample) {
      throw new Error(error?.message || "Erreur création échantillon");
    }

    if (payload.selectedMethodIds.length > 0) {
      const selectedMethods = methods.filter((m) =>
        payload.selectedMethodIds.includes(m.id)
      );
      await supabase.from("sample_tests").insert(
        selectedMethods.map((m) => ({
          sample_id: insertedSample.id,
          method_id: m.id,
          method_short_code: m.shortCode,
          method_name: m.name,
          method_standard: m.standardReference,
          method_version: m.version,
          parts_count: 0,
          status: "planned",
        }))
      );
    }

    await supabase.from("notifications").insert({
      target_area: "lab",
      sample_id: insertedSample.id,
      event_type: "sample_received",
      title_fr: "Nouvel échantillon reçu",
      title_en: "New sample received",
      message_fr: `Échantillon ${insertedSample.reference_code} (LIMS ${insertedSample.lims_code}) enregistré pour ${insertedSample.client_name}.`,
      message_en: `Sample ${insertedSample.reference_code} (LIMS ${insertedSample.lims_code}) registered for ${insertedSample.client_name}.`,
    });

    await loadLabData(sessionUserId);

    setSamples((prev) =>
      prev.map((item) =>
        item.id === insertedSample.id
          ? {
              ...item,
              category: payload.category as SampleCategory,
              demandType: payload.requestCategory as DemandType,
              turnaround: payload.turnaround,
              requestedEssays: payload.selectedEssays,
              customGeneralEssays: payload.customGeneralEssays,
              entities: item.entities ?? [],
              parts: item.parts ?? [],
              essayAssignments:
                item.essayAssignments ??
                payload.selectedEssays.map((essayName) => ({
                  essayName,
                  groups: [],
                })),
            }
          : item
      )
    );
  }

  async function handleChangeSampleStatus(sampleId: string, nextStatus: SampleStatus) {
    if (!sessionUserId) return;
    const sample = samples.find((s) => s.id === sampleId);
    await supabase
      .from("samples")
      .update({ status: nextStatus })
      .eq("id", sampleId);

    if (nextStatus === "authorized" && sample) {
      await supabase.from("notifications").insert({
        target_area: "lab",
        sample_id: sampleId,
        event_type: "sample_authorized",
        title_fr: "Échantillon autorisé",
        title_en: "Sample authorized",
        message_fr: `L'échantillon ${sample.referenceCode} (${sample.limsCode}) est autorisé par le client. Les essais peuvent démarrer.`,
        message_en: `Sample ${sample.referenceCode} (${sample.limsCode}) is authorized by the client. Testing can begin.`,
      });
    }

    await loadLabData(sessionUserId);
  }

  async function handleUpdateTestSetup(
    testId: string,
    partsCount: number,
    assignedTo: string | null,
    notifyReception: boolean
  ) {
    if (!sessionUserId) return;
    const test = sampleTests.find((t) => t.id === testId);
    const sample = test ? samples.find((s) => s.id === test.sampleId) : undefined;

    await supabase
      .from("sample_tests")
      .update({
        parts_count: partsCount,
        assigned_to: assignedTo,
        updated_at: new Date().toISOString(),
      })
      .eq("id", testId);

    if (notifyReception && test && sample) {
      await supabase.from("notifications").insert({
        target_area: "reception",
        sample_id: sample.id,
        event_type: "parts_defined",
        title_fr: "Parties définies par le laboratoire",
        title_en: "Parts defined by laboratory",
        message_fr: `${partsCount} partie(s) définie(s) pour ${test.methodShortCode} sur ${sample.referenceCode} (${sample.limsCode}). Merci de contacter le client pour accord.`,
        message_en: `${partsCount} part(s) defined for ${test.methodShortCode} on ${sample.referenceCode} (${sample.limsCode}). Please contact client for approval.`,
      });

      if (sample.status === "new") {
        await supabase
          .from("samples")
          .update({ status: "waiting" })
          .eq("id", sample.id);
      }
    }

    await loadLabData(sessionUserId);
  }

  async function handleSavePartResult(payload: {
    sampleTestId: string;
    partNumber: number;
    replicateNumber: number;
    resultValue: string;
    unit: string | null;
    observations: string | null;
  }) {
    if (!sessionUserId) return;
    const existing = partResults.find(
      (r) =>
        r.sampleTestId === payload.sampleTestId &&
        r.partNumber === payload.partNumber &&
        r.replicateNumber === payload.replicateNumber
    );

    if (existing) {
      await supabase
        .from("test_part_results")
        .update({
          result_value: payload.resultValue,
          unit: payload.unit,
          observations: payload.observations,
          entered_by: sessionUserId,
          entered_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("test_part_results").insert({
        sample_test_id: payload.sampleTestId,
        part_number: payload.partNumber,
        replicate_number: payload.replicateNumber,
        result_value: payload.resultValue,
        unit: payload.unit,
        observations: payload.observations,
        entered_by: sessionUserId,
      });
    }

    await loadLabData(sessionUserId);
  }

  async function handleChangeTestStatus(testId: string, nextStatus: SampleTestStatus) {
    if (!sessionUserId) return;
    await supabase
      .from("sample_tests")
      .update({
        status: nextStatus,
        completed_at: nextStatus === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", testId);
    await loadLabData(sessionUserId);
  }

  async function markNotificationRead(id: string) {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    if (sessionUserId) await loadLabData(sessionUserId);
  }

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const selectedSample = useMemo(
    () => samples.find((s) => s.id === selectedSampleId) ?? null,
    [samples, selectedSampleId]
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#18201E] text-white">
        {fr ? "Chargement..." : "Loading..."}
      </div>
    );
  }

  if (!sessionUserId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#18201E] p-4 text-gray-100">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md space-y-4 rounded-2xl border border-[#31413C] bg-[#202B28] p-6 shadow-xl"
        >
          <div>
            <div className="text-xs font-bold tracking-wider text-[#1F6E5D]">
              CTTH • LABOCHIMIE
            </div>
            <h1 className="mt-1 text-xl font-bold">LAB MANAGER</h1>
          </div>

          {loginError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {loginError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium">Email</label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              {fr ? "Mot de passe" : "Password"}
            </label>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#1F6E5D] py-2.5 text-sm font-medium text-white hover:bg-[#18584A]"
          >
            {fr ? "Se connecter" : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  const rootTheme = dark
    ? "bg-[#161E1C] text-gray-100"
    : "bg-[#F4F6F5] text-[#263230]";

  return (
    <div className={`flex min-h-screen ${rootTheme}`}>
      <Sidebar
        language={language}
        dark={dark}
        activePage={activePage}
        onSelectPage={handleSelectPage}
        unreadNotificationsCount={unreadCount}
        onOpenNotifications={() => setShowNotifDrawer((v) => !v)}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header
          className={`flex items-center justify-between border-b px-6 py-3 ${
            dark ? "border-[#31413C] bg-[#1B2421]" : "border-gray-200 bg-white"
          }`}
        >
          <div className="text-xs text-gray-400">
            {userEmail} {userRoles.length > 0 ? `• ${userRoles.join(", ")}` : ""}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNotifDrawer((v) => !v)}
              className="relative rounded-lg border border-gray-300/30 px-2.5 py-1.5 text-xs"
            >
              <span className="inline-flex items-center gap-1">
                <Bell size={14} />
                {unreadCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLanguage(fr ? "en" : "fr")}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300/30 px-2.5 py-1.5 text-xs"
            >
              <Globe size={14} />
              {language.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="rounded-lg border border-gray-300/30 p-1.5"
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-xs text-rose-500"
            >
              <LogOut size={14} />
              {fr ? "Déconnexion" : "Logout"}
            </button>
          </div>
        </header>

        {showNotifDrawer && (
          <div
            className={`border-b px-6 py-4 ${
              dark ? "border-[#31413C] bg-[#202B28]" : "border-gray-200 bg-emerald-50/60"
            }`}
          >
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#1F6E5D]">
              {fr ? "Notifications Réception ↔ Laboratoire" : "Reception ↔ Lab Notifications"}
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {notifications.length === 0 && (
                <div className="text-xs text-gray-400">
                  {fr ? "Aucune notification." : "No notifications."}
                </div>
              )}
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-300/30 p-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold">
                      {fr ? n.titleFr : n.titleEn}
                    </div>
                    <div className="text-gray-400">
                      {fr ? n.messageFr : n.messageEn}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="inline-flex items-center gap-1 rounded bg-[#1F6E5D] px-2 py-1 text-white"
                    >
                      <Check size={12} />
                      {fr ? "Lu" : "Read"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-6">
          {activePage === "dashboard" && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-gray-300/30 p-5">
                <div className="text-xs text-gray-400">
                  {fr ? "Échantillons enregistrés" : "Registered samples"}
                </div>
                <div className="mt-1 text-2xl font-bold">{samples.length}</div>
              </div>
              <div className="rounded-xl border border-gray-300/30 p-5">
                <div className="text-xs text-gray-400">
                  {fr ? "Essais programmés / en cours" : "Scheduled / active tests"}
                </div>
                <div className="mt-1 text-2xl font-bold">{sampleTests.length}</div>
              </div>
              <div className="rounded-xl border border-gray-300/30 p-5">
                <div className="text-xs text-gray-400">
                  {fr ? "Méthodes actives" : "Active methods"}
                </div>
                <div className="mt-1 text-2xl font-bold">
                  {methods.filter((m) => m.status === "active").length}
                </div>
              </div>
            </div>
          )}

          {activePage === "reception" && (
            selectedSample ? (
              <SamplePaillasseView
                language={language}
                dark={dark}
                sample={selectedSample}
                onBack={() => setSelectedSampleId(null)}
                onUpdateSample={async (updatedSample) => {
                  setSamples((prev) =>
                    prev.map((item) =>
                      item.id === updatedSample.id ? updatedSample : item
                    )
                  );
                }}
              />
            ) : (
              <Reception
                language={language}
                dark={dark}
                samples={samples}
                methods={methods}
                onCreateSample={handleCreateSample}
                onChangeSampleStatus={handleChangeSampleStatus}
                onSelectSample={(id) => setSelectedSampleId(id)}
              />
            )
          )}

          {activePage === "tests" && (
            <Tests
              language={language}
              dark={dark}
              samples={samples}
              sampleTests={sampleTests}
              partResults={partResults}
              technicians={technicians}
              currentUserId={sessionUserId}
              currentUserRoles={userRoles}
              onUpdateTestSetup={handleUpdateTestSetup}
              onSavePartResult={handleSavePartResult}
              onChangeTestStatus={handleChangeTestStatus}
            />
          )}

          {activePage === "methods" && (
            <Methods
              language={language}
              dark={dark}
              methods={methods}
              onAddMethod={handleAddMethod}
              onToggleMethod={handleToggleMethod}
            />
          )}

          {activePage === "users" && (
            <Users
              language={language}
              dark={dark}
              currentUserRoles={userRoles}
              currentUserEmail={userEmail}
            />
          )}

          {activePage === "metrology_overview" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="MÉTROLOGIE"
              titleFr="Aperçu métrologie"
              titleEn="Metrology overview"
            />
          )}
          {activePage === "metrology_equipment" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="MÉTROLOGIE"
              titleFr="Équipements & Balances"
              titleEn="Equipment & Balances"
            />
          )}
          {activePage === "metrology_calibration" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="MÉTROLOGIE"
              titleFr="Étalonnages & Vérifications"
              titleEn="Calibrations & Checks"
            />
          )}

          {activePage === "storage_overview" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="STOCKAGE"
              titleFr="Aperçu stockage"
              titleEn="Storage overview"
            />
          )}
          {activePage === "storage_reagents" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="STOCKAGE"
              titleFr="Réactifs & Consommables"
              titleEn="Reagents & Consumables"
            />
          )}
          {activePage === "storage_archives" && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="STOCKAGE"
              titleFr="Échantillons & Archives"
              titleEn="Samples & Archives"
            />
          )}

          {(activePage === "planning" ||
            activePage === "reports" ||
            activePage === "validation" ||
            activePage === "analytics" ||
            activePage === "audit") && (
            <ModulePlaceholder
              language={language}
              dark={dark}
              groupLabel="CTTH • LABOCHIMIE"
              titleFr={`Module : ${activePage}`}
              titleEn={`Module: ${activePage}`}
            />
          )}
        </main>
      </div>
    </div>
  );
}
