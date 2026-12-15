import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { AccountSwitcher } from "../src/components/account-switcher.tsx";
import { ConnectedAccounts } from "../src/components/connected-accounts.tsx";
import { CookieConsent } from "../src/components/cookie-consent.tsx";
import { DangerConfirm, DangerZone, PendingDeletion } from "../src/components/danger-zone.tsx";
import { DataExportRequest } from "../src/components/data-export-request.tsx";
import { IdentityVerificationFlow } from "../src/components/identity-verification-flow.tsx";
import { InviteMembers } from "../src/components/invite-members.tsx";
import { MembersList } from "../src/components/members-list.tsx";
import { NotificationPreferences } from "../src/components/notification-preferences.tsx";
import { OrgSwitcher } from "../src/components/org-switcher.tsx";
import { OtpVerification } from "../src/components/otp-verification.tsx";
import { PasskeyButton } from "../src/components/passkey-button.tsx";
import { PasskeyManager } from "../src/components/passkey-manager.tsx";
import { PasswordRequirements } from "../src/components/password-requirements.tsx";
import { PermissionsMatrix } from "../src/components/permissions-matrix.tsx";
import { ProfileCard } from "../src/components/profile-card.tsx";
import { ProfileCompleteness } from "../src/components/profile-completeness.tsx";
import { PublishPanel } from "../src/components/publish-panel.tsx";
import { ReauthDialog } from "../src/components/reauth-dialog.tsx";
import { RoleSelect } from "../src/components/role-select.tsx";
import { SaveBar } from "../src/components/save-bar.tsx";
import { SaveStatus } from "../src/components/save-status.tsx";
import { SecretField } from "../src/components/secret-field.tsx";
import { SettingsLayout, SettingsNav } from "../src/components/settings-nav.tsx";
import { SettingsCard, UnsavedChangesBar } from "../src/components/settings-section.tsx";
import { SocialLoginButtons } from "../src/components/social-login-buttons.tsx";
import { SsoDomainPrompt } from "../src/components/sso-domain-prompt.tsx";
import { RecoveryCodes, TwoFactorManage, TwoFactorSetup, defaultTwoFactorMethods } from "../src/components/two-factor-setup.tsx";
import { UserMenu } from "../src/components/user-menu.tsx";
import { VerificationBadge, VerificationCriteria } from "../src/components/verification-badge.tsx";

/* Account, settings and publishing components take every string from labels. */

describe("labels reach every string (a)", () => {
  it("PublishPanel", async () => {
    const user = userEvent.setup();
    render(
      <PublishPanel
        siteUrl="paper.blog"
        defaultValue={{ slug: "hola" }}
        onPublish={() => {}}
        labels={{
          readyHeading: "¿Listo para publicar?",
          continue: "Continuar",
          visibility: { paid: { label: "Miembros de pago" } },
          readableBy: (reach) => `Lo leen: ${reach}.`,
          reviewPublish: "¿Publicar esta entrada?",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "¿Listo para publicar?" })).toBeInTheDocument();
    expect(screen.getByText("Miembros de pago")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("heading", { name: "¿Publicar esta entrada?" })).toBeInTheDocument();
    expect(screen.getByText("Lo leen: everyone.")).toBeInTheDocument();
  });

  it("OtpVerification", () => {
    render(
      <OtpVerification
        channel="email"
        destination="m••@x.es"
        onUseAnotherMethod={() => {}}
        labels={{ label: "Código", sentTo: (_c, d) => <>Enviamos un código a {d}</>, useAnotherMethod: "Usar otro método" }}
      />,
    );
    expect(screen.getByText(/Enviamos un código a/)).toHaveTextContent("Enviamos un código a m••@x.es");
    expect(screen.getByRole("button", { name: "Usar otro método" })).toBeInTheDocument();
  });

  it("TwoFactorSetup, RecoveryCodes and TwoFactorManage", () => {
    const { unmount } = render(
      <TwoFactorSetup
        secret="JBSWY3DPEHPK3PXP"
        recoveryCodes={["a"]}
        methods={defaultTwoFactorMethods}
        labels={{
          titles: { method: "Elige cómo verificar" },
          methods: { app: { label: "App de autenticación" } },
          step: (c, t) => `Paso ${c} de ${t}`,
          continue: "Continuar",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Elige cómo verificar" })).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 4")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /App de autenticación/ })).toBeInTheDocument();
    unmount();

    render(<RecoveryCodes codes={["x1"]} labels={{ list: "Códigos", download: "Descargar" }} />);
    expect(screen.getByRole("list", { name: "Códigos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descargar" })).toBeInTheDocument();

    render(
      <TwoFactorManage
        methods={[{ id: "1", label: "App", kind: "app" }]}
        recoveryCodesLeft={2}
        labels={{ on: "La verificación en dos pasos está activada", codesLow: (n) => `Te quedan ${n} códigos.` }}
      />,
    );
    expect(screen.getByText("La verificación en dos pasos está activada")).toBeInTheDocument();
    expect(screen.getByText("Te quedan 2 códigos.")).toBeInTheDocument();
  });

  it("IdentityVerificationFlow", () => {
    render(
      <IdentityVerificationFlow
        provider="Veriff"
        labels={{
          chooseDocument: "Elige tu documento",
          documents: { passport: { label: "Pasaporte" } },
          step: (c, t) => `Paso ${c} de ${t}`,
          provider: (name) => `Tus fotos van a ${name}.`,
          continue: "Continuar",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Elige tu documento" })).toBeInTheDocument();
    expect(screen.getByText("Pasaporte")).toBeInTheDocument();
    expect(screen.getByText("Tus fotos van a Veriff.")).toBeInTheDocument();
    expect(screen.getByText(/^Paso 1 de/)).toBeInTheDocument();
  });

  it("MembersList, InviteMembers and RoleSelect", () => {
    render(
      <MembersList
        roles={[{ value: "admin", label: "Admin" }]}
        members={[{ id: "1", email: "a@x.es", role: "admin", owner: true }, { id: "2", email: "b@x.es", role: "admin", status: "invited" }]}
        labels={{ owner: "Propietaria", invited: "Invitada", summary: (_a, a, _p, p) => `${a} miembro, ${p} invitación` }}
      />,
    );
    expect(screen.getByText("Propietaria")).toBeInTheDocument();
    expect(screen.getByText("Invitada")).toBeInTheDocument();
    expect(screen.getByText("1 miembro, 1 invitación")).toBeInTheDocument();

    render(<InviteMembers roles={[{ value: "admin", label: "Admin" }]} labels={{ emails: "Correos", role: "Rol", send: "Enviar invitación" }} />);
    expect(screen.getByText("Correos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar invitación" })).toBeInTheDocument();

    render(<RoleSelect roles={[{ value: "a", label: "A" }]} labels={{ placeholder: "Elige un rol" }} />);
    expect(screen.getByText("Elige un rol")).toBeInTheDocument();
  });

  it("PasskeyManager, DataExportRequest and ConnectedAccounts", () => {
    render(<PasskeyManager passkeys={[]} onAdd={() => {}} labels={{ emptyTitle: "Aún no hay llaves", add: "Añadir llave" }} />);
    expect(screen.getByText("Aún no hay llaves")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Añadir llave" })).toBeInTheDocument();

    render(<DataExportRequest onRequest={() => {}} labels={{ idleTitle: "Descarga tus datos", request: "Pedir exportación", archive: () => "Un zip." }} />);
    expect(screen.getByText("Descarga tus datos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pedir exportación" })).toBeInTheDocument();

    render(
      <ConnectedAccounts
        accounts={[{ id: "github", name: "GitHub", connected: false }]}
        onConnect={() => {}}
        labels={{ connect: "Conectar", connectName: (n) => `Conectar ${n}`, notConnected: "Sin conectar" }}
      />,
    );
    expect(screen.getByRole("button", { name: "Conectar GitHub" })).toHaveTextContent("Conectar");
    expect(screen.getByText("Sin conectar")).toBeInTheDocument();
  });

  it("VerificationBadge and VerificationCriteria", () => {
    render(<VerificationBadge kind="email" labels={{ verified: { email: "Correo confirmado" } }} />);
    expect(screen.getByText("Correo confirmado")).toBeInTheDocument();
    render(<VerificationBadge level={2} of={3} labels={{ level: (r, o) => `Nivel ${r} de ${o}` }} />);
    expect(screen.getByText("Nivel 2 de 3")).toBeInTheDocument();
    render(
      <VerificationCriteria
        caption="Criterios"
        criteria={[{ level: 1, criterion: "Registro", status: "met" }]}
        labels={{ level: "Nivel", status: { met: "Cumplido" }, levelN: (n) => `Nivel ${n}` }}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Nivel" })).toBeInTheDocument();
    expect(screen.getByText("Cumplido")).toBeInTheDocument();
    expect(screen.getByText("Nivel 1")).toBeInTheDocument();
  });

  it("ReauthDialog", () => {
    render(<ReauthDialog open action="borrar la cuenta" labels={{ title: "Confirma que eres tú", password: (a) => `Para ${a}, escribe tu contraseña.`, confirm: "Confirmar" }} />);
    expect(screen.getByRole("heading", { name: "Confirma que eres tú" })).toBeInTheDocument();
    expect(screen.getByText("Para borrar la cuenta, escribe tu contraseña.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeInTheDocument();
  });

  it("SsoDomainPrompt", () => {
    render(<SsoDomainPrompt labels={{ workEmail: "Correo del trabajo", continue: "Continuar con SSO" }} />);
    expect(screen.getByLabelText("Correo del trabajo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar con SSO" })).toBeInTheDocument();
  });

  it("ProfileCompleteness, ProfileCard and SecretField", () => {
    render(
      <ProfileCompleteness
        items={[{ id: "a", label: "Foto", done: false }, { id: "b", label: "Bio", done: true }]}
        labels={{ title: "Completa tu perfil", stepsLeft: (n) => `Queda ${n} paso`, complete: (p) => `${p} completo` }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Completa tu perfil" })).toBeInTheDocument();
    expect(screen.getByText("Queda 1 paso")).toBeInTheDocument();
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toMatch(/^50\s?% completo$/);

    render(<ProfileCard name="Inés" location="Valencia" onReport={() => {}} labels={{ livesIn: (l) => `Vive en ${l}`, report: "Denunciar perfil" }} />);
    expect(screen.getByText("Vive en Valencia")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Denunciar perfil" })).toBeInTheDocument();

    render(<SecretField value="sk_live_123456789abcdef" label="Clave" labels={{ show: (l) => `Mostrar ${l}`, copy: (l) => `Copiar ${l}` }} />);
    expect(screen.getByRole("button", { name: "Mostrar Clave" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar Clave" })).toBeInTheDocument();
  });

  it("AccountSwitcher, OrgSwitcher and UserMenu name their triggers", () => {
    render(<AccountSwitcher trigger="avatar" value="1" accounts={[{ id: "1", name: "Inés" }]} labels={{ trigger: (n) => `Cambiar de cuenta (${n})` }} />);
    expect(screen.getByRole("button", { name: "Cambiar de cuenta (Inés)" })).toBeInTheDocument();
    render(<OrgSwitcher value="a" organizations={[{ id: "a", name: "Acme" }]} labels={{ noun: "equipo", trigger: (noun, c) => `Cambiar ${noun}: ${c}` }} />);
    expect(screen.getByRole("combobox", { name: "Cambiar equipo: Acme" })).toBeInTheDocument();
    render(<UserMenu user={{ name: "Inés" }} labels={{ trigger: (n) => `Menú de ${n}` }} />);
    expect(screen.getByRole("button", { name: "Menú de Inés" })).toBeInTheDocument();
  });

  it("UserMenu translates Theme and Sign out", async () => {
    const user = userEvent.setup();
    render(<UserMenu user={{ name: "Inés" }} onSignOut={() => {}} labels={{ theme: "Tema", signOut: "Cerrar sesión" }} />);
    await user.click(screen.getByRole("button"));
    expect(await screen.findByRole("menuitem", { name: "Cerrar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Tema" })).toBeInTheDocument();
  });

  it("PermissionsMatrix", () => {
    render(
      <PermissionsMatrix
        roles={[{ id: "admin", label: "Admin" }]}
        groups={[{ id: "orders", label: "Pedidos", permissions: [{ id: "orders.export", label: "Exportar" }] }]}
        labels={{ caption: "Permisos por rol" }}
      />,
    );
    expect(screen.getByRole("table", { name: "Permisos por rol" })).toBeInTheDocument();
  });

  it("DangerZone, DangerConfirm and PendingDeletion", async () => {
    const user = userEvent.setup();
    render(
      <DangerZone labels={{ title: "Zona peligrosa" }}>
        <DangerConfirm label="Borrar" title="¿Borrar?" confirmText="BORRAR" labels={{ cancel: "Cancelar", typeToConfirm: (t) => <>Escribe {t} para confirmar</> }} />
      </DangerZone>,
    );
    expect(screen.getByRole("heading", { name: "Zona peligrosa" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Borrar" }));
    expect(await screen.findByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    expect(screen.getByText(/Escribe/)).toHaveTextContent("Escribe BORRAR para confirmar");

    render(<PendingDeletion date={new Date(Date.UTC(2027, 0, 14))} onCancel={() => {}} labels={{ willBeDeleted: (s, d) => `${s}: se borra el ${d}.`, subject: "Tu cuenta", cancel: "Anular" }} />);
    expect(screen.getByText(/^Tu cuenta: se borra el/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anular" })).toBeInTheDocument();
  });

  it("SettingsCard, UnsavedChangesBar, SaveBar and SaveStatus", () => {
    render(<SettingsCard dirty onSave={() => {}} onDiscard={() => {}} labels={{ unsaved: "Cambios sin guardar", discard: "Descartar", save: "Guardar" }} />);
    expect(screen.getByText("Cambios sin guardar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();

    render(<UnsavedChangesBar open onSave={() => {}} labels={{ region: "Barra de cambios", save: "Guardar cambios" }} />);
    expect(screen.getByRole("region", { name: "Barra de cambios" })).toBeInTheDocument();

    render(<SaveBar open guard="none" labels={{ message: "Hay cambios", save: "Guardar ya" }} />);
    expect(screen.getByRole("region", { name: "Hay cambios" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar ya" })).toBeInTheDocument();

    render(<SaveStatus status="error" onRetry={() => {}} labels={{ error: "No se pudo guardar", retry: "Reintentar" }} />);
    expect(screen.getByText("No se pudo guardar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });

  it("PasskeyButton, SocialLoginButtons and PasswordRequirements", () => {
    render(<PasskeyButton labels={{ signIn: "Entrar con llave de acceso" }} />);
    expect(screen.getByRole("button", { name: "Entrar con llave de acceso" })).toBeInTheDocument();

    render(<SocialLoginButtons providers={[{ id: "google", name: "Google", lastUsed: true }]} labels={{ continueWith: (n) => `Continuar con ${n}`, lastUsed: "Último usado", group: "Entrar con" }} />);
    expect(screen.getByRole("group", { name: "Entrar con" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continuar con Google/ })).toBeInTheDocument();
    expect(screen.getByText("Último usado")).toBeInTheDocument();

    render(<PasswordRequirements password="" labels={{ rules: { length: "Al menos 12 caracteres" } }} />);
    expect(screen.getByText("Al menos 12 caracteres")).toBeInTheDocument();
  });

  it("SettingsNav, SettingsLayout, NotificationPreferences and CookieConsent", () => {
    render(
      <SettingsNav searchable groups={[{ items: [{ id: "a", label: "Cuenta" }] }]} labels={{ nav: "Ajustes", search: "Buscar ajustes" }} />,
    );
    expect(screen.getByRole("navigation", { name: "Ajustes" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Buscar ajustes" })).toBeInTheDocument();

    render(<SettingsLayout nav={null} showContent onBack={() => {}} labels={{ back: "Volver" }} />);
    expect(screen.getByRole("button", { name: "Volver" })).toBeInTheDocument();

    render(
      <NotificationPreferences
        groups={[{ id: "g", label: "Cuenta", topics: [{ id: "t", label: "Avisos" }] }]}
        labels={{ channels: { email: "Correo" } }}
      />,
    );
    expect(screen.getAllByText("Correo").length).toBeGreaterThan(0);

    render(<CookieConsent position="inline" categories={[{ id: "n", label: "Necesarias", required: true }]} labels={{ title: "Cookies en este sitio", accept: "Aceptar todo", reject: "Rechazar todo" }} />);
    expect(screen.getByRole("heading", { name: "Cookies en este sitio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rechazar todo" })).toBeInTheDocument();
  });
});
