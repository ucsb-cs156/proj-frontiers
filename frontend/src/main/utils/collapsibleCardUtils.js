// Whether a CollapsibleCard is open can be kept in the browser's local
// storage; see main/components/Common/CollapsibleCard.
//
// Local storage can be unavailable (for example, blocked by browser settings);
// remembering whether a card is open is a convenience, so that is never
// treated as an error.
export function getStoredOpen(storageKey, defaultOpen) {
  if (storageKey) {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "true" || stored === "false") {
        return stored === "true";
      }
    } catch {
      // ignored; see above
    }
  }
  return defaultOpen;
}

export function storeOpen(storageKey, open) {
  try {
    window.localStorage.setItem(storageKey, String(open));
  } catch {
    // ignored; see above
  }
}
