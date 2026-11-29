export const lenses = [
  {
    "id": "LENS-1",
    "key": "story_score",
    "label": "Story & Structure",
    "weight": 25,
    "movieId": "M-ANME-01",
    "movieTitle": "12 Angry Men",
    "watchFor": "Notice how quickly the movie establishes what is at stake, where the major turning points happen, and whether early details pay off by the final act.",
    "questions": [
      "Does the opening hook you and clearly set up the central conflict?",
      "Where does the story shift gears or raise the stakes?",
      "Are there moments where the pacing drags, or does every scene move the story forward?",
      "Does the ending feel earned based on everything that came before it?"
    ]
  },
  {
    "id": "LENS-2",
    "key": "performances_score",
    "label": "Performances",
    "weight": 25,
    "movieId": "M-RASU-61",
    "movieTitle": "A Raisin in the Sun",
    "watchFor": "Pay attention to both big dramatic moments and quiet reactions—how actors listen, use body language, and play off one another.",
    "questions": [
      "What does each main character want most, and what is standing in their way?",
      "Do the performances feel grounded and believable, even in heightened classic-Hollywood styles?",
      "Which supporting character steals scenes or adds essential texture to the world?",
      "Do the characters change, grow, or reveal hidden flaws by the end?"
    ]
  },
  {
    "id": "LENS-3",
    "key": "direction_visuals_score",
    "label": "Direction & Visuals",
    "weight": 20,
    "movieId": "M-REWI-54",
    "movieTitle": "Rear Window",
    "watchFor": "Observe how the director uses the setting, framing, lighting, sound, and editing to tell the story visually—not just through dialogue.",
    "questions": [
      "How does the setting (time period, location, weather, interiors) shape the characters' choices and mood?",
      "How do lighting and shadow—such as high-contrast black-and-white noir or sun-bleached Western landscapes—reflect the tone?",
      "When does the camera linger on a face or object instead of cutting away, and why?",
      "How does the musical score or silence build tension, romance, or suspense?"
    ]
  },
  {
    "id": "LENS-4",
    "key": "dialogue_writing_score",
    "label": "Dialogue & Writing",
    "weight": 15,
    "movieId": "M-HIFR-40",
    "movieTitle": "His Girl Friday",
    "watchFor": "Listen for rhythm, clever banter, and subtext—the moments where characters say one thing on the surface while meaning something else entirely.",
    "questions": [
      "Which lines are sharp, witty, or memorable enough to quote after the credits roll?",
      "Does each character have a distinct voice, or do they all sound the same?",
      "Where do characters hide their true feelings behind politeness, humor, or silence?"
    ]
  },
  {
    "id": "LENS-5",
    "key": "themes_timelessness_score",
    "label": "Themes & Timelessness",
    "weight": 10,
    "movieId": "M-TOKI-63",
    "movieTitle": "To Kill a Mockingbird",
    "watchFor": "Look past the plot events to spot the recurring ideas, moral dilemmas, and central message the film is exploring.",
    "questions": [
      "What big ideas keep resurfacing (e.g., justice vs. law, loyalty, greed, redemption, class, duty)?",
      "What feels like the movie's central message—and does it let you decide, or spell it out?",
      "Why does this story still resonate today, even if customs or technology have changed?"
    ]
  },
  {
    "id": "LENS-6",
    "key": "overall_impression_score",
    "label": "Overall Impression",
    "weight": 5,
    "movieId": "M-CASA-42",
    "movieTitle": "Casablanca",
    "watchFor": "Step back from technical analysis and check in with your gut reaction once the credits roll, then answer whether you would watch it again.",
    "questions": [
      "How did the movie make you feel while watching and right after it ended?",
      "Is there a single scene, shot, or performance you know you'll remember next week?",
      "Would you watch this movie again, and who would you watch it with next time?"
    ]
  }
] as const;
export const studySections = [
  {
    "id": "ERA-TIP",
    "label": "Watching Classic-Era Movies",
    "movieId": "M-DOID-44",
    "movieTitle": "Double Indemnity",
    "watchFor": "Classic films (1930s–1960s) rely on studio-era pacing, Production Code storytelling (implying romance, crime, and conflict through clever dialogue and visual cues), and distinct genre conventions.",
    "questions": [
      "How does the film use suggestion or visual cues instead of explicit detail?",
      "Which genre conventions (e.g., Film Noir shadows or Western frontier codes) are on display?"
    ]
  },
  {
    "id": "DISCUSS",
    "label": "Post-Movie Table Discussion",
    "movieId": "M-HINO-52",
    "movieTitle": "High Noon",
    "watchFor": "Use these conversation starters right after the credits roll before logging your scores on the rating form.",
    "questions": [
      "Which character faced the toughest moral choice—and would you have made the same call?",
      "Which rubric category stood out most in this film?",
      "What was your favorite scene or line, and what made it work?",
      "Did this movie feel ahead of its time, timeless, or very much a product of its era?"
    ]
  }
] as const;
