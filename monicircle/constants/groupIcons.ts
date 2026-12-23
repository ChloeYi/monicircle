/**
 * Icons a circle can be given.
 *
 * These are MaterialCommunityIcons names, not emoji. Emoji are drawn by the
 * operating system, so the same circle looked different on iOS, Android and the
 * web (and rendered as muddy 3D blobs in some browsers). Vector icons stay
 * crisp everywhere and take the circle's accent colour.
 *
 * Stored on the group as `emoji` for backwards compatibility: groups created
 * before this change still hold an actual emoji character there, and the cards
 * fall back to drawing it as text when the value isn't one of these names.
 */
export const GROUP_ICONS = [
  // Money and property
  'piggy-bank-outline', 'home-outline', 'store-outline', 'key-outline',
  // Life events
  'ring', 'baby-carriage', 'school-outline', 'cake-variant-outline',
  // Travel and leisure
  'airplane', 'beach', 'golf', 'car-outline',
  // Together
  'account-group-outline', 'glass-mug-variant', 'coffee-outline', 'party-popper',
  // Everything else
  'church', 'book-open-page-variant-outline', 'soccer', 'palette-outline',
  'dog-side', 'star-outline',
] as const;

const ICON_SET = new Set<string>(GROUP_ICONS as readonly string[]);

/** True when a stored value is one of the icons above rather than a legacy emoji. */
export function isGroupIconName(value?: string | null): boolean {
  return !!value && ICON_SET.has(value);
}
