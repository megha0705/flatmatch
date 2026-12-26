import React from 'react';
import { Badge } from '../ui/badge';
import { formatRequestStatus } from '../../utils/formatters';

const STATUS_VARIANTS = {
  PENDING: 'warning',
  ACCEPTED: 'success',
  DECLINED: 'destructive',
  CANCELLED: 'muted',
};

export default function RequestStatusBadge({ status, className = '' }) {
  if (!status) return null;
  return (
    <Badge className={className} variant={STATUS_VARIANTS[status] || 'muted'}>
      {formatRequestStatus(status)}
    </Badge>
  );
}
