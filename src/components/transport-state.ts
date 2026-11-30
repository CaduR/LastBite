import { useSyncExternalStore } from "react";
import { changeAssignment, routeKey, type Assignment, type TransportAction } from "@/lib/transport";
import { type Lot } from "./workspace-state";

const storage = "lastbite:transport";
const empty: Assignment = { picked: [] };
type Assignments = Record<string, Assignment>;

function read() {
  return sessionStorage.getItem(storage) ?? "{}";
}

function subscribe(listener: () => void) {
  window.addEventListener(storage, listener);
  return () => window.removeEventListener(storage, listener);
}

export function useAssignments(): Assignments {
  return JSON.parse(useSyncExternalStore(subscribe, read, () => "{}"));
}

export function assignmentFor(assignments: Assignments, lot: Lot) {
  return assignments[routeKey(lot)];
}

export function updateTransport(lots: Lot[], key: string, action: TransportAction) {
  const assignments: Assignments = JSON.parse(read());
  assignments[key] = changeAssignment(lots, assignments[key] ?? empty, action, Date.now());
  sessionStorage.setItem(storage, JSON.stringify(assignments));
  window.dispatchEvent(new Event(storage));
}
