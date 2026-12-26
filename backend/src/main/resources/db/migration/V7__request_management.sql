-- Request management: track updates and prevent duplicate pending requests.
ALTER TABLE match_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

UPDATE match_requests
SET updated_at = COALESCE(responded_at, created_at)
WHERE updated_at IS NULL;

ALTER TABLE match_requests ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE match_requests ALTER COLUMN updated_at SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_match_requests_pending_listing_participants
    ON match_requests (from_user_id, to_user_id, listing_id)
    WHERE status = 'PENDING' AND listing_id IS NOT NULL;
