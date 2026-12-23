import React from 'react';
import { ArrowRight, FileText, Home, Plus, ShieldCheck } from 'lucide-react';
import { EmptyState, ErrorState } from '../components/common/Feedback';
import {
  ListingStatusBadge,
  PageHeading,
  SectionHeading,
  StatBlock,
  Surface,
} from '../components/common/SharedUI';
import { Button } from '../components/ui/button';
import { capitalizeWords, formatIndianPrice } from '../utils/formatters';

export default function HostOverviewPage({
  profile,
  myListings,
  loading,
  error = '',
  onRetry,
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
      <PageHeading
        title="Find the right person for your place."
        description="Publish your room details, share house expectations, and keep every listing up to date."
        action={
          <Button
            className="w-fit"
            onClick={() => {
              if (!profile) onNavigate('profile');
              else onNavigate('create-listing');
            }}
          >
            <Plus aria-hidden="true" /> Create a listing
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-5 border-y border-line py-5 sm:grid-cols-3">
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

        {error ? (
          <Surface className="p-6 sm:p-8">
            <ErrorState description={error} onRetry={onRetry} />
          </Surface>
        ) : loading ? (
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
                  className="grid grid-cols-[100px_minmax(0,1fr)] items-center gap-4 rounded-card border border-line bg-card p-3 text-left transition-[border-color,box-shadow] duration-150 ease-out hover:border-line-strong hover:shadow-elevation-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-inset bg-muted">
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
                      <span className="truncate text-sm text-muted-foreground">
                        {listing.locality}, {capitalizeWords(listing.city)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
                      {listing.title}
                    </p>
                    <p className="mt-1 font-display text-sm font-semibold tabular-nums text-foreground">
                      {formatIndianPrice(listing.rentPerPerson)} / month
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <Surface className="p-6 sm:p-8">
            <EmptyState
              icon={Home}
              title="No rooms listed yet"
              description="Add a room to start appearing in seeker searches and matches."
              action={
                <Button
                  onClick={() => {
                    if (!profile) onNavigate('profile');
                    else onNavigate('create-listing');
                  }}
                  variant="outline"
                >
                  <Plus aria-hidden="true" /> Create your first listing
                </Button>
              }
            />
          </Surface>
        )}
      </section>

      <section>
        <SectionHeading title="Room requests & messages" />
        <Surface className="p-5">
          <p className="text-sm font-semibold text-foreground">Coming soon</p>
          <p className="mt-1 max-w-[60ch] text-sm leading-[1.55] text-muted-foreground">
            Incoming flatmate requests and direct chat will appear here once enabled on the server.
          </p>
        </Surface>
      </section>
    </div>
  );
}
