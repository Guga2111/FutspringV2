import { SearchInput } from "@/components/ui/search-input"

// The request is debounced by the page.
export function PlatformSearch({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="w-full md:max-w-xs">
      <SearchInput value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} />
    </div>
  )
}
