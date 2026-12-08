import type { UserSubscription } from '@/types/subscription';
import { SubscriptionCard } from './SubscriptionCard';

type SubscriptionListProps = {
  subscriptions: UserSubscription[];
  busyId: string | null;
  onEdit: (subscription: UserSubscription) => void;
  onInactivate: (subscription: UserSubscription) => void;
  onRequestDelete: (subscription: UserSubscription) => void;
};

export function SubscriptionList({
  subscriptions,
  busyId,
  onEdit,
  onInactivate,
  onRequestDelete,
}: SubscriptionListProps) {
  return (
    <ul className="space-y-3">
      {subscriptions.map((subscription) => (
        <SubscriptionCard
          key={subscription.id}
          subscription={subscription}
          busy={busyId === subscription.id}
          onEdit={onEdit}
          onInactivate={onInactivate}
          onRequestDelete={onRequestDelete}
        />
      ))}
    </ul>
  );
}
