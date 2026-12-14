export interface PageSeoInput {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const DEFAULT_OG_IMAGE_PATH = '/assets/promo/promo-mesin-digital-banner-16x9.jpg';
let lastTrackedUrl = '';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyPageSeo({
  title,
  description,
  canonicalPath,
  noIndex = false,
}: PageSeoInput) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const origin = window.location.origin;
  const fallbackPath = `${window.location.pathname}${window.location.search}`;
  const resolvedPath = canonicalPath ?? fallbackPath;
  const resolvedUrl = `${origin}${resolvedPath}`;
  const ogImageUrl = `${origin}${DEFAULT_OG_IMAGE_PATH}`;

  document.title = title;

  upsertMeta('name', 'description', description);
  upsertMeta(
    'name',
    'robots',
    noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );

  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', resolvedUrl);
  upsertMeta('property', 'og:image', ogImageUrl);

  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImageUrl);

  upsertCanonical(resolvedUrl);

  if (lastTrackedUrl && lastTrackedUrl !== resolvedUrl && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_title: title,
      page_location: resolvedUrl,
      page_path: resolvedPath,
    });
  }
  lastTrackedUrl = resolvedUrl;
}
