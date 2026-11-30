import type { HealthIssue, HealthReport, OgMetadata, SocialImageCheck } from "@/types";

function comparableHttpUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

function imageEvidence(image: SocialImageCheck | undefined) {
  if (!image) return "No social image URL was found.";
  const facts = [image.url, image.httpStatus ? `HTTP ${image.httpStatus}` : "no successful response", image.contentType, image.width && image.height ? `${image.width} × ${image.height}px` : undefined, image.sizeBytes !== undefined ? `${image.sizeBytes} bytes` : undefined].filter(Boolean);
  return facts.join(" · ");
}

export function evaluateMetaHealth(metadata: OgMetadata): HealthReport {
  const issues: HealthIssue[] = [];
  let score = 100;
  const add = (issue: Omit<HealthIssue, "scoreImpact"> & { scoreImpact?: number }) => {
    const scoreImpact = issue.scoreImpact ?? 0;
    score += scoreImpact;
    issues.push({ ...issue, scoreImpact });
  };

  const titleLen = metadata.title.trim().length;
  const descLen = metadata.description.trim().length;
  const primaryImage = metadata.images.find((image) => image.status === "valid" && (image.finalUrl ?? image.url) === metadata.image)
    ?? metadata.images.find((image) => image.status === "valid")
    ?? metadata.images[0];
  const imageAccessible = primaryImage?.status === "valid";
  const hasDimensions = Boolean(primaryImage?.width && primaryImage.height);

  if (!titleLen) {
    add({ id: "title-missing", title: "No page title found", description: "Neither Open Graph, X, nor the standard HTML title provided text.", evidence: "og:title, twitter:title, and <title> are empty or missing.", severity: "critical", scoreImpact: -24, recommendation: "Add a descriptive page title. It will also be the fallback when social-specific title metadata is absent." });
  } else if (!metadata.ogTitlePresent) {
    add({ id: "og-title-missing", title: "Open Graph title is missing", description: `The preview falls back to ${metadata.titleSource === "html-title" ? "the HTML title" : "another available title"}.`, evidence: `${metadata.titleSource}: “${metadata.title}”`, severity: "warning", scoreImpact: -5, recommendation: "Add og:title if you want to control the title shown in Open Graph previews." });
  } else if (titleLen > 70) {
    add({ id: "title-too-long", title: "Title may be truncated", description: "Long titles can be shortened in some social previews.", evidence: `og:title contains ${titleLen} characters.`, severity: "warning", scoreImpact: -6, recommendation: "Review the title in the platform previews and shorten it if the key message is clipped." });
  } else {
    add({ id: "title-present", title: "Open Graph title is present", description: "A title value is available for link previews.", evidence: `og:title: “${metadata.title}”`, severity: "good" });
  }

  if (!descLen) {
    add({ id: "description-missing", title: "No page description found", description: "Open Graph, X, and standard description metadata did not provide text.", evidence: "og:description, twitter:description, and meta description are empty or missing.", severity: "critical", scoreImpact: -18, recommendation: "Write a concise page description that explains what the link contains." });
  } else if (!metadata.ogDescriptionPresent) {
    add({ id: "og-description-missing", title: "Open Graph description is missing", description: `The preview falls back to ${metadata.descriptionSource === "description" ? "the standard meta description" : "another available description"}.`, evidence: `${metadata.descriptionSource}: “${metadata.description}”`, severity: "warning", scoreImpact: -4, recommendation: "Add og:description if you want to control the description shown in Open Graph previews." });
  } else if (descLen > 200) {
    add({ id: "description-too-long", title: "Description may be truncated", description: "Some platforms show only part of a long description.", evidence: `og:description contains ${descLen} characters.`, severity: "warning", scoreImpact: -5, recommendation: "Review the preview text and move the most useful context earlier." });
  } else {
    add({ id: "description-present", title: "Open Graph description is present", description: "A description value is available for link previews.", evidence: `og:description: “${metadata.description}”`, severity: "good" });
  }

  if (!metadata.images.length) {
    add({ id: "image-missing", title: "No social image URL found", description: "The page did not provide an Open Graph or X image URL.", evidence: "og:image and twitter:image are missing or empty.", severity: "critical", scoreImpact: -25, recommendation: "Publish a public raster image over HTTPS, then add its URL as og:image." });
  } else if (!imageAccessible) {
    const failed = primaryImage;
    add({ id: "image-unavailable", title: "The primary social image could not be verified", description: failed?.message ?? "The image request did not return a supported, readable image.", evidence: imageEvidence(failed), severity: "critical", scoreImpact: -22, recommendation: "Check that the image URL is public, returns an image content type, and allows external requests." });
  } else if (primaryImage) {
    if (!primaryImage.isHttps) add({ id: "image-not-https", title: "Social image uses HTTP", description: "The image is accessible, but its URL or final redirect is not HTTPS.", evidence: primaryImage.finalUrl ?? primaryImage.url, severity: "warning", scoreImpact: -3, recommendation: "Publish the image over HTTPS and update og:image to its HTTPS URL." });
    if (primaryImage.dimensionMismatch) add({ id: "image-declared-dimensions-mismatch", title: "Declared image dimensions do not match", description: "The dimensions in the page metadata differ from the dimensions read from the image file.", evidence: `Declared ${primaryImage.declaredWidth ?? "unknown"} × ${primaryImage.declaredHeight ?? "unknown"}; file is ${primaryImage.width} × ${primaryImage.height}px.`, severity: "warning", scoreImpact: -5, recommendation: "Correct or remove the og:image:width and og:image:height values." });
    if (hasDimensions && primaryImage.width && primaryImage.height) {
      const ratio = primaryImage.width / primaryImage.height;
      if (ratio < 1.7 || ratio > 2.1 || primaryImage.width < 600) {
        add({ id: "image-dimensions-suboptimal", title: "Image dimensions may crop or soften", description: "The verified dimensions are outside the inspector’s broad large-card guidance.", evidence: `${primaryImage.width} × ${primaryImage.height}px; aspect ratio ${ratio.toFixed(2)}:1.`, severity: "warning", scoreImpact: -7, recommendation: "Review how this image appears in each preview. A 1200 × 630 image is a common large-card starting point." });
      } else {
        add({ id: "image-verified", title: "Social image is reachable", description: "The server returned a supported raster image and its dimensions were read from the file.", evidence: imageEvidence(primaryImage), severity: "good" });
      }
    } else {
      add({ id: "image-dimensions-unknown", title: "Image dimensions are unavailable", description: "The image was reachable, but its file format’s dimensions could not be read by this checker.", evidence: imageEvidence(primaryImage), severity: "info" as HealthIssue["severity"] });
    }
  }

  if (!metadata.ogImagePresent && metadata.images.length) {
    add({ id: "og-image-missing", title: "og:image is missing", description: "An X image fallback exists, but Open Graph metadata has no og:image value.", evidence: metadata.images.map((image) => `${image.source}: ${image.url}`).join(" · "), severity: "warning", scoreImpact: -3, recommendation: "Add og:image if the page should provide a social image to Open Graph consumers." });
  }
  for (const image of metadata.images) {
    if (image === primaryImage) continue;
    if (image.status === "valid") {
      add({ id: `image-verified-${image.source}-${image.url}`, title: `Additional ${image.source} image is reachable`, description: "The image URL returned a supported image response.", evidence: imageEvidence(image), severity: "good" });
    } else if (image.status === "not-checked") {
      add({ id: `image-not-checked-${image.source}`, title: "Additional image was not checked", description: image.message ?? "The per-inspection image check limit was reached.", evidence: `${image.source}: ${image.url}`, severity: "info" });
    } else {
      add({ id: `image-invalid-${image.source}-${image.url}`, title: `Additional ${image.source} image could not be verified`, description: image.message ?? "The image check failed.", evidence: imageEvidence(image), severity: "warning", scoreImpact: -2, recommendation: "Check that this image URL returns a public, supported raster image." });
    }
  }

  if (!metadata.twitterCardPresent) {
    add({ id: "twitter-card-missing", title: "X card type is not declared", description: "No twitter:card value was found. Platform defaults may vary.", evidence: "twitter:card is missing.", severity: "warning", scoreImpact: -5, recommendation: "If you want a large image card on X, add twitter:card with summary_large_image and verify it in the preview." });
  } else if (!["summary", "summary_large_image", "app", "player"].includes(metadata.twitterCard)) {
    add({ id: "twitter-card-invalid", title: "X card type is empty or unrecognized", description: "The declared value is not one of the card types this checker recognizes.", evidence: `twitter:card: ${metadata.twitterCard || "(empty)"}`, severity: "warning", scoreImpact: -3, recommendation: "Review the twitter:card value against the card type your page intends to use." });
  } else {
    add({ id: "twitter-card-present", title: "X card type is declared", description: "The page explicitly sets a Twitter/X card type.", evidence: `twitter:card: ${metadata.twitterCard}`, severity: "good" });
  }

  if (metadata.type) add({ id: "og-type-present", title: "Open Graph type is declared", description: "The page declares its Open Graph content type.", evidence: `og:type: ${metadata.type}`, severity: "good" });
  else add({ id: "og-type-missing", title: "og:type is not declared", description: "This is informational; the appropriate type depends on the page content.", evidence: "og:type is missing.", severity: "info" });

  const finalUrl = comparableHttpUrl(metadata.finalUrl);
  const canonicalUrl = metadata.canonicalUrl ? comparableHttpUrl(metadata.canonicalUrl) : null;
  const ogUrl = metadata.ogUrl ? comparableHttpUrl(metadata.ogUrl) : null;
  if (!metadata.canonicalPresent) {
    add({ id: "canonical-missing", title: "Canonical URL is missing", description: "No rel=canonical link was found. This is informational for this preview check.", evidence: "link[rel=canonical] is missing.", severity: "info" });
  } else if (!canonicalUrl) {
    add({ id: "canonical-invalid", title: "Canonical URL is malformed or unsupported", description: "The canonical link could not be read as an HTTP or HTTPS URL.", evidence: metadata.canonicalUrl ?? "Empty canonical href.", severity: "warning", scoreImpact: -4, recommendation: "Use an absolute HTTP or HTTPS canonical URL." });
  } else {
    add({ id: "canonical-present", title: "Canonical URL is present", description: canonicalUrl === finalUrl ? "The canonical URL matches the final page URL." : "The canonical URL points to a different URL than the inspected page; this may be intentional.", evidence: `Canonical: ${canonicalUrl} · Final page: ${finalUrl ?? metadata.finalUrl}`, severity: "good" });
    if (finalUrl && canonicalUrl !== finalUrl) add({ id: "canonical-differs", title: "Canonical and inspected URLs differ", description: "A different canonical target can be intentional, but it is useful to confirm the page is pointing to the intended version.", evidence: `Canonical: ${canonicalUrl} · Inspected: ${finalUrl}`, severity: "warning", recommendation: "Confirm the canonical target and use that URL consistently in social metadata if appropriate." });
  }

  if (!metadata.ogUrlPresent) {
    add({ id: "og-url-missing", title: "og:url is missing", description: "No explicit Open Graph URL was found.", evidence: "og:url is missing.", severity: "info" });
  } else if (!ogUrl) {
    add({ id: "og-url-invalid", title: "og:url is malformed or unsupported", description: "The Open Graph URL could not be read as an HTTP or HTTPS URL.", evidence: metadata.ogUrl ?? "Empty og:url content.", severity: "warning", scoreImpact: -3, recommendation: "Use an absolute HTTP or HTTPS URL for og:url." });
  } else if (finalUrl && ogUrl !== finalUrl) {
    add({ id: "og-url-differs", title: "og:url differs from the final page URL", description: "The page’s Open Graph URL and the URL reached after redirects are different.", evidence: `og:url: ${ogUrl} · Final page: ${finalUrl}`, severity: "warning", recommendation: "Check whether the difference is intentional, such as a canonical domain or locale redirect." });
  }

  for (const duplicate of metadata.duplicateTags) {
    add({ id: `duplicate-${duplicate.name}`, title: `Duplicate ${duplicate.name} tags`, description: "Different parsers may choose different values when a metadata tag appears more than once.", evidence: `${duplicate.count} values: ${duplicate.values.map((value) => value ? `“${value}”` : "(empty)").join(", ")}`, severity: "warning", scoreImpact: -Math.min(3, duplicate.count - 1), recommendation: "Keep one authoritative value for this tag." });
  }
  for (const name of metadata.emptyTags) {
    if (metadata.duplicateTags.some((duplicate) => duplicate.name === name)) continue;
    add({ id: `empty-${name}`, title: `Empty ${name} tag`, description: "The tag exists but contains no value.", evidence: `${name} has an empty content attribute.`, severity: "warning", scoreImpact: -1, recommendation: "Add a value or remove the empty tag." });
  }

  if (!metadata.faviconPresent) add({ id: "favicon-missing", title: "Favicon link is missing", description: "No icon link was found in the page head. This does not affect the social preview checks.", evidence: "No link[rel=icon] or apple-touch-icon value was found.", severity: "info" });
  else add({ id: "favicon-present", title: "Favicon link is present", description: "A browser icon link was found.", evidence: metadata.favicon ?? "The icon link has no resolved URL.", severity: "good" });

  const normalizedScore = Math.max(0, Math.min(100, score));
  return {
    score: normalizedScore,
    issues,
    scoringNote: "A transparent checklist score from the checks below; it is not a search ranking or a prediction of platform reach.",
    metrics: {
      titleLength: titleLen,
      descriptionLength: descLen,
      hasImage: metadata.images.length > 0,
      imageAccessible,
      imageUsesHttps: Boolean(primaryImage?.isHttps),
      imageDimensionMismatch: Boolean(primaryImage?.dimensionMismatch),
      imageDimensionsKnown: hasDimensions,
      hasTwitterCard: metadata.twitterCardPresent,
      hasOgTitle: metadata.ogTitlePresent,
      hasOgDescription: metadata.ogDescriptionPresent,
      hasFavicon: metadata.faviconPresent,
      hasCanonical: metadata.canonicalPresent,
      hasOgUrl: metadata.ogUrlPresent,
      duplicateTagCount: metadata.duplicateTags.length,
    },
  };
}
