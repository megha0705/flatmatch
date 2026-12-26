import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { getOutgoingRequests } from '../../api/requests';
import { EmptyState } from '../common/Feedback';
import { SectionHeading, Surface } from '../common/SharedUI';
import { Button } from '../ui/button';
import { formatDate } from '../../utils/formatters';
import RequestStatusBadge from './RequestStatusBadge';

function statusHint(request) {
  if (request.status === 'ACCEPTED') {
    const acceptedOn = request.respondedAt ? ` on ${formatDate(request.respondedAt)}` : '';
    return `Accepted${acceptedOn}. Chat is coming soon.`;
  }
  if (request.status === 'DECLINED') {
    const declinedOn = request.respondedAt ? ` on ${formatDate(request.respondedAt)}` : '';
    return `Declined${declinedOn}. You can send a new request from the room page.`;
  }
  if (request.status === 'PENDING') {
    return 'Waiting for the host to respond. Only the host can accept or decline it.';
  }
  return 'This request is no longer active.';
}

export default function SentRequestsSection({
  isAuthenticated = false,
  mode = null,
  refreshKey = 0,
  onViewRoom,
}) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRequests = useCallback(async () => {
    if (!isAuthenticated || mode !== 'NEED_ROOM') {
      setRequests([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await getOutgoingRequests(0, 5);
      setRequests(Array.isArray(data.content) ? data.content : []);
    } catch (err) {
      if (err?.status === 401) return;
      setError(err?.message || 'Could not load your sent requests.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, mode]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || mode !== 'NEED_ROOM') {
      setRequests([]);
      setError('');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError('');
    getOutgoingRequests(0, 5)
      .then((data) => {
        if (active) setRequests(Array.isArray(data.content) ? data.content : []);
      })
      .catch((err) => {
        if (!active || err?.status === 401) return;
        setError(err?.message || 'Could not load your sent requests.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, mode, refreshKey]);

  if (!isAuthenticated || mode !== 'NEED_ROOM') return null;

  if (error) {
    return (
      <section aria-labelledby="sent-requests-heading">
        <SectionHeading title="Requests you've sent" />
        <Surface className="p-5 sm:p-6">
          <EmptyState
            icon={AlertCircle}
            title="Unable to load your sent requests"
            description={error}
            action={
              <Button onClick={loadRequests} type="button" variant="outline">
                <RefreshCw aria-hidden="true" /> Try again
              </Button>
            }
          />
        </Surface>
      </section>
    );
  }

  if (loading && requests.length === 0) {
    return (
      <section aria-labelledby="sent-requests-heading" aria-busy="true">
        <span className="sr-only">Loading your sent requests…</span>
        <Surface className="h-28 animate-pulse bg-muted/40" />
      </section>
    );
  }

  if (requests.length === 0) return null;

  return (
    <section aria-labelledby="sent-requests-heading">
      <SectionHeading title="Requests you've sent" />
      <p className="mb-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
        Track replies from hosts for the rooms you asked about.
      </p>
      <div className="grid gap-3">
        {requests.map((request) => (
          <Surface key={request.id} className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium leading-5 text-muted-foreground">Room</p>
                <h3 className="mt-0.5 break-words font-display text-base font-semibold leading-6 text-foreground">
                  {request.listingTitle || 'Room listing'}
                </h3>
                <p className="mt-1 text-sm leading-[1.55] text-muted-foreground">
                  Sent {formatDate(request.createdAt)}
                </p>
              </div>
              <RequestStatusBadge className="shrink-0" status={request.status} />
            </div>

            {typeof request.message === 'string' && request.message.trim() ? (
              <p className="mt-3 whitespace-pre-line break-words rounded-inset bg-inset p-3 text-sm leading-[1.55] text-foreground">
                {request.message}
              </p>
            ) : null}

            <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-[1.55] text-muted-foreground">
                {statusHint(request)}
              </p>
              {request.listingId && onViewRoom ? (
                <Button
                  className="min-h-[44px] shrink-0 px-0 text-sm"
                  onClick={() => onViewRoom(request.listingId)}
                  type="button"
                  variant="link"
                >
                  View room <ArrowRight aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </Surface>
        ))}
      </div>
    </section>
  );
}
