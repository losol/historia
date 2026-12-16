import { Footer as FooterUI } from '@eventuras/ratio-ui/core/Footer';
import Link from 'next/link';
import { bottomLinks, type NavLink, type NavSection, navSections } from '@/components/Nav/links';
import { ThemeToggle } from '@/components/ThemeToggle';
import { accentuate } from '@/lib/displayTitle';
import { getPageLocale } from '@/lib/pageLocale.server';
import { getAppearance } from '@/lib/site-settings/appearance';
import { copyrightLine, publisherLabels, socialLinks } from '@/lib/site-settings/footer';
import { getCurrentWebsite } from '@/lib/website';
import styles from './Footer.module.css';
import { SocialIcon } from './SocialIcon';

// Force dynamic rendering to ensure headers are available
export const dynamic = 'force-dynamic';

const SOCIAL_LABEL: Record<string, string> = { no: 'Sosiale medier', en: 'Social media' };

function FooterLink({ link }: { link: NavLink }) {
  if (!link.external) {
    return (
      <FooterUI.Link as={Link} href={link.href}>
        {link.label}
      </FooterUI.Link>
    );
  }
  // An off-site link gets ratio-ui's arrow; it opens in a new tab only when set to.
  return (
    <FooterUI.Link href={link.href} external target={link.newTab ? '_blank' : '_self'}>
      {link.label}
    </FooterUI.Link>
  );
}

function Section({ section }: { section: NavSection }) {
  const items = section.items.map((item) =>
    'href' in item ? (
      <FooterLink key={item.key} link={item} />
    ) : (
      <span key={item.key} className={styles[`separator-${item.separator}`]} aria-hidden="true" />
    ),
  );
  if (section.title)
    return <FooterUI.LinkColumn title={section.title}>{items}</FooterUI.LinkColumn>;
  return <div className={styles.column}>{items}</div>;
}

/**
 * The website's footer, in the page's language: the site name with its
 * tagline, the publisher, columns of links, social profiles, and a bottom bar
 * with the copyright, a few links and the light/dark toggle.
 *
 * The classic style sets the name small at the head of the columns; the display
 * style sets it very large across the top. Both take the fill chosen under
 * Appearance.
 */
export async function Footer() {
  const [website, locale] = await Promise.all([getCurrentWebsite(), getPageLocale()]);
  if (!website) return null;

  const settings = website.siteSettings?.footer;
  const { footer: style, footerSurface } = getAppearance(website);
  const publisherDoc = typeof website.publisher === 'object' ? website.publisher : null;
  const publisher = publisherDoc
    ? {
        name: publisherDoc.name,
        organizationNumber: publisherDoc.organizationNumber || undefined,
        address: publisherDoc.address?.addressLine1 || publisherDoc.address?.city || '',
        phone: publisherDoc.phone || '',
        email: publisherDoc.email || '',
      }
    : undefined;

  const tagline = settings?.tagline?.trim() || undefined;
  const sections = navSections(settings?.navigation, locale).filter((s) => s.items.length > 0);
  const profiles = socialLinks(settings?.social);
  const legal = bottomLinks(settings?.bottomLinks, locale);
  const copyright = copyrightLine(settings?.copyright, {
    year: new Date().getFullYear(),
    owner: publisherDoc?.name || website.title,
  });

  const social = profiles.length > 0 && (
    <nav aria-label={SOCIAL_LABEL[locale] ?? SOCIAL_LABEL.en}>
      <FooterUI.Social>
        {profiles.map((profile) => (
          <FooterUI.Social.Item
            key={profile.key}
            href={profile.href}
            label={profile.label}
            className={styles.socialItem}
            target="_blank"
            rel="noopener noreferrer me"
          >
            <SocialIcon platform={profile.platform} />
          </FooterUI.Social.Item>
        ))}
      </FooterUI.Social>
    </nav>
  );

  const display = style === 'display';

  return (
    <FooterUI surface={footerSurface}>
      {display && website.title && (
        <FooterUI.Brand display name={accentuate(website.title)} mission={tagline}>
          {social}
        </FooterUI.Brand>
      )}
      <div className={display ? styles.columns : styles.grid}>
        {!display && website.title && (
          <FooterUI.Brand name={website.title} mission={tagline}>
            {social}
          </FooterUI.Brand>
        )}
        {publisher && <FooterUI.Publisher publisher={publisher} labels={publisherLabels(locale)} />}
        {sections.map((section) => (
          <Section key={section.key} section={section} />
        ))}
      </div>
      <FooterUI.BottomBar
        copyright={copyright ? <span className={styles.copyright}>{copyright}</span> : undefined}
      >
        {legal.map((link) => (
          <FooterLink key={link.key} link={link} />
        ))}
        <ThemeToggle />
      </FooterUI.BottomBar>
    </FooterUI>
  );
}
