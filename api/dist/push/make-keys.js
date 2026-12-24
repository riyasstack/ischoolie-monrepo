"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Prints a new key pair for browser push as two lines for the settings file:
 *   pnpm --silent --filter @ischoolie/api push:keys >> .env
 * The private key signs every push, so keep it as private as the other passwords. Making a new
 * pair later is safe, but browsers that turned push on with the old one must turn it on again.
 */
const web_push_1 = require("./web-push");
const keys = (0, web_push_1.newVapidKeys)();
process.stdout.write(`WEB_PUSH_PUBLIC_KEY=${keys.publicKey}\nWEB_PUSH_PRIVATE_KEY=${keys.privateKey}\n`);
//# sourceMappingURL=make-keys.js.map