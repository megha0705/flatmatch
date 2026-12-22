import React from 'react';
import { ArrowRight, FileText, Home, Plus, ShieldCheck } from 'lucide-react';
import { ListingStatusBadge, SectionHeading, StatBlock, Surface } from '../components/common/SharedUI';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { capitalizeWords, formatIndianPrice } from '../utils/formatters';

export default function HostOverviewPage({
  profile,
  myListings,
  loading,
  onNavigate,
  onViewRoom,
}) {
  const openCount = myListings.filter((l) => l.status === 'ACTIVE').length;
  const verificationLabel = profile
    ? profile.emailVerified
      ? 'Email verified'
      : 'Email not verified'
    : 'Set up profile';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-sm font-medium leading-5 text-primary-text">
            Your home, your way
          </p>
          <h1 className="type-page-title max-w-3xl break-words">
            Find the right person for your place.
          </h1>
          <p className="mt-2.5 max-w-[62ch] text-base leading-[1.625] text-muted-foreground">
            Publish your room details, share house expectations, and keep every listing up to date.
          </p>
        </div>
        <Button
          className="min-h-[44px] w-fit rounded-lg"
          onClick={() => {
            if (!profile) onNavigate('profile');
            else onNavigate('create-listing');
          }}
        >
          <Plus aria-hidden="true" /> Create a listing
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-5 border-y border-border py-5 sm:grid-cols-3">
        <StatBlock icon={Home} label="Open rooms" value={String(openCount)} />
        <StatBlock icon={FileText} label="Total listings" value={String(myListings.length)} />
        <div className="col-span-2 sm:col-span-1">
          <StatBlock icon={ShieldCheck} label="Account status" value={verificationLabel} />
        </div>
      </div>

      <section>
        <SectionHeading
          title="Your rooms"
          action={
            <Button
              className="min-h-[44px] px-0 text-sm"
              onClick={() => onNavigate('listings')}
              variant="link"
            >
              Manage rooms <ArrowRight aria-hidden="true" />
            </Button>
          }
        />

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
            {[1, 2].map((n) => (
              <Surface key={n} className="h-24 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : myListings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {myListings.slice(0, 4).map((listing) => {
              const photo = listing.photos?.[0]?.url || null;
              return (
                <button
                  key={listing.id}
                  type="button"
                  onClick={() => onViewRoom(listing.id)}
                  className="grid grid-cols-[100px_minmax(0,1fr)] items-center gap-4 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-muted">
                    {photo ? (
                      <img
                        alt={listing.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        src={photo}
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <Home className="size-5 opacity-60" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ListingStatusBadge status={listing.status} />
                      <span className="truncate text-xs text-muted-foreground">
                        {listing.locality}, {capitalizeWords(listing.city)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
                      {listing.title}
                    </p>
                    <p className="mt-1 text-sm font-bold text-primary-text">
                      {formatIndianPrice(listing.rentPerPerson)} / month
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <Surface className="p-6 text-sm text-muted-foreground">
            You haven&apos;t added a room yet. Click &ldquo;Create a listing&rdquo; above to get
            started.
          </Surface>
        )}
      </section>

      <section>
        <SectionHeading title="Room requests & messages" />
        <Surface className="flex items-center justify-between gap-4 p-5 opacity-80">
          <div>
            <p className="text-sm font-semibold text-foreground">Coming soon</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Incoming flatmate requests and direct chat will appear here once enabled on the
              server.
            </p>
          </div>
          <Badge variant="outline">Coming soon</Badge>
        </Surface>
      </section>
    </div>
  );
}
