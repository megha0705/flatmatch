import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Edit3,
  Home,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { deleteListing, updateListingStatus } from '../api/listings';
import { Button } from '../components/ui/button';
import { ListingStatusBadge, PageHeading, Surface } from '../components/common/SharedUI';
import {
  capitalizeWords,
  formatDate,
  formatIndianPrice,
  formatRoomType,
  formatSpots,
} from '../utils/formatters';

export default function HostListingsPage({
  isAuthenticated,
  listings,
  loading,
  error,
  onRetry,
  onOpenAuth,
  onCreateNew,
  onEdit,
  onPreview,
  onListingsChanged,
  onNotice,
}) {
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  if (!isAuthenticated) {
    return (
      <div>
        <PageHeading
          eyebrow="Your place, in good hands"
          title="Your listings"
          description="Sign in to post and manage your rooms."
        />
        <Surface className="mx-auto max-w-xl p-8 text-center space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Sign in to manage listings</h2>
          <p className="text-sm text-muted-foreground">
            Create rooms, update availability, and upload photos from your host workspace.
          </p>
          <Button onClick={onOpenAuth} className="min-h-[44px] rounded-lg">
            <LogIn aria-hidden="true" /> Sign in or sign up
          </Button>
        </Surface>
      </div>
    );
  }

  const handleStatusChange = async (listing, nextStatus) => {
    setBusyId(listing.id);
    setActionError('');
    try {
      const res = await updateListingStatus(listing.id, nextStatus);
      onListingsChanged((prev) => prev.map((l) => (l.id === listing.id ? res.data : l)));
      onNotice(
        nextStatus === 'ACTIVE'
          ? 'Your listing is open again.'
          : nextStatus === 'FILLED'
            ? 'Your listing has been marked as filled.'
            : 'Your listing has been paused.'
      );
    } catch (err) {
      setActionError(err?.message || 'Failed to update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (listing) => {
    if (!window.confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;
    setBusyId(listing.id);
    setActionError('');
    try {
      await deleteListing(listing.id);
      onListingsChanged((prev) => prev.filter((l) => l.id !== listing.id));
      onNotice('Listing deleted.');
    } catch (err) {
      setActionError(err?.message || 'Failed to delete listing.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeading
        eyebrow="Your place, in good hands"
        title="Your listings"
        description="Keep your room details current and your next flatmate informed."
        action={
          <Button onClick={onCreateNew} className="min-h-[44px] rounded-lg">
            <Plus aria-hidden="true" /> Add a room
          </Button>
        }
      />

      {actionError ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {error ? (
        <Surface className="p-8 text-center space-y-3">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button onClick={onRetry} className="min-h-[44px] rounded-lg">
            <RefreshCw aria-hidden="true" /> Retry
          </Button>
        </Surface>
      ) : loading ? (
        <div className="grid gap-4" aria-busy="true">
          {[1, 2].map((n) => (
            <Surface key={n} className="h-32 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Surface className="p-8 text-center space-y-4">
          <Home className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-foreground">No rooms listed yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a room to start appearing in seeker searches and matches.
            </p>
          </div>
          <Button onClick={onCreateNew} className="min-h-[44px] rounded-lg">
            <Plus aria-hidden="true" /> Create your first listing
          </Button>
        </Surface>
      ) : (
        <div className="grid gap-4">
          {listings.map((listing) => {
            const firstPhoto = listing.photos?.[0]?.url || null;
            const isBusy = busyId === listing.id;

            return (
              <Surface
                key={listing.id}
                className="grid gap-4 p-4 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
                  {firstPhoto ? (
                    <img
                      alt={listing.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      src={firstPhoto}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted-foreground">
                      <Home className="size-6 opacity-60" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <ListingStatusBadge status={listing.status} />
                    <span className="text-xs text-muted-foreground">
                      {listing.locality}, {capitalizeWords(listing.city)}
                    </span>
                  </div>
                  <h2 className="mt-2 truncate font-semibold text-foreground">{listing.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatIndianPrice(listing.rentPerPerson)} / month · {formatRoomType(listing.roomType)} ·{' '}
                    {formatSpots(listing.spotsAvailable)}
                    {listing.availableFrom ? ` · From ${formatDate(listing.availableFrom)}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() =>
                      handleStatusChange(listing, listing.status === 'ACTIVE' ? 'FILLED' : 'ACTIVE')
                    }
                    className="min-h-[40px] rounded-lg"
                  >
                    {listing.status === 'ACTIVE' ? 'Mark filled' : 'Mark open'}
                  </Button>
                  {listing.status === 'ACTIVE' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(listing, 'PAUSED')}
                      className="min-h-[40px] rounded-lg"
                    >
                      Pause
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => onEdit(listing)}
                    className="min-h-[40px] rounded-lg"
                  >
                    <Edit3 aria-hidden="true" /> Edit
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={isBusy}
                    aria-label={`Delete ${listing.title}`}
                    onClick={() => handleDelete(listing)}
                    className="min-h-[40px] min-w-[40px] rounded-lg text-destructive hover:text-destructive"
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Preview ${listing.title}`}
                    onClick={() => onPreview(listing.id)}
                    className="min-h-[40px] min-w-[40px] rounded-lg"
                  >
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </Surface>
            );
          })}
        </div>
      )}
    </div>
  );
}
