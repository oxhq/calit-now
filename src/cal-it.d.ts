/** Import in a browser to register the <cal-it> custom element. */
export const attributes: readonly (
  | "title"
  | "start"
  | "end"
  | "timezone"
  | "location"
  | "description"
  | "uid"
  | "sequence"
  | "last-modified"
  | "url"
  | "status"
  | "lang"
  | "providers"
  | "button"
)[];
declare global {
  interface HTMLElementTagNameMap {
    "cal-it": HTMLElement;
  }
}
