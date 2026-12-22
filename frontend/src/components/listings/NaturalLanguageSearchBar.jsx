import React from 'react';
import {
  AlertCircle,
  Info,
  LoaderCircle,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const EXAMPLE_QUERIES = [
  'Vegetarian flatmate near Salt Lake under ₹8,000 who doesn’t smoke',
  'Private room in Kolkata under 12k',
  'Furnished room near Sector V below ₹10,000',
  'Female flatmate near New Town who is a working professional',
  'Non-smoker who maintains cleanliness and sleeps early',
];

export default function NaturalLanguageSearchBar({
  query,
  onQueryChange,
  onSearch,
  onClear,
  onSwitchToManual,
  loading = false,
  error = '',
  notice = '',
  ignoredPreferences = [],
  lastExtractedQuery = '',
  onEditExtractedFilters = null,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!loading) {
      onSearch?.(query);
    }
  };

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label
          className="grid gap-1.5 text-sm font-semibold text-foreground"
          htmlFor="nl-search-input"
        >
          <span className="flex items-center gap-1.5">
            <Sparkles aria-hidden="true" className="size-4 text-primary-text" />
            Describe what you’re looking for
          </span>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Input
                id="nl-search-input"
                aria-describedby="nl-search-hint"
                className="h-11 pr-10"
                disabled={loading}
                maxLength={300}
                onChange={(e) => onQueryChange?.(e.target.value)}
                placeholder="Describe your ideal room or flatmate..."
                type="text"
                value={query}
              />
              {query && !loading ? (
                <button
                  aria-label="Clear search description"
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-inset hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={onClear}
                  type="button"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
            <Button
              className="min-h-[44px] px-5 sm:shrink-0"
              disabled={loading || query.trim().length < 3}
              type="submit"
            >
              {loading ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  Understanding…
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" className="size-4" />
                  Search with AI
                </>
              )}
            </Button>
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-2" id="nl-search-hint">
          <span className="text-xs font-medium text-muted-foreground">Try:</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              className="inline-flex min-h-[36px] items-center rounded-full border border-line bg-inset px-3 py-1 text-left text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-primary-tint hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              disabled={loading}
              key={example}
              onClick={() => {
                onQueryChange?.(example);
                onSearch?.(example);
              }}
              type="button"
            >
              {example}
            </button>
          ))}
        </div>
      </form>

      {error ? (
        <div
          className="flex flex-col gap-3 rounded-inset border border-destructive/25 bg-destructive-soft p-3.5 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-2">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <p className="leading-[1.5]">{error}</p>
          </div>
          {onSwitchToManual ? (
            <Button
              className="min-h-[40px] shrink-0 bg-card text-foreground"
              onClick={onSwitchToManual}
              size="sm"
              type="button"
              variant="outline"
            >
              <SlidersHorizontal aria-hidden="true" />
              Use manual filters
            </Button>
          ) : null}
        </div>
      ) : null}

      {!error && (notice || ignoredPreferences.length > 0) ? (
        <div
          className="flex flex-col gap-2 rounded-inset border border-line bg-inset p-3.5 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
          role="status"
        >
          <div className="flex items-start gap-2">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
            <div className="space-y-1">
              {notice ? <p className="leading-[1.5]">{notice}</p> : null}
              {ignoredPreferences.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  Not yet filterable (skipped): {ignoredPreferences.join(', ')}
                </p>
              ) : null}
            </div>
          </div>
          {onEditExtractedFilters && lastExtractedQuery ? (
            <Button
              className="min-h-[40px] shrink-0"
              onClick={onEditExtractedFilters}
              size="sm"
              type="button"
              variant="outline"
            >
              <SlidersHorizontal aria-hidden="true" />
              Edit filters
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
