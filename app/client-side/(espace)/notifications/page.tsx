"use client";

import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/client-side/demo-store";
import { Chip } from "@/components/client-side/form";
import { PageHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { Card, Divider, Screen, ScreenBody } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import {
  seedNotifications,
  type ClientNotification,
  type NotificationIcon,
  type NotificationKind,
} from "@/lib/mock/client-side";

// Figma: 12 · Notifications (21:6926)
const t = copy.notifications;
type Filter = "all" | NotificationKind;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: t.filters.all },
  { key: "payment", label: t.filters.payments },
  { key: "plan", label: t.filters.plans },
  { key: "offer", label: t.filters.offers },
];

const ICONS: Record<NotificationIcon, { name: string; bg: string }> = {
  clock: { name: "clock-amber", bg: "bg-qist-warning-soft" },
  bag: { name: "notif-bag", bg: "bg-qist-primary-soft" },
  check: { name: "check-green", bg: "bg-qist-success-soft" },
  card: { name: "card-green", bg: "bg-qist-success-soft" },
};

type Item = ClientNotification & { unread: boolean };

function NotificationGroup({
  title,
  items,
  onOpen,
}: {
  title: string;
  items: Item[];
  onOpen: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="flex w-full flex-col gap-3.5">
      <h2 className="text-sm leading-[18px] font-semibold text-qist-muted">{title}</h2>
      <Card as="ul" className="gap-3">
        {items.map((n, i) => (
          <li key={n.id} className="flex flex-col gap-3">
            {i > 0 ? <Divider /> : null}
            <Link
              href={n.href}
              onClick={() => onOpen(n.id)}
              className="flex w-full items-start gap-[9px] rounded-qist-field focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
            >
              <span className={cn("flex shrink-0 items-center justify-center rounded-full p-2.5", ICONS[n.icon].bg)}>
                <QIcon name={ICONS[n.icon].name} size={20} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <p className="text-sm leading-[18px] font-semibold text-qist-ink">{n.title}</p>
                <p className="text-xs leading-4 text-qist-muted">{n.body}</p>
                <p className="text-[11px] leading-[15px] text-qist-muted">{n.time}</p>
              </div>
              {n.unread ? <QIcon name="unread-dot" size={6} alt={t.unread} /> : null}
            </Link>
          </li>
        ))}
      </Card>
    </section>
  );
}

export default function NotificationsPage() {
  const { readNotificationIds, markRead } = useDemo();
  const [filter, setFilter] = useState<Filter>("all");
  const items: Item[] = seedNotifications.map((n) => ({ ...n, unread: !readNotificationIds.includes(n.id) }));
  const visible = items.filter((n) => filter === "all" || n.kind === filter);

  return (
    <Screen>
      <PageHeader
        title={t.title}
        backHref="/client-side/carte"
        action={
          <button
            type="button"
            onClick={() => markRead(items.map((n) => n.id))}
            className="text-[11px] leading-[15px] font-semibold whitespace-nowrap text-qist-link"
          >
            {t.markAllRead}
          </button>
        }
      />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <div className="flex w-full gap-[5px]">
          {FILTERS.map((f) => (
            <Chip key={f.key} size="sm" label={f.label} selected={filter === f.key} onClick={() => setFilter(f.key)} />
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="w-full py-6 text-center text-[13px] text-qist-muted">{t.empty}</p>
        ) : (
          <>
            <NotificationGroup
              title={t.today}
              items={visible.filter((n) => n.group === "today")}
              onOpen={(id) => markRead([id])}
            />
            <NotificationGroup
              title={t.thisWeek}
              items={visible.filter((n) => n.group === "week")}
              onOpen={(id) => markRead([id])}
            />
          </>
        )}
      </ScreenBody>
    </Screen>
  );
}
