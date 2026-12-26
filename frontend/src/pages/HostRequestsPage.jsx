import React, { useState } from 'react';
import {
  Inbox,
  RefreshCw,
} from 'lucide-react';
import { EmptyState, ErrorState, InlineNotice } from '../components/common/Feedback';
import {
  EmailVerifiedPill,
  InitialAvatar,
  PageHeading,
  Surface,
} from '../components/common/SharedUI';
import RequestStatusBadge from '../components/requests/RequestStatusBadge';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { formatDate, formatOccupation } from '../utils/formatters';

export default function HostRequestsPage({
  requests = [],
  loading = false,
  error = '',
  page = 0,
  totalPages = 0,
  totalElements = 0,
  onRetry,
  onPageChange,
  onAccept,
  onDecline,
  onViewRoom,
  onNavigateToListings,
}) {
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declining, setDeclining] = useState(false);

  const handleAccept = async (request) => {
    if (!request || busyId) return;
    setBusyId(request.id);
    setActionError('');
    try {
      await onAccept(request.id);
    } catch (err) {
      setActionError(err?.message || 'Could not accept this request.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDecline = async () => {
    if (!declineTarget || declining) return;
    const request = declineTarget;
    setDeclining(true);
    setBusyId(request.id);
    setActionError('');
    try {
      await onDecline(request.id);
      setDeclineTarget(null);
    } catch (err) {
      setActionError(err?.message || 'Could not decline this request.');
      setDeclineTarget(null);
    } finally {
      setDeclining(false);
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeading
        title="Room requests"
        description="Review people who want to stay in your rooms. Only you, as the listing host, can accept or decline their requests."
        action={
          <Button disabled={loading} onClick={onRetry} type="button" variant="outline">
            <RefreshCw aria-hidden="true" /> Refresh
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
        <div aria-busy="true" className="grid gap-4">
          <span className="sr-only">Loading room requests…</span>
          {[1, 2, 3].map((item) => (
            <Surface key={item} className="h-44 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <Surface className="p-6 sm:p-8">
          <EmptyState
            icon={Inbox}
            title="No room requests yet"
            description="When a seeker asks to stay in one of your open rooms, their request will appear here for you to accept or decline."
            action={
              onNavigateToListings ? (
                <Button onClick={onNavigateToListings} type="button" variant="outline">
                  View my listings
                </Button>
              ) : null
            }
          />
        </Surface>
      ) : (
        <>
          {totalElements > 0 ? (
            <p className="mb-4 text-sm text-muted-foreground">
              {totalElements} {totalElements === 1 ? 'request' : 'requests'} received
            </p>
          ) : null}

          <div className="grid gap-4">
            {requests.map((request) => {
              const isBusy = busyId === request.id;
              const ageAndOccupation = [
                request.senderAge ? `${request.senderAge} years` : null,
                formatOccupation(request.senderOccupation),
              ]
                .filter(Boolean)
                .join(' · ');
              const senderName = request.senderName || 'Seeker';
              const isPending = request.status === 'PENDING';

              return (
                <Surface key={request.id} className="p-4 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <InitialAvatar
                        name={senderName}
                        photoUrl={request.senderPhotoUrl || null}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words font-display text-lg font-semibold leading-6 text-foreground">
                            {senderName}
                          </h2>
                          {request.senderEmailVerified ? <EmailVerifiedPill /> : null}
                        </div>
                        {ageAndOccupation ? (
                          <p className="mt-0.5 break-words text-sm text-muted-foreground">
                            {ageAndOccupation}
                          </p>
                        ) : null}
                        <p className="mt-1 text-sm text-muted-foreground">
                          Requested {formatDate(request.createdAt)}
                        </p>
                      </div>
                    </div>
                    <RequestStatusBadge className="self-start" status={request.status} />
                  </div>

                  <div className="mt-4 rounded-inset bg-inset p-3.5 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium leading-5 text-muted-foreground">Room</p>
                        <p className="mt-0.5 break-words text-sm font-semibold text-foreground">
                          {request.listingTitle || 'Room listing'}
                        </p>
                      </div>
                      {request.listingId && onViewRoom ? (
                        <Button
                          className="min-h-[44px] shrink-0 px-3 text-sm"
                          onClick={() => onViewRoom(request.listingId)}
                          type="button"
                          variant="outline"
                        >
                          View room
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {typeof request.message === 'string' && request.message.trim() ? (
                    <div className="mt-4">
                      <p className="text-xs font-medium leading-5 text-muted-foreground">
                        Message from {senderName}
                      </p>
                      <p className="mt-1 whitespace-pre-line break-words rounded-inset border border-line bg-card p-3.5 text-sm leading-[1.6] text-foreground">
                        {request.message}
                      </p>
                    </div>
                  ) : null}

                  {isPending ? (
                    <div className="mt-4 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
                      <Button
                        className="w-full sm:w-auto"
                        disabled={isBusy}
                        onClick={() => setDeclineTarget(request)}
                        type="button"
                        variant="outline"
                      >
                        Decline
                      </Button>
                      <Button
                        className="w-full sm:w-auto"
                        disabled={isBusy}
                        loading={isBusy && !declining}
                        loadingText="Accepting…"
                        onClick={() => handleAccept(request)}
                        type="button"
                      >
                        Accept request
                      </Button>
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-line pt-4 text-sm text-muted-foreground">
                      {request.status === 'ACCEPTED'
                        ? `Accepted${request.respondedAt ? ` on ${formatDate(request.respondedAt)}` : ''}. Chat is coming soon.`
                        : `Declined${request.respondedAt ? ` on ${formatDate(request.respondedAt)}` : ''}.`}
                    </p>
                  )}
                </Surface>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <nav
              aria-label="Room request pages"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-inset border border-line bg-card p-3"
            >
              <Button
                disabled={loading || page <= 0}
                onClick={() => onPageChange(page - 1)}
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </p>
              <Button
                disabled={loading || page + 1 >= totalPages}
                onClick={() => onPageChange(page + 1)}
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <Dialog
        open={Boolean(declineTarget)}
        onOpenChange={(open) => {
          if (!open && !declining) setDeclineTarget(null);
        }}
      >
        <DialogContent hideClose={declining}>
          <DialogHeader>
            <DialogTitle>Decline this request?</DialogTitle>
            <DialogDescription>
              {declineTarget
                ? `${declineTarget.senderName || 'This seeker'}'s request for “${declineTarget.listingTitle || 'your listing'}” will be marked as declined. This cannot be undone.`
                : 'This request will be marked as declined. This cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              disabled={declining}
              onClick={() => setDeclineTarget(null)}
              type="button"
              variant="outline"
            >
              Keep pending
            </Button>
            <Button
              className="border-transparent bg-destructive text-destructive-foreground hover:bg-[#9A1E14] active:bg-[#841A12]"
              loading={declining}
              loadingText="Declining…"
              onClick={confirmDecline}
              type="button"
            >
              Decline request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
