import {
  LayoutDashboard,
  Bell,
  Users,
  ClipboardList,
  CalendarDays,
  Award,
  MessageSquareText,
  Newspaper,
  BookOpen,
  ShoppingBag,
  TicketPercent,
  QrCode
} from 'lucide-react';

// Admin navigation, grouped by what the work is about. Used by the sidebar
// and by the top bar's breadcrumb.
export const ADMIN_NAV = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
      { label: 'Notifications', icon: Bell, path: '/admin/notifications', badge: 'notifications' }
    ]
  },
  {
    label: 'People',
    items: [
      { label: 'Users', icon: Users, path: '/admin/users' },
      { label: 'Enrollments', icon: ClipboardList, path: '/admin/enrollments' }
    ]
  },
  {
    label: 'Programs',
    items: [
      { label: 'Events', icon: CalendarDays, path: '/admin/events' },
      { label: 'Certificates', icon: Award, path: '/admin/certificate-templates' }
    ]
  },
  {
    label: 'Content',
    items: [
      { label: 'Feed', icon: MessageSquareText, path: '/admin/feed', also: ['/admin/community'] },
      { label: 'Blogs', icon: Newspaper, path: '/admin/blogs' }
    ]
  },
  {
    label: 'Shop',
    items: [
      { label: 'Products', icon: BookOpen, path: '/admin/products' },
      { label: 'Orders', icon: ShoppingBag, path: '/admin/orders' },
      { label: 'Coupons', icon: TicketPercent, path: '/admin/coupons' },
      { label: 'QR links', icon: QrCode, path: '/admin/qr-links' }
    ]
  }
];

// The nav item a path belongs to (e.g. /admin/events/12/edit → Events).
export function findNavItem(pathname) {
  for (const group of ADMIN_NAV) {
    for (const item of group.items) {
      const roots = [item.path, ...(item.also || [])];
      if (roots.some((root) => pathname === root || pathname.startsWith(`${root}/`))) return { group, item };
    }
  }
  if (pathname.startsWith('/admin/events/')) return { group: ADMIN_NAV[2], item: ADMIN_NAV[2].items[0] };
  return null;
}
