"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  ShieldAlert,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import {
  PASSWORD_MIN_LENGTH,
  USERNAME_ALLOWED_DESCRIPTION,
  evaluatePasswordStrength,
  normalizeUsername,
  validateFullName,
  validatePasswordPolicy,
  validateUsernameFormat,
} from "@/lib/validation";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

export function AccountSettings() {
  const router = useRouter();
  const { user, setUser, settings, notify } = useApp();
  const { data: activeAuthSession, refetch: refetchAuthSession } = useSession();

  // --- Profile Editing State ---
  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(
    user?.displayUsername || user?.username || ""
  );
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [usernameAvailability, setUsernameAvailability] = useState({
    checkedFor: "",
    state: "idle",
    message: "",
  });

  // --- Password Change State ---
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFormError, setPasswordFormError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // --- Sessions State ---
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionsError, setSessionsError] = useState("");
  const [sessionBusyKey, setSessionBusyKey] = useState("");

  // --- Account Deletion Modal State ---
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const fetchSessionsData = useCallback(async () => {
    const res = await authClient.listSessions();
    if (res?.error) {
      return {
        error:
          res.error.code === "SESSION_NOT_FRESH"
            ? "Sign in again to view and manage other device sessions."
            : res.error.message || "Unable to load active sessions.",
        sessions: [],
      };
    }
    return {
      error: "",
      sessions: Array.isArray(res?.data) ? res.data : [],
    };
  }, []);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionsError("");
    try {
      const result = await fetchSessionsData();
      setSessionsError(result.error);
      setSessions(result.sessions);
    } catch {
      setSessionsError("Unable to load active sessions.");
    } finally {
      setLoadingSessions(false);
    }
  }, [fetchSessionsData]);

  useEffect(() => {
    let cancelled = false;
    fetchSessionsData()
      .then((result) => {
        if (cancelled) return;
        setSessionsError(result.error);
        setSessions(result.sessions);
      })
      .catch(() => {
        if (!cancelled) setSessionsError("Unable to load active sessions.");
      })
      .finally(() => {
        if (!cancelled) setLoadingSessions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchSessionsData]);

  const trimmedUsername = username.trim();
  const currentNormalizedUsername = normalizeUsername(
    user?.username || user?.displayUsername || ""
  );
  const isUsernameChanged =
    Boolean(trimmedUsername) &&
    normalizeUsername(trimmedUsername) !== currentNormalizedUsername;
  const liveUsernameFormatError = isUsernameChanged
    ? validateUsernameFormat(trimmedUsername)
    : null;

  // Debounced availability check when user edits username to a new value
  useEffect(() => {
    if (!isUsernameChanged || liveUsernameFormatError) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await authClient.isUsernameAvailable({
          username: trimmedUsername,
        });
        if (cancelled) return;
        setUsernameAvailability(
          res?.data?.available
            ? {
                checkedFor: trimmedUsername,
                state: "available",
                message: "Username is available.",
              }
            : {
                checkedFor: trimmedUsername,
                state: "taken",
                message: "This username is unavailable.",
              }
        );
      } catch {
        if (!cancelled) {
          setUsernameAvailability({
            checkedFor: trimmedUsername,
            state: "idle",
            message: "",
          });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isUsernameChanged, liveUsernameFormatError, trimmedUsername]);

  const usernameStatus = !isUsernameChanged
    ? { state: "idle", message: "" }
    : liveUsernameFormatError
    ? { state: "invalid", message: liveUsernameFormatError }
    : usernameAvailability.checkedFor === trimmedUsername
    ? usernameAvailability
    : { state: "checking", message: "Checking availability..." };

  const createdDateKey = user?.createdAt
    ? toDateKeyInTimezone(user.createdAt, settings.timezone)
    : null;
  const formattedCreatedAt = createdDateKey
    ? formatDisplayDate(createdDateKey, settings.dateFormat)
    : "—";

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;

    const errors = {};
    const nameErr = validateFullName(name);
    if (nameErr) errors.name = nameErr;

    const usernameErr = validateUsernameFormat(username);
    if (usernameErr) errors.username = usernameErr;

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      return;
    }

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const currentNormalized = normalizeUsername(
      user?.username || user?.displayUsername || ""
    );

    if (
      trimmedName === (user?.name || "") &&
      normalizeUsername(trimmedUsername) === currentNormalized &&
      trimmedUsername === (user?.displayUsername || user?.username || "")
    ) {
      notify("No profile changes to save.");
      return;
    }

    setSavingProfile(true);
    setProfileError("");
    setProfileErrors({});

    try {
      const res = await authClient.updateUser({
        name: trimmedName,
        username: trimmedUsername,
      });

      if (res?.error) {
        setProfileError(res.error.message || "Unable to update profile.");
        setSavingProfile(false);
        return;
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: trimmedName,
              username: normalizeUsername(trimmedUsername),
              displayUsername: trimmedUsername,
            }
          : prev
      );
      await refetchAuthSession();
      router.refresh();
      notify("Account profile updated.");
    } catch {
      setProfileError("Unable to update profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (changingPassword) return;

    const errors = {};
    if (!currentPassword) {
      errors.currentPassword = "Current password is required.";
    }
    const newPassErr = validatePasswordPolicy(newPassword);
    if (newPassErr) {
      errors.newPassword = newPassErr;
    } else if (newPassword === currentPassword) {
      errors.newPassword =
        "New password must be different from your current password.";
    }
    if (confirmNewPassword !== newPassword) {
      errors.confirmNewPassword = "Passwords do not match.";
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setChangingPassword(true);
    setPasswordFormError("");
    setPasswordErrors({});

    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (res?.error) {
        setPasswordFormError(
          res.error.message || "Unable to change password. Check your current password."
        );
        setChangingPassword(false);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      await Promise.all([refetchAuthSession(), loadSessions()]);
      notify("Password updated and older sessions signed out.");
    } catch {
      setPasswordFormError("Unable to change password right now.");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOutCurrent = async () => {
    if (sessionBusyKey) return;
    setSessionBusyKey("current");
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.replace("/");
            router.refresh();
          },
        },
      });
    } catch {
      notify("Failed to sign out.", "error");
      setSessionBusyKey("");
    }
  };

  const handleRevokeOneSession = async (token, id) => {
    if (sessionBusyKey) return;
    setSessionBusyKey(id);
    try {
      const res = await authClient.revokeSession({ token });
      if (res?.error) {
        notify(res.error.message || "Failed to revoke session.", "error");
      } else {
        notify("Session revoked.");
        await loadSessions();
      }
    } catch {
      notify("Failed to revoke session.", "error");
    } finally {
      setSessionBusyKey("");
    }
  };

  const handleRevokeOtherSessions = async () => {
    if (sessionBusyKey) return;
    setSessionBusyKey("others");
    try {
      const res = await authClient.revokeOtherSessions();
      if (res?.error) {
        notify(res.error.message || "Failed to sign out other devices.", "error");
      } else {
        notify("Signed out from all other devices.");
        await loadSessions();
      }
    } catch {
      notify("Failed to sign out other devices.", "error");
    } finally {
      setSessionBusyKey("");
    }
  };

  const handleRevokeAllSessions = async () => {
    if (sessionBusyKey) return;
    setSessionBusyKey("all");
    try {
      const res = await authClient.revokeSessions();
      if (res?.error) {
        notify(res.error.message || "Failed to revoke all sessions.", "error");
        setSessionBusyKey("");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      notify("Failed to revoke all sessions.", "error");
      setSessionBusyKey("");
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deletingAccount) return;

    if (!deletePassword) {
      setDeleteError("Enter your current password to confirm deletion.");
      return;
    }
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Type "DELETE" to permanently remove your account.');
      return;
    }

    setDeletingAccount(true);
    setDeleteError("");

    try {
      const res = await authClient.deleteUser({
        password: deletePassword,
      });

      if (res?.error) {
        setDeleteError(
          res.error.message || "Unable to delete account. Verify your password."
        );
        setDeletingAccount(false);
        return;
      }

      setDeleteModalOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setDeleteError("Unable to delete account right now.");
      setDeletingAccount(false);
    }
  };

  const newPassStrength = evaluatePasswordStrength(newPassword);
  const currentSessionId = activeAuthSession?.session?.id;

  return (
    <div id="account" className="space-y-6">
      {/* Profile & Account Details */}
      <Card>
        <CardHeader
          title="Account Profile"
          subtitle="Manage your display name and unique username"
          action={<Badge>Member since {formattedCreatedAt}</Badge>}
        />

        <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
          {profileError && (
            <div className="rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3.5 py-2.5 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {profileError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="account-name"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Full name
              </label>
              <input
                id="account-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (profileErrors.name) {
                    setProfileErrors((prev) => ({ ...prev, name: null }));
                  }
                }}
                className={INPUT_CLASS}
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
                  {profileErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="account-username"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Username
              </label>
              <input
                id="account-username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (profileErrors.username) {
                    setProfileErrors((prev) => ({ ...prev, username: null }));
                  }
                }}
                className={INPUT_CLASS}
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {USERNAME_ALLOWED_DESCRIPTION}
              </p>
              {profileErrors.username ? (
                <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
                  {profileErrors.username}
                </p>
              ) : usernameStatus.message ? (
                <p
                  className={`mt-1 text-xs flex items-center gap-1 ${
                    usernameStatus.state === "available"
                      ? "text-[var(--accent-green-text)]"
                      : usernameStatus.state === "checking"
                      ? "text-[var(--text-secondary)]"
                      : "text-[#C84B7F] dark:text-[#F7A6CA]"
                  }`}
                >
                  {usernameStatus.state === "available" && (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>{usernameStatus.message}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="account-email"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="account-email"
                type="email"
                value={user?.email || ""}
                disabled
                readOnly
                className={`${INPUT_CLASS} opacity-75 cursor-not-allowed`}
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Email changes are disabled until email verification is available.
              </p>
            </div>

            <div className="flex items-end justify-start sm:justify-end">
              <Button
                type="submit"
                disabled={savingProfile || usernameStatus.state === "taken"}
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <UserIcon className="h-4 w-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Password Management */}
      <Card>
        <CardHeader
          title="Change Password"
          subtitle={`Use at least ${PASSWORD_MIN_LENGTH} characters; changing your password signs out older sessions`}
        />

        <form onSubmit={handleChangePassword} noValidate className="space-y-4">
          {passwordFormError && (
            <div className="rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3.5 py-2.5 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {passwordFormError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Current password
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (passwordErrors.currentPassword) {
                      setPasswordErrors((p) => ({ ...p, currentPassword: null }));
                    }
                  }}
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((p) => !p)}
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
                  {passwordErrors.currentPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordErrors.newPassword) {
                      setPasswordErrors((p) => ({ ...p, newPassword: null }));
                    }
                  }}
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {newPassword.length > 0 && (
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Strength: <strong>{newPassStrength.label}</strong>
                </p>
              )}
              {passwordErrors.newPassword && (
                <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
                  {passwordErrors.newPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Confirm new password
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirmNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    if (passwordErrors.confirmNewPassword) {
                      setPasswordErrors((p) => ({
                        ...p,
                        confirmNewPassword: null,
                      }));
                    }
                  }}
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmNewPassword((p) => !p)}
                  aria-label={
                    showConfirmNewPassword
                      ? "Hide confirm new password"
                      : "Show confirm new password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showConfirmNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordErrors.confirmNewPassword && (
                <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
                  {passwordErrors.confirmNewPassword}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={changingPassword}>
              {changingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Update Password</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {/* Active Sessions */}
      <Card>
        <CardHeader
          title="Sessions & Devices"
          subtitle="Manage your current and active login sessions"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSignOutCurrent}
                disabled={Boolean(sessionBusyKey)}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRevokeOtherSessions}
                disabled={Boolean(sessionBusyKey)}
              >
                Sign out other devices
              </Button>
              <Button
                variant="subtleDanger"
                size="sm"
                onClick={handleRevokeAllSessions}
                disabled={Boolean(sessionBusyKey)}
              >
                Logout everywhere
              </Button>
            </div>
          }
        />

        {loadingSessions ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Loading active sessions...
          </p>
        ) : sessionsError ? (
          <p className="text-xs text-[var(--text-secondary)]">{sessionsError}</p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            No active session details available.
          </p>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((item) => {
              const isCurrent = item.id === currentSessionId;
              const createdKey = item.createdAt
                ? toDateKeyInTimezone(item.createdAt, settings.timezone)
                : null;
              const createdLabel = createdKey
                ? formatDisplayDate(createdKey, settings.dateFormat)
                : "";

              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] px-3.5 py-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] flex items-center justify-center shrink-0">
                      <Laptop className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[320px]">
                          {item.userAgent || "Web Browser Session"}
                        </p>
                        {isCurrent && (
                          <Badge className="bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25">
                            Current Session
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        IP: {item.ipAddress || "Unavailable"}
                        {createdLabel ? ` • Started ${createdLabel}` : ""}
                      </p>
                    </div>
                  </div>

                  {!isCurrent && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(sessionBusyKey)}
                      onClick={() => handleRevokeOneSession(item.token, item.id)}
                    >
                      {sessionBusyKey === item.id ? "Revoking..." : "Revoke"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Danger Zone */}
      <Card className="border-[#E5486D]/35">
        <CardHeader
          title="Danger Zone"
          subtitle="Permanently delete your account and all personal study records"
          action={
            <Badge className="bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)] border-[var(--accent-pink)]/25">
              <ShieldAlert className="h-3 w-3" />
              Irreversible
            </Badge>
          }
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[var(--accent-pink)]/8 border border-[var(--accent-pink)]/25 p-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Delete Study Planner Account
            </p>
            <p className="text-xs text-[var(--text-secondary)] max-w-xl">
              Permanently deletes your profile, active sessions, subjects, tasks, settings, and streak history from the database.
            </p>
          </div>

          <Button
            variant="danger"
            onClick={() => {
              setDeletePassword("");
              setDeleteConfirmText("");
              setDeleteError("");
              setDeleteModalOpen(true);
            }}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete Account</span>
          </Button>
        </div>
      </Card>

      {/* Reauthentication & Deletion Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => !deletingAccount && setDeleteModalOpen(false)}
        title="Delete Account Permanently"
        subtitle="Reauthenticate with your current password to confirm."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-[var(--accent-pink)]/10 border border-[var(--accent-pink)]/25 p-3">
            <AlertTriangle className="h-5 w-5 text-[var(--accent-pink-text)] shrink-0 mt-0.5" />
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              This action permanently erases your account, subjects, tasks, preferences, and streak records. It cannot be undone.
            </p>
          </div>

          {deleteError && (
            <div className="rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3 py-2 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {deleteError}
            </div>
          )}

          <div>
            <label
              htmlFor="delete-account-password"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Current password
            </label>
            <div className="relative">
              <input
                id="delete-account-password"
                type={showDeletePassword ? "text" : "password"}
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                className={`${INPUT_CLASS} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowDeletePassword((p) => !p)}
                aria-label={
                  showDeletePassword ? "Hide password" : "Show password"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showDeletePassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="delete-confirm-phrase"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Type <span className="font-mono">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm-phrase"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={deletingAccount}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={deletingAccount}>
              {deletingAccount ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete My Account</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
