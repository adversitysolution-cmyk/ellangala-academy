import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList, Users, IndianRupee, Inbox, CalendarDays, ArrowUpRight, ArrowDownRight, Minus,
  ChevronRight, Plus, MessageSquareText, Newspaper, ShoppingBag, UserPlus, Ticket, MapPin,
  Video, Flag, FileText, Clock, Bell, CheckCircle2
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import EmptyState from '../components/EmptyState';
import { Sparkline, StackedBars } from '../components/charts';
import { useAdminAuth } from '../context/AdminAuthContext';
import { enrollmentService } from '../services/enrollmentService';
import { orderService } from '../services/orderService';
import { adminUserService } from '../services/adminUserService';
import { blogService } from '../services/blogService';
import { communityAdminService } from '../services/communityAdminService';
import { adminNotificationService } from '../services/adminNotificationService';
import { eventService } from '../../features/events/services/eventService';
import {
  dailySeries, weeklyActivity, periodCompare, pipeline, topInterests, upcomingEvents,
  recentActivity, relativeTime, greeting, formatINR, orderAmount, orderCounts, rolling, cumulative
} from '../lib/dashboardMetrics';
import '../styles/dashboard.css';

const asList = (v, key) => (Array.isArray(v) ? v : (Array.isArray(v?.[key]) ? v[key] : []));

// Loads everything the dashboard needs; each source fails on its own.
function useDashboardData() {
  const [data, setData] = useState({ loading: true });
  useEffect(() => {
    let alive = true;
    const safe = (p) => Promise.resolve().then(() => p).catch(() => null);
    Promise.all([
      safe(enrollmentService.getEnrollments()),
      safe(orderService.getOrders()),
      safe(eventService.getEvents()),
      safe(adminUserService.getUsers({ sort: 'newest' })),
      safe(blogService.getBlogs()),
      safe(communityAdminService.getPosts({ status: 'all', limit: 100 })),
      safe(communityAdminService.getComments({ status: 'flagged', limit: 50 })),
      safe(adminNotificationService.getUnreadCount())
    ]).then(([enrollments, orders, events, users, blogs, posts, flagged, unread]) => {
      if (!alive) return;
      setData({
        loading: false,
        enrollments: asList(enrollments, 'enrollments'),
        orders: asList(orders, 'orders'),
        events: asList(events, 'events'),
        users: asList(users, 'users'),
        userStats: users?.stats || null,
        blogs: asList(blogs, 'blogs'),
        posts: asList(posts, 'posts'),
        flaggedComments: asList(flagged, 'comments'),
        unread: Number(unread) || 0
      });
    });
    return () => { alive = false; };
  }, []);
  return data;
}

function Trend({ change, invert = false }) {
  if (change === null || change === undefined) return <span className="dash-trend is-flat">No earlier data</span>;
  const up = change > 0;
  const good = invert ? !up : up;
  const Icon = change === 0 ? Minus : (up ? ArrowUpRight : ArrowDownRight);
  return (
    <span className={`dash-trend ${change === 0 ? 'is-flat' : (good ? 'is-up' : 'is-down')}`}>
      <Icon size={13} strokeWidth={2.4} />{Math.abs(change)}%<span className="dash-trend__vs">vs prior 30 days</span>
    </span>
  );
}

function Kpi({ icon: Icon, label, value, sub, series, color, to, change, tone }) {
  const body = (
    <>
      <div className="dash-kpi__top">
        <span className={`dash-kpi__icon tone-${tone}`}><Icon size={17} strokeWidth={2} /></span>
        <span className="dash-kpi__label">{label}</span>
        {to && <ChevronRight size={16} className="dash-kpi__go" />}
      </div>
      <div className="dash-kpi__row">
        <div>
          <div className="dash-kpi__value">{value}</div>
          {change !== undefined ? <Trend change={change} /> : <span className={`dash-trend ${/^\+/.test(String(sub)) ? 'is-up' : 'is-flat'}`}>{sub}</span>}
        </div>
        {series && <Sparkline data={series} color={color} label={`${label}, last 30 days`} />}
      </div>
    </>
  );
  return to ? <Link to={to} className="dash-kpi">{body}</Link> : <div className="dash-kpi">{body}</div>;
}

function CreateMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const items = [
    { to: '/admin/feed/new', icon: MessageSquareText, label: 'Feed post', hint: 'Share a reflection or update' },
    { to: '/admin/events/new', icon: CalendarDays, label: 'Event', hint: 'Workshop, series or session' },
    { to: '/admin/blogs/new', icon: Newspaper, label: 'Blog article', hint: 'Long-form writing' },
    { to: '/admin/products/new', icon: ShoppingBag, label: 'Product', hint: 'Book or resource' }
  ];
  return (
    <div className="admin-profile" ref={ref}>
      <button type="button" className="admin-btn admin-btn--primary" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <Plus size={16} strokeWidth={2.4} /> Create
      </button>
      {open && (
        <div className="admin-menu dash-create" role="menu">
          {items.map((it) => (
            <Link key={it.to} to={it.to} role="menuitem" className="admin-menu__item dash-create__item" onClick={() => setOpen(false)}>
              <span className="dash-create__icon"><it.icon size={16} /></span>
              <span><strong>{it.label}</strong><small>{it.hint}</small></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const ACTIVITY_META = {
  enquiry: { icon: ClipboardList, tone: 'amber', verb: 'asked about' },
  registration: { icon: Ticket, tone: 'violet', verb: 'registered for' },
  order: { icon: ShoppingBag, tone: 'green', verb: 'placed' },
  signup: { icon: UserPlus, tone: 'blue', verb: '' }
};

const formatEventDate = (d) => {
  const x = new Date(d);
  return { mon: x.toLocaleDateString('en-IN', { month: 'short' }), day: x.getDate() };
};

export default function AdminDashboardPage() {
  const { currentUser } = useAdminAuth();
  const d = useDashboardData();
  const now = useMemo(() => new Date(), []);

  const m = useMemo(() => {
    if (d.loading) return null;
    const enquiries = d.enrollments;
    const paidOrders = d.orders.filter(orderCounts);
    return {
      enquiryTrend: periodCompare(enquiries, 'submittedAt', 30, now),
      enquirySeries: rolling(dailySeries(enquiries, 'submittedAt', 60, now), 7).slice(-30),
      newCount: enquiries.filter((e) => String(e.status || 'New').toLowerCase() === 'new').length,
      oldestNew: enquiries.filter((e) => String(e.status || 'New').toLowerCase() === 'new')
        .map((e) => e.submittedAt).filter(Boolean).sort()[0],
      memberTrend: periodCompare(d.users, 'createdAt', 30, now),
      memberSeries: (() => { const s = dailySeries(d.users, 'createdAt', 30, now); const total = d.userStats?.total ?? d.users.length; return cumulative(s, total - s.reduce((a, b) => a + b, 0)); })(),
      memberTotal: d.userStats?.total ?? d.users.length,
      revenueTrend: periodCompare(d.orders, 'createdAt', 30, now, orderAmount),
      revenueSeries: rolling(dailySeries(paidOrders, 'createdAt', 60, now), 7).slice(-30),
      orders30: periodCompare(paidOrders, 'createdAt', 30, now).current,
      weeks: weeklyActivity(enquiries, 12, now),
      pipe: pipeline(enquiries),
      interests: topInterests(enquiries, 5),
      upcoming: upcomingEvents(d.events, enquiries, now, 4),
      activity: recentActivity({ enrollments: enquiries, orders: d.orders, users: d.users }, 7),
      draftBlogs: d.blogs.filter((b) => b.status === 'draft').length,
      scheduledPosts: d.posts.filter((p) => p.status === 'scheduled').length,
      publishedBlogs: d.blogs.filter((b) => b.status === 'published').length,
      publishedPosts: d.posts.filter((p) => p.status === 'published').length,
      lastPost: d.posts.filter((p) => p.status === 'published').map((p) => p.publishedAt || p.createdAt).filter(Boolean).sort().pop(),
      lastBlog: d.blogs.filter((b) => b.status === 'published').map((b) => b.publishedAt || b.createdAt).filter(Boolean).sort().pop()
    };
  }, [d, now]);

  const firstName = (currentUser?.name || '').replace(/^Dr\.?\s+/i, '').split(' ')[0];
  const today = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const attention = m ? [
    m.newCount > 0 && { to: '/admin/enrollments', icon: Inbox, tone: 'amber', title: `${m.newCount} new ${m.newCount === 1 ? 'enquiry' : 'enquiries'} to contact`, sub: m.oldestNew ? `Oldest waiting ${relativeTime(m.oldestNew, now)}` : '' },
    d.flaggedComments.length > 0 && { to: '/admin/feed', icon: Flag, tone: 'red', title: `${d.flaggedComments.length} flagged ${d.flaggedComments.length === 1 ? 'comment' : 'comments'}`, sub: 'Review in feed moderation' },
    d.unread > 0 && { to: '/admin/notifications', icon: Bell, tone: 'blue', title: `${d.unread} unread ${d.unread === 1 ? 'notification' : 'notifications'}`, sub: 'Site updates and alerts' },
    m.upcoming.find((e) => e.daysAway <= 7) && (() => {
      const e = m.upcoming.find((x) => x.daysAway <= 7);
      return { to: `/admin/events/${e.id}/registrations`, icon: CalendarDays, tone: 'violet', title: `${e.title}`, sub: `${e.daysAway === 0 ? 'Today' : `In ${e.daysAway} ${e.daysAway === 1 ? 'day' : 'days'}`} · ${e.registrations} registered` };
    })(),
    m.draftBlogs > 0 && { to: '/admin/blogs', icon: FileText, tone: 'slate', title: `${m.draftBlogs} draft ${m.draftBlogs === 1 ? 'article' : 'articles'}`, sub: 'Finish and publish' },
    m.scheduledPosts > 0 && { to: '/admin/feed', icon: Clock, tone: 'violet', title: `${m.scheduledPosts} scheduled ${m.scheduledPosts === 1 ? 'post' : 'posts'}`, sub: 'Will publish automatically' }
  ].filter(Boolean) : [];

  const pipeMax = m ? Math.max(1, ...m.pipe.map((p) => p.count)) : 1;

  return (
    <AdminLayout
      title={`${greeting(now)}${firstName ? `, ${firstName}` : ''}`}
      subtitle={today}
      action={<CreateMenu />}
    >
      {!m ? (
        <div className="dash-skeleton" aria-busy="true" aria-label="Loading dashboard">
          <div className="dash-kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="dash-kpi is-loading" />)}</div>
          <div className="dash-grid"><div className="admin-card is-loading dash-sk-tall" /><div className="admin-card is-loading dash-sk-tall" /></div>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <section className="dash-kpis" aria-label="Key numbers">
            <Kpi icon={ClipboardList} tone="amber" label="Enquiries · 30 days" value={m.enquiryTrend.current}
              change={m.enquiryTrend.change} series={m.enquirySeries} color="#C27F2C" to="/admin/enrollments" />
            <Kpi icon={Inbox} tone="red" label="Waiting for a reply" value={m.newCount}
              sub={m.newCount ? `Oldest ${relativeTime(m.oldestNew, now)}` : 'All caught up'} to="/admin/enrollments" />
            <Kpi icon={Users} tone="blue" label="Community members" value={m.memberTotal.toLocaleString('en-IN')}
              sub={m.memberTrend.current ? `+${m.memberTrend.current} joined in 30 days` : 'No new sign-ups in 30 days'} series={m.memberSeries} color="#2E90FA" to="/admin/users" />
            <Kpi icon={IndianRupee} tone="green" label="Book sales · 30 days" value={formatINR(m.revenueTrend.current)}
              change={m.revenueTrend.change} series={m.revenueSeries} color="#17B26A" to="/admin/orders" />
          </section>

          {/* Activity chart + pipeline */}
          <div className="dash-grid">
            <section className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Enquiries and registrations</h2>
                  <div className="admin-card__sub">Last 12 weeks · hover a week for details</div>
                </div>
                <div className="dash-legend">
                  <span><i style={{ background: '#C27F2C' }} />Enquiries</span>
                  <span><i style={{ background: '#7A5AF8' }} />Event registrations</span>
                </div>
              </div>
              <div className="admin-card__body dash-chart-body">
                {m.weeks.some((w) => w.enquiries || w.registrations) ? (
                  <StackedBars rows={m.weeks} series={[
                    { key: 'enquiries', label: 'Enquiries', color: '#C27F2C' },
                    { key: 'registrations', label: 'Registrations', color: '#7A5AF8' }
                  ]} />
                ) : (
                  <EmptyState bare icon={ClipboardList} title="No enquiries in the last 12 weeks" description="New enquiries and event registrations will be charted here." />
                )}
              </div>
            </section>

            <section className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Enquiry pipeline</h2>
                  <div className="admin-card__sub">All {d.enrollments.length} enquiries by status</div>
                </div>
                <Link to="/admin/enrollments" className="dash-link">Open <ChevronRight size={15} /></Link>
              </div>
              <div className="admin-card__body dash-pipe">
                {m.pipe.map((p) => (
                  <div key={p.status} className="dash-pipe__row">
                    <span className="dash-pipe__label">{p.status}</span>
                    <span className="dash-pipe__track"><span className={`dash-pipe__fill st-${p.status.toLowerCase()}`} style={{ width: `${(p.count / pipeMax) * 100}%` }} /></span>
                    <span className="dash-pipe__num">{p.count}</span>
                  </div>
                ))}
                {m.interests.length > 0 && (
                  <>
                    <div className="dash-subhead">Most asked about</div>
                    <ol className="dash-interests">
                      {m.interests.map((it) => (
                        <li key={it.label}><span className="admin-clamp-1">{it.label}</span><strong>{it.count}</strong></li>
                      ))}
                    </ol>
                  </>
                )}
              </div>
            </section>
          </div>

          {/* Upcoming events + needs attention */}
          <div className="dash-grid">
            <section className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Upcoming events</h2>
                  <div className="admin-card__sub">Registrations so far</div>
                </div>
                <Link to="/admin/events" className="dash-link">All events <ChevronRight size={15} /></Link>
              </div>
              {m.upcoming.length ? (
                <ul className="dash-events">
                  {m.upcoming.map((ev) => {
                    const dt = formatEventDate(ev.date);
                    const cap = Number(ev.capacity) || 0;
                    const pct = cap ? Math.min(100, Math.round((ev.registrations / cap) * 100)) : null;
                    const online = String(ev.mode || '').toLowerCase().includes('online');
                    return (
                      <li key={ev.id}>
                        <Link to={`/admin/events/${ev.id}/registrations`} className="dash-event">
                          <span className="dash-event__date"><small>{dt.mon}</small>{dt.day}</span>
                          <span className="dash-event__main">
                            <span className="dash-event__title admin-clamp-1">{ev.title}</span>
                            <span className="dash-event__meta">
                              {online ? <Video size={13} /> : <MapPin size={13} />}
                              {online ? 'Online' : (ev.venue || ev.city || ev.mode || 'Venue TBA')}
                              {ev.startTime ? ` · ${ev.startTime}` : ''}
                              <span className="dash-event__when">{ev.daysAway === 0 ? 'Today' : ev.daysAway === 1 ? 'Tomorrow' : `in ${ev.daysAway} days`}</span>
                            </span>
                          </span>
                          <span className="dash-event__regs">
                            <strong>{ev.registrations}{cap ? <small> / {cap}</small> : null}</strong>
                            {pct !== null
                              ? <span className="dash-event__bar"><span style={{ width: `${pct}%` }} /></span>
                              : <small>registered</small>}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState bare icon={CalendarDays} title="No upcoming events" description="Published events with a future date appear here."
                  action={<Link to="/admin/events/new" className="admin-btn admin-btn--sm"><Plus size={14} /> New event</Link>} />
              )}
            </section>

            <section className="admin-card">
              <div className="admin-card__header">
                <h2 className="admin-card__title">Needs attention</h2>
              </div>
              {attention.length ? (
                <ul className="dash-todo">
                  {attention.map((a) => (
                    <li key={a.title}>
                      <Link to={a.to} className="dash-todo__item">
                        <span className={`dash-todo__icon tone-${a.tone}`}><a.icon size={16} /></span>
                        <span className="dash-todo__text"><strong className="admin-clamp-1">{a.title}</strong>{a.sub && <small>{a.sub}</small>}</span>
                        <ChevronRight size={16} className="dash-todo__go" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState bare icon={CheckCircle2} title="All caught up" description="No enquiries, comments or drafts are waiting on you." />
              )}
            </section>
          </div>

          {/* Recent activity + content */}
          <div className="dash-grid">
            <section className="admin-card">
              <div className="admin-card__header">
                <h2 className="admin-card__title">Recent activity</h2>
              </div>
              {m.activity.length ? (
                <ul className="dash-feed">
                  {m.activity.map((a, i) => {
                    const meta = ACTIVITY_META[a.kind];
                    return (
                      <li key={`${a.kind}-${i}`}>
                        <Link to={a.to} className="dash-feed__item">
                          <span className={`dash-feed__icon tone-${meta.tone}`}><meta.icon size={15} /></span>
                          <span className="dash-feed__text">
                            <strong>{a.title}</strong> {meta.verb} <span className="dash-feed__detail">{a.detail}</span>
                            {a.kind === 'order' && a.amount ? <span className="dash-feed__amount"> · {formatINR(a.amount)}</span> : null}
                          </span>
                          <time className="dash-feed__time" dateTime={a.at}>{relativeTime(a.at, now)}</time>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState bare title="No activity yet" description="Enquiries, registrations, orders and sign-ups will show up here." />
              )}
            </section>

            <section className="admin-card">
              <div className="admin-card__header">
                <h2 className="admin-card__title">Content</h2>
              </div>
              <div className="dash-content">
                <Link to="/admin/feed" className="dash-content__item">
                  <span className="dash-content__icon tone-amber"><MessageSquareText size={16} /></span>
                  <span className="dash-content__text"><strong>{m.publishedPosts}</strong> feed posts<small>{m.lastPost ? `Last posted ${relativeTime(m.lastPost, now)}` : 'Nothing posted yet'}</small></span>
                </Link>
                <Link to="/admin/blogs" className="dash-content__item">
                  <span className="dash-content__icon tone-blue"><Newspaper size={16} /></span>
                  <span className="dash-content__text"><strong>{m.publishedBlogs}</strong> published articles<small>{m.lastBlog ? `Last published ${relativeTime(m.lastBlog, now)}` : 'Nothing published yet'}</small></span>
                </Link>
                <Link to="/admin/orders" className="dash-content__item">
                  <span className="dash-content__icon tone-green"><ShoppingBag size={16} /></span>
                  <span className="dash-content__text"><strong>{m.orders30}</strong> book orders in 30 days<small>{d.orders.length} orders in total</small></span>
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
