// From a checkout: npm ci && npm run build && node examples/headless.mjs
import { toICS } from "../dist/core.js";
process.stdout.write(toICS({title:"Open studio",start:"2027-04-10",uid:"studio-20270410@example.org"}));
