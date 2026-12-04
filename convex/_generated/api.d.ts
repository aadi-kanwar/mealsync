/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as access from "../access.js";
import type * as auth from "../auth.js";
import type * as authLimits from "../authLimits.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as directory from "../directory.js";
import type * as http from "../http.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_csv from "../lib/csv.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_headcount from "../lib/headcount.js";
import type * as lib_hubSync from "../lib/hubSync.js";
import type * as lib_inputRules from "../lib/inputRules.js";
import type * as lib_meals from "../lib/meals.js";
import type * as lib_menus from "../lib/menus.js";
import type * as lib_messages from "../lib/messages.js";
import type * as lib_passwords from "../lib/passwords.js";
import type * as lib_property from "../lib/property.js";
import type * as lib_reminders from "../lib/reminders.js";
import type * as lib_sessions from "../lib/sessions.js";
import type * as lib_ssoTicket from "../lib/ssoTicket.js";
import type * as lib_staffRoles from "../lib/staffRoles.js";
import type * as lib_streaks from "../lib/streaks.js";
import type * as lib_time from "../lib/time.js";
import type * as lib_validators from "../lib/validators.js";
import type * as meals from "../meals.js";
import type * as menus from "../menus.js";
import type * as notifications from "../notifications.js";
import type * as push from "../push.js";
import type * as reports from "../reports.js";
import type * as residents from "../residents.js";
import type * as seed from "../seed.js";
import type * as settings from "../settings.js";
import type * as setup from "../setup.js";
import type * as sso from "../sso.js";
import type * as ssoNode from "../ssoNode.js";
import type * as staff from "../staff.js";
import type * as streaks from "../streaks.js";
import type * as users from "../users.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  access: typeof access;
  auth: typeof auth;
  authLimits: typeof authLimits;
  crons: typeof crons;
  dashboard: typeof dashboard;
  directory: typeof directory;
  http: typeof http;
  "lib/audit": typeof lib_audit;
  "lib/csv": typeof lib_csv;
  "lib/errors": typeof lib_errors;
  "lib/functions": typeof lib_functions;
  "lib/headcount": typeof lib_headcount;
  "lib/hubSync": typeof lib_hubSync;
  "lib/inputRules": typeof lib_inputRules;
  "lib/meals": typeof lib_meals;
  "lib/menus": typeof lib_menus;
  "lib/messages": typeof lib_messages;
  "lib/passwords": typeof lib_passwords;
  "lib/property": typeof lib_property;
  "lib/reminders": typeof lib_reminders;
  "lib/sessions": typeof lib_sessions;
  "lib/ssoTicket": typeof lib_ssoTicket;
  "lib/staffRoles": typeof lib_staffRoles;
  "lib/streaks": typeof lib_streaks;
  "lib/time": typeof lib_time;
  "lib/validators": typeof lib_validators;
  meals: typeof meals;
  menus: typeof menus;
  notifications: typeof notifications;
  push: typeof push;
  reports: typeof reports;
  residents: typeof residents;
  seed: typeof seed;
  settings: typeof settings;
  setup: typeof setup;
  sso: typeof sso;
  ssoNode: typeof ssoNode;
  staff: typeof staff;
  streaks: typeof streaks;
  users: typeof users;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
