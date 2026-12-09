/**
 * Every piece of user-facing text in the web app, in one place.
 *
 * - Values in [BRACKETS] are new slots with no earlier wording, waiting for real copy.
 *   Everything else was carried over from the previous version of the app.
 * - Everything else is working text from the current app. Edit freely.
 * - Functions are for text that includes a value (a date, a count…). Keep the arguments; change the words.
 */
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const copy = {
  help: {
    home: {
      title: 'Your first JAM',
      steps: ['Choose Interests from your profile and pick what you’d like to try. No experience needed.', 'Request a JAM with a date, your free time, and a nearby location. We look for a small group with shared interests.', 'Check Invitations for your match. Accept within six hours, then wait for confirmation once at least three people accept.'],
    },
    interests: {
      title: 'Setting your interests',
      steps: ['Select at least one creative interest, up to 12. Click a selected interest to remove it.', 'Don’t see your hobby? Type it under “Something else?” and choose Add interest.', 'Your selections save automatically. Next, choose Request a JAM to tell us when and where you’re free.'],
    },
    request: {
      title: 'Requesting a JAM',
      steps: ['Set your interests first. Choose a date at least two days ahead and a free-time window of at least two hours. All times are Boston time.', 'Choose an interest or Surprise me, then select a nearby location and how far you can travel.', 'Submit one request at a time. Matching starts the day before your chosen date. Check Invitations for your match; you can withdraw a waiting request to change your plans.'],
    },
    invitations: {
      title: 'Responding to your invitation',
      steps: ['Read the date, time, location, and activity on your current invitation. This page updates automatically.', 'Choose Count me in or Not this time, then confirm. You have six hours to respond; the countdown shows the time left.', 'Your JAM is confirmed once at least three people accept. If your plans change, cancel your attendance before it starts. Scroll down to revisit past invitations.'],
    },
  },
  /** The one-time tour after creating an account. `target` is the CSS selector of the part of the home page a step points at. */
  walkthrough: {
    count: (n: number, total: number) => `Step ${n} of ${total}`,
    skip: 'Skip tour',
    start: 'Show me around',
    next: 'Next',
    back: 'Back',
    finish: 'Choose my interests',
    steps: [
      {
        title: 'Welcome to JAM',
        body: 'JAM puts you in a small group of beginners to try something creative together in Boston. Here’s a quick look at how it works.',
      },
      {
        target: '.mosaic-tile',
        title: 'Request a JAM',
        body: 'Tell us a date at least two days ahead, when you’re free, and how far you can travel.',
      },
      {
        target: '.envelope-tile',
        title: 'Open your invitation',
        body: 'When a group forms, a number appears on the envelope. Open it to see the place and time, then respond within six hours.',
      },
      {
        target: '.hero .help-trigger',
        title: 'Need a hand?',
        body: 'Look for the ? button on each page for step-by-step help whenever you need it.',
      },
      {
        title: 'You’re all set',
        body: 'Your JAM is confirmed once at least three people accept. Start by choosing a few interests.',
      },
    ] as { target?: string; title: string; body: string }[],
  },
  common: {
    brand: 'JAM',
    pageTitle: 'JAM · Make something together',
    homeLabel: 'JAM home',
    skipToContent: 'Skip to content',
    loading: 'Opening JAM…',
    signOut: 'Sign out',
    backHome: '← Home',
    /** Header links for the less-used pages. */
    nav: { label: 'Account', interests: 'Interests', history: 'History', request: 'Request a JAM', invitations: 'Invitations', admin: 'Admin' },
    footerLeft: 'JAM · BOSTON',
    footerRight: 'BEGINNERS WELCOME',
    surpriseMe: 'Surprise me',
    miles: (n: number) => `${n} ${plural(n, 'mile', 'miles')}`,
  },

  landing: {
    overline: 'A LITTLE TIME. SOMETHING CREATIVE.',
    title: 'Make something. Meet someone.',
    tagline: 'No portfolio, no pressure. Just show up curious.',
    start: 'Let’s get started',
  },

  auth: {
    registerTitle: 'A good place to start.',
    registerIntro: 'Create an account with your college email.',
    loginTitle: 'Welcome back.',
    loginIntro: 'Your next creative plan is waiting.',
    email: 'College email',
    emailPlaceholder: 'you@college.edu',
    password: 'Password',
    passwordHint: 'At least 10 characters. Accounts check the .edu suffix; email ownership is not yet verified.',
    wait: 'Please wait…',
    register: 'Create account',
    login: 'Sign in',
    toLogin: 'Already joined? Sign in',
    toRegister: 'New here? Create an account',
  },

  home: {
    title: 'What are you up for?',
    intro: 'Choose your interests, then tell us when you’re free.',
    request: {
      label: 'Request a JAM',
      hint: 'Find people to make art with.',
      /** The two lines written on the tile's postcard. */
      postcard: ['Dear someone,', 'want to make something?'],
    },
    invitations: { label: 'Invitations', hint: 'A little something to look forward to.' },
    requestWaiting: 'Waiting',
    requestMatched: 'Matched',
    activeCount: (n: number) => `${n} active`,
  },

  request: {
    title: 'Request a JAM',
    intro: (leadDays: number, hours: number) =>
      `Pick a date at least ${leadDays} days ahead and at least ${hours} hours of free time. Times are Boston time.`,
    pendingOverline: 'WAITING FOR MATCHING',
    matchedOverline: 'MATCHED',
    pendingHeading: 'We’re mixing your next JAM.',
    matchedHeading: 'You have a group.',
    summary: (when: string, from: string, until: string, what: string, radius: number, place: string) =>
      `${when}, ${from} – ${until} · ${what} · within ${radius} mi of ${place}`,
    matchedNext: 'Open Invitations to respond.',
    oneAtATime: 'You can have one request at a time. Withdraw this one to choose a different date.',
    withdraw: 'Withdraw request',
    withdrawn: 'Request withdrawn. You can choose a new date.',
    goToInvitations: 'Go to invitations',
    unmatchedAgain: 'Choose another date below. You can keep the same interest or pick a new one.',
    unmatched: {
      NO_MATCH: (when: string) => `We couldn't find a group for ${when}.`,
      NO_VENUE: (when: string) => `No venue was free for your group on ${when}.`,
      EVENT_CANCELLED: (when: string) => `Your JAM on ${when} was cancelled because not enough people confirmed.`,
      TOO_LATE: (when: string) => `Matching could not run in time for ${when}.`,
      other: (when: string) => `We couldn't place you on ${when}.`,
    } as Record<string, (when: string) => string>,
    date: 'Date',
    from: 'Free from',
    until: 'Free until',
    what: 'What do you want to do?',
    surpriseOption: 'Surprise me (any of my interests)',
    location: 'Location',
    near: 'Near',
    within: 'Within',
    noSpotsOption: (miles: string) => `${miles} · no JAM spots this close`,
    submit: 'Request my JAM',
    saved: (when: string) => `Request saved for ${when}. You'll get an invitation if a group forms.`,
    needInterests: 'Pick at least one interest first.',
    goToInterests: 'Choose interests',
    errors: {
      choice: 'Pick one of your interests, or choose Surprise me.',
      noDate: 'Choose a date.',
      leadDays: (days: number, earliest: string) => `Requests need ${days} days' notice. Choose ${earliest} or later.`,
      closed: (when: string) => `Matching for ${when} has already happened. Choose a later date.`,
      noTime: 'Enter both times.',
      tooShort: (hours: number) => `Give at least ${hours} hours of free time, ending after it starts.`,
      noSpots: (miles: string, place: string) => `No JAM spots within ${miles} of ${place}. Choose a larger distance.`,
      alreadyOpen: 'You already have an open request. Withdraw it to choose a different date.',
      fix: (n: number) => `${n === 1 ? 'Fix the highlighted field' : `Fix the ${n} highlighted fields`} to request your JAM.`,
    },
  },

  interests: {
    title: 'Your creative interests',
    intro: 'No experience needed. Pick up to 12.',
    other: 'Something else?',
    placeholder: 'Your creative interest',
    add: 'Add interest',
    didYouMean: 'Did you mean',
    use: (tag: string) => `Use ${tag}`,
    count: (n: number, max: number) => `${n} of ${max} selected`,
    already: (tag: string) => `"${tag}" is already one of your interests.`,
    tooMany: (max: number) => `You can pick up to ${max} interests. Deselect one to add another.`,
    invalid: 'Interests must be 2–40 characters and start with a letter.',
    saving: 'Saving…',
    saved: 'Autosaved',
  },

  history: {
    title: 'History',
    intro: 'Your past requests, all in one place.',
    empty: 'No past requests yet. Your completed and withdrawn requests will appear here.',
    reason: (code: string) => code.replaceAll('_', ' ').toLowerCase(),
  },

  invitations: {
    title: 'Your invitations',
    intro: 'Good company. Something creative. An invitation just for you.',
    loading: 'Opening your inbox…',
    emptyTitle: 'A little room for possibility.',
    emptyBody: 'No active invitations right now. Your next match will appear here.',
    past: (n: number) => `Past invitations (${n})`,
    done: {
      accept: 'You accepted. Your place is saved.',
      decline: 'Invitation declined. You can request another date.',
      cancel: 'Attendance cancelled. Your place was released.',
    } as Record<string, string>,
    confirmTitle: {
      accept: 'Ready to join?',
      decline: 'Pass on this JAM?',
      cancel: 'Cancel your attendance?',
    } as Record<string, string>,
    confirmBody: {
      accept: 'Your acceptance is final. You can still cancel before the event if plans change.',
      decline: 'This decision is final. You can request another date afterwards.',
      cancel: 'Your place will be released for this event.',
    } as Record<string, string>,
    confirm: 'Confirm',
    saving: 'Saving…',
    goBack: 'Go back',
  },

  invitationCard: {
    overline: 'YOU’RE INVITED',
    when: 'When',
    where: 'Where',
    timezone: 'Boston time',
    steps: 'What you’ll do',
    supplies: 'What to bring',
    /** Under the wikiHow guide's title; the link opens in a new tab. */
    guideSource: 'Step-by-step guide on wikiHow ↗',
    cancelled: 'Event cancelled',
    expired: 'Expired',
    ends: (time: string) => `Ends ${time}`,
    toRespond: (countdown: string) => `${countdown} to respond.`,
    commitment: 'Accepting commits you to this plan. If you decline or let this expire, you can request another date.',
    accept: 'Count me in',
    decline: 'Not this time',
    youreIn: "You're in.",
    confirmed: 'Your JAM is confirmed.',
    waitingForThree: 'We’ll confirm the plan once at least three people accept.',
    accepted: (n: number) => `${n} accepted.`,
    cancelAttendance: 'Cancel my attendance',
    eventCancelled: 'This JAM was cancelled. Request another date to try again.',
    afterwards: 'Hope you made something good. If you connected, consider exchanging contact details in person.',
  },

  admin: {
    title: 'Matching controls',
    intro: (earliest: string) =>
      `Matching runs automatically the day before each date. The bulk run closes every waiting date up to ${earliest}.`,
    run: 'Run bulk matching',
    date: 'Matching date',
    runDate: 'Run matching for this date',
    repeat: 'Run a new batch for one date. New requests can still come in until the usual deadline.',
    ran: 'Matching finished. Unmatched people were asked to choose another date.',
    cancelEvent: 'Cancel event',
    cancelled: 'Event cancelled. Its participants were asked to choose another date.',
  },

  datePicker: {
    choose: 'Choose a date',
    calendar: (month: string) => `Choose a date, ${month}`,
    previous: 'Previous month',
    next: 'Next month',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    closedDay: (label: string) => `${label}, already matched`,
    unavailableDay: (label: string) => `${label}, not available`,
    closedTitle: 'Matching for this date has already happened',
    closedLegend: 'Crossed-out days have already been matched.',
  },

  /** Messages for error codes the server returns. */
  errors: {
    INVALID_ACCOUNT: 'Use a .edu email and a password of 10–128 characters.',
    ACCOUNT_TAKEN: 'This email already has an account. Sign in instead.',
    INVALID_CREDENTIALS: 'Check your email and password.',
    UNKNOWN_SESSION: 'Your session ended. Sign in again.',
    INVITATION_UNAVAILABLE: 'This invitation changed or expired. Your inbox has been refreshed.',
    INVITATION_FORBIDDEN: 'You cannot respond to this invitation.',
    FORBIDDEN: 'You do not have permission for this action.',
    offline: 'Could not connect. Check your connection and try again.',
    generic: 'We could not complete that. Check your input and try again.',
  } as Record<string, string>,
};
