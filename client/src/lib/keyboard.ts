// The modifier of the app's keyboard shortcuts as the platform names it: ⌘ on a Mac, Ctrl elsewhere
export const MOD_KEY = typeof navigator !== "undefined" && navigator.platform.toUpperCase().includes("MAC") ? "⌘" : "Ctrl"
