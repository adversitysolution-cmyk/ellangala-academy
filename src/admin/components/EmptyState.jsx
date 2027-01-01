import React from 'react';
import { Inbox } from 'lucide-react';

// "Nothing here yet" message for lists and panels. `bare` drops the card
// frame when it sits inside a card already.
export default function EmptyState({
  title = 'Nothing here yet',
  description = 'There are no records matching your request.',
  icon: Icon = Inbox,
  action = null,
  bare = false
}) {
  return (
    <div className={`admin-empty${bare ? '' : ' admin-card'}`}>
      <div className="admin-empty__icon" aria-hidden="true"><Icon size={20} /></div>
      <h3 className="admin-empty__title">{title}</h3>
      {description && <p className="admin-empty__text">{description}</p>}
      {action && <div className="admin-empty__action">{action}</div>}
    </div>
  );
}
