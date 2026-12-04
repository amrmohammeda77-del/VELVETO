import { useStore } from '../context/StoreContext';
import { getConfiguredSocialLinks, type SocialPlatform } from '../lib/social';
import type { StoreSettings } from '../types/commerce';

export function SocialPlatformIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  if (platform === 'whatsapp') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.76.46 3.48 1.34 5l-1.42 5.18 5.3-1.39A9.97 9.97 0 0 0 12.03 22C17.54 22 22 17.52 22 12S17.54 2 12.03 2Zm5.82 14.12c-.25.7-1.44 1.34-2 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.36-5.14-4.56-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.68.52.25.61.85 2.1.93 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.17 1.43Z" />
      </svg>
    );
  }

  if (platform === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.15 1.45a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
      </svg>
    );
  }

  if (platform === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.28 0 .54.04.8.12V9.68a5.8 5.8 0 0 0-.8-.06A5.68 5.68 0 0 0 4.18 15.3 5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.02a7.34 7.34 0 0 0 4.28 1.37V7.3a4.28 4.28 0 0 1-3.22-1.48Z" />
      </svg>
    );
  }

  // facebook
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.29-.04-1.3-.13-2.47-.13-2.45 0-4.12 1.49-4.12 4.23v2.36H7.44v3.2h2.76V22h3.3Z" />
    </svg>
  );
}

const PLATFORM_STYLES: Record<SocialPlatform, string> = {
  whatsapp: 'hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400',
  instagram: 'hover:border-pink-500 hover:text-pink-600 dark:hover:text-pink-400',
  tiktok: 'hover:border-[#2E5278] dark:hover:border-[#C8DCF0] hover:text-[#0B1220] dark:hover:text-white',
  facebook: 'hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400',
};

export function SocialIconsRow({
  settingsOverride,
  variant = 'surface',
  showLabels = false,
}: {
  settingsOverride?: StoreSettings;
  variant?: 'surface' | 'darkFooter';
  showLabels?: boolean;
}) {
  const { lang, settings: ctxSettings } = useStore();
  const activeSettings = settingsOverride || ctxSettings;
  const links = getConfiguredSocialLinks(activeSettings);

  if (links.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {links.map((item) => {
        const label = lang === 'ar' ? item.labelAr : item.labelEn;
        return (
          <a
            key={item.platform}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className={`inline-flex items-center gap-2 rounded-lg border transition-colors ${
              showLabels ? 'h-10 px-3.5 text-xs font-semibold' : 'w-10 h-10 justify-center'
            } ${
              variant === 'darkFooter'
                ? 'border-[#243046] bg-[#131A28] text-[#CBD6E4]'
                : 'border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] text-[#0B1220] dark:text-[#EFF4FA]'
            } ${PLATFORM_STYLES[item.platform]}`}
          >
            <SocialPlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
            {showLabels && <span>{label}</span>}
          </a>
        );
      })}
    </div>
  );
}
