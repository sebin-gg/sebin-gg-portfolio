import { Suspense } from "react";
import { preload } from "react-dom";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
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

/*
  Indic faces are hand-declared in globals.css instead of loaded through
  next/font. next/font hoists every font it declares into the preload list of
  every route in the build, so a shared layout made / (English) fetch both
  Noto faces (~209 KB unused) before first paint: 11.7s LCP on Slow 2G against
  the 7.5s budget in scripts/perf-matrix-test.mjs. The @font-face blocks cost
  nothing until a glyph matches, and this layout preloads only the file for
  the locale it is rendering. The swap is still required (optional let a slow
  load fall back for the whole page, which was the original bug), and the
  fallback metric overrides live with the @font-face rules to keep /hi CLS 0.
*/
const INDIC_FACES: Partial<Record<Locale, { family: string; file: string }>> = {
  hi: { family: "Noto Sans Devanagari", file: "/fonts/noto-sans-devanagari-v1.woff2" },
  ml: { family: "Noto Sans Malayalam", file: "/fonts/noto-sans-malayalam-v1.woff2" },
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
  const indicFace = INDIC_FACES[locale];
  // React's preload API emits one hoisted link; a literal <link rel="preload">
  // in <head> is rendered as markup and hoisted again, so the tag repeated.
  if (indicFace) {
    preload(indicFace.file, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  const indicStyle = indicFace
    ? ({
        "--font-indic-sans": `"${indicFace.family}", "${indicFace.family} Fallback", ui-sans-serif`,
      } as React.CSSProperties)
    : undefined;

  const jsonLd = buildJsonLd(locale, dict.meta.title, dict.meta.description);

  return (
    <html lang={locale} className={geistSans.variable} style={indicStyle} suppressHydrationWarning>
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
