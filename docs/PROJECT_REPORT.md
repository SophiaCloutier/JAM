# JAM

JAM is a low-stakes app that connects beginners in Boston who want to explore creative hobbies and make art with others. JAM lifts the matching and scheduling burden off users, reducing the pressure to approach potential collaborators individually or coordinate an event themselves.

# Domain

Our domain consists of creative hobbyists in a city. This network is made of people with a casual interest in creative activities such as videography, drawing, scrapbooking, and embroidery. This excludes professional creatives such as recording musicians, gallery artists, and filmmakers. These stakeholders typically devote time to their craft because of an intrinsic passion and curiosity, and for many, artistic endeavors provide a sense of mindfulness, self-expression, and connection with others. 

# Bad situations

Art communities in Boston are disconnected. For beginners who do not already have friends interested in the same activities, finding an art community can feel intimidating, especially when the communities they encounter seem geared toward experienced artists.

For example, consider someone who wants to try drawing as a hobby but has no experience and no friends who draw. They look for local art groups and events, hoping to meet people they can learn alongside. However, the opportunities they will find in Boston are intended for people who already have skills or work to share. They are unsure whether beginners are welcome and worry that they will be expected to keep up with more experienced artists. Rather than attend alone and risk feeling out of place, they put off trying the activity.

When this happens repeatedly as they look for hobbies to explore, they spend time searching without finding a comfortable place to start. They miss opportunities to develop creative interests and build meaningful connections, and trying something new continues to feel intimidating.

## Design Decisions

Throughout development, we found ourselves balancing user control with the convenience of having JAM organize activities on users’ behalf. As our design evolved, we narrowed our scope and reconsidered features that introduced barriers to participation.

### **Designing for Creative Beginners**

We initially envisioned JAM as a platform for creatives of all experience levels. Profiles included both interests and skills, allowing us to organize structured activities such as forming a band with musicians who play complementary instruments. However, accounting for experience levels and specialized roles complicated matching and potentially discouraged beginners.

We simplified profiles to contain only interests and shifted toward activities that require no prior experience. Someone who has never painted before can express the same interest in painting as someone who paints regularly. Although this limits opportunities for specialized collaboration, it better serves people who are unsure where to start.

### **Reducing the Burden of Event Planning**

Rather than having users browse or organize events, we decided to have them request an activity. Users specify their availability, starting location, travel distance, and optionally a creative interest. JAM handles the remaining logistics.

We limited users to one active request at a time and adopted a date-based matching process. Requests must be submitted at least two calendar days in advance, with matching occurring the day before the requested date. While this limits spontaneity, it allows requests to accumulate and makes coordinating participants more manageable.

### **Matching Beyond Identical Interests**

Requiring users to share identical interests would limit matching opportunities. We introduced a predefined similarity system in which identical interests receive a score of 1.0, related interests receive 0.7, and unrelated interests receive 0\.

For example, if there are not enough people requesting drawing, JAM can consider a painting group before exploring other interests from the user's profile. We chose predefined categories over AI-based similarity to make matching more predictable, although these categories cannot capture every relationship between creative hobbies.

### **Making Events Practical and Approachable**

Our original design combined matching participants and organizing events. We separated these responsibilities after recognizing that compatible participants might still lack a suitable place to meet.

We chose public cafés to provide casual meeting environments without requiring participants to arrange a space themselves. To help beginners prepare, we also expanded invitations to include suggested materials and activity guidance. 

**Balancing Commitment and Flexibility**

Participants have six hours to respond to an invitation, and at least three must accept for an event to be confirmed. This provides advance notice but may disadvantage users who cannot check JAM regularly.

We initially introduced strikes for cancelling after acceptance to encourage accountability but removed them because we had not established what would constitute a fair penalty.

We also moved away from automatically returning unmatched users to the matching pool, which could result in invitations arriving too close to an event. Instead, JAM explains unsuccessful outcomes and prompts users to request another date.

### **Creating an Approachable Interface**

We wanted JAM to feel like a creative space rather than a scheduling application, so we used playful typography, mosaic patterns, and animations, such as a pigeon delivering a request. To help beginners avoid learning JAM's rules through trial and error, we also added an optional interactive walkthrough and more specific error messages.

# Final implementation

To get started in the app, users sign up with a college (.edu) email and list the creative interests they would like to try, choosing from suggested tags or writing their own. No experience is needed. 

Then, when they have free time, users request a JAM for a date at least two days ahead. A request gives a free-time window, a starting location with how far they are willing to travel, and either one interest they want to do or "Surprise me" (any of their interests). 

The day before the date, JAM groups requests into small groups of at least three people with the same or a related interest (painting and drawing, for example), overlapping free time, and a meeting area everyone can reach. It then plans each group's event at a café in that area, at a time when the café is open and has seats. 

Next, each member receives one invitation at a time and has six hours to accept or decline. The invitation lists what each person should bring and links a wikiHow guide for the activity, or gives a few simple steps when wikiHow has none. An event is confirmed once three people accept and is cancelled if it does not reach three by eight hours before it starts. Anyone who could not be placed is told why and can request another date. 

# User Study results and Improvements made

We tested JAM with two MIT students. The most revealing finding was that JAM is not giving enough information upon the user taking action. One participant questioned whether her selections would persist after leaving the page, and was also unsure what the displayed acceptance count represented. The other had questions about potential costs and cancellation policies. We also found that the collapsed menu may make the key pages hard to find.

In response, we added a subtle reactive state that toggles between “Saving…” and “Autosaved” when users are editing their interests, so they can leave the page knowing their changes are kept. Next, we would make key pages easier to find and state cancellation terms before users accept.

Before  
![Interests panel before the change](images/interests-before.png)

After  
![Interests panel after the change, showing Autosaved](images/interests-after.png)

Authors: Sophia Cloutier, Rachel Onwu, Milin Tunsiricharoengul, Estrella Cayuelas Solano
