import { attributes } from "./cal-it.js";

// A classic script has a currentScript while it runs. Read only its own
// fragment: two identical asset URLs can describe two different events.
const script = document.currentScript;
if (script && document.body?.contains(script)) {
  const params = new URLSearchParams(new URL(script.src).hash.slice(1));
  const widget = document.createElement("cal-it");
  for (const name of attributes) {
    if (params.has(name)) widget.setAttribute(name, params.get(name));
  }
  script.after(widget);
}
