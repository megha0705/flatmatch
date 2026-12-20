import React from 'react';
import { EmailVerifiedPill } from './SharedUI';

/**
 * Compatibility wrapper for listing screens that still import the
 * standalone email-verification badge. The wording stays truthful:
 * this confirms email ownership only.
 */
export default function EmailVerifiedBadge({ className = '' }) {
  return <EmailVerifiedPill className={className} />;
}
