"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import axios from "axios";
import {
  Check,
  ImagePlus,
  LoaderCircle,
  Save,
  Store,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import { InputGroup } from "@/components/common/InputGroup";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import RichTextEditor from "@/components/common/RichTextEditor";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import SellerMediaUploadProgress from "@/components/seller/SellerMediaUploadProgress";
import { fetchRootCategories, type RootCategory } from "@/services/categories";
import {
  getMySellerShop,
  hasSellerShopDescription,
  saveSellerShop,
  uploadSellerShopImage,
  type SellerShopPayload,
  type SellerShopResponse,
} from "@/services/sellerOnboarding";
import type {
  MediaUploadProgress,
  UploadTransferProgress,
} from "@/services/cloudinaryUploads";

type ShopForm = {
  name: string;
  headline: string;
  description: string;
  address_line: string;
  city: string;
  state: string;
  country: string;
  country_code: string;
  postal_code: string;
  place_id: string;
  primary_category_id: string;
  vacation_mode: boolean;
  vacation_message: string;
  shop_type: SellerShopPayload["shop_type"];
  support_email: string;
  support_phone: string;
  social_links: Record<string, string>;
};

type ShopFieldErrorKey = Exclude<keyof ShopForm, "social_links">;
type ShopFormErrors = Partial<Record<ShopFieldErrorKey, string>> & {
  social_links?: Record<string, string>;
  logo?: string;
  banner?: string;
};

interface UploadedShopImage {
  file: File;
  image: { url: string; public_id: string };
}

const initialForm: ShopForm = {
  name: "",
  headline: "",
  description: "",
  address_line: "",
  city: "",
  state: "",
  country: "",
  country_code: "",
  postal_code: "",
  place_id: "",
  primary_category_id: "",
  vacation_mode: false,
  vacation_message: "",
  shop_type: "product",
  support_email: "",
  support_phone: "",
  social_links: {},
};

const socialFields = [
  {
    key: "website",
    label: "Website",
    placeholder: "https://example.com",
    prefix: null,
    hosts: [],
  },
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "your-shop",
    prefix: "https://www.instagram.com/",
    hosts: ["instagram.com", "www.instagram.com"],
  },
  {
    key: "facebook",
    label: "Facebook",
    placeholder: "your-shop",
    prefix: "https://www.facebook.com/",
    hosts: ["facebook.com", "www.facebook.com", "m.facebook.com"],
  },
  {
    key: "tiktok",
    label: "TikTok",
    placeholder: "your-shop",
    prefix: "https://www.tiktok.com/@",
    hosts: ["tiktok.com", "www.tiktok.com"],
  },
] as const;

type SocialField = (typeof socialFields)[number];

function getSocialHandle(field: SocialField, value: string): string {
  if (!field.prefix) return value.trim();

  const input = value.trim();
  if (!input) return "";
  const hasScheme = /^https?:\/\//i.test(input);
  const matchesKnownDomain = field.hosts.some((host) =>
    input.toLocaleLowerCase().startsWith(`${host}/`),
  );
  if (hasScheme || matchesKnownDomain) {
    try {
      const url = new URL(hasScheme ? input : `https://${input}`);
      if (
        ["http:", "https:"].includes(url.protocol) &&
        field.hosts.some((host) => host === url.hostname.toLocaleLowerCase())
      ) {
        return url.pathname.replace(/^\/+|\/+$/g, "").replace(/^@/, "");
      }
    } catch {
      return input;
    }
  }
  return input.replace(/^@/, "").replace(/^\/+|\/+$/g, "");
}

function validateShopForm(
  form: ShopForm,
  categories: RootCategory[],
): ShopFormErrors {
  const errors: ShopFormErrors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 150) {
    errors.name = "Shop name must be between 2 and 150 characters.";
  }
  if (
    !categories.some(
      (category) => String(category.id) === form.primary_category_id,
    )
  ) {
    errors.primary_category_id =
      "Choose an active category for this shop type.";
  }
  if (!hasSellerShopDescription(form.description)) {
    errors.description = "Add a description for your shop.";
  }
  if (form.headline.trim().length > 255) {
    errors.headline = "Headline must be 255 characters or fewer.";
  }

  const addressFields = [
    form.address_line,
    form.city,
    form.state,
    form.country,
    form.postal_code,
  ];
  if (
    addressFields.some((value) => value.trim()) &&
    (!form.address_line.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.country.trim() ||
      !form.postal_code.trim())
  ) {
    const message =
      "Complete the street address, city, state, country, and postal code.";
    if (!form.address_line.trim()) errors.address_line = message;
    if (!form.city.trim()) errors.city = message;
    if (!form.state.trim()) errors.state = message;
    if (!form.country.trim()) errors.country = message;
    if (!form.postal_code.trim()) errors.postal_code = message;
  }
  if (
    addressFields.some((value) => value.trim()) &&
    (!form.place_id.trim() || !form.country_code.trim())
  ) {
    errors.address_line =
      "Choose a Google Maps address suggestion to confirm the location.";
  }
  if (form.address_line.trim().length > 255) {
    errors.address_line = "Address must be 255 characters or fewer.";
  }
  if (form.city.trim().length > 100) {
    errors.city = "City must be 100 characters or fewer.";
  }
  if (form.state.trim().length > 100) {
    errors.state = "State or region must be 100 characters or fewer.";
  }
  if (form.country.trim().length > 100) {
    errors.country = "Country must be 100 characters or fewer.";
  }
  const email = form.support_email.trim();
  if (!email) {
    errors.support_email = "Enter a support email for shipping contact.";
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.support_email = "Enter a valid support email address.";
  }
  if (email.length > 255) {
    errors.support_email = "Email must be 255 characters or fewer.";
  }
  const phone = form.support_phone.trim();
  if (
    phone &&
    (phone.length > 30 ||
      !/^[+()\d.\-\s]+$/.test(phone) ||
      phone.replace(/\D/g, "").length < 5)
  ) {
    errors.support_phone = "Enter a valid phone number of up to 30 characters.";
  }
  if (form.vacation_message.trim().length > 255) {
    errors.vacation_message = "Message must be 255 characters or fewer.";
  }

  const socialErrors: Record<string, string> = {};
  for (const field of socialFields) {
    const value = form.social_links[field.key]?.trim() ?? "";
    if (!value) continue;
    if (field.prefix) {
      const handle = getSocialHandle(field, value);
      if (
        handle.length > 100 ||
        !/^[A-Za-z0-9._-]+$/.test(handle) ||
        handle.startsWith(".") ||
        handle.endsWith(".") ||
        handle.includes("..")
      ) {
        socialErrors[field.key] = "Enter a valid social media handle only.";
      }
    } else {
      try {
        const url = new URL(value);
        if (!["http:", "https:"].includes(url.protocol)) {
          socialErrors[field.key] = "Use an HTTP or HTTPS link.";
        }
      } catch {
        socialErrors[field.key] = "Enter a valid URL.";
      }
    }
  }
  if (Object.keys(socialErrors).length) errors.social_links = socialErrors;

  return errors;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: unknown) =>
          typeof item === "object" && item !== null && "msg" in item
            ? item.msg
            : null,
        )
        .filter((message): message is string => typeof message === "string");
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not save your shop details. Please try again.";
}

function formFromShop(shop: SellerShopResponse): ShopForm {
  const socialLinks = shop.social_links ?? {};
  return {
    name: shop.name,
    headline: shop.headline ?? "",
    description: shop.description ?? "",
    address_line: shop.address_line ?? "",
    city: shop.city ?? "",
    state: shop.state ?? "",
    country: shop.country ?? "",
    country_code: shop.country_code ?? "",
    postal_code: shop.postal_code ?? "",
    place_id: shop.place_id ?? "",
    primary_category_id: shop.primary_category_id
      ? String(shop.primary_category_id)
      : "",
    vacation_mode: shop.vacation_mode,
    vacation_message: shop.vacation_message ?? "",
    shop_type: shop.shop_type,
    support_email: shop.support_email ?? "",
    support_phone: shop.support_phone ?? "",
    social_links: Object.fromEntries(
      Object.entries(socialLinks).map(([key, value]) => {
        const field = socialFields.find(
          (socialField) => socialField.key === key,
        );
        return [key, field?.prefix ? getSocialHandle(field, value) : value];
      }),
    ),
  };
}

export default function SellerShopSetupPage() {
  const [form, setForm] = useState<ShopForm>(initialForm);
  const [shop, setShop] = useState<SellerShopResponse | null>(null);
  const [categoryData, setCategoryData] = useState<{
    shopType: SellerShopPayload["shop_type"];
    categories: RootCategory[];
    error: string | null;
  } | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [uploadedLogo, setUploadedLogo] = useState<UploadedShopImage | null>(
    null,
  );
  const [uploadedBanner, setUploadedBanner] =
    useState<UploadedShopImage | null>(null);
  const [uploadProgress, setUploadProgress] =
    useState<MediaUploadProgress | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCategories, setRetryCategories] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<ShopFormErrors>({});
  const categoryDataMatchesType = categoryData?.shopType === form.shop_type;
  const categories = categoryDataMatchesType ? categoryData.categories : [];
  const categoryError = categoryDataMatchesType ? categoryData.error : null;
  const categoriesLoading = !categoryDataMatchesType;

  useEffect(
    () => () => {
      if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview],
  );
  useEffect(
    () => () => {
      if (bannerPreview?.startsWith("blob:"))
        URL.revokeObjectURL(bannerPreview);
    },
    [bannerPreview],
  );

  useEffect(() => {
    let active = true;
    getMySellerShop()
      .then((loadedShop) => {
        if (!active) return;
        setShop(loadedShop);
        setForm(formFromShop(loadedShop));
      })
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          if (!active) return;
          setShop(null);
          setForm(initialForm);
          return;
        }
        if (active) {
          setLoadError(getErrorMessage(error));
          console.error("Could not load the seller storefront.", error);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchRootCategories(controller.signal, form.shop_type)
      .then((result) => {
        if (controller.signal.aborted) return;
        setCategoryData({
          shopType: form.shop_type,
          categories: result,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryData({
            shopType: form.shop_type,
            categories: [],
            error: getErrorMessage(error),
          });
        }
      });

    return () => controller.abort();
  }, [form.shop_type, retryCategories]);

  const completedSections = useMemo(
    () =>
      [
        Boolean(form.name.trim() && form.primary_category_id),
        Boolean(form.headline.trim() && form.description.trim()),
        Boolean(
          form.address_line.trim() &&
          form.city.trim() &&
          form.country.trim() &&
          form.place_id.trim(),
        ),
        Boolean(form.support_email.trim() || form.support_phone.trim()),
        Boolean(shop?.logo_url || logoFile || shop?.banner_url || bannerFile),
      ].filter(Boolean).length,
    [bannerFile, form, logoFile, shop],
  );

  const updateForm = <K extends ShopFieldErrorKey>(
    key: K,
    value: ShopForm[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const updateShopAddress = (address: GooglePlaceAddress | null) => {
    setForm((current) => ({
      ...current,
      address_line: address?.address_line ?? "",
      city: address?.city ?? "",
      state: address?.state ?? "",
      country: address?.country ?? "",
      country_code: address?.country_code ?? "",
      postal_code: address?.postal_code ?? "",
      place_id: address?.place_id ?? "",
    }));
    setFieldErrors((current) => ({
      ...current,
      address_line: undefined,
      city: undefined,
      state: undefined,
      country: undefined,
    }));
  };

  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>,
    kind: "logo" | "banner",
  ) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    const allowedTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ]);
    if (!allowedTypes.has(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        [kind]: "Choose a JPG, PNG, WebP, or AVIF image.",
      }));
      toast.error("Choose a JPG, PNG, WebP, or AVIF image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFieldErrors((current) => ({
        ...current,
        [kind]: "Shop images must be smaller than 8 MB.",
      }));
      toast.error("Shop images must be smaller than 8 MB.");
      return;
    }
    setFieldErrors((current) => ({ ...current, [kind]: undefined }));
    if (kind === "logo") {
      setLogoFile(file);
      setUploadedLogo(null);
      setLogoPreview(URL.createObjectURL(file));
      setRemoveLogo(false);
    } else {
      setBannerFile(file);
      setUploadedBanner(null);
      setBannerPreview(URL.createObjectURL(file));
      setRemoveBanner(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const categoryId = Number(form.primary_category_id);
    const errors = {
      ...validateShopForm(form, categories),
      ...(fieldErrors.logo ? { logo: fieldErrors.logo } : {}),
      ...(fieldErrors.banner ? { banner: fieldErrors.banner } : {}),
    };
    setFieldErrors(errors);
    if (
      Object.values(errors).some((error) =>
        typeof error === "string"
          ? Boolean(error)
          : error !== undefined && Object.keys(error).length > 0,
      )
    ) {
      toast.error("Please review the highlighted shop setup fields.");
      return;
    }

    setSaving(true);
    setUploadProgress(null);
    try {
      const imageUploads: Array<{
        kind: "logo" | "banner";
        file: File;
        cached: UploadedShopImage | null;
      }> = [];
      if (logoFile) {
        imageUploads.push({
          kind: "logo",
          file: logoFile,
          cached: uploadedLogo?.file === logoFile ? uploadedLogo : null,
        });
      }
      if (bannerFile) {
        imageUploads.push({
          kind: "banner",
          file: bannerFile,
          cached: uploadedBanner?.file === bannerFile ? uploadedBanner : null,
        });
      }

      let logo: UploadedShopImage["image"] | null = null;
      let banner: UploadedShopImage["image"] | null = null;
      let completedFiles = 0;
      for (const [index, upload] of imageUploads.entries()) {
        if (upload.cached) {
          if (upload.kind === "logo") logo = upload.cached.image;
          else banner = upload.cached.image;
          completedFiles += 1;
          setUploadProgress({
            label: "Shop image",
            currentFile: index + 1,
            totalFiles: imageUploads.length,
            completedFiles,
            stage: "complete",
            transfer: {
              loadedBytes: upload.file.size,
              totalBytes: upload.file.size,
              percent: 100,
            },
          });
          continue;
        }

        setUploadProgress({
          label: "Shop image",
          currentFile: index + 1,
          totalFiles: imageUploads.length,
          completedFiles,
          stage: "preparing",
          transfer: null,
        });
        const image = await uploadSellerShopImage(
          upload.file,
          (transfer: UploadTransferProgress) =>
            setUploadProgress({
              label: "Shop image",
              currentFile: index + 1,
              totalFiles: imageUploads.length,
              completedFiles,
              stage: "uploading",
              transfer,
            }),
        );
        const uploaded = { file: upload.file, image };
        if (upload.kind === "logo") {
          logo = image;
          setUploadedLogo(uploaded);
        } else {
          banner = image;
          setUploadedBanner(uploaded);
        }
        completedFiles += 1;
        setUploadProgress({
          label: "Shop image",
          currentFile: index + 1,
          totalFiles: imageUploads.length,
          completedFiles,
          stage: "complete",
          transfer: {
            loadedBytes: upload.file.size,
            totalBytes: upload.file.size,
            percent: 100,
          },
        });
      }
      const socialLinks = Object.fromEntries(
        Object.entries(form.social_links ?? {})
          .map(([key, value]) => {
            const field = socialFields.find(
              (socialField) => socialField.key === key,
            );
            const normalizedValue = field?.prefix
              ? getSocialHandle(field, value)
              : value.trim();
            return [
              key,
              field?.prefix
                ? `${field.prefix}${normalizedValue}`
                : normalizedValue,
            ] as const;
          })
          .filter(([, value]) => Boolean(value)),
      );
      const payload: SellerShopPayload = {
        ...form,
        name: form.name.trim(),
        headline: form.headline.trim() || null,
        description: form.description.trim() || null,
        address_line: form.address_line.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        country: form.country.trim() || null,
        country_code: form.country_code.trim() || null,
        postal_code: form.postal_code.trim() || null,
        place_id: form.place_id.trim() || null,
        primary_category_id: categoryId,
        support_email: form.support_email.trim() || null,
        support_phone: form.support_phone.trim() || null,
        vacation_message: form.vacation_mode
          ? form.vacation_message.trim() || null
          : null,
        social_links: Object.keys(socialLinks).length ? socialLinks : null,
        logo,
        banner,
        remove_logo: removeLogo,
        remove_banner: removeBanner,
      };
      const savedShop = await saveSellerShop(payload);
      setShop(savedShop);
      setForm(formFromShop(savedShop));
      setLogoFile(null);
      setBannerFile(null);
      setUploadedLogo(null);
      setUploadedBanner(null);
      setLogoPreview(null);
      setBannerPreview(null);
      setRemoveLogo(false);
      setRemoveBanner(false);
      setFieldErrors({});
      toast.success("Your shop setup has been saved.");
    } catch (error) {
      const message = getErrorMessage(error);
      console.error("Could not save seller storefront settings.", error);
      toast.error(message);
    } finally {
      setUploadProgress(null);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle
          className="size-7 animate-spin text-primary"
          aria-label="Loading shop setup"
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto w-full max-w-screen-2xl space-y-4">
        <h1 className="text-xl font-semibold text-foreground">
          Couldn&apos;t load your shop
        </h1>
        <p role="alert" className="text-sm text-tertiary">
          {loadError}
        </p>
        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4"
        >
          Try again
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-screen-2xl space-y-6">
      <header className="flex flex-col gap-5 rounded-2xl border border-border bg-background p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              Shop setup
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              Complete the storefront details customers use to discover,
              contact, and collect orders from your shop.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            form="shop-setup-form"
            disabled={saving || categoriesLoading}
            loading={saving}
            className="px-5"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? "Saving…" : "Save shop"}
          </Button>
        </div>
      </header>

      <section
        className="rounded-2xl border border-border bg-background p-5 sm:p-6"
        aria-label="Shop setup progress"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Setup progress
            </h2>
            <p className="mt-1 text-sm text-muted">
              {completedSections} of 5 storefront areas completed
            </p>
          </div>
          <span className="text-sm font-semibold text-primary">
            {completedSections * 20}%
          </span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-surface"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={completedSections}
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${completedSections * 20}%` }}
          />
        </div>
        <div className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-2 lg:grid-cols-5">
          {[
            Boolean(form.name.trim() && form.primary_category_id),
            Boolean(form.headline.trim() && form.description.trim()),
            Boolean(
              form.address_line.trim() &&
              form.city.trim() &&
              form.country.trim() &&
              form.place_id.trim(),
            ),
            Boolean(form.support_email.trim() || form.support_phone.trim()),
            Boolean(
              shop?.logo_url || logoFile || shop?.banner_url || bannerFile,
            ),
          ].map((complete, index) => (
            <span key={index} className="inline-flex items-center gap-1.5">
              <Check
                className={`size-3.5 ${complete ? "text-primary" : "text-muted/50"}`}
                aria-hidden="true"
              />
              {
                [
                  "Shop identity",
                  "About your shop",
                  "Pickup location",
                  "Customer contact",
                  "Branding",
                ][index]
              }
            </span>
          ))}
        </div>
      </section>

      <form id="shop-setup-form" onSubmit={handleSubmit} className="space-y-5">
        <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Storefront identity
            </h2>
            <p className="mt-1 text-sm text-muted">
              These details identify your shop in search and on its public page.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-1">
            <TextInput
              label="Shop name"
              value={form.name}
              minLength={2}
              maxLength={150}
              autoComplete="organization"
              required
              error={fieldErrors.name}
              onChange={(event) => updateForm("name", event.target.value)}
            />
          </div>
          {shop && (
            <p className="text-xs text-muted">
              Shop type is fixed after setup to protect existing listings.
            </p>
          )}
          <SelectDropdown
            label="Main category"
            value={form.primary_category_id}
            options={categories.map((category) => ({
              value: String(category.id),
              label: category.name,
            }))}
            placeholder={
              categoriesLoading ? "Loading categories…" : "Choose a category"
            }
            searchable
            required
            disabled={categoriesLoading || categories.length === 0}
            error={
              fieldErrors.primary_category_id ?? categoryError ?? undefined
            }
            onChange={(event) =>
              updateForm("primary_category_id", event.target.value)
            }
          />
          {categoryError && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-9 px-2 text-sm text-primary"
              onClick={() => setRetryCategories((count) => count + 1)}
            >
              Retry categories
            </Button>
          )}
          <TextInput
            label="Short headline"
            value={form.headline}
            maxLength={255}
            placeholder="A short introduction customers see first"
            error={fieldErrors.headline}
            onChange={(event) => updateForm("headline", event.target.value)}
          />
          <RichTextEditor
            label="Shop description"
            value={form.description}
            placeholder="Describe what you sell, who you serve, and what makes your shop special."
            helperText="Formatting is supported; unsafe markup is removed automatically."
            error={fieldErrors.description}
            onChange={(value) => updateForm("description", value)}
          />
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Shop branding
            </h2>
            <p className="mt-1 text-sm text-muted">
              Add a square logo and a wide banner. Images must be JPG, PNG,
              WebP, or AVIF and under 8 MB.
            </p>
          </div>
          {uploadProgress && (
            <SellerMediaUploadProgress
              progress={uploadProgress}
              description="Shop images upload one at a time for mobile connections. Keep this page open; completed uploads stay ready if you need to retry."
            />
          )}
          <div className="grid gap-5 md:grid-cols-2">
            {(
              [
                {
                  kind: "logo",
                  title: "Shop logo",
                  image: logoPreview ?? shop?.logo_url ?? null,
                  file: logoFile,
                  removed: removeLogo,
                },
                {
                  kind: "banner",
                  title: "Shop banner",
                  image: bannerPreview ?? shop?.banner_url ?? null,
                  file: bannerFile,
                  removed: removeBanner,
                },
              ] as const
            ).map((asset) => (
              <div
                key={asset.kind}
                className="space-y-3 rounded-xl border border-border p-4"
              >
                <div
                  className={`relative flex overflow-hidden rounded-lg bg-surface ${
                    asset.kind === "logo"
                      ? "aspect-square max-h-48"
                      : "aspect-3/1"
                  }`}
                >
                  {asset.image && !asset.removed ? (
                    <Image
                      src={asset.image}
                      alt={`${asset.title} preview`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 40vw"
                      unoptimized
                    />
                  ) : (
                    <div className="m-auto flex flex-col items-center gap-2 text-muted">
                      <ImagePlus className="size-6" aria-hidden="true" />
                      <span className="text-xs">
                        No {asset.title.toLowerCase()} added
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <TextInput
                    label={
                      asset.file
                        ? "Change image"
                        : `Upload ${asset.title.toLowerCase()}`
                    }
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    helperText="JPG, PNG, WebP or AVIF; under 8 MB."
                    error={fieldErrors[asset.kind]}
                    disabled={saving}
                    className="file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-foreground"
                    onChange={(event) => handleImageChange(event, asset.kind)}
                  />
                  {(asset.image || asset.file) && !asset.removed && (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={saving}
                      onClick={() => {
                        if (asset.kind === "logo") {
                          setLogoFile(null);
                          setUploadedLogo(null);
                          setLogoPreview(null);
                          setRemoveLogo(true);
                          setFieldErrors((current) => ({
                            ...current,
                            logo: undefined,
                          }));
                        } else {
                          setBannerFile(null);
                          setUploadedBanner(null);
                          setBannerPreview(null);
                          setRemoveBanner(true);
                          setFieldErrors((current) => ({
                            ...current,
                            banner: undefined,
                          }));
                        }
                      }}
                      className="min-h-10 px-3 text-sm text-muted hover:text-tertiary"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Remove
                    </Button>
                  )}
                  {asset.removed && (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={saving}
                      onClick={() => {
                        if (asset.kind === "logo") setRemoveLogo(false);
                        else setRemoveBanner(false);
                      }}
                      className="min-h-10 px-3 text-sm text-primary"
                    >
                      Undo remove
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Shop address and pickup location
            </h2>
            <p className="mt-1 text-sm text-muted">
              Add the address customers should use if you offer pickup. This
              address is shown at checkout only when pickup is available. Choose
              a Google Maps suggestion to fill the location accurately.
            </p>
          </div>
          <GooglePlaceAutocomplete
            label="Address"
            value={form.address_line}
            error={fieldErrors.address_line}
            placeholder="Search for the shop or pickup address"
            onPlaceSelected={updateShopAddress}
            onQueryChange={(value) => updateForm("address_line", value)}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              label="City"
              value={form.city}
              autoComplete="address-level2"
              onChange={(event) => updateForm("city", event.target.value)}
              maxLength={100}
              error={fieldErrors.city}
              required
            />
            <TextInput
              label="State / region"
              value={form.state}
              autoComplete="address-level1"
              onChange={(event) => updateForm("state", event.target.value)}
              maxLength={100}
              error={fieldErrors.state}
              required
            />
            <TextInput
              label="Postal code / Zipcode"
              value={form.postal_code}
              autoComplete="postal-code"
              onChange={(event) => updateForm("postal_code", event.target.value)}
              maxLength={20}
              error={fieldErrors.postal_code}
              required
            />
            <TextInput
              label="Country"
              value={form.country}
              autoComplete="country-name"
              readOnly
            />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Customer contact and social links
            </h2>
            <p className="mt-1 text-sm text-muted">
              Give customers a reliable way to reach your shop and find you
              elsewhere.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Support email"
              type="email"
              value={form.support_email}
              autoComplete="email"
              error={fieldErrors.support_email}
              required
              onChange={(event) =>
                updateForm("support_email", event.target.value)
              }
            />
            <PhoneInputGroup
              label="Support phone"
              value={form.support_phone}
              preferredCountryCode={form.country_code}
              error={fieldErrors.support_phone}
              onChange={(value) => updateForm("support_phone", value)}
            />
            {socialFields.map((field) => {
              const value = form.social_links[field.key] ?? "";
              const error = fieldErrors.social_links?.[field.key];
              const updateSocialLink = (nextValue: string) => {
                setForm((current) => ({
                  ...current,
                  social_links: {
                    ...current.social_links,
                    [field.key]: field.prefix
                      ? getSocialHandle(field, nextValue)
                      : nextValue,
                  },
                }));
                setFieldErrors((current) => {
                  if (!current.social_links) return current;
                  const socialErrors = { ...current.social_links };
                  delete socialErrors[field.key];
                  return { ...current, social_links: socialErrors };
                });
              };

              if (!field.prefix) {
                return (
                  <TextInput
                    key={field.key}
                    label={field.label}
                    type="url"
                    value={value}
                    placeholder={field.placeholder}
                    error={error}
                    onChange={(event) => updateSocialLink(event.target.value)}
                  />
                );
              }

              return (
                <InputGroup
                  key={field.key}
                  label={field.label}
                  helperText={
                    error ? (
                      <p
                        role="alert"
                        className="text-xs font-medium text-tertiary"
                      >
                        {error}
                      </p>
                    ) : (
                      <p className="text-xs text-muted">
                        Enter your handle only; the link prefix is included.
                      </p>
                    )
                  }
                >
                  <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center whitespace-nowrap border-r border-border bg-surface px-2 text-xs text-muted sm:px-3 sm:text-sm"
                  >
                    {field.prefix}
                  </span>
                  <TextInput
                    aria-label={`${field.label} handle`}
                    aria-invalid={Boolean(error)}
                    type="text"
                    autoComplete="url"
                    value={value}
                    placeholder={field.placeholder}
                    onChange={(event) => updateSocialLink(event.target.value)}
                    containerClassName="min-w-0 flex-1 gap-0"
                    className="min-h-12! rounded-none! border-0! bg-transparent! px-3! text-sm! focus:border-0! focus:ring-0!"
                  />
                </InputGroup>
              );
            })}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Shop availability
            </h2>
            <p className="mt-1 text-sm text-muted">
              Pause new orders while you are away. Customers will see your
              message on the storefront.
            </p>
          </div>
          <Checkbox
            checked={form.vacation_mode}
            onChange={(event) =>
              updateForm("vacation_mode", event.target.checked)
            }
            label="Turn on vacation mode"
            description={
              form.vacation_mode
                ? "Your shop is paused while this is enabled."
                : "Your shop remains open for customers."
            }
          />
          {form.vacation_mode && (
            <TextArea
              label="Message for customers"
              value={form.vacation_message}
              maxLength={255}
              showCount
              error={fieldErrors.vacation_message}
              onChange={(event) =>
                updateForm("vacation_message", event.target.value)
              }
            />
          )}
        </section>

        <div className="flex justify-end pb-4">
          <Button
            type="submit"
            disabled={categoriesLoading}
            loading={saving}
            className="px-6"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? "Saving…" : "Save shop setup"}
          </Button>
        </div>
      </form>
    </main>
  );
}
