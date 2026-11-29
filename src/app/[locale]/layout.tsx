import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari, Noto_Sans_Malayalam } from "next/font/google";
import { links, profile, sameAs, siteUrl } from "@/lib/site";
import { hreflangAlternates, localePath, SUPPORTED_LOCALES, type Locale } from "@/lib/locale";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requireLocaleParam } from "@/app/[locale]/locale-params";
import { ThemeInit } from "@/components/theme-init";
import { MotionInit } from "@/components/motion-init";
import { MotionParamSync } from "@/components/motion-param-sync";
import { ClarityInit } from "@/components/clarity-init";
import "../(root)/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// The --font-indic-sans variable class is applied only on locale routes, so
// English pages never request an Indic woff2 (inert @font-face rules aside).
// preload:false keeps them off the critical path; each @font-face's
// unicode-range makes the browser fetch only the file matching glyphs on the
// page — the other script's file is never requested. (`subsets` is omitted:
// it only selects preload faces, which are disabled here.)
const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-indic-sans",
  display: "swap",
  preload: false,
});

const notoMalayalam = Noto_Sans_Malayalam({
  variable: "--font-indic-sans",
  display: "swap",
  preload: false,
});

const INDIC_FONTS: Partial<Record<Locale, typeof notoDevanagari>> = {
  hi: notoDevanagari,
  ml: notoMalayalam,
};

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return SUPPORTED_LOCALES.filter((locale) => locale !== "en").map((locale) => ({ locale }));
}

// skipcq: JS-0067 — module-scoped export, not a global declaration
export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const locale = await requireLocaleParam(params);
  const dict = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: dict.meta.title,
      template: `%s · ${profile.name}`,
    },
    description: dict.meta.description,
    alternates: {
      canonical: `${siteUrl}${localePath(locale, "/")}`,
      languages: hreflangAlternates("/", siteUrl),
    },
    openGraph: {
      type: "website",
      url: `${siteUrl}${localePath(locale, "/")}`,
      title: dict.meta.title,
      description: dict.meta.description,
      siteName: dict.meta.title,
      locale,
      images: [
        {
          url: "/og-image",
          width: 1200,
          height: 630,
          // The PNG is one shared asset, so its pixels stay English. The alt
          // is the string screen readers and link previews announce, so it
          // uses the localized title instead of an English "portfolio".
          alt: dict.meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.title,
      description: dict.meta.description,
      creator: links.x.handle,
      images: [`${siteUrl}/og-image`],
    },
    icons: {
      icon: "/icon.svg",
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
  colorScheme: "light dark",
};

type JsonLdPrimitive = string | number | boolean | null;
interface JsonLdValue {
  [key: string]: JsonLdPrimitive | JsonLdPrimitive[] | JsonLdValue | JsonLdValue[];
}

// skipcq: JS-0067 — module-scoped helper, not a global declaration
function buildJsonLd(locale: string, title: string, description: string): JsonLdValue {
  const pageUrl = `${siteUrl}${localePath(locale, "/")}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${pageUrl}#website`,
        url: pageUrl,
        name: `${profile.name} — Portfolio`,
        description,
        inLanguage: locale,
      },
      {
        "@type": "ProfilePage",
        "@id": `${pageUrl}#profilepage`,
        url: pageUrl,
        name: title,
        isPartOf: { "@id": `${pageUrl}#website` },
        about: { "@id": `${pageUrl}#person` },
        mainEntity: { "@id": `${pageUrl}#person` },
      },
      {
        "@type": "Person",
        "@id": `${pageUrl}#person`,
        name: profile.name,
        givenName: profile.firstName,
        url: pageUrl,
        jobTitle: "Computer Science Student & Full-Stack Developer",
        alumniOf: {
          "@type": "EducationalOrganization",
          name: profile.college,
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Kottayam",
          addressRegion: "Kerala",
          addressCountry: "IN",
        },
        sameAs,
        knowsAbout: [
          "Computer Science",
          "Full-Stack Development",
          "Cybersecurity",
          "Next.js",
          "TypeScript",
          "FastAPI",
          "Python",
        ],
      },
    ],
  };
}

// skipcq: JS-0067 — module-scoped component export, not a global declaration
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const locale = await requireLocaleParam(params);
  const dict = getDictionary(locale);
  const indicFont = INDIC_FONTS[locale];

  const jsonLd = buildJsonLd(locale, dict.meta.title, dict.meta.description);

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${indicFont?.variable ?? ""}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="llms.txt" href="/llms.txt" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${profile.name} — blog`}
          href="/rss.xml"
        />
        <ThemeInit />
        <MotionInit />
        <ClarityInit />
        {/* skipcq: JS-0440 — static JSON.stringify output, no user input */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-canvas text-ink flex min-h-screen flex-col antialiased">
        <Suspense fallback={null}>
          <MotionParamSync />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
