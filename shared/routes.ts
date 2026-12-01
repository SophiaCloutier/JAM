/** Client-side pages. The server serves index.html for exactly these paths; anything else is a 404. */
export const pagePaths = ['/', '/request', '/invitations', '/interests', '/history', '/admin'] as const;
export type PagePath = (typeof pagePaths)[number];
