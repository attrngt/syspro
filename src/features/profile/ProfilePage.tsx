import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/ui/PageHeader";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useSession } from "../auth/useSession";
import { useSubscribePush } from "../notifications/usePushSubscription";
import { useChangePassword } from "./useProfileActions";
import { InstallGuide } from "./InstallGuide";

export function ProfilePage() {
  const { profile, signOut } = useSession();
  const subscribePushMutation = useSubscribePush();
  const changePasswordMutation = useChangePassword();

  const [newPassword, setNewPassword] = useState("");
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdOk, setPwdOk] = useState(false);
  const navigate = useNavigate();

  async function handleSignOut() {
    const isAdmin = profile?.role === "admin";
    await signOut();
    navigate(isAdmin ? "/admin/login" : "/login");
  }

  function handleEnablePush() {
    setPushMsg(null);
    subscribePushMutation.mutate(undefined, {
      onSuccess: () => setPushMsg("Notifikasi perangkat berhasil diaktifkan."),
      onError: (err) => setPushMsg(err.message),
    });
  }

  function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    setPwdOk(false);
    if (newPassword.length < 8) {
      setPwdMsg("Password baru minimal 8 karakter.");
      return;
    }
    changePasswordMutation.mutate(newPassword, {
      onSuccess: () => {
        setPwdOk(true);
        setPwdMsg("Password berhasil diperbarui.");
        setNewPassword("");
      },
      onError: (err) => setPwdMsg(err.message),
    });
  }

  const roleLabel = profile?.role === 'admin' ? 'Admin' : profile?.role === 'dosen' ? 'Dosen' : 'Mahasiswa'
  const initial = (profile?.nama ?? '?').trim().charAt(0).toUpperCase()

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Profil & Pengaturan" />

      <section className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-neutral-900 text-lg font-bold text-white">
          {initial}
        </span>
        <div className="min-w-0">
          <div className="truncate font-semibold text-neutral-900">{profile?.nama}</div>
          <div className="text-sm text-neutral-500">{roleLabel}</div>
        </div>
      </section>

      {/* Aktifkan Notifikasi Eksplisit (PRD 4.5 & 11.10) */}
      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Notifikasi Perangkat (Web Push)</h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            Terima pemberitahuan pengingat dan perubahan mode kuliah langsung di perangkat ini.
          </p>
        </div>
        {pushMsg && (
          <Alert variant={subscribePushMutation.isError ? 'error' : 'success'}>{pushMsg}</Alert>
        )}
        <Button
          type="button"
          onClick={handleEnablePush}
          loading={subscribePushMutation.isPending}
          className="w-full sm:w-auto"
        >
          Aktifkan notifikasi
        </Button>
      </section>

      {/* Panduan Instal PWA (PRD 4.5) */}
      <InstallGuide />

      {/* Ganti Password (PRD 4.5) */}
      <form onSubmit={handlePasswordSubmit} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">Ganti Password</h2>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          label="Password Baru (minimal 8 karakter)"
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        {pwdMsg && (
          <Alert variant={pwdOk ? 'success' : 'error'}>{pwdMsg}</Alert>
        )}
        <Button
          type="submit"
          variant="outline"
          loading={changePasswordMutation.isPending}
          className="w-full sm:w-auto"
        >
          Simpan Password Baru
        </Button>
      </form>

      <Button
        type="button"
        variant="outline"
        onClick={() => void handleSignOut()}
        className="w-full border-rose-300 text-rose-700 hover:bg-rose-50"
      >
        Keluar dari Akun
      </Button>
    </div>
  );
}
