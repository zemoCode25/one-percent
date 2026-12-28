// Which deployment this is. Staging is its own Vercel project, so VERCEL_ENV
// says "production" there too; APP_ENV=staging, set only in that project, is
// what tells them apart.
export const IS_STAGING = process.env.APP_ENV === "staging";

/** The full name, for page titles and the install prompt. */
export const APP_NAME = IS_STAGING ? "onepercent staging" : "onepercent";

/** Under the icon on a phone, where a long name gets cut off. */
export const APP_SHORT_NAME = IS_STAGING ? "Staging" : "onepercent";
