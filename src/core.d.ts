export interface CalendarEventInput {
  title: string;
  start: string;
  end?: string;
  timezone?: string;
  location?: string;
  description?: string;
  uid?: string;
  /** iCalendar revision; requires an explicit stable uid. */
  sequence?: number;
  /** ISO timestamp with an explicit UTC offset. */
  lastModified?: string;
  /** Absolute HTTP(S) URL for the canonical event. */
  url?: string;
  status?: "CONFIRMED" | "TENTATIVE" | "CANCELLED";
}

export interface NormalizedEvent {
  title: string;
  /** Inclusive start, UTC Unix milliseconds. */
  from: number;
  /** Exclusive end, UTC Unix milliseconds. */
  until: number;
  allDay: boolean;
  timezone?: string;
  location: string;
  description: string;
  uid: string;
}

export function normalizeEvent(event: CalendarEventInput): NormalizedEvent;
export function buildCalendarLinks(
  event: CalendarEventInput,
): Record<"google" | "outlook" | "yahoo", string>;
export function toICS(
  event: CalendarEventInput,
  options?: { now?: Date },
): string;
