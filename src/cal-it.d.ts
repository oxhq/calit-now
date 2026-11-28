/** Import in a browser to register the <cal-it> custom element. */
export const attributes: readonly (
  | "title"
  | "start"
  | "end"
  | "timezone"
  | "location"
  | "description"
  | "uid"
  | "lang"
  | "providers"
  | "button"
)[];
declare global {
  interface HTMLElementTagNameMap {
    "cal-it": HTMLElement;
  }
}
