import type { ProductDetailsResponse, Variation } from "@/src/features/(web)/product/types";
import { isVideoFile } from "@/src/lib/utils";

export interface TryOnImageOption {
  url: string;
  /** Color (or other options) shown under the thumbnail, when known. */
  label: string | null;
  isCover: boolean;
}

const optionsOf = (variation: Variation) => variation.attribute_options || variation.attributeOptions || [];

/** The main image, then one per color variation, then the rest of the gallery. Videos cannot be tried on. */
export function getTryOnImageOptions({ product, attributes }: ProductDetailsResponse): TryOnImageOption[] {
  const titles = new Map((attributes ?? []).flatMap((attribute) => attribute.options.map((option) => [String(option.id), option.title] as const)));

  // Variations sharing a picture (one color in several sizes) are labelled by what they share.
  const shared = new Map<string, string[]>();
  for (const variation of product.variations ?? []) {
    if (!variation.image) continue;
    const ids = optionsOf(variation).map((option) => String(option.option_id));
    const previous = shared.get(variation.image);
    shared.set(variation.image, previous ? previous.filter((id) => ids.includes(id)) : ids);
  }
  // An option every variation has ("one size") says nothing about which picture is which.
  const all = (product.variations ?? []).map((variation) => optionsOf(variation).map((option) => String(option.option_id)));
  const tellsApart = (id: string) => !all.every((ids) => ids.includes(id));
  const labelFor = (url: string) => shared.get(url)?.filter(tellsApart).map((id) => titles.get(id)).filter(Boolean).join(" · ") || null;

  const urls = [product.cover, ...shared.keys(), ...(product.gallery ?? [])];
  return [...new Set(urls)]
    .filter((url): url is string => !!url && !isVideoFile(url))
    .map((url) => ({ url, label: labelFor(url), isCover: url === product.cover }));
}

/**
 * The image matching what is picked on the product page. A partial pick counts
 * too (a color without a size) as long as every match shows the same picture.
 */
export function getPickedVariationImage(variations: Variation[] | undefined, selected: Record<string, string>): string | null {
  const picks = Object.entries(selected).filter(([, value]) => value);
  if (!picks.length) return null;
  const images = new Set(
    (variations ?? [])
      .filter((variation) => picks.every(([attributeId, optionId]) => optionsOf(variation).some((option) => String(option.attribute_id) === attributeId && String(option.option_id) === optionId)))
      .map((variation) => variation.image)
      .filter(Boolean),
  );
  return images.size === 1 ? [...images][0] : null;
}
