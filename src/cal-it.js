import { buildCalendarLinks, toICS } from "./core.js";

export const attributes = Object.freeze([
  "title",
  "start",
  "end",
  "timezone",
  "location",
  "description",
  "uid",
  "sequence",
  "last-modified",
  "url",
  "status",
  "lang",
  "providers",
  "button",
]);
const choices = Object.freeze(["google", "outlook", "yahoo", "ics"]);
const names = {
  google: "Google Calendar",
  outlook: "Outlook",
  yahoo: "Yahoo Calendar",
};
const copy = {
  en: {
    action: "Add to calendar",
    group: "Choose a calendar",
    options: "Choose an option",
    ics: "Download .ics",
    invalid: "Check this event’s dates or calendar details.",
  },
  es: {
    action: "Agregar al calendario",
    group: "Elige un calendario",
    options: "Elige una opción",
    ics: "Descargar .ics",
    invalid: "Revisa las fechas y el título u otros datos del evento.",
  },
};
const css = `
:host{position:relative;display:inline-block;font:inherit;color:inherit}
*,*::before,*::after{box-sizing:border-box}
button,a{font:inherit}
button{display:inline-flex;align-items:center;justify-content:center;gap:.65em;min-height:2.65em;padding:.55em 1em;
  border:1px solid transparent;border-radius:var(--cal-it-radius,.55em);cursor:pointer;font-weight:650;
  background:var(--cal-it-accent,#273d32);color:var(--cal-it-on-accent,#fff)}
button::after{content:"";height:.44em;width:.44em;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-.12em) rotate(45deg)}
button:disabled{cursor:not-allowed;opacity:.65}
button:focus-visible,a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
[role=group]{position:absolute;inset-inline-start:0;top:calc(100% + .3em);z-index:10;
  min-width:max-content;padding:.35em;border:1px solid #d1d7d3;border-radius:var(--cal-it-radius,.55em);
  background:#fff;color:#19271e;box-shadow:0 .4em 1.3em #17271b24}
a{display:block;padding:.5em .7em;border-radius:.3em;color:inherit;text-decoration:none}
a:hover,a:focus-visible{background:#eaf1eb}
::slotted(a),::slotted(button){display:block;width:100%;padding:.5em .7em;border:0;border-radius:.3em;font:inherit;
  background:transparent;color:inherit;text-align:start;text-decoration:none;cursor:pointer}
::slotted(a:hover),::slotted(button:hover),::slotted(:focus-visible){background:#eaf1eb}
::slotted(:focus-visible){outline:2px solid currentColor;outline-offset:1px}
::slotted(button:disabled){opacity:.65;cursor:not-allowed}
[role=status]{display:block;max-width:25em;font-size:.85em}
[hidden]{display:none!important}
`;
const part = (node, name) => {
  node.setAttribute("part", name);
  return node;
};

// Register once: the classic embed can coexist with the module and with other snippets.
if (!customElements.get("cal-it")) {
  class CalIt extends HTMLElement {
    static observedAttributes = attributes;
    #button;
    #menu;
    #actions;
    #error;
    #download;
    #outside = (event) => {
      if (!event.composedPath().includes(this)) this.#open(false);
    };
    constructor() {
      super();
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = css;
      this.#button = part(document.createElement("button"), "button");
      this.#button.type = "button";
      this.#button.setAttribute("aria-controls", "cal-options");
      this.#button.setAttribute("aria-expanded", "false");
      this.#menu = part(document.createElement("div"), "menu");
      this.#menu.id = "cal-options";
      this.#menu.hidden = true;
      this.#menu.setAttribute("role", "group");
      this.#actions = document.createElement("slot");
      this.#actions.name = "actions";
      this.#menu.append(this.#actions);
      this.#error = part(document.createElement("span"), "error");
      this.#error.id = "cal-error";
      this.#error.setAttribute("role", "status");
      this.#error.hidden = true;
      root.append(style, this.#button, this.#menu, this.#error);
      this.#button.addEventListener("click", () =>
        this.#open(this.#menu.hidden),
      );
      root.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !this.#menu.hidden) {
          event.preventDefault();
          this.#open(false);
          this.#button.focus();
        } else if (
          event.key === "ArrowDown" &&
          event.target === this.#button &&
          !this.#button.disabled
        ) {
          event.preventDefault();
          this.#open(true);
          const first = this.#menu.querySelector("a") ?? this.#customActions()[0];
          first?.focus();
        }
      });
      this.#actions.addEventListener("slotchange", () => this.#render());
      this.#actions.addEventListener("click", (event) => {
        const action = this.#customActions().find((el) => event.composedPath().includes(el));
        if (!action) return;
        const restore = this.ownerDocument.activeElement === action;
        this.#open(false);
        if (restore) this.#button.focus();
      });
      this.addEventListener("focusout", () =>
        queueMicrotask(() => {
          if (!this.matches(":focus-within")) this.#open(false);
        }),
      );
    }
    connectedCallback() {
      this.#render();
    }
    disconnectedCallback() {
      this.#open(false);
      this.#release();
    }
    attributeChangedCallback() {
      if (this.isConnected) this.#render();
    }
    #open(open) {
      this.#menu.hidden = !open;
      this.#button.setAttribute("aria-expanded", String(open));
      if (open)
        this.ownerDocument.addEventListener("click", this.#outside, true);
      else this.ownerDocument.removeEventListener("click", this.#outside, true);
    }
    #release() {
      if (this.#download) URL.revokeObjectURL(this.#download);
      this.#download = null;
    }
    #customActions() {
      return this.#actions.assignedElements().filter((el) => el.matches("a[href]:not([hidden]), button:not(:disabled):not([hidden])"));
    }
    #render() {
      this.#open(false);
      this.#release();
      while (this.#menu.firstElementChild !== this.#actions) {
        this.#menu.firstElementChild.remove();
      }
      const custom = this.#customActions();
      const data = Object.fromEntries(
        attributes
          .filter((name) => this.hasAttribute(name))
          .map((name) => [name, this.getAttribute(name)]),
      );
      const lang = (
        data.lang ||
        this.closest("[lang]")?.lang ||
        this.ownerDocument.documentElement.lang ||
        "en"
      )
        .toLowerCase()
        .split("-")[0];
      const t = lang === "es" ? copy.es : copy.en;
      this.#button.textContent = data.button?.trim() || t.action;
      this.#menu.setAttribute("aria-label", custom.length ? t.options : t.group);
      this.#error.hidden = true;
      this.#button.disabled = false;
      this.#button.removeAttribute("aria-describedby");
      try {
        const urls = buildCalendarLinks(data);
        const providers =
          data.providers == null
            ? choices
            : data.providers.trim() === ""
              ? []
              : [
                ...new Set(
                  data.providers
                    .toLowerCase()
                    .split(",")
                    .map((s) => s.trim()),
                ),
              ];
        if ((!providers.length && !custom.length) || providers.some((p) => !choices.includes(p)))
          throw new RangeError("Invalid providers");
        const sequence = data.sequence;
        const ics = providers.includes("ics")
          ? toICS({
              ...data,
              sequence:
                sequence === undefined ? undefined
                  : /^\d+$/.test(sequence) ? Number(sequence) : NaN,
              lastModified: data["last-modified"],
            })
          : undefined;
        for (const provider of providers) {
          const link = part(document.createElement("a"), "option");
          link.textContent = names[provider] || t.ics;
          if (provider === "ics") {
            link.download = "event.ics";
            link.href = "#";
            link.addEventListener("click", () => {
              this.#download ??= URL.createObjectURL(
                new Blob([ics], {
                  type: "text/calendar;charset=utf-8",
                }),
              );
              link.href = this.#download;
            });
          } else {
            link.href = urls[provider];
            link.target = "_blank";
            link.rel = "noopener noreferrer";
          }
          link.addEventListener("click", () => this.#open(false));
          this.#menu.insertBefore(link, this.#actions);
        }
      } catch {
        this.#button.disabled = true;
        this.#error.textContent = t.invalid;
        this.#error.hidden = false;
        this.#button.setAttribute("aria-describedby", "cal-error");
      }
    }
  }
  customElements.define("cal-it", CalIt);
}
