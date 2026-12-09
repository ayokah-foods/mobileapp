import type { Metadata } from "next";
import Image from "next/image";

const PAGE_TITLE = "Àyòkáh Christmas Hamper Packages";
const PAGE_DESCRIPTION =
  "Pre-order an Àyòkáh Christmas hamper. Choose from Mega, Premium, Standard, and Essential packages. Booking closes 20 December 2026.";
const FLYER_PATH = "/christmas-hamper-flyer.webp";

const BOOKING_CONTACTS = [
  { label: "UK", name: "Bukola", phone: "447930173135", display: "+44 7930 173135" },
  {
    label: "Nigeria",
    name: "Ibidoyin",
    phone: "2349018954943",
    display: "+234 901 895 4943",
  },
] as const;

interface HamperPackage {
  name: string;
  price: string;
  summary: string;
  includes: string[];
  featured?: boolean;
}

const HAMPER_PACKAGES: HamperPackage[] = [
  {
    name: "Mega",
    price: "₦100K",
    summary:
      "A generous family hamper with pantry staples, cooking ingredients, drinks, and treats.",
    includes: [
      "10kg rice, 5kg garri, 1kg elubo, and 1kg semovita",
      "Fruit wine, shortbread, honey, 5Alive juice, and tea",
      "Premium spices, tomato, spaghetti, noodles, and cooking oils",
      "Egusi, ogbono, stock fish, crayfish, and plantain chips",
    ],
    featured: true,
  },
  {
    name: "Premium",
    price: "₦50K",
    summary:
      "A well-stocked selection of cooking essentials, grains, spices, and festive extras.",
    includes: [
      "5kg rice, 2kg garri, semovita, spaghetti, and noodles",
      "Premium spices, tomato paste, fruit wine, and 5Alive juice",
      "Palm oil, vegetable oil, plantain chips, and oat flour",
      "Egusi and stock fish",
    ],
  },
  {
    name: "Standard",
    price: "₦25K",
    summary:
      "Everyday favourites for festive cooking, with snacks and essential seasonings.",
    includes: [
      "5kg rice, 1kg garri, poundo yam, spaghetti, and noodles",
      "Jollof rice and fried rice seasonings",
      "5Alive juice, tomato paste, vegetable oil, and small snacks",
      "Pepper soup spice",
    ],
  },
  {
    name: "Essential",
    price: "₦15K",
    summary:
      "A handy bundle of familiar staples, seasonings, and snacks.",
    includes: [
      "2kg rice, 1kg garri, spaghetti, and noodles",
      "Jollof rice and fried rice spices, zobo, and tomato paste",
      "Vegetable oil and plantain chips",
    ],
  },
];

export const metadata: Metadata = {
  title: "Christmas Hampers 2026",
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/christmas-hampers" },
  openGraph: {
    type: "website",
    url: "https://ayokah.co.uk/christmas-hampers",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: FLYER_PATH,
        width: 768,
        height: 960,
        alt: "Àyòkáh Christmas hamper packages flyer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [FLYER_PATH],
  },
};

function packageBookingUrl(
  packageName: string,
  price: string,
  phone: string,
) {
  const message = `Hello, I would like to pre-order the ${packageName} Christmas Hamper (${price}). Please confirm availability, delivery coverage, and payment details.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export default function ChristmasHampersPage() {
  return (
    <div className="bg-[#fffaf2] text-[#18181b]">
      <section
        aria-labelledby="hamper-heading"
        className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)] lg:items-center lg:gap-12 lg:py-16"
      >
        <div>
          <p className="inline-flex rounded-full border border-[#e7c7a6] bg-[#f7ead8] px-4 py-2 text-sm font-bold text-[#8a4b08]">
            Àyòkáh festive pre-orders
          </p>
          <h1
            id="hamper-heading"
            className="mt-5 max-w-2xl font-heading text-4xl font-extrabold tracking-tight text-[#18181b] sm:text-5xl lg:text-6xl"
          >
            Christmas hampers, made for sharing.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#5b5149] sm:text-lg">
            Choose from four carefully packed bundles of familiar favourites
            and festive treats. Pick a package below and message our booking
            team directly.
          </p>

          <dl className="mt-7 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#eadccd] bg-white p-4">
              <dt className="text-sm font-medium text-[#5b5149]">Booking closes</dt>
              <dd className="mt-1 font-heading text-lg font-bold text-[#18181b]">
                20 December 2026
              </dd>
            </div>
            <div className="rounded-2xl border border-[#eadccd] bg-white p-4">
              <dt className="text-sm font-medium text-[#5b5149]">
                Doorstep delivery
              </dt>
              <dd className="mt-1 font-heading text-lg font-bold text-[#18181b]">
                23–25 December 2026
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#packages"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#8a4b08] px-6 py-3 font-bold text-white shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4b08]"
            >
              Choose a hamper
            </a>
            <span className="text-sm text-[#5b5149]">
              Prices shown in Nigerian naira, as on the flyer.
            </span>
          </div>
        </div>

        <figure className="mx-auto w-full min-w-0 max-w-lg">
          <a
            href={FLYER_PATH}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open the full-size Christmas hamper flyer"
            className="block overflow-hidden rounded-3xl border border-[#eadccd] bg-white shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8a4b08]"
          >
            <picture>
              <source
                media="(max-width: 640px)"
                srcSet="/christmas-hamper-flyer-mobile.webp"
                type="image/webp"
              />
              <Image
                src={FLYER_PATH}
                alt="Àyòkáh Christmas hamper flyer with Mega, Premium, Standard, and Essential package details and prices"
                width={768}
                height={960}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 40vw"
                loading="eager"
                fetchPriority="high"
                unoptimized
                className="h-auto w-full"
              />
            </picture>
          </a>
          <figcaption className="mt-2 text-center text-sm text-[#5b5149]">
            Tap the flyer to open it full size.
          </figcaption>
        </figure>
      </section>

      <section
        id="packages"
        aria-labelledby="packages-heading"
        className="bg-white py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a4b08]">
              Pick your package
            </p>
            <h2
              id="packages-heading"
              className="mt-2 font-heading text-3xl font-extrabold text-[#18181b] sm:text-4xl"
            >
              Four hampers. One festive table.
            </h2>
            <p className="mt-3 text-[#5b5149]">
              Package contents and prices are shown below. Contact the booking
              team to confirm availability, payment, and delivery for your
              location.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {HAMPER_PACKAGES.map((hamper) => (
              <article
                key={hamper.name}
                className={`flex h-full flex-col rounded-3xl border p-5 shadow-sm sm:p-6 ${
                  hamper.featured
                    ? "border-[#b8640b] bg-amber-50"
                    : "border-[#eadccd] bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-heading text-xl font-extrabold text-[#18181b]">
                    {hamper.name}
                  </h3>
                  {hamper.featured && (
                    <span className="rounded-full bg-[#8a4b08] px-3 py-1 text-xs font-bold text-white">
                      Biggest bundle
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-6 text-[#5b5149]">
                  {hamper.summary}
                </p>
                <p className="mt-4 font-heading text-3xl font-extrabold text-[#8a4b08]">
                  {hamper.price}
                </p>
                <ul className="mt-4 flex-1 space-y-2 border-t border-[#eadccd] pt-4 text-sm leading-6">
                  {hamper.includes.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-[#b8640b]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 border-t border-[#eadccd] pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5b5149]">
                    Pre-order on WhatsApp
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {BOOKING_CONTACTS.map((contact) => (
                      <a
                        key={contact.label}
                        href={packageBookingUrl(
                          hamper.name,
                          hamper.price,
                          contact.phone,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-[#8a4b08] underline decoration-[#b8640b]/40 underline-offset-4 hover:decoration-[#b8640b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4b08]"
                        aria-label={`Pre-order the ${hamper.name} hamper via WhatsApp in ${contact.label}`}
                      >
                        {contact.label}
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="booking-heading"
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="rounded-3xl bg-[#21150e] p-6 text-white sm:p-9">
          <h2
            id="booking-heading"
            className="font-heading text-2xl font-extrabold sm:text-3xl"
          >
            Ready to book?
          </h2>
          <p className="mt-2 max-w-2xl leading-7 text-white/80">
            Choose your package above and message the contact for your
            location. Booking closes 20 December 2026. Please confirm delivery
            coverage and payment details with the team.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            {BOOKING_CONTACTS.map((contact) => (
              <div key={contact.label}>
                <p className="text-sm font-bold text-amber-300">
                  {contact.label} · {contact.name}
                </p>
                <a
                  href={`tel:+${contact.phone}`}
                  className="mt-1 inline-block min-h-11 py-2 text-lg font-semibold underline underline-offset-4"
                >
                  {contact.display}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
