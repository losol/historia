import { type SocialPlatform, socialIconPaths } from '@/lib/site-settings/social';

/** The platform's icon, in the current text color. Decorative: the link carries the name. */
export function SocialIcon({ platform }: { platform: SocialPlatform }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      {/* Simple Icons draw holes by direction; the LinkedIn mark here cuts them with evenodd. */}
      <path
        d={socialIconPaths[platform]}
        fillRule={platform === 'linkedin' ? 'evenodd' : undefined}
      />
    </svg>
  );
}
