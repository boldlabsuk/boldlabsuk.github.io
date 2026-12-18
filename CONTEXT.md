# BOLD Website

Public website language for presenting BOLD Lab's people, research, news, and opportunities.

## Language

**BOLD Lab**:
The public name for the British Open-ended Learning & Discovery Lab, presented as a national AI research lab for open-ended learning and discovery.
_Avoid_: AI centre, university lab network

**Lab Positioning**:
The public framing that BOLD brings together researchers across Oxford, UCL, and Imperial to pursue AI breakthroughs that cannot be reached by scale alone.
_Avoid_: Research. Build. Transform., generic AI collaboration

**Landing Page Audience**:
The primary public audiences the BOLD homepage must persuade: incoming researchers, institutional partners, donors, and founders.
_Avoid_: General website visitors, casual AI audience

**Landing Page Persuasion Order**:
The homepage hierarchy that leads with scientific ambition, then presents The Vision, Three Initial Research Pillars, Team & Track Record, BOLD's research funnel and UK case, At a Glance, and the European AI sovereignty statement before closing with the site footer.
_Avoid_: Generic recruitment page

**National Mission Framing**:
The homepage treatment of Britain's and Europe's role in BOLD: a dedicated part of the operating-model case and the closing statement, not the primary headline or brand identity.
_Avoid_: Made in Britain as the hero headline, UK-first government campaign language

**University Credibility Line**:
The early homepage proof that BOLD spans Oxford, UCL, and Imperial, presented as supporting credibility rather than the main identity.
_Avoid_: Consortium-led headline, three university labs as the core proposition

**Homepage Visual System**:
The homepage's non-photographic visual language: typography-led sections with flat abstract graphics that suggest open-ended learning, discovery, networks, feedback loops, and embodied testbeds.
_Avoid_: People-photo hero, generic stock lab imagery, decorative card-heavy template graphics

**At a Glance**:
The six-part homepage summary of BOLD's Focus, Home, Model, Founding labs, Recognition, and Advisors, placed after the full narrative rather than in the hero.
_Avoid_: The former 3/2/3 hero metrics, decorative vanity metrics

**Homepage CTA Strategy**:
The homepage uses primary actions near the top, then avoids repeated CTA blocks further down the page.
_Avoid_: Repeated buttons to the same destination, every section as a conversion panel

**Expression of Interest**:
An informal submission from someone interested in joining, visiting, working with, or collaborating with BOLD, whether or not a suitable opportunity currently exists. BOLD may make contact if a relevant opportunity arises; submitting does not imply a response.
_Avoid_: Application, job application, sign-up

**Formal Application Path**:
The official admissions, hiring, placement, or institutional process required outside BOLD's Expression of Interest intake for routes such as PhD, Master's, visiting, or employment opportunities.
_Avoid_: Expression of Interest, BOLD intake form, informal inquiry

**Expression of Interest Section**:
The embedded intake area on the Opportunities page where visitors choose the relevant Opportunity Route, read route-specific context, and submit an Expression of Interest.
_Avoid_: Separate route page, modal, popup, off-page form

**Embedded Expression of Interest Form**:
The visitor-facing form surface shown inside BOLD's Opportunities page while an external form backend handles submission and storage.
_Avoid_: Off-site form link, redirect-only intake, third-party landing page

**Collaborator Expression of Interest**:
An Expression of Interest for a research collaboration, visit, or longer-term affiliation, including interest from experienced researchers, individuals, groups, companies, or institutions. It is framed around research fit.
_Avoid_: Job application, student application, resume-first collaboration form

**Expression of Interest Register**:
The central reviewable collection of submitted Expressions of Interest across all Opportunities routes, filterable by route while keeping intake in one operational place.
_Avoid_: Separate role inboxes, per-route spreadsheet silos

**Opportunities Index**:
The page where visitors find current BOLD adverts and submit an Expression of Interest.
_Avoid_: Job board, separate Expression of Interest pages

**BOLD PhD Advert**:
The student-facing description of a BOLD PhD opportunity, its application deadline and the Formal Application Path.
_Avoid_: PhD Expression of Interest, BOLD application form

**Opportunity Route**:
A public route through which someone can express interest in joining, visiting, working with, or collaborating with BOLD.
_Avoid_: Job role, vacancy, application category

**Opportunity Route Selection**:
The visitor's choice of how they would like to become involved with BOLD when expressing interest.
_Avoid_: Separate page navigation, application category routing

**Opportunities Voice**:
The public tone for Opportunities copy: welcoming but focused, inviting people whose interests connect with BOLD's research.
_Avoid_: Exceptional candidates, what we look for, gatekeeping language, generic recruitment copy, overpromising fit

**Research Direction Interest**:
A person's free-form description, in their short Expression of Interest note, of how their interests connect with BOLD's research. It is separate in meaning from their chosen Opportunity Route, but does not require another form field.
_Avoid_: Research direction checkbox, single-theme classification

**The Vision**:
The homepage case that paradigm-breaking discoveries remain possible and that academia, given focus, scale, and compute, is still the best place to pursue them.
_Avoid_: Our Bets, slogan, abbreviated proof cards

**Research Pillar**:
A public-facing area of BOLD's initial scientific programme. The canonical Research Pillars are Beyond Backpropagation, Human-Centric Learning & Discovery, and Embodied Learning; on the homepage they appear as three complete editorial entries tied to The Vision.
_Avoid_: Research theme, paper category, abbreviated equal-height card

**Beyond Backpropagation**:
A Research Pillar focused on rethinking foundational neural network optimization beyond the limitations of backpropagation.
_Avoid_: Backpropagation alternatives

**Human-Centric Learning & Discovery**:
A Research Pillar focused on multi-agent coordination and co-improving, human-in-the-loop discovery systems.
_Avoid_: Human-in-the-loop AI

**Embodied Learning**:
A Research Pillar focused on resource-agile systems for autonomous skill discovery, resilient adaptation, and real-time onboard deployment.
_Avoid_: Robotics

**Person**:
A public profile entry for someone associated with the lab.
_Avoid_: Member record

**Website Roster**:
The set of public profiles available for presentation on the website. During development a local HTTP stub serves the visible directory from a public fixture. BOLD.OS will decide publication eligibility and supply the Website Roster through its public API. The historical spreadsheet import also kept alumni for attribution. The mock includes only people with public directory listings.
_Avoid_: All spreadsheet rows, Slack additions

**BOLD.OS public content API**:
The versioned HTTP interface through which BOLD.OS publishes approved website content. The local stub implements the [working People contract](docs/people-api.md) at `GET /api/public/v1/people`. See [ADR 0003](docs/adr/0003-nextjs-and-bold-os-public-content.md).

**People Section**:
A public grouping on the Our People page. In display order the sections are Principal Investigator, Adjunct Faculty, Postdoc, PhD Student, Research Engineers, Masters Student, Incoming PhD Students, Associate Faculty and Associate Members. Empty sections are omitted. Headings may use plural labels.
_Avoid_: Role filter, group bucket

**People Research Area**:
A canonical public filter category for People entries on the Our People page. Source keyword variants, abbreviations, typos, and narrow personal tags are normalized into People Research Areas before they appear in the public directory.
_Avoid_: Raw research keyword, Research Direction, spreadsheet tag

**Person Listing**:
The compact Our People page entry for a person. The name and portrait open the public profile. A listing can also show affiliation, compact professional links, a faculty title or a PhD start year. Biographies and research interests appear on the profile.
_Avoid_: Person card, profile preview

**Primary Person Link**:
The preferred external destination for a Person. It prioritises a personal website, then Google Scholar, then an available social link. The directory provides these destinations separately from the internal profile link.
_Avoid_: Profile route, card link

**Person Affiliation**:
The public institution name shown in a Person Listing. Long source institution names are shortened for public display, such as University of Oxford to Oxford, Imperial College London to Imperial, and University College London to UCL.
_Avoid_: Home Institution shorthand, branch
