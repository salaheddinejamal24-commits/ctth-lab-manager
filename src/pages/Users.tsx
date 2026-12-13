// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Page Utilisateurs & permissions : gestion des comptes, rôles et statuts
// via Supabase (profiles, user_roles et Edge Function admin-create-user).
// ============================================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { UsersRound, Plus, Search, ShieldCheck } from "lucide-react";
import type { Language } from "../types/lab";
import { getSupabaseClient } from "../lib/supabase";

type Role =
  | "admin"
  | "responsable_laboratoire"
  | "responsable_reception"
  | "technicien"
  | "responsable_stockage"
  | "responsable_metrologie"
  | "verificateur"
  | "approbateur"
  | "controle_qualite";

type ProfileRow = {
  id: string;
  username: string | null;
  full_name: string | null;
  is_active: boolean;
  must_change_password: boolean;
};

type RoleAssignmentRow = {
  user_id: string;
  role_code: string;
};

type UserRecord = {
  id: string;
  username: string;
  name: string;
  email: string;
  roles: Role[];
  active: boolean;
  mustChangePassword: boolean;
};

type Props = { language: Language; dark: boolean };

const roleLabels: Record<Role, { fr: string; en: string }> = {
  admin: { fr: "Administrateur", en: "Administrator" },
  responsable_laboratoire: {
    fr: "Responsable laboratoire",
    en: "Laboratory manager",
  },
  responsable_reception: {
    fr: "Responsable réception",
    en: "Reception manager",
  },
  technicien: { fr: "Technicien", en: "Technician" },
  responsable_stockage: {
    fr: "Responsable stockage",
    en: "Storage manager",
  },
  responsable_metrologie: {
    fr: "Responsable métrologie",
    en: "Metrology manager",
  },
  verificateur: { fr: "Vérificateur", en: "Verifier" },
  approbateur: { fr: "Approbateur", en: "Approver" },
  controle_qualite: {
    fr: "Contrôle qualité",
    en: "Quality control",
  },
};

const availableRoles = Object.keys(roleLabels) as Role[];

export default function Users({ language, dark }: Props) {
  const en = language === "en";

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [search, setSearch] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<Role[]>(["technicien"]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const card = dark
    ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]"
    : "border border-[#e0e8e5] bg-white text-[#333C3A]";

  const input = dark
    ? "w-full rounded-lg border border-[#46534f] bg-[#293431] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2BA89B]"
    : "w-full rounded-lg border border-[#d8e2de] bg-white px-3 py-2.5 text-sm text-[#333C3A] outline-none focus:border-[#2BA89B]";

  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = getSupabaseClient();

      // Récupération des profils utilisateurs
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, username, full_name, is_active, must_change_password")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      // Récupération des attributions de rôles
      const { data: assignments, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role_code");

      if (rolesError) throw rolesError;

      const roleMap = new Map<string, Role[]>();

      for (const assignment of (assignments ?? []) as RoleAssignmentRow[]) {
        const roleCode = assignment.role_code as Role;

        if (!availableRoles.includes(roleCode)) continue;

        const current = roleMap.get(assignment.user_id) ?? [];
        current.push(roleCode);
        roleMap.set(assignment.user_id, current);
      }

      // Typage explicite de profile pour éviter l'erreur TS7006
      const records: UserRecord[] = ((profiles ?? []) as ProfileRow[]).map(
        (profile: ProfileRow) => ({
          id: profile.id,
          username: profile.username ?? "",
          name: profile.full_name ?? "",
          email: "",
          roles: roleMap.get(profile.id) ?? [],
          active: profile.is_active,
          mustChangePassword: profile.must_change_password,
        })
      );

      setUsers(records);
    } catch (err) {
      console.error("Loading users failed:", err);
      setError(
        en
          ? "Unable to load users. Check your permissions and connection."
          : "Impossible de charger les utilisateurs. Vérifiez vos permissions et votre connexion."
      );
    } finally {
      setLoading(false);
    }
  }, [en]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return users.filter((user) => {
      const roleNames = user.roles
        .map((role) => roleLabels[role][language])
        .join(" ");

      return (
        !q ||
        [user.name, user.username, roleNames].some((value) =>
          value.toLowerCase().includes(q)
        )
      );
    });
  }, [users, search, language]);

  async function addUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedUsername || !name.trim() || !normalizedEmail) {
      setError(
        en
          ? "Please complete all required fields."
          : "Veuillez remplir tous les champs obligatoires."
      );
      return;
    }

    if (!/^[a-z0-9._-]{3,40}$/.test(normalizedUsername)) {
      setError(
        en
          ? "Username must contain 3–40 characters: letters, numbers, dots, underscores or hyphens."
          : "Le nom d'utilisateur doit contenir 3 à 40 caractères : lettres, chiffres, points, tirets ou underscores."
      );
      return;
    }

    if (password.length < 12) {
      setError(
        en
          ? "The initial password must contain at least 12 characters."
          : "Le mot de passe initial doit contenir au moins 12 caractères."
      );
      return;
    }

    if (roles.length === 0) {
      setError(
        en
          ? "Select at least one role."
          : "Sélectionnez au moins un rôle."
      );
      return;
    }

    setSaving(true);

    try {
      const supabase = getSupabaseClient();

      const { data, error: functionError } =
        await supabase.functions.invoke("admin-create-user", {
          body: {
            username: normalizedUsername,
            full_name: name.trim(),
            email: normalizedEmail,
            password,
            roles,
          },
        });

      if (functionError) {
        throw new Error(functionError.message);
      }

      if (data?.error || !data?.success) {
        throw new Error(data?.error ?? "User creation failed");
      }

      setUsername("");
      setName("");
      setEmail("");
      setPassword("");
      setRoles(["technicien"]);

      setSuccess(
        en
          ? "User account created successfully."
          : "Le compte utilisateur a été créé avec succès."
      );

      await loadUsers();
    } catch (err) {
      console.error("Creating user failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Unable to create user."
            : "Impossible de créer l'utilisateur."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: UserRecord) {
    setError("");
    setSuccess("");

    try {
      const supabase = getSupabaseClient();

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ is_active: !user.active })
        .eq("id", user.id);

      if (updateError) throw updateError;

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? { ...item, active: !user.active } : item
        )
      );

      setSuccess(
        en
          ? "Account status updated."
          : "Le statut du compte a été mis à jour."
      );
    } catch (err) {
      console.error("Updating account status failed:", err);

      setError(
        en
          ? "Unable to update this account."
          : "Impossible de modifier ce compte."
      );
    }
  }

  function toggleRole(role: Role) {
    setRoles((current) =>
      current.includes(role)
        ? current.filter((item) => item !== role)
        : [...current, role]
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {en ? "Users & permissions" : "Utilisateurs & permissions"}
        </h1>
        <p className={`mt-1 text-sm ${muted}`}>
          {en
            ? "Manage laboratory accounts and their roles."
            : "Gérer les comptes utilisateurs du laboratoire et leurs rôles."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-4 ${card}`}>
          <UsersRound className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>
            {en ? "Total users" : "Total utilisateurs"}
          </p>
          <p className="mt-1 text-2xl font-semibold">{users.length}</p>
        </div>

        <div className={`rounded-xl p-4 ${card}`}>
          <ShieldCheck className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>
            {en ? "Active users" : "Utilisateurs actifs"}
          </p>
          <p className="mt-1 text-2xl font-semibold">
            {users.filter((user) => user.active).length}
          </p>
        </div>

        <div className={`rounded-xl p-4 ${card}`}>
          <UsersRound className="h-5 w-5 text-[#2BA89B]" />
          <p className={`mt-3 text-sm ${muted}`}>
            {en ? "Technicians" : "Techniciens"}
          </p>
          <p className="mt-1 text-2xl font-semibold">
            {users.filter((user) => user.roles.includes("technicien")).length}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <section className={`rounded-xl p-5 ${card}`}>
        <h2 className="mb-4 text-lg font-semibold">
          {en ? "Create user account" : "Créer un compte utilisateur"}
        </h2>

        <form onSubmit={addUser} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span>{en ? "Full name" : "Nom complet"} *</span>
            <input
              className={input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span>Username *</span>
            <input
              className={input}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
              minLength={3}
              maxLength={40}
              autoComplete="off"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span>{en ? "Email address" : "Adresse e-mail"} *</span>
            <input
              type="email"
              className={input}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="off"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span>{en ? "Initial password" : "Mot de passe initial"} *</span>
            <input
              type="password"
              className={input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={12}
              autoComplete="new-password"
            />
            <span className={`block text-xs ${muted}`}>
              {en
                ? "At least 12 characters. User will change it at first login."
                : "12 caractères minimum. L'utilisateur devra le changer à sa première connexion."}
            </span>
          </label>

          <div className="space-y-2 md:col-span-2">
            <span className="text-sm font-medium">
              {en ? "Assigned roles" : "Rôles attribués"} *
            </span>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {availableRoles.map((role) => (
                <label
                  key={role}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${
                    roles.includes(role)
                      ? "border-[#2BA89B] bg-[#2BA89B]/10"
                      : dark
                        ? "border-[#46534f]"
                        : "border-[#d8e2de]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={roles.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="accent-[#1F6E5D]"
                  />
                  {roleLabels[role][language]}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F6E5D] px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
          >
            <Plus className="h-4 w-4" />
            {saving
              ? en
                ? "Creating..."
                : "Création..."
              : en
                ? "Create account"
                : "Créer le compte"}
          </button>
        </form>
      </section>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold">
            {en ? "User directory" : "Annuaire des utilisateurs"}
          </h2>

          <div className="relative sm:w-72">
            <Search
              className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`}
            />
            <input
              className={`${input} pl-9`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={en ? "Search users..." : "Rechercher..."}
            />
          </div>
        </div>

        {loading ? (
          <p className={`py-8 text-center text-sm ${muted}`}>
            {en ? "Loading users..." : "Chargement des utilisateurs..."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className={muted}>
                <tr>
                  <th className="px-3 py-3">{en ? "Name" : "Nom"}</th>
                  <th className="px-3 py-3">Username</th>
                  <th className="px-3 py-3">{en ? "Roles" : "Rôles"}</th>
                  <th className="px-3 py-3">{en ? "Account" : "Compte"}</th>
                  <th className="px-3 py-3">
                    {en ? "First login" : "Première connexion"}
                  </th>
                  <th className="px-3 py-3">{en ? "Action" : "Action"}</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((user) => (
                  <tr
                    key={user.id}
                    className={
                      dark
                        ? "border-t border-[#3d4946]"
                        : "border-t border-[#edf1ef]"
                    }
                  >
                    <td className="px-3 py-3 font-medium">{user.name}</td>
                    <td className="px-3 py-3">{user.username}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded-md bg-[#2BA89B]/10 px-2 py-1 text-xs text-[#2BA89B]"
                          >
                            {roleLabels[role][language]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={user.active ? "text-emerald-600" : "text-red-500"}>
                        {user.active
                          ? en
                            ? "Active"
                            : "Actif"
                          : en
                            ? "Disabled"
                            : "Désactivé"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {user.mustChangePassword
                        ? en
                          ? "Pending"
                          : "En attente"
                        : en
                          ? "Completed"
                          : "Terminé"}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleActive(user)}
                        className="rounded-lg border border-[#2BA89B] px-3 py-1.5 text-xs text-[#2BA89B]"
                      >
                        {user.active
                          ? en
                            ? "Disable"
                            : "Désactiver"
                          : en
                            ? "Activate"
                            : "Activer"}
                      </button>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`px-3 py-8 text-center ${muted}`}>
                      {en ? "No users found." : "Aucun utilisateur trouvé."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}