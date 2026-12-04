// Synthetic seed rows built from the same mock files the UI uses (lib/mock/*), so DB and offline
// fallback tell the same story.
import {
  demoClient,
  seedBalanceDa,
  seedNotifications,
  seedPlans,
  seedTransactions,
} from "@/lib/mock/client-side";
import { DEMO_POSITION, seedStores } from "@/lib/mock/stores";

export function seedStoreRows() {
  return seedStores.map((s) => ({ ...s }));
}

export function seedClientRows() {
  return {
    client: {
      id: demoClient.id,
      firstName: demoClient.firstName,
      lastName: demoClient.lastName,
      phoneDigits: demoClient.phoneDigits,
      wilaya: demoClient.wilaya,
      levelCapDa: demoClient.levelCapDa,
      balanceDa: seedBalanceDa,
      frozen: false,
      lat: DEMO_POSITION.lat,
      lng: DEMO_POSITION.lng,
    },
    plans: seedPlans.map((p) => ({
      id: p.id,
      clientId: demoClient.id,
      storeId: p.storeId,
      product: p.product,
      totalDa: p.totalDa,
      months: p.months,
      createdOn: p.installments[0].dueDate,
    })),
    installments: seedPlans.flatMap((p) =>
      p.installments.map((i) => ({
        id: i.id,
        planId: p.id,
        idx: i.index,
        dueDate: i.dueDate,
        amountDa: i.amountDa,
        paidOn: i.paidOn,
        method: i.paidOn ? "EDAHABIA" : null,
      })),
    ),
    transactions: seedTransactions.map((t) => ({ ...t, clientId: demoClient.id })),
    notifications: seedNotifications.map((n) => ({
      id: n.id,
      clientId: demoClient.id,
      group: n.group,
      kind: n.kind,
      icon: n.icon,
      title: n.title,
      body: n.body,
      timeLabel: n.time,
      href: n.href,
      read: false,
    })),
  };
}
