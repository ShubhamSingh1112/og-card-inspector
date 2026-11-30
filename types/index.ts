export interface OgMetadata {
  url: string;
  finalUrl: string;
  title: string;
  standardTitle: string;
  titleSource: 'og:title' | 'twitter:title' | 'html-title' | 'missing';
  description: string;
  descriptionSource: 'og:description' | 'twitter:description' | 'description' | 'missing';
  image: string;
  imageWidth?: number | null;
  imageHeight?: number | null;
  declaredImageWidth?: number | null;
  declaredImageHeight?: number | null;
  images: SocialImageCheck[];
  duplicateTags: DuplicateMetaTag[];
  observedTags: ObservedMetaTag[];
  emptyTags: string[];
  ogTitlePresent: boolean;
  ogDescriptionPresent: boolean;
  ogImagePresent: boolean;
  canonicalPresent: boolean;
  ogUrlPresent: boolean;
  siteName: string;
  twitterCard: 'summary' | 'summary_large_image' | 'app' | 'player' | string;
  twitterCardPresent: boolean;
  twitterSite?: string;
  twitterCreator?: string;
  favicon?: string;
  faviconPresent: boolean;
  canonicalUrl?: string;
  ogUrl?: string;
  themeColor?: string;
  author?: string;
  type?: string;
  locale?: string;
}

export type SocialImageSource = 'og:image:secure_url' | 'og:image' | 'twitter:image:src' | 'twitter:image' | 'image';
export type SocialImageStatus = 'pending' | 'valid' | 'invalid-url' | 'blocked' | 'timeout' | 'too-large' | 'invalid-type' | 'invalid-content' | 'unavailable' | 'not-checked';

export interface SocialImageCheck {
  url: string;
  source: SocialImageSource;
  status: SocialImageStatus;
  isHttps: boolean;
  finalUrl?: string;
  httpStatus?: number;
  contentType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  aspectRatio?: number;
  declaredWidth?: number | null;
  declaredHeight?: number | null;
  dimensionMismatch?: boolean;
  message?: string;
}

export interface DuplicateMetaTag {
  name: string;
  count: number;
  values: string[];
}

export interface ObservedMetaTag {
  attribute: 'property' | 'name';
  name: string;
  value: string;
}

export type IssueSeverity = 'good' | 'info' | 'warning' | 'critical';

export interface HealthIssue {
  id: string;
  title: string;
  description: string;
  evidence: string;
  severity: IssueSeverity;
  scoreImpact: number;
  recommendation?: string;
}

export interface HealthReport {
  score: number; // 0 - 100
  issues: HealthIssue[];
  metrics: {
    titleLength: number;
    descriptionLength: number;
    hasImage: boolean;
    imageAccessible: boolean;
    imageUsesHttps: boolean;
    imageDimensionMismatch: boolean;
    imageDimensionsKnown: boolean;
    hasTwitterCard: boolean;
    hasOgTitle: boolean;
    hasOgDescription: boolean;
    hasFavicon: boolean;
    hasCanonical: boolean;
    hasOgUrl: boolean;
    duplicateTagCount: number;
  };
  scoringNote: string;
}

export type PlatformType = 'all' | 'twitter' | 'linkedin' | 'discord' | 'slack';
