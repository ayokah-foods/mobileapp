"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  type CustomerAddress,
} from "@/services/customerAddresses";

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Something went wrong. Please try again.";
}

function formatAddress(address: CustomerAddress) {
  return [
    address.address_line,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
}

function AddressDialog({
  editing,
  hasAddresses,
  onClose,
}: Readonly<{
  editing: CustomerAddress | null;
  hasAddresses: boolean;
  onClose: () => void;
}>) {
  const queryClient = useQueryClient();
  const [place, setPlace] = useState<GooglePlaceAddress | null>(null);
  const [name, setName] = useState(editing?.recipient_name ?? "");
  const [phone, setPhone] = useState(editing?.phone ?? "");
  const [isDefault, setIsDefault] = useState(false);

  const save = useMutation({
    mutationFn: () => {
      const contact = { recipient_name: name.trim(), phone: phone.trim() };
      if (editing) return updateCustomerAddress(editing.id, contact);
      if (!place) throw new Error("Choose an address from the suggestions.");
      return createCustomerAddress(place, contact, isDefault);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["customer-addresses"],
      });
      toast.success(editing ? "Address updated" : "Address saved");
      onClose();
    },
    onError: (error) =>
      toast.error(
        error instanceof Error && !axios.isAxiosError(error)
          ? error.message
          : errorText(error),
      ),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-dialog-title"
        className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-background p-5 sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="address-dialog-title"
            className="font-heading text-xl font-bold"
          >
            {editing ? "Edit address" : "Add address"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {editing ? (
          <p className="rounded-2xl bg-surface p-3 text-sm text-muted">
            {formatAddress(editing)}
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Address</p>
            <GooglePlaceAutocomplete
              label=""
              placeholder="Search for your address"
              onPlaceSelected={setPlace}
            />
            {place && (
              <p className="text-xs text-muted" aria-live="polite">
                {[place.city, place.state, place.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </div>
        )}

        <label className="block space-y-1.5 text-sm font-medium">
          Recipient name
          <input
            required
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:border-primary"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Phone (optional)
          <input
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:border-primary"
          />
        </label>
        {!editing && hasAddresses && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="size-4 accent-primary"
            />
            Make this my default address
          </label>
        )}

        <button
          type="submit"
          disabled={save.isPending || (!editing && !place)}
          className="min-h-12 w-full rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {save.isPending ? "Saving…" : "Save address"}
        </button>
      </form>
    </div>
  );
}

export function CustomerAddressesPage() {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<
    { editing: CustomerAddress | null } | undefined
  >();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["customer-addresses"],
    queryFn: fetchCustomerAddresses,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["customer-addresses"] });
  const makeDefault = useMutation({
    mutationFn: setDefaultCustomerAddress,
    onSuccess: refresh,
    onError: (error) => toast.error(errorText(error)),
  });
  const remove = useMutation({
    mutationFn: deleteCustomerAddress,
    onSuccess: async () => {
      await refresh();
      toast.success("Address removed");
    },
    onError: (error) => toast.error(errorText(error)),
  });

  const addresses = data ?? [];

  return (
    <section aria-labelledby="addresses-heading" className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1
            id="addresses-heading"
            className="font-heading text-2xl font-bold text-foreground"
          >
            Addresses
          </h1>
          <p className="mt-1 text-sm text-muted">
            Your saved delivery addresses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ editing: null })}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add address</span>
          <span className="sr-only sm:hidden">Add address</span>
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[0, 1].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-3xl bg-surface" />
          ))}
        </div>
      )}
      {isError && (
        <p
          role="alert"
          className="rounded-2xl bg-stock-low-surface p-4 text-sm text-stock-low"
        >
          Could not load your addresses.{" "}
          <button
            type="button"
            onClick={() => refetch()}
            className="font-semibold underline"
          >
            Try again
          </button>
        </p>
      )}
      {!isLoading && !isError && addresses.length === 0 && (
        <p className="rounded-3xl border border-border bg-background p-5 text-sm text-muted">
          No saved addresses yet. Add one to speed up checkout.
        </p>
      )}

      <ul className="space-y-3">
        {addresses.map((address) => (
          <li
            key={address.id}
            className="rounded-3xl border border-border bg-background p-4"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span className="truncate">{address.recipient_name}</span>
                  {address.is_default && (
                    <span className="rounded-full bg-stock-high-surface px-2 py-0.5 text-xs text-stock-high">
                      Default
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {formatAddress(address)}
                </p>
                {address.phone && (
                  <p className="text-xs text-muted">{address.phone}</p>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {!address.is_default && (
                <button
                  type="button"
                  disabled={makeDefault.isPending}
                  onClick={() => makeDefault.mutate(address.id)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-medium hover:bg-surface"
                >
                  <Star className="size-4" aria-hidden="true" />
                  Set default
                </button>
              )}
              <button
                type="button"
                onClick={() => setDialog({ editing: address })}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-medium hover:bg-surface"
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm("Remove this address?")) {
                    remove.mutate(address.id);
                  }
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-stock-low hover:bg-stock-low-surface"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      {dialog && (
        <AddressDialog
          key={dialog.editing?.id ?? "new"}
          editing={dialog.editing}
          hasAddresses={addresses.length > 0}
          onClose={() => setDialog(undefined)}
        />
      )}
    </section>
  );
}
