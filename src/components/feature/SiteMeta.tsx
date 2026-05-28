import { useEffect } from "react";
import { useSiteMeta } from "@/hooks/useCMS";

interface SiteMetaProps {
  pageTitle?: string;
  pageDescription?: string;
  pageKeywords?: string;
  noIndex?: boolean;
}

export default function SiteMeta({
  pageTitle,
  pageDescription,
  pageKeywords,
  noIndex,
}: SiteMetaProps) {
  const meta = useSiteMeta();
  const title = pageTitle
    ? `${pageTitle} | ${meta.brandName}`
    : meta.title;
  const description = pageDescription || meta.description;
  const keywords = pageKeywords || meta.keywords;

  // Cache favicon to localStorage so index.html inline script can use it on next load
  useEffect(() => {
    if (meta.faviconUrl) {
      localStorage.setItem("cms_favicon_url", meta.faviconUrl);
    }
  }, [meta.faviconUrl]);

  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:title" content={title} />
      {description && (
        <meta property="og:description" content={description} />
      )}
      <meta property="og:site_name" content={meta.brandName} />
      <meta name="twitter:title" content={title} />
      {description && (
        <meta name="twitter:description" content={description} />
      )}
      <meta name="twitter:card" content="summary_large_image" />
      {meta.faviconUrl && <link rel="icon" href={meta.faviconUrl} />}
    </>
  );
}