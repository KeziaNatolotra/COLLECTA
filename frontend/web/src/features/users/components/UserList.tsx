import { useEffect, useState } from "react";
import api from "@/services/api";
import EditUserForm from "./EditUserForm";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface User {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    reference: string | null;
    role: string;
    is_active: boolean;
    created_at: string;
    contribuable?: { reference: string | null } | null;
}

function UserList() {
  const { t, language } = useLanguage();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [search, setSearch] = useState("");
    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError("");
    
            const response = await api.get("/api/users");
    
            setUsers(response.data.users);
        } catch (error: any) {
            console.error(error);
            setError(t("Impossible de récupérer les utilisateurs."));
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        fetchUsers();
    }, []);

    if (loading) {
        return null;
    }

    if (error) {
        return <p>{error}</p>;
    }
    if (selectedUser) {
        return (
            <EditUserForm
                user={selectedUser}
                onSuccess={async () => {
                    setSelectedUser(null);
                    await fetchUsers();
                }}
                onCancel={() => setSelectedUser(null)}
            />
        );
    }
    const handleToggleStatus = async (user: User) => {
        try {
            await api.patch(
                `/api/users/${user.id}/toggle-status`
            );
    
            setUsers((currentUsers) =>
                currentUsers.map((currentUser) =>
                    currentUser.id === user.id
                        ? {
                              ...currentUser,
                              is_active: !currentUser.is_active,
                          }
                        : currentUser
                )
            );
        } catch (error: any) {
            console.error(
                "Erreur lors du changement de statut :",
                error
            );
        
            if (error.response?.status === 403) {
                setError(
                    error.response.data?.message ||
                    t("Vous n'êtes pas autorisé à effectuer cette action.")
                );
            } else {
                setError(
                    t("Impossible de modifier le statut de l'utilisateur.")
                );
            }
        }
    };
    const getRoleLabel = (role: string) => {
        const roles: Record<string, string> = {
            administrateur: "Administrateur",
            responsable_commune: "Responsable commune",
            "responsable_financière": "Responsable financière",
            contribuables: "contribuables",
            agent_collecteur: "Agent collecteur",
        };
    
        return roles[role] ?? role;
    };
    const filteredUsers = users.filter((user) => {
        const searchValue = search.toLowerCase().trim();
    
        return (
            user.nom.toLowerCase().includes(searchValue) ||
            user.prenom.toLowerCase().includes(searchValue) ||
            user.email.toLowerCase().includes(searchValue) ||
            (user.reference ?? user.contribuable?.reference ?? "")
                .toLowerCase()
                .includes(searchValue) ||
            getRoleLabel(user.role)
                .toLowerCase()
                .includes(searchValue)
        );
    });
    return (
        <div>
            <h2>{t("Liste des utilisateurs")}</h2>
            <div>
                <input
                    type="text"
                    placeholder={t("🔎 Rechercher par nom, prénom, référence, email ou rôle...")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>
            {filteredUsers.length === 0 ? (
                <p>
                    {search
                        ? t("Aucun utilisateur ne correspond à votre recherche.")
                        : t("Aucun utilisateur trouvé.")}
                </p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>{t("Référence")}</th>
                            <th>{t("Nom")}</th>
                            <th>{t("Prénom")}</th>
                            <th>{t("Email")}</th>
                            <th>{t("Rôle")}</th>
                            <th>{t("Statut")}</th>
                            <th>{t("Date de création")}</th>
                            <th>{t("Actions")}</th>
                        </tr>
                    </thead>

                    <tbody>
                    {filteredUsers.map((user) => (
                            <tr key={user.id}>
                                <td>{user.id}</td>
                                <td>{user.reference ?? user.contribuable?.reference ?? "—"}</td>
                                <td>{user.nom}</td>
                                <td>{user.prenom}</td>
                                <td>{user.email}</td>
                                <td>{getRoleLabel(user.role)}</td>
                                <td>{user.is_active ? t("Actif") : t("Désactivé")}</td>
                                <td>
                                    {new Date(
                                        user.created_at
                                    ).toLocaleDateString(localeForLanguage(language))}
                                </td>
                                <td>
                                    <button onClick={() => setSelectedUser(user)}>
                                        
                                        {t("✏️ Modifier")}
                                    </button>

                                    <button
                                        onClick={() => handleToggleStatus(user)}
                                    >
                                        {user.is_active ? t("🚫 Désactiver") : "✅ Activer"}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default UserList;