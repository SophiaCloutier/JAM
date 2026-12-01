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
  /** Activity instructions and supplies to bring. Missing on invitations made before they were added, and on the demo seed. */
  steps?: string[];
  supplies?: string[];
  status?: string;
  accepted?: number;
}
