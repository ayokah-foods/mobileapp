"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { TextInput } from "@/components/common/TextInput";
import {
  acceptAdminStaffInvitation,
  createAdminCountry,
  createAdminStaffInvitation,
  fetchAdminActivity,
  fetchAdminCountries,
  fetchAdminModules,
  fetchAdminShippingProviders,
  fetchAdminStaff,
  fetchAdminUserActivity,
  resendAdminStaffInvitation,
  revokeAdminStaffInvitation,
  updateAdminCountry,
  updateAdminShippingProviders,
  updateAdminStaffActivation,
  updateAdminStaffPermissions,
  type AdminAuditLog,
  type AdminCountry,
  type AdminCountryPayload,
  type AdminModule,
  type AdminModulePermission,
  type AdminShippingProvider,
  type AdminStaff,
  type AdminUserActivityLog,
} from "@/services/adminPlatform";

type PlatformSection = "countries" | "shipping" | "staff" | "activity";

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function dateText(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function emptyModulePermissions(
  modules: AdminModule[],
): AdminModulePermission[] {
  return modules.map((module) => ({
    module: module.key,
    can_view: false,
    can_manage: false,
  }));
}

function PlatformFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Platform & access</p>
        <h2 className="font-heading text-2xl font-bold text-foreground">
          {title}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-muted">{description}</p>
      </header>
      {children}
    </section>
  );
}

const EMPTY_COUNTRY: AdminCountryPayload = {
  name: "",
  code: "",
  iso3: null,
  dial_code: "",
  currency_code: "",
  flag: null,
  is_active: true,
  phone_digits: 10,
  phone_placeholder: null,
};

function AdminCountriesPage() {
  const queryClient = useQueryClient();
  const countriesQuery = useQuery({
    queryKey: ["admin-platform", "countries"],
    queryFn: fetchAdminCountries,
  });
  const [draft, setDraft] = useState<AdminCountryPayload>(EMPTY_COUNTRY);
  const [editingId, setEditingId] = useState<number | null>(null);

  const saveCountry = useMutation({
    mutationFn: () =>
      editingId
        ? updateAdminCountry(editingId, draft)
        : createAdminCountry(draft),
    onSuccess: async () => {
      toast.success(editingId ? "Country updated." : "Country created.");
      setDraft(EMPTY_COUNTRY);
      setEditingId(null);
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "countries"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not save this country.")),
  });

  function editCountry(country: AdminCountry) {
    setDraft({
      name: country.name,
      code: country.code,
      iso3: country.iso3,
      dial_code: country.dial_code,
      currency_code: country.currency_code,
      flag: country.flag,
      is_active: country.is_active,
      phone_digits: country.phone_digits,
      phone_placeholder: country.phone_placeholder,
    });
    setEditingId(country.id);
  }

  function submitCountry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveCountry.mutate();
  }

  const columns: DataTableColumn<AdminCountry>[] = [
    {
      key: "name",
      header: "Country",
      primary: true,
      cell: (country) => (
        <span className="font-semibold">
          {country.flag ? `${country.flag} ` : ""}
          {country.name}
        </span>
      ),
    },
    { key: "code", header: "ISO2", cell: (country) => country.code },
    {
      key: "currency",
      header: "Currency",
      cell: (country) => country.currency_code,
    },
    {
      key: "dial",
      header: "Calling code",
      cell: (country) => country.dial_code,
    },
    {
      key: "status",
      header: "Status",
      cell: (country) => (
        <span
          className={
            country.is_active
              ? "rounded-full bg-stock-high-surface px-3 py-1 text-xs font-semibold text-stock-high"
              : "rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted"
          }
        >
          {country.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "edit",
      header: "Actions",
      cell: (country) => (
        <Button
          type="button"
          variant="outline"
          className="min-h-10 px-3 text-sm"
          onClick={() => editCountry(country)}
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <PlatformFrame
      title="Countries"
      description="Manage the country, currency, calling-code, and phone-format data used across the marketplace. Deactivate countries to stop new selections; existing records remain intact."
    >
      <form
        onSubmit={submitCountry}
        className="grid gap-4 rounded-2xl border border-border bg-background p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <h3 className="font-heading text-lg font-bold sm:col-span-2 lg:col-span-3">
          {editingId ? "Edit country" : "Add a country"}
        </h3>
        <TextInput
          label="Country name"
          value={draft.name}
          required
          maxLength={100}
          onChange={(event) =>
            setDraft((current) => ({ ...current, name: event.target.value }))
          }
        />
        <TextInput
          label="ISO2 code"
          value={draft.code}
          required
          maxLength={2}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              code: event.target.value.toUpperCase(),
            }))
          }
        />
        <TextInput
          label="ISO3 code (optional)"
          value={draft.iso3 ?? ""}
          maxLength={3}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              iso3: event.target.value ? event.target.value.toUpperCase() : null,
            }))
          }
        />
        <TextInput
          label="Calling code"
          value={draft.dial_code}
          required
          placeholder="+234"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              dial_code: event.target.value,
            }))
          }
        />
        <TextInput
          label="Currency code"
          value={draft.currency_code}
          required
          maxLength={3}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              currency_code: event.target.value.toUpperCase(),
            }))
          }
        />
        <TextInput
          label="Flag (optional)"
          value={draft.flag ?? ""}
          maxLength={10}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              flag: event.target.value || null,
            }))
          }
        />
        <TextInput
          label="Phone number digits"
          type="number"
          min={4}
          max={15}
          value={draft.phone_digits}
          required
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              phone_digits: Number(event.target.value),
            }))
          }
        />
        <TextInput
          label="Phone placeholder (optional)"
          value={draft.phone_placeholder ?? ""}
          maxLength={50}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              phone_placeholder: event.target.value || null,
            }))
          }
        />
        <div className="flex items-center">
          <Checkbox
            label="Available for new selections"
            checked={draft.is_active}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                is_active: event.target.checked,
              }))
            }
          />
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
          <Button type="submit" loading={saveCountry.isPending}>
            {editingId ? "Save country" : "Create country"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDraft(EMPTY_COUNTRY);
                setEditingId(null);
              }}
            >
              Cancel editing
            </Button>
          ) : null}
        </div>
      </form>

      <DataTable
        caption="Countries"
        columns={columns}
        rows={countriesQuery.data ?? []}
        getRowKey={(country) => country.id}
        isLoading={countriesQuery.isLoading}
        error={
          countriesQuery.error
            ? errorText(countriesQuery.error, "Could not load countries.")
            : null
        }
        onRetry={() => void countriesQuery.refetch()}
        emptyMessage="No countries have been configured yet."
      />
    </PlatformFrame>
  );
}

function AdminShippingProvidersPage() {
  const queryClient = useQueryClient();
  const providersQuery = useQuery({
    queryKey: ["admin-platform", "shipping-providers"],
    queryFn: fetchAdminShippingProviders,
  });
  const [draftChanges, setDraftChanges] = useState<
    Partial<
      Record<
        AdminShippingProvider["provider"],
        Partial<Pick<AdminShippingProvider, "is_enabled" | "priority_order">>
      >
    >
  >({});
  const draft = (providersQuery.data ?? []).map((provider) => ({
    ...provider,
    ...draftChanges[provider.provider],
  }));

  const saveProviders = useMutation({
    mutationFn: () =>
      updateAdminShippingProviders(
        draft.map(({ provider, is_enabled, priority_order }) => ({
          provider,
          is_enabled,
          priority_order,
        })),
      ),
    onSuccess: async () => {
      toast.success("Shipping provider settings saved.");
      setDraftChanges({});
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "shipping-providers"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not save provider settings.")),
  });

  function updateProvider(
    provider: AdminShippingProvider["provider"],
    patch: Partial<Pick<AdminShippingProvider, "is_enabled" | "priority_order">>,
  ) {
    setDraftChanges((current) => ({
      ...current,
      [provider]: { ...current[provider], ...patch },
    }));
  }

  const columns: DataTableColumn<AdminShippingProvider>[] = [
    {
      key: "provider",
      header: "Provider",
      primary: true,
      cell: (provider) => provider.label,
    },
    {
      key: "credentials",
      header: "Environment credentials",
      cell: (provider) => (
        <span
          className={
            provider.credentials_configured
              ? "text-stock-high"
              : "text-muted"
          }
        >
          {provider.credentials_configured ? "Configured" : "Not configured"}
        </span>
      ),
    },
    {
      key: "enabled",
      header: "Enabled",
      cell: (provider) => (
        <Checkbox
          label={provider.is_enabled ? "Enabled" : "Disabled"}
          checked={provider.is_enabled}
          onChange={(event) =>
            updateProvider(provider.provider, {
              is_enabled: event.target.checked,
            })
          }
        />
      ),
    },
    {
      key: "priority",
      header: "Custom priority",
      cell: (provider) => (
        <TextInput
          aria-label={`${provider.label} custom priority`}
          type="number"
          min={0}
          max={1000}
          value={provider.priority_order ?? ""}
          placeholder="Regional default"
          onChange={(event) =>
            updateProvider(provider.provider, {
              priority_order: event.target.value
                ? Number(event.target.value)
                : null,
            })
          }
        />
      ),
    },
  ];

  return (
    <PlatformFrame
      title="Shipping providers"
      description="Enable or disable providers and optionally set a global fallback priority. If no custom priority is set, existing region-specific routing remains in effect. API credentials stay in server environment configuration and are never displayed here."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background p-5">
        <p className="max-w-2xl text-sm leading-6 text-muted">
          Lower priority numbers are tried first when a custom order is set.
          Providers without a custom priority retain their regional order.
        </p>
        <Button
          type="button"
          loading={saveProviders.isPending}
          disabled={!draft.length}
          onClick={() => saveProviders.mutate()}
        >
          Save provider settings
        </Button>
      </div>
      <DataTable
        caption="Shipping provider settings"
        columns={columns}
        rows={draft}
        getRowKey={(provider) => provider.provider}
        isLoading={providersQuery.isLoading}
        error={
          providersQuery.error
            ? errorText(
                providersQuery.error,
                "Could not load shipping providers.",
              )
            : null
        }
        onRetry={() => void providersQuery.refetch()}
        emptyMessage="No shipping providers are available."
      />
    </PlatformFrame>
  );
}

function PermissionMatrix({
  modules,
  permissions,
  onChange,
}: {
  modules: AdminModule[];
  permissions: AdminModulePermission[];
  onChange: (permissions: AdminModulePermission[]) => void;
}) {
  function setPermission(
    module: AdminModule["key"],
    kind: "can_view" | "can_manage",
    checked: boolean,
  ) {
    const current = new Map(
      permissions.map((permission) => [permission.module, permission]),
    );
    const existing = current.get(module) ?? {
      module,
      can_view: false,
      can_manage: false,
    };
    const updated =
      kind === "can_manage"
        ? { ...existing, can_manage: checked, can_view: checked || existing.can_view }
        : {
            ...existing,
            can_view: checked,
            can_manage: checked ? existing.can_manage : false,
          };
    current.set(module, updated);
    onChange(
      modules.map(
        ({ key }) =>
          current.get(key) ?? {
            module: key,
            can_view: false,
            can_manage: false,
          },
      ),
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="bg-surface text-xs uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3">
              Admin module
            </th>
            <th scope="col" className="px-4 py-3">
              View
            </th>
            <th scope="col" className="px-4 py-3">
              Manage
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {modules.map((module) => {
            const permission = permissions.find(
              (item) => item.module === module.key,
            );
            return (
              <tr key={module.key}>
                <th scope="row" className="px-4 py-2 font-medium">
                  {module.label}
                </th>
                <td className="px-4 py-2">
                  <Checkbox
                    label={`View ${module.label}`}
                    checked={Boolean(
                      permission?.can_view || permission?.can_manage,
                    )}
                    onChange={(event) =>
                      setPermission(
                        module.key,
                        "can_view",
                        event.target.checked,
                      )
                    }
                  />
                </td>
                <td className="px-4 py-2">
                  <Checkbox
                    label={`Manage ${module.label}`}
                    checked={Boolean(permission?.can_manage)}
                    onChange={(event) =>
                      setPermission(
                        module.key,
                        "can_manage",
                        event.target.checked,
                      )
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StaffPermissionsEditor({
  staff,
  modules,
  onSave,
}: {
  staff: AdminStaff;
  modules: AdminModule[];
  onSave: (staffId: number, permissions: AdminModulePermission[]) => void;
}) {
  const [permissions, setPermissions] = useState(staff.permissions);
  return (
    <details className="max-w-2xl">
      <summary className="cursor-pointer rounded-lg border border-border px-3 py-2 font-semibold">
        Edit module access
      </summary>
      <div className="mt-3 space-y-3">
        <PermissionMatrix
          modules={modules}
          permissions={permissions}
          onChange={setPermissions}
        />
        <Button
          type="button"
          variant="outline"
          className="min-h-10 px-3 text-sm"
          onClick={() => onSave(staff.id, permissions)}
        >
          Save permissions
        </Button>
      </div>
    </details>
  );
}

function AdminStaffPage() {
  const queryClient = useQueryClient();
  const modulesQuery = useQuery({
    queryKey: ["admin-platform", "modules"],
    queryFn: fetchAdminModules,
  });
  const staffQuery = useQuery({
    queryKey: ["admin-platform", "staff"],
    queryFn: fetchAdminStaff,
  });
  const [invite, setInvite] = useState({
    email: "",
    first_name: "",
    last_name: "",
  });
  const [invitePermissionChanges, setInvitePermissionChanges] = useState<
    AdminModulePermission[] | null
  >(null);
  const invitePermissions =
    invitePermissionChanges ??
    emptyModulePermissions(modulesQuery.data ?? []);
  const hasInvitePermission = invitePermissions.some(
    (permission) => permission.can_view || permission.can_manage,
  );

  const inviteMutation = useMutation({
    mutationFn: () =>
      createAdminStaffInvitation({
        ...invite,
        email: invite.email.trim(),
        first_name: invite.first_name.trim(),
        last_name: invite.last_name.trim() || null,
        permissions: invitePermissions,
      }),
    onSuccess: async () => {
      toast.success(
        "Resend accepted the invitation email. Ask the recipient to check their inbox and spam folder.",
      );
      setInvite({ email: "", first_name: "", last_name: "" });
      setInvitePermissionChanges(null);
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
    },
    onError: async (error: unknown) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
      toast.error(errorText(error, "Could not send staff invitation."));
    },
  });

  const permissionMutation = useMutation({
    mutationFn: ({
      staffId,
      permissions,
    }: {
      staffId: number;
      permissions: AdminModulePermission[];
    }) => updateAdminStaffPermissions(staffId, permissions),
    onSuccess: async () => {
      toast.success("Staff permissions updated.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not update staff permissions.")),
  });

  const activationMutation = useMutation({
    mutationFn: ({ staffId, active }: { staffId: number; active: boolean }) =>
      updateAdminStaffActivation(staffId, active),
    onSuccess: async () => {
      toast.success("Staff account status updated.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not update the staff account.")),
  });

  const revokeMutation = useMutation({
    mutationFn: revokeAdminStaffInvitation,
    onSuccess: async () => {
      toast.success("Invitation revoked.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not revoke the invitation.")),
  });

  const resendMutation = useMutation({
    mutationFn: resendAdminStaffInvitation,
    onSuccess: async () => {
      toast.success(
        "Resend accepted the invitation email. Ask the recipient to check their inbox and spam folder.",
      );
      await queryClient.invalidateQueries({
        queryKey: ["admin-platform", "staff"],
      });
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not resend the invitation.")),
  });

  function submitInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    inviteMutation.mutate();
  }

  const staffColumns: DataTableColumn<AdminStaff>[] = [
    {
      key: "staff",
      header: "Staff member",
      primary: true,
      cell: (staff) => (
        <div>
          <p className="font-semibold">{staff.name}</p>
          <p className="text-xs text-muted">{staff.email}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (staff) => (staff.is_active ? "Active" : "Disabled"),
    },
    {
      key: "created",
      header: "Joined",
      cell: (staff) => dateText(staff.created_at),
    },
    {
      key: "permissions",
      header: "Permissions",
      cell: (staff) => (
        <StaffPermissionsEditor
          key={`${staff.id}-${staff.permissions
            .map((permission) =>
              `${permission.module}:${Number(permission.can_view)}:${Number(permission.can_manage)}`,
            )
            .join("|")}`}
          staff={staff}
          modules={modulesQuery.data ?? []}
          onSave={(staffId, permissions) =>
            permissionMutation.mutate({ staffId, permissions })
          }
        />
      ),
    },
    {
      key: "actions",
      header: "Account",
      cell: (staff) => (
        <Button
          type="button"
          variant="outline"
          className="min-h-10 px-3 text-sm"
          loading={
            activationMutation.isPending &&
            activationMutation.variables?.staffId === staff.id
          }
          onClick={() =>
            activationMutation.mutate({
              staffId: staff.id,
              active: !staff.is_active,
            })
          }
        >
          {staff.is_active ? "Disable" : "Activate"}
        </Button>
      ),
    },
  ];

  return (
    <PlatformFrame
      title="Staff & permissions"
      description="Invite staff with the least access they need. Admins retain full control; staff invitations create staff accounts only, and module permissions are enforced by the backend."
    >
      <form
        onSubmit={submitInvitation}
        className="space-y-5 rounded-2xl border border-border bg-background p-5"
      >
        <div>
          <h3 className="font-heading text-lg font-bold">Invite staff</h3>
          <p className="mt-1 text-sm text-muted">
            The recipient gets a one-time email link that expires in 48 hours.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput
            label="First name"
            value={invite.first_name}
            required
            maxLength={100}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                first_name: event.target.value,
              }))
            }
          />
          <TextInput
            label="Last name (optional)"
            value={invite.last_name}
            maxLength={100}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                last_name: event.target.value,
              }))
            }
          />
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            value={invite.email}
            required
            onChange={(event) =>
              setInvite((current) => ({ ...current, email: event.target.value }))
            }
          />
        </div>
        <div className="space-y-3">
          <h4 className="font-semibold">Assign module access</h4>
          <PermissionMatrix
            modules={modulesQuery.data ?? []}
            permissions={invitePermissions}
            onChange={setInvitePermissionChanges}
          />
          <p className="text-sm text-muted">
            Select at least one module and grant view or manage access before
            sending an invitation.
          </p>
        </div>
        {modulesQuery.error ? (
          <p role="alert" className="text-sm text-tertiary">
            {errorText(modulesQuery.error, "Could not load admin modules.")}
          </p>
        ) : null}
        <Button
          type="submit"
          loading={inviteMutation.isPending}
          disabled={!modulesQuery.data?.length || !hasInvitePermission}
        >
          Send invitation
        </Button>
      </form>

      <div className="space-y-3">
        <h3 className="font-heading text-lg font-bold">Staff accounts</h3>
        <DataTable
          caption="Staff accounts"
          columns={staffColumns}
          rows={staffQuery.data?.staff ?? []}
          getRowKey={(staff) => staff.id}
          isLoading={staffQuery.isLoading || modulesQuery.isLoading}
          error={
            staffQuery.error
              ? errorText(staffQuery.error, "Could not load staff accounts.")
              : null
          }
          onRetry={() => void staffQuery.refetch()}
          emptyMessage="No staff accounts yet."
        />
      </div>

      <div className="space-y-3">
        <h3 className="font-heading text-lg font-bold">Pending invitations</h3>
        <DataTable
          caption="Pending staff invitations"
          columns={[
            {
              key: "email",
              header: "Invite",
              primary: true,
              cell: (invitation) => (
                <div>
                  <p className="font-semibold">{invitation.email}</p>
                  <p className="text-xs text-muted">
                    {invitation.first_name} {invitation.last_name ?? ""}
                  </p>
                </div>
              ),
            },
            { key: "status", header: "Status", cell: (item) => item.status },
            {
              key: "expires",
              header: "Expires",
              cell: (item) => dateText(item.expires_at),
            },
            {
              key: "actions",
              header: "Actions",
              cell: (item) => (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 px-3 text-sm"
                    loading={
                      resendMutation.isPending &&
                      resendMutation.variables === item.id
                    }
                    onClick={() => resendMutation.mutate(item.id)}
                  >
                    Resend invitation
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 px-3 text-sm"
                    loading={
                      revokeMutation.isPending &&
                      revokeMutation.variables === item.id
                    }
                    onClick={() => revokeMutation.mutate(item.id)}
                  >
                    Revoke
                  </Button>
                </div>
              ),
            },
          ]}
          rows={staffQuery.data?.invitations ?? []}
          getRowKey={(invitation) => invitation.id}
          isLoading={staffQuery.isLoading}
          error={
            staffQuery.error
              ? errorText(staffQuery.error, "Could not load invitations.")
              : null
          }
          onRetry={() => void staffQuery.refetch()}
          emptyMessage="No pending invitations."
        />
      </div>
    </PlatformFrame>
  );
}

function AdminActivityPage() {
  const [page, setPage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const limit = 50;
  const activityQuery = useQuery({
    queryKey: ["admin-platform", "activity", page],
    queryFn: () => fetchAdminActivity(limit, (page - 1) * limit),
  });
  const userActivityQuery = useQuery({
    queryKey: ["admin-platform", "user-activity", userPage],
    queryFn: () => fetchAdminUserActivity(limit, (userPage - 1) * limit),
  });

  const columns: DataTableColumn<AdminAuditLog>[] = [
    {
      key: "actor",
      header: "Administrator",
      primary: true,
      cell: (entry) => (
        <div>
          <p className="font-semibold">{entry.actor_name || "Unavailable"}</p>
          <p className="text-xs text-muted">
            {entry.actor_email || "Account removed"}
          </p>
        </div>
      ),
    },
    { key: "action", header: "Action", cell: (entry) => entry.action },
    { key: "module", header: "Area", cell: (entry) => entry.module },
    {
      key: "resource",
      header: "Endpoint",
      cell: (entry) => <code className="break-all">{entry.resource_path}</code>,
    },
    {
      key: "result",
      header: "Result",
      cell: (entry) => entry.status_code,
    },
    {
      key: "date",
      header: "Time",
      cell: (entry) => dateText(entry.created_at),
    },
  ];

  const userActivityColumns: DataTableColumn<AdminUserActivityLog>[] = [
    {
      key: "user",
      header: "User",
      primary: true,
      cell: (entry) => (
        <div>
          <p className="font-semibold">{entry.user_name || "Unavailable"}</p>
          <p className="text-xs text-muted">
            {entry.user_email || "Account unavailable"}
          </p>
        </div>
      ),
    },
    { key: "activity", header: "Activity", cell: (entry) => entry.activity_type },
    { key: "status", header: "Status", cell: (entry) => entry.status },
    {
      key: "date",
      header: "Time",
      cell: (entry) => dateText(entry.created_at),
    },
  ];

  return (
    <PlatformFrame
      title="Activity logs"
      description="Review admin changes and authenticated user activity. User activity shows identity, event, status, and time only; IP and device details are excluded."
    >
      <div className="space-y-8">
        <section className="space-y-3">
          <h3 className="font-heading text-lg font-bold">Admin changes</h3>
          <DataTable
            caption="Admin activity log"
            columns={columns}
            rows={activityQuery.data?.items ?? []}
            getRowKey={(entry) => entry.id}
            isLoading={activityQuery.isLoading}
            error={
              activityQuery.error
                ? errorText(
                    activityQuery.error,
                    "Could not load admin activity.",
                  )
                : null
            }
            onRetry={() => void activityQuery.refetch()}
            emptyMessage="No admin write activity has been recorded yet."
            pagination={{
              page,
              limit,
              total: activityQuery.data?.total ?? 0,
              onPageChange: setPage,
            }}
          />
        </section>
        <section className="space-y-3">
          <h3 className="font-heading text-lg font-bold">User activity</h3>
          <DataTable
            caption="User activity log"
            columns={userActivityColumns}
            rows={userActivityQuery.data?.items ?? []}
            getRowKey={(entry) => entry.id}
            isLoading={userActivityQuery.isLoading}
            error={
              userActivityQuery.error
                ? errorText(
                    userActivityQuery.error,
                    "Could not load user activity.",
                  )
                : null
            }
            onRetry={() => void userActivityQuery.refetch()}
            emptyMessage="No user activity has been recorded yet."
            pagination={{
              page: userPage,
              limit,
              total: userActivityQuery.data?.total ?? 0,
              onPageChange: setUserPage,
            }}
          />
        </section>
      </div>
    </PlatformFrame>
  );
}

export function AdminPlatformAccessPage({
  section,
}: {
  section: PlatformSection;
}) {
  if (section === "countries") return <AdminCountriesPage />;
  if (section === "shipping") return <AdminShippingProvidersPage />;
  if (section === "staff") return <AdminStaffPage />;
  return <AdminActivityPage />;
}

export function AdminInvitationAcceptancePage({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const acceptInvitation = useMutation({
    mutationFn: () => acceptAdminStaffInvitation(token, password),
    onSuccess: (result) => {
      toast.success(result.detail);
      router.replace("/login");
    },
    onError: (error: unknown) =>
      toast.error(errorText(error, "Could not accept this invitation.")),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    acceptInvitation.mutate();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md space-y-5 rounded-3xl border border-border bg-background p-6 shadow-sm sm:p-8"
      >
        <div>
          <p className="text-sm font-semibold text-primary">Platform & access</p>
          <h1 className="mt-2 font-heading text-2xl font-bold">
            Accept staff invitation
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Choose a password to activate your staff account. The invitation is
            single-use and expires after 48 hours.
          </p>
        </div>
        {!token ? (
          <p role="alert" className="text-sm text-tertiary">
            This invitation link is missing its token. Ask an administrator to
            send a new invitation.
          </p>
        ) : (
          <TextInput
            label="Password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={password}
            required
            onChange={(event) => setPassword(event.target.value)}
            helperText="Use at least 8 characters."
          />
        )}
        <Button
          type="submit"
          fullWidth
          loading={acceptInvitation.isPending}
          disabled={!token}
        >
          Set password and continue
        </Button>
        <a
          href="/login"
          className="block text-center text-sm font-semibold text-primary hover:underline"
        >
          Return to sign in
        </a>
      </form>
    </main>
  );
}
