import React, { useState } from 'react';
import {
  ArrowRight,
  Edit3,
  Home,
  Lock,
  LogIn,
  Plus,
  Trash2,
} from 'lucide-react';
import { deleteListing, updateListingStatus } from '../api/listings';
import { EmptyState, ErrorState, InlineNotice } from '../components/common/Feedback';
import { ListingStatusBadge, PageHeading, Surface } from '../components/common/SharedUI';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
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
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  if (!isAuthenticated) {
    return (
      <div>
        <PageHeading
          title="Your listings"
          description="Sign in to post and manage your rooms."
        />
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={Lock}
            title="Sign in to manage listings"
            description="Create rooms, update availability, and upload photos from your host workspace."
            action={
              <Button onClick={onOpenAuth}>
                <LogIn aria-hidden="true" /> Sign in or sign up
              </Button>
            }
          />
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

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const listing = deleteTarget;
    setDeleting(true);
    setBusyId(listing.id);
    setActionError('');
    try {
      await deleteListing(listing.id);
      onListingsChanged((prev) => prev.filter((l) => l.id !== listing.id));
      onNotice('Listing deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err?.message || 'Failed to delete listing.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeading
        title="Your listings"
        description="Keep your room details current and your next flatmate informed."
        action={
          <Button onClick={onCreateNew}>
            <Plus aria-hidden="true" /> Add a room
          </Button>
        }
      />

      {actionError ? (
        <InlineNotice className="mb-4" tone="danger">
          {actionError}
        </InlineNotice>
      ) : null}

      {error ? (
        <Surface className="p-6 sm:p-8">
          <ErrorState description={error} onRetry={onRetry} />
        </Surface>
      ) : loading ? (
        <div className="grid gap-4" aria-busy="true">
          {[1, 2].map((n) => (
            <Surface key={n} className="h-32 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Surface className="p-6 sm:p-8">
          <EmptyState
            icon={Home}
            title="No rooms listed yet"
            description="Add a room to start appearing in seeker searches and matches."
            action={
              <Button onClick={onCreateNew} variant="outline">
                <Plus aria-hidden="true" /> Create your first listing
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid gap-4">
          {listings.map((listing) => {
            const firstPhoto = listing.photos?.[0]?.url || null;
            const isBusy = busyId === listing.id;

            return (
              <Surface
                key={listing.id}
                className="grid gap-4 p-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-start sm:p-5"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-inset bg-muted">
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
                    <span className="text-sm text-muted-foreground">
                      {listing.locality}, {capitalizeWords(listing.city)}
                    </span>
                  </div>
                  <h2 className="mt-2 break-words font-display text-lg font-semibold leading-6 text-foreground">
                    {listing.title}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {formatIndianPrice(listing.rentPerPerson)} / month
                    </span>
                    <span>{formatRoomType(listing.roomType)}</span>
                    <span>{formatSpots(listing.spotsAvailable)}</span>
                    {listing.availableFrom ? (
                      <span>From {formatDate(listing.availableFrom)}</span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() =>
                        handleStatusChange(
                          listing,
                          listing.status === 'ACTIVE' ? 'FILLED' : 'ACTIVE'
                        )
                      }
                    >
                      {listing.status === 'ACTIVE' ? 'Mark filled' : 'Mark open'}
                    </Button>
                    {listing.status === 'ACTIVE' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(listing, 'PAUSED')}
                      >
                        Pause
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => onEdit(listing)}
                    >
                      <Edit3 aria-hidden="true" /> Edit
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={isBusy}
                      aria-label={`Delete ${listing.title}`}
                      onClick={() => setDeleteTarget(listing)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Preview ${listing.title}`}
                      onClick={() => onPreview(listing.id)}
                    >
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent hideClose={deleting}>
          <DialogHeader>
            <DialogTitle>Delete this listing?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `“${deleteTarget.title}” will be permanently removed. This cannot be undone.`
                : 'This listing will be permanently removed. This cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Keep listing
            </Button>
            <Button
              type="button"
              loading={deleting}
              loadingText="Deleting…"
              onClick={confirmDelete}
              className="border-transparent bg-destructive text-destructive-foreground hover:bg-[#9A1E14] active:bg-[#841A12]"
            >
              Delete listing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
