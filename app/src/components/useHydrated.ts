"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

// Keep the first render identical to the server. Browser-only values are
// available immediately on subsequent client navigations.
export function useHydrated() {
  return useSyncExternalStore(subscribe, client, server);
}
