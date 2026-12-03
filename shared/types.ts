export interface Invitation {
  invitation: string;
  event: string;
  request: string;
  status: string;
  deadline: number;
  start: number;
  end: number;
  active: boolean;
  reason: string;
  details: string;
}
export interface EventDetails {
  title: string;
  description: string;
  venue: string;
  area: string;
  inviteBlurb: string;
  /** Supplies to bring, and either a wikiHow guide or brief steps for the activity (never both). Missing on
   * invitations made before they were added, and on the demo seed. */
  supplies?: string[];
  steps?: string[];
  guide?: { title: string; url: string };
  status?: string;
  accepted?: number;
}
