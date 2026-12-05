import Link from "next/link";
import type {Metadata} from "next";
export const metadata:Metadata={title:"Member Feature Guide",description:"A practical step-by-step handbook for Our Movie House."};
const sections=[
  {
    "id": "start",
    "title": "Getting started",
    "items": [
      [
        "Add Our Movie House to your phone",
        "/install",
        "Put the Our Movie House icon on your phone's home screen for quick access. No app-store download is required.",
        "On iPhone or iPad, open the site in Safari, tap Share, choose Add to Home Screen and tap Add. On Android, open the site in Chrome, open its menu and choose Add to Home Screen or Install when available. Open the icon and sign in with your usual account. This is optional and is the first step in the member welcome checklist. Internet access is required for the website; download the separate offline ownership checker before going somewhere without service."
      ],
      [
        "Explore without joining",
        "/movies",
        "Browse the curated public collection, discover classic films and learn about cinema history without creating an account.",
        "Open Movies and search or filter the collection. Select a movie poster to read its details."
      ],
      [
        "Create your account",
        "/login",
        "Your free membership connects your ratings, library, watchlist and preferences to your account.",
        "Choose Sign In / Join, enter your display name, email and password, and follow the email confirmation instructions. Then sign in. Open Home and the optional Getting Started checklist, or visit My Movie House. If you already registered, use Sign In or password recovery instead of creating another account."
      ],
      [
        "Getting-started checklist",
        "/start",
        "Learn the features at your own pace using eight optional steps. Your progress follows your account.",
        "Sign in and choose Get started on Home, or open the Getting-started checklist from Account. Begin with adding the website to your phone. Follow the remaining links to explore movies, the rating rubric, watchlist, ownership, privacy, friends and customization. Mark the steps you have explored and choose Save progress before leaving the page. Use Save and hide from Home to dismiss the checklist or Start over and show on Home to reset the checkmarks. You can always return to this page. Completing a step does not automatically perform its action or change privacy settings."
      ],
      [
        "Your personalized Home",
        "/",
        "The signed-out homepage introduces classic cinema and free membership. The signed-in homepage is your shared Our Movie House hub; My Movie House holds your personal cinema tools.",
        "Sign in and select Home. Browse the featured movie, community favorites, recently added films and shared community tools. Select My Movie House for your personal ratings, recommendations, watchlist, movie library, viewing statistics and everyday tools. Use Account → Customize Features to adjust optional panels."
      ],
      [
        "My Movie House",
        "/my-movie-house",
        "Your personal dashboard gathers ratings, ownership counts, recommendations and viewing statistics.",
        "Open My Movie House from the header or its mobile tab. Use the shortcuts to visit your library, watchlist, achievements and community tools."
      ]
    ]
  },
  {
    "id": "discovery",
    "title": "Discover movies and cinema history",
    "items": [
      [
        "Movie catalog",
        "/movies",
        "Find classic films, primarily released before 1970, and explore their cast, credits, synopsis, historical significance and available awards.",
        "Open Movie Catalog from desktop navigation or the mobile Catalog tab. Search by title, year or genre. Use the available rating and sorting controls. Choose Poster grid for continuous scrolling or Carousel to swipe through the filtered films, or use its arrow buttons. Your catalog view choice is saved on this device. Select a poster to open the film's page. If a reviewed trailer is available, use Movie Trailer to watch it on YouTube. External streaming links may help locate viewing options but do not guarantee availability. Not Rated means a modern rating is not recorded for that release; it does not imply suitability for all ages."
      ],
      [
        "Suggest a Classic",
        "/movies/suggest",
        "Help expand the curated catalog by suggesting a missing film released in 1969 or earlier.",
        "Sign in and open Movie Catalog, then Suggest a Classic. On mobile, you can also find it under More → Movies. Search Wikidata, choose the correct film and confirm its year. Add an optional reason, choose whether to receive an in-site notification when it is added, and select a recognition preference. Submit for administrator review. If someone has already suggested the film, support that suggestion instead. Follow your submissions under My suggestions; approval does not itself publish a movie. You can change recognition there at any time. Named recognition is visible only to signed-in members when your profile visibility permits it."
      ],
      [
        "Community rankings",
        "/rankings",
        "Find films rated highly by the community. Rankings require ratings from at least three different members, regardless of individual rating-sharing settings; test accounts are excluded.",
        "Open Rankings, browse the qualifying films and select a title to inspect it. Community averages are rounded to two decimal places; your own scores remain distinct and retain three decimal places."
      ],
      [
        "Compare movies",
        "/compare",
        "Examine films side by side to help decide what to watch or discuss.",
        "Open Compare Movies and select the available film choices."
      ],
      [
        "Seasonal collections",
        "/collections",
        "Explore curated film selections organized around themes or seasons.",
        "Choose a collection and browse its included titles."
      ],
      [
        "Pick My Movie",
        "/random",
        "Get a suggestion when you are unsure which film to watch.",
        "Open Pick My Movie and use the available selection controls to find a film."
      ],
      [
        "People of Cinema",
        "/people",
        "Explore actors, actresses, directors and other filmmakers, their biographies and movie credits.",
        "Open People of Cinema. Browse the alphabetical last-name groups or choose a letter, search by name, or filter by credited role. Select a person and open their credited films. Signed-in members can follow people to revisit their filmographies."
      ],
      [
        "Actor and director rankings",
        "/rankings/people",
        "Explore rankings of credited performers and directors using available film ratings.",
        "Open Actor & Director Rankings and use the available filters. A person's ranking is based on the displayed film-rating methodology, not a separate personal acting score."
      ],
      [
        "Cinema timeline",
        "/timeline",
        "Explore how cinema developed across decades.",
        "Open Timeline, browse the years and select a movie to open its details."
      ],
      [
        "Awards and recognition",
        "/awards",
        "Explore recorded film awards, nominations and preservation recognition.",
        "Browse awards and select a title to see its associated records. An absent award record does not necessarily mean the film received no award."
      ]
    ]
  },
  {
    "id": "ratings",
    "title": "Rate, review and learn",
    "items": [
      [
        "Rate a movie",
        "/movies",
        "Build a personal rating using six weighted categories rather than a single overall opinion.",
        "Sign in, open the movie and locate its rating form. Enter scores from 1 to 10; decimal scores are accepted. Select whether you would watch it again, then save. Reopen the rating form to edit your score."
      ],
      [
        "The rating rubric",
        "/education",
        "Learn what each scoring category measures and how to evaluate a film consistently.",
        "Read the six lenses and scoring anchors before rating. Apply the rubric to the film itself, then use its weighted score for comparisons."
      ],
      [
        "My ratings",
        "/my-movie-house/ratings",
        "Review your personal scores, highest-rated films and rating distribution.",
        "Open My Movie House → My Ratings to see your saved ratings. Select a film to revisit or revise your rating."
      ],
      [
        "My Movie Rankings",
        "/my-movie-house/rankings",
        "Browse the catalog ranked by your own saved movie scores, with numbered posters showing your personal ranking.",
        "Sign in and open My Movie House → My Movie Rankings, or use the link in the Movie Catalog. Your highest score appears first; unrated films follow without a rank. Equal scores are ordered by title, release year and catalog ID. Use the available filters to narrow the gallery without changing the overall ranking numbers. Select a poster to open the film and update your rating. Community averages are separate from your personal rankings."
      ],
      [
        "Film education",
        "/education",
        "Learn to notice storytelling, acting, direction, writing and enduring ideas.",
        "Use the discussion questions while watching a film, then apply the rubric or discuss the film with your family or class."
      ]
    ]
  },
  {
    "id": "library",
    "title": "Track the movies you own",
    "items": [
      [
        "My Movie Library",
        "/my-movie-house/collection",
        "Keep a record of movies you physically or digitally own, including multiple formats and editions of the same title.",
        "Search for a title. Select it and add an edition, choosing the format and quantity. Enter optional edition, purchase date, distributor, barcode, location and notes. Save; repeat for another format or edition. Edit or remove an edition when your collection changes."
      ],
      [
        "Browse your library with posters",
        "/my-movie-house/collection",
        "Choose Carousel, Poster grid or Quick list. The library defaults to Carousel, and ownership lookup defaults to Quick list.",
        "Swipe through posters or use the arrow buttons. Tap the centered poster to open the film, or choose Manage owned formats to edit your copies. Use Next or Previous for more pages of up to 30 titles. Enable Click sound or Vibration if your browser supports it. These optional controls start off, and your browsing choice and feedback settings are saved on this device, not across devices."
      ],
      [
        "Do I Own It?",
        "/my-movie-house/collection?mode=check",
        "Check ownership quickly when shopping at a thrift store, used movie shop or online.",
        "Open this shortcut on your phone and search by title or format. Compare My personal ownership with Family ownership — other members. Choose one of your current family groups; the shared section excludes your own copies and only shows consenting members. A no-match result does not prove nobody owns the film; an unavailable shared library cannot confirm ownership. Private titles require identity confirmation. Your offline personal checker does not include family libraries; download a separate shared CSV if needed."
      ],
      [
        "Private movie titles",
        "/my-movie-house/personal-titles",
        "Catalog titles not listed in the public collection, including films released after 1969, without automatically publishing them.",
        "Use the private title or library add-title workflow. Enter the film's title and release year, then attach your owned editions. If you request publication, an administrator must review it before it joins the public catalog."
      ],
      [
        "Download or import your collection",
        "/my-movie-house/collection/portability",
        "Keep a portable copy of your movie inventory in Excel, CSV, printable or searchable offline form.",
        "Choose Download / Import collection. Download the Excel workbook or CSV to open in Excel or Google Sheets. Use the detailed CSV and import form for re-import, following its review instructions. The summary CSV is for browsing, not re-import. Store files containing notes or locations privately."
      ],
      [
        "Offline ownership checker",
        "/my-movie-house/collection/portability",
        "Check your collection when you have no internet connection.",
        "Download the offline searchable HTML file before leaving home. Open it in a compatible browser or use Find in Page. If your phone viewer disables search scripting, use the CSV or printable checklist instead. Download a fresh copy after changes."
      ],
      [
        "Watchlist",
        "/watchlist",
        "Keep track of movies you want to watch, whether or not you own them.",
        "Open a movie and add it to your watchlist. Visit Watchlist later to choose your next film or remove titles you no longer wish to track."
      ]
    ]
  },
  {
    "id": "personal",
    "title": "Your viewing history and goals",
    "items": [
      [
        "Movie diary",
        "/my-movie-house/library#diary",
        "Log viewings separately from ratings so repeated viewings can be recorded.",
        "Choose a movie and the date watched. Optionally enter where or with whom you watched it and private notes. Select Log a viewing. Remove an entry if needed."
      ],
      [
        "Custom movie lists",
        "/my-movie-house/library#lists",
        "Organize favorite films, themed watch plans and other personal selections.",
        "Enter a list name and optional description, create the private list, and add movies. Keep it private or choose Publish list to share it in the community. Make it private again when desired."
      ],
      [
        "People I follow",
        "/my-movie-house/following",
        "Keep performers and filmmakers you enjoy together for easier discovery.",
        "Follow a person from their profile, then visit People I Follow to return to their films."
      ],
      [
        "Achievements",
        "/my-movie-house/achievements",
        "See milestones calculated from your movie activity.",
        "Open My Achievements to check earned and available milestones."
      ],
      [
        "Viewing challenges",
        "/my-movie-house/challenges",
        "Set an annual viewing target and explore challenges by genre, decade and classic cinema.",
        "Select the year and personal annual goal, then update the view. Log movies in your viewing diary to count toward challenge progress."
      ],
      [
        "Annual cinema recap",
        "/my-movie-house/recap",
        "Review the films and viewing activity recorded for a year.",
        "Open Annual Cinema Recap and select the relevant year. Add diary entries and ratings to make the recap more complete."
      ],
      [
        "Recommendations and statistics",
        "/my-movie-house",
        "Discover unrated films in genres you have rated highly and understand your viewing habits.",
        "On My Movie House, inspect Recommended for me, genre and decade statistics, rating distribution and estimated cinema hours. Viewing time is estimated using catalog runtimes from diary entries, not actual playback tracking."
      ]
    ]
  },
  {
    "id": "social",
    "title": "Friends, family and movie nights",
    "items": [
      [
        "Friends",
        "/friends",
        "Connect with other members through mutual friend requests.",
        "Open Friends from Community. Your incoming requests and accepted friends appear before the search form on a normal visit. Choose Find friends to search by name, username or exact email if the member has enabled email discovery. Choose Add Friend; the recipient accepts or declines. Select a friend's name or picture to open their profile. Use Recommend a film or Compare ratings to interact directly; comparisons respect rating privacy. Expand Manage friendship and confirm before removing a friend."
      ],
      [
        "Invite friends to join",
        "/friends#invite-friends",
        "Share a free registration link with someone who does not yet have an account.",
        "Open Friends, then Invite friends to join. Choose Share invitation to use your device's available sharing apps, Copy link to paste it into a message, or Invite by email to open your own mail app. If sharing or copying is unsupported, select and copy the displayed link manually. Your friend registers and confirms their email, then you can find one another and send a mutual friend request. The invitation is a reusable registration link, not a private group invitation. It is not an automatic friendship. The site does not collect the recipient's contact details or send the invitation for you."
      ],
      [
        "Community navigation",
        "/community",
        "Move between Friends, Family Groups, Movie Nights, Recommendations and Notifications using shared navigation on Community, Friends, Family Groups and Recommendations.",
        "Open Community for current ballot updates, incoming friend requests, unread notifications and available movie nights. Use the community navigation and follow links to specific pages. Hidden optional features are omitted from these shortcuts. Notifications remain accessible. For detailed member activity, see the connection feed."
      ],
      [
        "Recent connection activity",
        "/community#connection-activity",
        "See eligible recent movie ratings from consenting accepted friends or current family connections.",
        "Open Home or Community and look for Recent activity from your connections. Select a member or movie to explore it. The feed shows the latest eligible rating for a movie updated in the last 30 days and after the member opted in. It checks current relationships and the rating owner's existing rating audience each time. Private ratings, pre-consent ratings, legacy-import-exception scores, test-account activity, private watchlists, reviews and messages are not included. Use Activity privacy to control your own sharing, or Customize to hide the feed without changing your consent."
      ],
      [
        "Family groups",
        "/families",
        "Create separate groups for shared movie experiences, group ratings and watchlists.",
        "Choose Create a family group, name it and set visibility. Open your group. Owners and group administrators can expand Invite someone to this group, enter the email associated with a confirmed member account, and send an invitation. Expand the same card to review recent invitations or revoke a pending invitation. The card starts collapsed to keep the group page uncluttered. Join an available public group or accept a private invitation. Membership in one group does not merge its average with another group's average. Family rankings and comparisons show only ratings you are authorized to view, including your own; another member may see a different average. To share your ratings with family while keeping your profile private, open Movie Rating Privacy in Account."
      ],
      [
        "Family Movie Library",
        "/families#your-family-groups",
        "Find movies owned by members who have explicitly shared their collections with a particular family group.",
        "Open My Family Groups and select Family Movie Library for the group you want. Share your own library only if you agree to share its titles, formats, editions, quantities and display name with that group. Sharing starts off and applies to your entire inventory, not just the films in your current search. Public groups may admit new members. Search by title, year, owner, format, recorded catalog genre or release decade. Genre excludes private titles without catalog genres; decade also includes private titles. Expand View owners and editions to see individual copies. Download matching CSV or all shared editions to open in Excel or Google Sheets (up to 5,000 edition records; narrow filters for larger inventories). Keep the file private. Stop sharing to remove future access. Leaving or being removed from the group also revokes consent; if you rejoin, sharing starts off again. Previously downloaded files cannot be recalled. Notes, barcodes and storage locations are not shared."
      ],
      [
        "Movie nights and events",
        "/events",
        "Plan shared viewing sessions with friends, family and guests who do not yet have an account.",
        "Choose a film in Movie Catalog and select Plan a movie night, or open Movie Nights and choose a film. Enter the title, local date and time, optional location or viewing link and host message. Optionally select one of your family groups to include activity counts in its summaries; this does not invite group members automatically. Create the event. Expand Manage event & invitations to invite friends or group members, or enter email addresses under Invite by Email. The owner can appoint invited members as co-hosts; owners and co-hosts can edit details and manage invitations. The owner can cancel the event. Upcoming events appear first, with planning and past events below. Only the host, co-hosts and invited guests can see the private details."
      ],
      [
        "Attend a movie night",
        "/events",
        "See the event details, RSVP and coordinate with other invited guests.",
        "Open the invitation from Notifications, your email, or Movie Nights. Review the time, location and host message, then choose Going, Maybe or Can't Go. Everyone invited can see the guest list and RSVP status, including those who have not answered. Email-only guests have numbered labels rather than exposed email addresses. A guest invited by email can open their private invitation link and RSVP without registering; do not forward that link. Hosts and co-hosts can resend eligible invitations, subject to cooldowns and delivery preferences."
      ],
      [
        "Movie night discussion",
        "/events",
        "Talk with fellow guests about food, rides, plans and the movie itself.",
        "Open Event Discussion below the guest list. Write up to 2,000 characters and choose Post Comment. Invited members and valid email-only guests share the same thread. Refresh the page to see new comments; this is not real-time chat. The 50 most recent comments are displayed. You can remove your own comments, and hosts or co-hosts can moderate. Cancelled event discussions are read-only for posting. Do not share sensitive information in the thread; all invitees can read it."
      ],
      [
        "Add movie nights to your calendar",
        "/events",
        "Save a single movie night or subscribe to your personal movie night calendar.",
        "Use Add to Calendar on an upcoming event to create a Google or Outlook calendar entry or download an Apple-compatible .ics file. Those copies do not update automatically. Members can expand Subscribe to my movie night calendar, confirm consent and generate a private link. Copy it into Google Calendar on the web (Other calendars → From URL), Apple Calendar (Add Subscription Calendar), or Outlook on the web (Add calendar → Subscribe from web). The feed shows hosted and invited events, except declined invitations unless you host or co-host; recent events remain for up to 30 days. It reflects changed titles, dates and cancellations on the calendar provider's refresh schedule, not instantly. This is one-way and excludes private locations, links, guest lists and comments. Keep the link private. Generating a replacement or revoking a link disables the old one; previously cached entries may remain. Email-only guests can add an individual calendar copy."
      ],
      [
        "Family group announcements and email summaries",
        "/families",
        "Stay informed about shared group activities and announcements from group leaders.",
        "Open your family group. Choose Announcements to read updates; owners and administrators can post and remove announcements. Open Notification Settings to choose categories such as new members, shared ratings, library or watchlist additions, recommendations, movie nights and announcements. Select immediate (when eligible activity is processed), daily, weekly or no emails and save. Preferences apply separately to each group. Summaries show activity counts, not private event details or individual rating scores. Rating and library sharing still require appropriate consent. Scheduled processing and delivery retries can delay emails."
      ],
      [
        "Movie recommendations",
        "/recommendations",
        "Share a film suggestion with a friend.",
        "Choose an eligible friend and film using the recommendation controls. Visit Recommendations to see suggestions sent to you or by you."
      ],
      [
        "Movie clubs",
        "/clubs",
        "Participate in film discussions with other members.",
        "Browse available clubs, join or create one where permitted, then open its discussion threads and replies. Respect the club's membership settings."
      ],
      [
        "Community lists",
        "/lists",
        "Find public movie lists shared by other members.",
        "Browse published lists and open their movie selections. To share your own, publish a custom list from your personal library."
      ]
    ]
  },
  {
    "id": "community",
    "title": "Community participation",
    "items": [
      [
        "Movie of the Month",
        "/movie-of-the-month",
        "Participate in choosing the community's monthly featured film.",
        "Select the current ballot. During nominations, choose a film and submit your nomination. During voting, vote for a nominated film. Once voting closes, view the result, including ties if applicable."
      ],
      [
        "Community polls",
        "/polls",
        "Share your opinion on current community questions.",
        "Open a poll, choose an option and cast your vote. Use Update vote if the poll permits changes."
      ],
      [
        "Notifications and email",
        "/notifications",
        "Keep track of friend requests, invitations, recommendations and monthly ballot phases.",
        "Open Notifications, follow View Details, and mark messages as read. Use Movie of the Month email preferences to control monthly ballot alerts. Open Email Preferences to manage direct event and social notification categories."
      ],
      [
        "Email preferences",
        "/notifications/email",
        "Choose which optional email notifications you receive, independently from in-site notifications.",
        "Open Email Preferences. Select movie night invitations, updates and cancellations (including eligible reminders), family invitations, friend requests and guest RSVP responses. Save your choices. To control group summaries, open the relevant family group's Notification Settings. Monthly voting emails have separate settings under Notifications. Many direct emails are queued for immediate delivery, with scheduled retries; reminders and summaries are processed on the scheduled job. Delivery depends on your preferences and a verified address. An email accepted by the sending provider is not proof it arrived in your inbox. Turning email off does not disable in-site notices or essential account security emails."
      ],
      [
        "Report a catalog issue",
        "/movies",
        "Help improve the accuracy of the public catalog.",
        "Open the relevant film and use its available report link to send a correction for administrator review."
      ]
    ]
  },
  {
    "id": "games",
    "title": "Games and classrooms",
    "items": [
      [
        "Trivia Battle",
        "/trivia",
        "Play a cinema knowledge game with friends or family.",
        "Open Trivia Battle and choose a movie collection: all movies, your rated movies, individually selected movies, or an eligible family watchlist. Leave All genres selected or choose one or more genres. A film qualifies if either recorded genre matches; the Unclassified option includes titles without a recorded genre. Genre choices further restrict the selected movie collection, and the eligible movie count updates as you choose. For custom movies, search and select titles in the chosen genres. Choose teams, game mode, difficulty, timer, and questions per team. Start the game and answer using the displayed controls. If there are too few unique questions, choose more movies or genres, mixed difficulty, or fewer teams."
      ],
      [
        "Awards trivia",
        "/trivia/awards",
        "Challenge your knowledge of film awards.",
        "Open Awards Trivia from Trivia Battle. Browse questions from all genres by default or select one or more recorded genres and choose Apply genres. Select All genres to reset. Say your answer before expanding Reveal answer, then explore the movie if you wish."
      ],
      [
        "Classrooms",
        "/classrooms",
        "Use cinema as a shared learning experience.",
        "Teachers can create a classroom with a name and description; students can join using a private access code. Open the classroom to use its available posts and submission tools. Personal movie ratings remain attached to the member account."
      ]
    ]
  },
  {
    "id": "settings",
    "title": "Privacy, account and customization",
    "items": [
      [
        "Profile and discovery",
        "/profile",
        "Manage your public-facing identity and how other members can find you.",
        "In Account Settings, edit your display name and biography. Choose a cinema icon, select a JPEG/PNG/WebP photo under 5 MB (cropped and resized on your device to 96 × 96), enter an HTTPS image URL, or remove the picture. Click Save profile. Your picture follows your account across devices; profile privacy controls who can see it. External image hosts can receive visitor requests. In How Others Can Find Me, choose an optional username and email discovery preference. In Profile Privacy, select who may view your profile details."
      ],
      [
        "Movie rating privacy",
        "/profile#rating-privacy",
        "Choose who may see your ratings separately from your profile photo and biography. Your choice applies to existing and future ratings.",
        "In Account, open Movie Rating Privacy. Select Private (only you), Friends only (accepted friends), Family only (current members of shared family groups), or Public (individual scores visible to all signed-in members). Confirm the choice and save. Community averages include all genuine member ratings regardless of your sharing choice, once three distinct members have rated a film. Only the combined average and count are published; small-group averages may permit inference if other scores are known. If you have a preserved earlier sharing preference, choose a new audience when ready. You can change it at any time; previously downloaded or separately submitted classroom scores are not recalled. Your scoring rubric and rating history are unchanged. If this card reports that sharing is unavailable, the independent controls have not been activated or could not be loaded."
      ],
      [
        "Connection activity privacy",
        "/profile#activity-privacy",
        "Control whether eligible new or edited ratings appear in your connections' activity feeds. Sharing starts off.",
        "Open Account and find Connection Activity Privacy. To enable sharing, confirm the opt-in and select Turn activity sharing on. Your rating audience still applies: private ratings cannot be shown, even when activity sharing is on. Only currently connected friends or family who are allowed to see the rating can receive it in their feed. Turning activity sharing off removes your entries from future feed requests. Re-enabling does not automatically publish older ratings. Hiding the feed in Customize changes only what you see, not what you share. Information already seen or copied by others cannot be recalled."
      ],
      [
        "Customize features",
        "/profile/features",
        "Simplify the site without losing any saved data.",
        "Open Customize and check the optional groups and individual features you want to show. Uncheck features you want hidden. Use Fine-tune your experience for the connection feed, homepage summary counters, homepage watchlist preview, recently added movies, Movie of the Month, Movie nights or Trivia Battle. Choose Save my layout. To show Trivia Battle, check both Learning and games and Trivia Battle. Movie of the Month and Movie nights also require Community. Group choices take precedence over individual settings. Your signed-in account stores these choices across computers and phones when the site opens or refreshes. Choose Show all features to restore the defaults. Essential navigation, Movies, rating access, collection, watchlist, account, notifications and the guide remain accessible. You may still open hidden features directly through this guide. Hiding does not delete data, revoke activity-sharing consent, change rating privacy, cancel invitations or alter email subscriptions. The welcome checklist has separate hide/reopen controls."
      ],
      [
        "Change password",
        "/profile#password",
        "Keep your account secure.",
        "Enter your current password, new password and confirmation in Account's Change Password section. Submit the change."
      ],
      [
        "Forgot password",
        "/forgot-password",
        "Recover access if you forget your password.",
        "From Sign In, choose Forgot password and enter your account email. Open the newest recovery link in the same browser where you requested it, then choose a new password. Check spam if no email arrives. Delivery may be delayed or rate-limited; check the address and wait before requesting another link. An acknowledgement does not confirm an account exists or that email was delivered. If a link expires or opens in a different browser, request a fresh link."
      ]
    ]
  },
  {
    "id": "mobile",
    "title": "Use Our Movie House on any device",
    "items": [
      [
        "Mobile navigation",
        "/",
        "Use the same account and data on your phone, tablet or computer.",
        "On phones, use Our Movie House, My Movie House, Catalog, Community (or Explore), and More. Open the profile menu to find the Site view selector to choose Automatic (follows your screen width), Mobile (keeps the compact page layout as you browse), or Desktop (restores the desktop navigation and regular page layout). Your choice stays selected as you move between pages. Your feature preferences follow your account; the screen layout selector is device-specific."
      ],
      [
        "About and sources",
        "/about",
        "Learn why the website exists and how its film data and imagery are sourced.",
        "Visit About Our Movie House or Image Credits to learn about the curated classic cinema focus, external sources and reviewed image licenses."
      ],
      [
        "Image credits",
        "/image-credits",
        "Check image attribution and licensing information.",
        "Open Image Credits to see reviewed credits associated with catalog imagery."
      ]
    ]
  }
];
const rubric=[["Story & Structure","25%"],["Performances","25%"],["Direction & Visuals","20%"],["Dialogue & Writing","15%"],["Themes & Timelessness","10%"],["Overall Impression","5%"]];
export default function Guide(){return <main className="section omh-secondary-page"><div className="container">
<div className="eyebrow">Your member handbook</div>
<h1 className="omh-page-title">Your Guide to Our Movie House</h1>
<p className="account-intro">Learn what each feature does, why you might use it, and exactly where to get started. New here? Start with the phone home-screen shortcut and optional welcome checklist. Some tools require signing in or belonging to a group, and tools dependent on a database update may report that they are temporarily unavailable. You can always use this guide even when a feature is hidden from your navigation.</p>
<details id="guide-start" className="omh-film-next-details"><summary>Browse guide sections</summary><nav className="omh-link-grid" aria-label="Guide sections">{sections.map(s=><a key={s.id} href={"#guide-"+s.id}>{s.title} ↓</a>)}</nav></details>
{sections.map(s=><section key={s.id} id={"guide-"+s.id} className="omh-dashboard-section"><h2>{s.title}</h2>
{s.id==="ratings"&&<div className="account-card"><h3>How your rating is calculated</h3><p>Each lens is scored from 1 to 10. The weighted total is rounded to three decimal places.</p><dl>{rubric.map(([label,weight])=><div key={label} style={{display:"flex",justifyContent:"space-between",gap:12}}><dt>{label}</dt><dd>{weight}</dd></div>)}</dl></div>}
<div className="omh-community-grid">{s.items.map(([title,href,purpose,steps])=><article className="account-card" key={title}><h3>{title}</h3><p>{purpose}</p><h4>How to use it</h4><p>{steps}</p><Link className="button-secondary" href={href}>Open {title} →</Link></article>)}</div><p><a href="#guide-start">Back to guide sections ↑</a></p></section>)}
<p><Link href="/start">Open your getting-started checklist</Link> · <Link href="/install">Add to your phone</Link></p>
<p>Want less clutter? <Link href="/profile/features">Customize your features</Link> at any time.</p>
</div></main>}
