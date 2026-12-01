import Link from "next/link";
import type {Metadata} from "next";
export const metadata:Metadata={title:"Member Feature Guide",description:"A practical step-by-step handbook for Our Movie House."};
const sections=[
  {
    "id": "start",
    "title": "Getting started",
    "items": [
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
        "Choose Sign In / Join. Register with an email and password, confirm your email if prompted, then sign in. Open My Movie House to get started."
      ],
      [
        "My Movie House",
        "/my-movie-house",
        "Your personal dashboard gathers ratings, ownership counts, recommendations and viewing statistics.",
        "Open My Movie House from the header or mobile More menu. Use the shortcuts to visit your library, watchlist, achievements and community tools."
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
        "Open the dedicated Movies page from desktop navigation or the mobile Movies tab. Search by title, year or genre. Use the available rating and sorting controls, then Previous and Next to browse pages of up to 40 films. Select a poster to open the film's page. If a reviewed trailer is available, use Movie Trailer to watch it on YouTube. External streaming links may help locate viewing options but do not guarantee availability. Not Rated means a modern rating is not recorded for that release; it does not imply suitability for all ages."
      ],
      [
        "Community rankings",
        "/rankings",
        "Find films rated highly by the community. Rankings require at least three eligible ratings from members who have selected Public sharing.",
        "Open Rankings, browse the qualifying films and select a title to inspect it. Your own scores remain distinct from community averages."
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
        "Search or filter the directory and select a person. Open their credited films. Signed-in members can follow people to revisit their filmographies."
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
        "/profile",
        "Review your personal scores, highest-rated films and rating distribution.",
        "Open Account to see your saved ratings. Select a film to revisit or revise your rating."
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
        "Search by name, username or discoverable email. Choose Add Friend. The recipient can accept or decline. Manage pending requests and remove friends from your friends page."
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
        "Plan shared viewing sessions with friends.",
        "Enter the event name, date and time, optional location or viewing link and message. Create the event, send invitations and manage responses. Invitees can RSVP; hosts can cancel events."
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
        "Open Notifications, follow View Details, and mark messages as read. Use Movie of the Month email preferences to opt in or out of email alerts for nominations opening, voting opening and voting closing."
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
        "Open Trivia Battle, choose teams and available movie pools. Signed-in members can use their rated films or eligible family watchlist pools. Start the game and answer questions using the displayed controls."
      ],
      [
        "Awards trivia",
        "/trivia/awards",
        "Challenge your knowledge of film awards.",
        "Open Awards Trivia from Trivia Battle and use the on-screen questions and scoring controls."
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
        "In Account, open Movie Rating Privacy. Select Private (only you), Friends only (accepted friends), Family only (current members of shared family groups), or Public (all signed-in members, plus eligible public averages). Confirm the choice and save. Public averages need at least three eligible public ratings; other choices do not contribute. If you have a preserved earlier sharing preference, choose a new audience when ready. You can change it at any time; previously downloaded or separately submitted classroom scores are not recalled. Your scoring rubric and rating history are unchanged. If this card reports that sharing is unavailable, the independent controls have not been activated or could not be loaded."
      ],
      [
        "Customize features",
        "/profile/features",
        "Simplify the site without losing any saved data.",
        "Check optional feature groups you want to hide, then choose Save my layout. Your signed-in account stores the choices, so they apply on other computers and phones when the site opens or refreshes. Choose Show all features to restore defaults. The guide, essential navigation and account remain accessible. This does not change privacy or email subscriptions."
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
        "On phones, use Home, Movies, Collection, Watchlist and More. Use the Site view selector to choose Automatic (follows your screen width), Mobile (keeps the compact page layout as you browse), or Desktop (restores the desktop navigation and regular page layout). Your choice stays selected as you move between pages. Your feature preferences follow your account; the screen layout selector is device-specific."
      ],
      [
        "Add to your home screen",
        "/install",
        "Launch Our Movie House from its own icon without installing an app-store app.",
        "Follow the installation page for iPhone, iPad or Android. In Safari use Share and Add to Home Screen; in a compatible Android browser use its install or Add to Home screen menu. Open the icon and sign in if needed. Offline access is limited to downloaded collection files."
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
<Link href="/" className="back-link">← Home</Link><div className="eyebrow">Your member handbook</div>
<h1 className="omh-page-title">Your Guide to Our Movie House</h1>
<p className="account-intro">Learn what each feature does, why you might use it, and exactly where to get started. Some tools require signing in or belonging to a group, and tools dependent on a database update may report that they are temporarily unavailable. You can always use this guide even when a feature is hidden from your navigation.</p>
<nav id="guide-start" className="omh-link-grid" aria-label="Guide sections">{sections.map(s=><a key={s.id} href={"#guide-"+s.id}>{s.title} ↓</a>)}</nav>
{sections.map(s=><section key={s.id} id={"guide-"+s.id} className="omh-dashboard-section"><h2>{s.title}</h2>
{s.id==="ratings"&&<div className="account-card"><h3>How your rating is calculated</h3><p>Each lens is scored from 1 to 10. The weighted total is rounded to three decimal places.</p><dl>{rubric.map(([label,weight])=><div key={label} style={{display:"flex",justifyContent:"space-between",gap:12}}><dt>{label}</dt><dd>{weight}</dd></div>)}</dl></div>}
<div className="omh-community-grid">{s.items.map(([title,href,purpose,steps])=><article className="account-card" key={title}><h3>{title}</h3><p>{purpose}</p><h4>How to use it</h4><p>{steps}</p><Link className="button-secondary" href={href}>Open {title} →</Link></article>)}</div><p><a href="#guide-start">Back to guide sections ↑</a></p></section>)}
<p>Want less clutter? <Link href="/profile/features">Customize your features</Link> at any time.</p>
</div></main>}
