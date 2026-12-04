// Original discussion prompts for the 88-film catalog as of 2026-12-04.
// Before-film prompts and Scripture references avoid plot outcomes; after-film prompts may spoil the film.
// Faith reflections are suggestions, never claims of a film's intended theology.
export type CatalogDiscussionGuide={before:string[];after:string[];biblical:{scripture:string[];before:string[];after:string[]}};
const guides:Record<string,CatalogDiscussionGuide>={
  "12 angry men": {
    "before": [
      "What makes a fair decision?",
      "When is disagreement worth the discomfort?"
    ],
    "after": [
      "Which juror changed your thinking?",
      "How did the cramped jury room shape the debate?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 18:13,17 — hear both sides",
        "Leviticus 19:15 — impartial judgment"
      ],
      "before": [
        "What does Scripture say about hasty judgment?",
        "How can humility help us listen?"
      ],
      "after": [
        "Where did prejudice distort the jurors' reasoning?",
        "How can we seek justice without pride?"
      ]
    }
  },
  "a raisin in the sun": {
    "before": [
      "What makes a house a home?",
      "How do family members balance different dreams?"
    ],
    "after": [
      "How do Walter and Beneatha define success differently?",
      "What does the family's final decision reveal about dignity?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–9 — rejecting favoritism",
        "Proverbs 22:1 — character above riches"
      ],
      "before": [
        "What gives a person dignity?",
        "How should we respond to discrimination?"
      ],
      "after": [
        "Where do money and family loyalty come into tension?",
        "How can we stand against prejudice with courage and grace?"
      ]
    }
  },
  "arsenic and old lace": {
    "before": [
      "Why can respectable appearances be misleading?",
      "What makes dark comedy different from ordinary comedy?"
    ],
    "after": [
      "How does Mortimer's predicament create suspense and humor?",
      "When does the comedy ask us to overlook serious wrongdoing?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:9 — sincere love and hatred of evil",
        "1 Samuel 16:7 — God sees the heart"
      ],
      "before": [
        "How can kindness and moral discernment coexist?",
        "What makes an action good beyond its intentions?"
      ],
      "after": [
        "How does the film separate good intentions from harmful actions?",
        "Which moral boundaries should laughter never erase?"
      ]
    }
  },
  "ball of fire": {
    "before": [
      "What can experience teach that books cannot?",
      "How do people from different worlds communicate?"
    ],
    "after": [
      "How do the professors and Sugarpuss learn from one another?",
      "What changes Potts's understanding of language and love?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 18:15 — seeking knowledge",
        "James 3:13 — wisdom shown in conduct"
      ],
      "before": [
        "How is biblical wisdom different from mere information?",
        "Why should learners remain humble?"
      ],
      "after": [
        "Where does book learning prove insufficient?",
        "How could humility and honesty improve the characters' relationships?"
      ]
    }
  },
  "bend of the river": {
    "before": [
      "Can people outgrow their reputations?",
      "What makes someone trustworthy on a difficult journey?"
    ],
    "after": [
      "How do Glyn and Cole respond differently to temptation?",
      "What makes the settlers' survival more important than profit?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 4:28 — honest work and generosity",
        "Luke 16:10 — faithfulness in little things"
      ],
      "before": [
        "How should we regard someone who has changed?",
        "What makes integrity worth protecting?"
      ],
      "after": [
        "How do greed and loyalty test the travelers?",
        "Where does the film illustrate the difference between repentance and reputation?"
      ]
    }
  },
  "brewster's millions": {
    "before": [
      "What would be difficult about spending a fortune?",
      "How does money affect friendship?"
    ],
    "after": [
      "Which relationships survive Brewster's spending spree?",
      "How does the absurd inheritance condition reveal what money cannot buy?"
    ],
    "biblical": {
      "scripture": [
        "Ecclesiastes 5:10 — wealth cannot satisfy",
        "1 Timothy 6:17–19 — generosity and true riches"
      ],
      "before": [
        "What does wise stewardship look like?",
        "How can money distract from what matters?"
      ],
      "after": [
        "What does Brewster learn about wealth and loyalty?",
        "How would biblical stewardship differ from his unusual challenge?"
      ]
    }
  },
  "bringing up baby": {
    "before": [
      "What makes a carefully planned day fall apart?",
      "How do opposites create comedy?"
    ],
    "after": [
      "How do David's plans change through Susan's antics?",
      "What makes the film's escalating misunderstandings funny or frustrating?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 19:21 — human plans and God's purposes",
        "Philippians 2:3–4 — considering others"
      ],
      "before": [
        "How can we respond graciously to interrupted plans?",
        "What does patience look like in chaotic circumstances?"
      ],
      "after": [
        "Where does spontaneity become disregard for others?",
        "How might self-control and consideration improve these relationships?"
      ]
    }
  },
  "casablanca": {
    "before": [
      "What makes loyalty difficult in uncertain times?",
      "How can a setting shape a romance?"
    ],
    "after": [
      "How does Rick's attitude toward involvement change?",
      "Which choices reveal the film's priorities?"
    ],
    "biblical": {
      "scripture": [
        "John 15:13 — sacrificial love",
        "Philippians 2:3–4 — considering others"
      ],
      "before": [
        "What does self-giving love mean?",
        "How can loyalty and conscience conflict?"
      ],
      "after": [
        "How does Rick's decision compare with sacrificial love?",
        "Where do the characters' compromises warrant biblical scrutiny?"
      ]
    }
  },
  "charade": {
    "before": [
      "What clues make someone seem trustworthy?",
      "Why are mystery and romance an intriguing combination?"
    ],
    "after": [
      "How does Regina respond to conflicting accounts of the truth?",
      "Which misdirection was most effective?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 12:22 — truthful lips",
        "Matthew 10:16 — wisdom and innocence"
      ],
      "before": [
        "How can we be discerning without becoming cynical?",
        "What does honest communication require?"
      ],
      "after": [
        "Which characters earn or misuse trust?",
        "How might truthfulness change the film's relationships?"
      ]
    }
  },
  "christmas in connecticut": {
    "before": [
      "Why do people feel pressure to seem perfect?",
      "What makes a holiday gathering genuinely welcoming?"
    ],
    "after": [
      "How does Elizabeth's invented domestic life complicate Christmas?",
      "Which acts of hospitality feel sincere despite the deception?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:13 — practicing hospitality",
        "Ephesians 4:25 — speaking truth"
      ],
      "before": [
        "What makes hospitality more than appearances?",
        "Why is honesty important even under pressure?"
      ],
      "after": [
        "How does maintaining an image damage relationships?",
        "What does genuine generosity look like in the film?"
      ]
    }
  },
  "citizen kane": {
    "before": [
      "What do possessions tell us about a person's life?",
      "How reliable is a story told from many perspectives?"
    ],
    "after": [
      "What does Xanadu reveal about Kane's isolation?",
      "How does the final image change your understanding of his life?"
    ],
    "biblical": {
      "scripture": [
        "Luke 12:15 — life beyond possessions",
        "Ecclesiastes 4:8 — loneliness amid toil"
      ],
      "before": [
        "What cannot be bought with money or power?",
        "How should we measure a successful life?"
      ],
      "after": [
        "How does Kane's pursuit of control cost him relationships?",
        "What biblical priorities might have offered a different path?"
      ]
    }
  },
  "dark victory": {
    "before": [
      "How can awareness of life's fragility change priorities?",
      "What does courage look like when circumstances cannot be controlled?"
    ],
    "after": [
      "How does Judith's attitude toward life and love evolve?",
      "How do performance and lighting convey her emotional journey?"
    ],
    "biblical": {
      "scripture": [
        "Psalm 90:12 — numbering our days",
        "2 Corinthians 4:16–18 — hope beyond present suffering"
      ],
      "before": [
        "How can we value our time wisely?",
        "How can we support someone facing illness?"
      ],
      "after": [
        "Where do courage and vulnerability meet in Judith's story?",
        "How does biblical hope differ from merely accepting mortality?"
      ]
    }
  },
  "dial m for murder": {
    "before": [
      "Why are confined settings effective in thrillers?",
      "What is the difference between influence and control?"
    ],
    "after": [
      "How does Tony's apparent control unravel?",
      "Which small detail most changes the investigation?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 28:13 — concealing versus confessing sin",
        "Exodus 20:17 — coveting"
      ],
      "before": [
        "What happens when someone treats another person as a possession?",
        "Why is concealed wrongdoing dangerous?"
      ],
      "after": [
        "How does Tony's manipulation contrast with biblical love?",
        "Where do greed and dishonesty intersect?"
      ]
    }
  },
  "double indemnity": {
    "before": [
      "What makes a seemingly easy opportunity dangerous?",
      "How does noir invite sympathy for flawed characters?"
    ],
    "after": [
      "How do Walter and Phyllis undermine their own trust?",
      "How does Keyes's persistence affect the suspense?"
    ],
    "biblical": {
      "scripture": [
        "James 1:14–15 — temptation and sin",
        "Proverbs 28:13 — confession and mercy"
      ],
      "before": [
        "How do small compromises grow?",
        "What makes honesty costly but necessary?"
      ],
      "after": [
        "How do the characters rationalize their choices?",
        "Where might repentance have interrupted their course?"
      ]
    }
  },
  "friendly persuasion": {
    "before": [
      "What makes peaceful convictions difficult to maintain?",
      "How can families disagree about duty?"
    ],
    "after": [
      "How does each family member understand their Quaker faith?",
      "What does the film reveal about courage without violence?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 5:9 — peacemaking",
        "Romans 12:18 — living peaceably"
      ],
      "before": [
        "How can Christians seek peace amid conflict?",
        "How should believers handle conscientious disagreements?"
      ],
      "after": [
        "How do faith and family loyalty intersect?",
        "Which biblical principles help us evaluate the family's choices?"
      ]
    }
  },
  "gone with the wind": {
    "before": [
      "How can a historical epic reflect its own era's biases?",
      "What is the difference between resilience and obsession?"
    ],
    "after": [
      "How do Scarlett's ambitions affect her relationships?",
      "How does the romanticized portrayal of the antebellum South obscure slavery and its harms?"
    ],
    "biblical": {
      "scripture": [
        "Philippians 2:3–4 — humility",
        "James 2:1–9 — rejecting partiality"
      ],
      "before": [
        "How should we evaluate stories that idealize unjust systems?",
        "What is the difference between perseverance and selfishness?"
      ],
      "after": [
        "Where does Scarlett's determination become destructive?",
        "How does biblical human dignity challenge the film's racial portrayal?"
      ]
    }
  },
  "harvey": {
    "before": [
      "How do communities define what is normal?",
      "What makes a person pleasant company?"
    ],
    "after": [
      "How does Elwood's kindness affect those around him?",
      "Does the film challenge or reinforce assumptions about mental health?"
    ],
    "biblical": {
      "scripture": [
        "Galatians 5:22–23 — gentleness and kindness",
        "Romans 12:16 — humility toward others"
      ],
      "before": [
        "How can we treat people with dignity when they differ from us?",
        "What makes gentleness a strength?"
      ],
      "after": [
        "What can we learn from Elwood's patient manner?",
        "Where should compassion be paired with responsible care?"
      ]
    }
  },
  "hatari!": {
    "before": [
      "What makes a group of adventurous people function as a team?",
      "How have attitudes toward wildlife changed since the 1960s?"
    ],
    "after": [
      "How does Dallas find her place among the crew?",
      "How do the animal sequences shape the film's tone and pacing?"
    ],
    "biblical": {
      "scripture": [
        "Ecclesiastes 4:9–10 — mutual assistance",
        "Genesis 2:15 — caring for creation"
      ],
      "before": [
        "What responsibilities come with working with animals?",
        "How can teamwork express care for others?"
      ],
      "after": [
        "Where does the crew demonstrate mutual dependence?",
        "How might stewardship challenge the film's treatment of wildlife?"
      ]
    }
  },
  "high noon": {
    "before": [
      "What would make someone stay when others leave?",
      "How does a ticking clock create tension?"
    ],
    "after": [
      "Why do the townspeople refuse to help Kane?",
      "How does the film contrast duty with self-preservation?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 29:25 — fear of people",
        "Galatians 6:2 — bearing burdens"
      ],
      "before": [
        "How can conviction withstand social pressure?",
        "What do we owe neighbors in danger?"
      ],
      "after": [
        "Where does fear displace responsibility?",
        "How might biblical courage differ from seeking a fight?"
      ]
    }
  },
  "his girl friday": {
    "before": [
      "What makes rapid-fire dialogue enjoyable?",
      "What ethical duties should journalists have?"
    ],
    "after": [
      "How do Hildy and Walter use language to influence others?",
      "Where does the film's wit conceal exploitation?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 12:17–18 — truthful and healing speech",
        "Philippians 2:3 — humility"
      ],
      "before": [
        "What is the difference between persuasion and manipulation?",
        "How should we use our talents responsibly?"
      ],
      "after": [
        "Where does professional ambition undermine care for others?",
        "How would truthful speech change the newsroom's behavior?"
      ]
    }
  },
  "holiday": {
    "before": [
      "What would you do with freedom from financial pressure?",
      "How do families shape expectations for success?"
    ],
    "after": [
      "How do Johnny and Linda challenge the Seton family's priorities?",
      "What does the playroom symbolize?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 6:19–21 — treasures of the heart",
        "1 Timothy 6:6 — contentment"
      ],
      "before": [
        "How can we distinguish calling from status?",
        "What does contentment mean?"
      ],
      "after": [
        "Where does wealth limit the characters' freedom?",
        "How might biblical priorities affirm or challenge Johnny's dream?"
      ]
    }
  },
  "holiday inn": {
    "before": [
      "What makes traditions meaningful across the seasons?",
      "How can old musicals contain troubling cultural portrayals?"
    ],
    "after": [
      "How do the performers balance affection and ambition?",
      "How do you evaluate the musical pleasures alongside its blackface sequence?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:10 — honoring others",
        "James 2:1–9 — impartiality"
      ],
      "before": [
        "How should we honor others across cultural differences?",
        "What makes a celebration truly generous?"
      ],
      "after": [
        "Where does rivalry diminish friendship?",
        "How does the blackface sequence conflict with biblical human dignity?"
      ]
    }
  },
  "hondo": {
    "before": [
      "What makes courage more than physical strength?",
      "How can a frontier setting shape moral choices?"
    ],
    "after": [
      "How does Hondo's relationship with Angie affect his priorities?",
      "What does the film portray respectfully or stereotypically about Indigenous people?"
    ],
    "biblical": {
      "scripture": [
        "Micah 6:8 — justice and humility",
        "Romans 12:18 — peace with others"
      ],
      "before": [
        "How should we treat people outside our own community?",
        "What makes strength responsible?"
      ],
      "after": [
        "Where do characters demonstrate respect or prejudice?",
        "How can Scripture help us evaluate the film's frontier worldview?"
      ]
    }
  },
  "how the west was won": {
    "before": [
      "What does an epic spanning generations gain and lose?",
      "Whose perspectives should a frontier history include?"
    ],
    "after": [
      "How does the family saga connect individual ambition to national expansion?",
      "Which voices and consequences does the film leave out?"
    ],
    "biblical": {
      "scripture": [
        "Hebrews 13:2 — hospitality",
        "Micah 6:8 — justice, mercy and humility"
      ],
      "before": [
        "What responsibilities accompany expansion and opportunity?",
        "How should we remember histories of injustice?"
      ],
      "after": [
        "Where does perseverance coexist with dispossession?",
        "How can we appreciate courage without excusing injustice?"
      ]
    }
  },
  "in a lonely place": {
    "before": [
      "What makes someone feel emotionally safe in a relationship?",
      "How can suspicion affect intimacy?"
    ],
    "after": [
      "How does Dix's temper change Laurel's view of him?",
      "How does the ending complicate the idea of innocence?"
    ],
    "biblical": {
      "scripture": [
        "James 1:19–20 — slow to anger",
        "Proverbs 22:24–25 — caution around habitual anger"
      ],
      "before": [
        "What does self-control look like?",
        "How can compassion coexist with healthy boundaries?"
      ],
      "after": [
        "How does anger damage trust even apart from criminal guilt?",
        "What does biblical love require of someone with harmful behavior?"
      ]
    }
  },
  "it happened one night": {
    "before": [
      "What can strangers learn when they travel together?",
      "How does class affect expectations about romance?"
    ],
    "after": [
      "What do Ellie and Peter discover outside their familiar worlds?",
      "How do the road trip's small moments build intimacy?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–4 — no favoritism",
        "Philippians 2:3–4 — concern for others"
      ],
      "before": [
        "How can wealth shape the way we judge people?",
        "What does humility look like when plans change?"
      ],
      "after": [
        "Where do Ellie and Peter learn to see past status?",
        "Which aspects of their conduct reflect or depart from loving respect?"
      ]
    }
  },
  "it's a wonderful life": {
    "before": [
      "What makes a life meaningful?",
      "How do ordinary acts affect a community?"
    ],
    "after": [
      "How does George's definition of success change?",
      "What does Bedford Falls reveal about his influence?"
    ],
    "biblical": {
      "scripture": [
        "Galatians 6:9–10 — doing good",
        "1 Corinthians 12:12–27 — every member matters"
      ],
      "before": [
        "How can we encourage people who feel insignificant?",
        "What makes service meaningful?"
      ],
      "after": [
        "How does George's life illustrate sacrificial love?",
        "How does the film's angel imagery differ from Scripture?"
      ]
    }
  },
  "laura": {
    "before": [
      "Why can a portrait seem more mysterious than a person?",
      "What is the difference between admiration and projection?"
    ],
    "after": [
      "How do the men's perceptions of Laura differ from her actual character?",
      "How does the film's atmosphere shape our sympathy?"
    ],
    "biblical": {
      "scripture": [
        "1 Samuel 16:7 — looking beyond appearance",
        "Philippians 2:4 — considering others"
      ],
      "before": [
        "How can we love people rather than our image of them?",
        "What makes attention become possessiveness?"
      ],
      "after": [
        "Which characters treat Laura as an ideal instead of a person?",
        "How could respect for another's dignity change their choices?"
      ]
    }
  },
  "made for each other": {
    "before": [
      "What makes newlywed life different from courtship?",
      "How can hardship affect a family's closeness?"
    ],
    "after": [
      "Which pressures test Johnny and Jane's marriage?",
      "What makes the family's ordinary moments emotionally powerful?"
    ],
    "biblical": {
      "scripture": [
        "Galatians 6:2 — bearing burdens",
        "1 Corinthians 13:4–7 — patient love"
      ],
      "before": [
        "How can spouses support each other under pressure?",
        "What does enduring commitment require?"
      ],
      "after": [
        "How do everyday sacrifices shape their marriage?",
        "Where can friends and family help carry one another's burdens?"
      ]
    }
  },
  "mclintock!": {
    "before": [
      "How can a comedy portray conflict without resolving it fairly?",
      "What makes reconciliation more than winning an argument?"
    ],
    "after": [
      "How does G.W.'s pride complicate his marriage?",
      "How should we evaluate the film's treatment of women and physical coercion?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 4:31–32 — kindness rather than bitterness",
        "Colossians 3:19 — love without harshness"
      ],
      "before": [
        "What does mutual respect require in marriage?",
        "How should we approach a comedy that normalizes harmful behavior?"
      ],
      "after": [
        "Where does the film confuse domination with reconciliation?",
        "How would biblical kindness and self-control reshape the conflict?"
      ]
    }
  },
  "meet john doe": {
    "before": [
      "How can ordinary people build a stronger community?",
      "What makes a public message authentic?"
    ],
    "after": [
      "How is John Doe's message manipulated for personal gain?",
      "How do local acts of kindness contrast with political spectacle?"
    ],
    "biblical": {
      "scripture": [
        "Mark 12:31 — loving one's neighbor",
        "Proverbs 11:3 — integrity guides"
      ],
      "before": [
        "How can neighbor-love resist cynicism?",
        "Why is truthfulness essential in public leadership?"
      ],
      "after": [
        "Which actions demonstrate care rather than manipulation?",
        "How might Christians serve without seeking personal glory?"
      ]
    }
  },
  "mr. deeds goes to town": {
    "before": [
      "What responsibilities might come with sudden wealth?",
      "Why do straightforward people sometimes seem naive?"
    ],
    "after": [
      "How does Deeds challenge sophisticated New Yorkers?",
      "What does the hearing reveal about assumptions of normality?"
    ],
    "biblical": {
      "scripture": [
        "1 Timothy 6:17–19 — generosity",
        "1 Corinthians 1:27 — worldly wisdom challenged"
      ],
      "before": [
        "How can resources serve others?",
        "Why should we avoid judging by sophistication?"
      ],
      "after": [
        "Where does Deeds's generosity confront self-interest?",
        "How can we combine simple kindness with wise stewardship?"
      ]
    }
  },
  "mr. smith goes to washington": {
    "before": [
      "What makes an elected official trustworthy?",
      "How can one person challenge a powerful system?"
    ],
    "after": [
      "How does Smith's idealism change under pressure?",
      "How do the film's speeches and symbols inspire or persuade?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 29:4 — justice and leadership",
        "Micah 6:8 — justice and humility"
      ],
      "before": [
        "What makes truth worth defending?",
        "How can conviction coexist with humility?"
      ],
      "after": [
        "What does Smith risk in standing firm?",
        "How can public service reflect justice rather than self-interest?"
      ]
    }
  },
  "my darling clementine": {
    "before": [
      "What makes lawlessness give way to community?",
      "Why do Westerns revisit frontier legends?"
    ],
    "after": [
      "How does Wyatt's quiet manner contrast with violence around him?",
      "What does the church dance suggest about civilization?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:18 — seeking peace",
        "Proverbs 21:3 — righteousness and justice"
      ],
      "before": [
        "What distinguishes justice from revenge?",
        "How can people build peace in a hostile environment?"
      ],
      "after": [
        "How does Wyatt balance duty and personal loss?",
        "Where might the film's heroic mythology simplify moral choices?"
      ]
    }
  },
  "my favorite wife": {
    "before": [
      "How can unexpected news unsettle family life?",
      "What makes a misunderstanding funny rather than cruel?"
    ],
    "after": [
      "How do Ellen and Nick navigate conflicting loyalties?",
      "How does the comedy treat the feelings of everyone involved?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 5:37 — truthful speech",
        "Colossians 3:13 — patience and forgiveness"
      ],
      "before": [
        "Why should honesty guide difficult relationships?",
        "How can we respond to confusion with patience?"
      ],
      "after": [
        "Where do delay and avoidance worsen the situation?",
        "How could compassion extend to everyone affected?"
      ]
    }
  },
  "my foolish heart": {
    "before": [
      "How do memories shape present relationships?",
      "What helps people live with regret?"
    ],
    "after": [
      "How does Eloise's past affect her present life?",
      "Which moments reveal the cost of secrecy?"
    ],
    "biblical": {
      "scripture": [
        "Psalm 32:3–5 — confession",
        "Ephesians 4:32 — forgiveness"
      ],
      "before": [
        "How can regret become a path toward healing?",
        "What is the difference between confession and shame?"
      ],
      "after": [
        "Where does concealed pain damage relationships?",
        "How might biblical forgiveness and truth offer hope?"
      ]
    }
  },
  "my man godfrey": {
    "before": [
      "What does dignity look like regardless of wealth?",
      "Why are class differences fertile ground for satire?"
    ],
    "after": [
      "How does Godfrey expose the Bullock family's assumptions?",
      "What does his response to unemployment suggest about practical help?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–5 — dignity without favoritism",
        "Proverbs 31:8–9 — defending the vulnerable"
      ],
      "before": [
        "What makes a person honorable?",
        "How should we respond to poverty?"
      ],
      "after": [
        "How does Godfrey turn experience into service?",
        "How can we avoid treating charity as entertainment?"
      ]
    }
  },
  "north by northwest": {
    "before": [
      "Why are mistaken identities effective in suspense films?",
      "What makes a seemingly ordinary person resourceful?"
    ],
    "after": [
      "How does Roger change as danger forces him beyond his routine?",
      "How does Hitchcock use landmarks and open spaces to build tension?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 14:15 — discerning one's steps",
        "Philippians 2:4 — looking to others' interests"
      ],
      "before": [
        "How can we act wisely when information is uncertain?",
        "What is the difference between courage and recklessness?"
      ],
      "after": [
        "Where does Roger's concern for others grow?",
        "How do deception and secrecy complicate trust?"
      ]
    }
  },
  "notorious": {
    "before": [
      "What makes trust difficult when people have secret responsibilities?",
      "How does a thriller make romance feel dangerous?"
    ],
    "after": [
      "How do Alicia and Devlin's assumptions affect their relationship?",
      "How do the key and cellar sequence build suspense?"
    ],
    "biblical": {
      "scripture": [
        "1 Corinthians 13:4–7 — patient love",
        "Proverbs 18:13 — listening before answering"
      ],
      "before": [
        "How can concern become judgment or possessiveness?",
        "What makes it hard to ask for help?"
      ],
      "after": [
        "Where do pride and suspicion endanger Alicia?",
        "How would self-giving love change Devlin's conduct?"
      ]
    }
  },
  "on the waterfront": {
    "before": [
      "Why can speaking up against wrongdoing feel dangerous?",
      "What makes loyalty to a community different from loyalty to its leaders?"
    ],
    "after": [
      "How does Terry's conscience evolve?",
      "What role does Father Barry play in encouraging action?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 5:11 — exposing wrongdoing",
        "Proverbs 31:8–9 — speaking for the vulnerable"
      ],
      "before": [
        "What does moral courage require when silence is rewarded?",
        "How can faith inspire action for others?"
      ],
      "after": [
        "How does Terry weigh loyalty against truth?",
        "Where does the film portray the cost of repentance and justice?"
      ]
    }
  },
  "only angels have wings": {
    "before": [
      "How do people cope with dangerous occupations?",
      "What makes trust essential among coworkers?"
    ],
    "after": [
      "How does Bonnie learn to understand Geoff's code of duty?",
      "How do the pilots express grief and loyalty?"
    ],
    "biblical": {
      "scripture": [
        "John 15:13 — sacrificial love",
        "Romans 12:15 — grieving with others"
      ],
      "before": [
        "How can courage and tenderness coexist?",
        "What does faithful service to others require?"
      ],
      "after": [
        "Where does duty support or obstruct emotional honesty?",
        "How might biblical compassion broaden the pilots' code?"
      ]
    }
  },
  "penny serenade": {
    "before": [
      "Why can music evoke memories so vividly?",
      "How do shared hopes shape a marriage?"
    ],
    "after": [
      "How do Julie and Roger respond to loss and disappointment?",
      "How does the record collection structure the story?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:15 — sharing grief",
        "Psalm 34:18 — God near the brokenhearted"
      ],
      "before": [
        "How can we accompany grieving people without easy answers?",
        "What does enduring love look like in sorrow?"
      ],
      "after": [
        "Where do the couple's different responses to grief create distance?",
        "How could biblical compassion support their healing?"
      ]
    }
  },
  "rear window": {
    "before": [
      "When does curiosity become intrusion?",
      "How can a single viewpoint create suspense?"
    ],
    "after": [
      "How does Jeff's observation of neighbors affect his relationship with Lisa?",
      "When does watching turn into responsibility?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 7:1–5 — examining ourselves",
        "Philippians 2:4 — caring about others"
      ],
      "before": [
        "What separates concern from gossip?",
        "How should we act when we suspect harm?"
      ],
      "after": [
        "Where does Jeff cross boundaries?",
        "How can concern for neighbors be expressed responsibly?"
      ]
    }
  },
  "red river": {
    "before": [
      "What makes a leader deserving of loyalty?",
      "How can pressure change a leader's judgment?"
    ],
    "after": [
      "How do Dunson and Matt differ in their leadership?",
      "What does the cattle drive reveal about stubbornness and compromise?"
    ],
    "biblical": {
      "scripture": [
        "Mark 10:42–45 — servant leadership",
        "Proverbs 15:1 — a gentle answer"
      ],
      "before": [
        "What makes authority responsible rather than domineering?",
        "How should a leader respond to disagreement?"
      ],
      "after": [
        "Where does Dunson's determination become tyranny?",
        "How might servant leadership transform the conflict?"
      ]
    }
  },
  "remember the night": {
    "before": [
      "What makes the holidays a time for reconciliation?",
      "Can a single act of kindness change someone's outlook?"
    ],
    "after": [
      "How does Lee respond to John's family's hospitality?",
      "How does the film balance compassion and accountability?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:13 — hospitality",
        "Ephesians 4:32 — kindness and forgiveness"
      ],
      "before": [
        "How can mercy and justice work together?",
        "What does welcoming someone unfamiliar require?"
      ],
      "after": [
        "Where does hospitality soften distrust?",
        "How does the story challenge us to care without ignoring wrongdoing?"
      ]
    }
  },
  "rio bravo": {
    "before": [
      "What makes a small team reliable under pressure?",
      "Why might a character resist accepting help?"
    ],
    "after": [
      "How does Dude rebuild his sense of worth?",
      "How do the unlikely allies complement each other's strengths?"
    ],
    "biblical": {
      "scripture": [
        "Ecclesiastes 4:9–12 — mutual support",
        "Galatians 6:2 — bearing burdens"
      ],
      "before": [
        "How can we help someone without humiliating them?",
        "What makes friendship dependable?"
      ],
      "after": [
        "How do Chance's companions support one another?",
        "Where do patience and encouragement contribute to restoration?"
      ]
    }
  },
  "roman holiday": {
    "before": [
      "What might someone gain from a day free of expectations?",
      "How do public duties affect private choices?"
    ],
    "after": [
      "How does Ann's time in Rome change her perspective?",
      "How does Joe's decision reshape the meaning of their relationship?"
    ],
    "biblical": {
      "scripture": [
        "Philippians 2:4 — consideration of others",
        "Luke 16:10 — faithfulness"
      ],
      "before": [
        "How do we balance freedom with responsibility?",
        "What makes restraint an act of love?"
      ],
      "after": [
        "Where do Ann and Joe put duty or dignity ahead of desire?",
        "What can their choices teach about respecting another person's calling?"
      ]
    }
  },
  "rope": {
    "before": [
      "Why can intellectual confidence become dangerous?",
      "What moral questions can a chamber thriller explore?"
    ],
    "after": [
      "How does Rupert confront the consequences of his ideas?",
      "How does the apartment setting intensify the characters' moral tension?"
    ],
    "biblical": {
      "scripture": [
        "Genesis 1:27 — human beings in God's image",
        "Romans 12:3 — sober self-assessment"
      ],
      "before": [
        "Why does every person have dignity?",
        "What dangers come with moral superiority?"
      ],
      "after": [
        "How does pride enable the characters to devalue another life?",
        "How does Scripture challenge their claim to superior moral standing?"
      ]
    }
  },
  "sahara": {
    "before": [
      "How can a scarce resource affect group decisions?",
      "What makes cooperation across cultures important?"
    ],
    "after": [
      "How do the soldiers from different backgrounds establish trust?",
      "How does the desert setting influence the group's choices?"
    ],
    "biblical": {
      "scripture": [
        "Ecclesiastes 4:9–10 — helping one another",
        "Romans 12:18 — living peaceably"
      ],
      "before": [
        "How can we serve others when resources are scarce?",
        "What does loving one's neighbor mean across national boundaries?"
      ],
      "after": [
        "Where do shared needs overcome division?",
        "How should Christians assess wartime duty and treatment of enemies?"
      ]
    }
  },
  "sergeant york": {
    "before": [
      "How can conscience shape decisions about military service?",
      "What makes a person heroic without seeking fame?"
    ],
    "after": [
      "How does Alvin wrestle with faith and duty?",
      "How does the film distinguish recognition from motivation?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 5:9 — peacemaking",
        "Acts 5:29 — obedience to God"
      ],
      "before": [
        "How should Christians approach conscience and difficult duties?",
        "What is the difference between humility and passivity?"
      ],
      "after": [
        "How does York interpret his faith in wartime?",
        "What alternative biblical interpretations should we consider respectfully?"
      ]
    }
  },
  "seven brides for seven brothers": {
    "before": [
      "How can a musical reflect its era's assumptions about marriage?",
      "What makes choreography tell a story?"
    ],
    "after": [
      "How does Milly teach the brothers social responsibility?",
      "How should we assess the kidnapping plot and its treatment of consent?"
    ],
    "biblical": {
      "scripture": [
        "1 Corinthians 13:4–5 — love is patient and not self-seeking",
        "Ephesians 5:21 — mutual submission"
      ],
      "before": [
        "What does respecting another person's choice mean?",
        "How can comedy and song obscure harmful conduct?"
      ],
      "after": [
        "Where do the brothers confuse desire with entitlement?",
        "How does biblical love challenge coercion and disrespect?"
      ]
    }
  },
  "shadow of a doubt": {
    "before": [
      "Why are familiar settings effective in suspense?",
      "How do people react when someone they admire disappoints them?"
    ],
    "after": [
      "How does young Charlie's understanding of her uncle change?",
      "How does small-town warmth contrast with menace?"
    ],
    "biblical": {
      "scripture": [
        "1 John 1:5–7 — walking in the light",
        "Proverbs 14:15 — discernment"
      ],
      "before": [
        "How can love for family coexist with moral discernment?",
        "What does integrity require when truth is uncomfortable?"
      ],
      "after": [
        "Where does charm conceal wrongdoing?",
        "How can we respond to evil without losing compassion?"
      ]
    }
  },
  "shane": {
    "before": [
      "Why do Westerns explore the cost of protecting peace?",
      "What makes someone a role model to a child?"
    ],
    "after": [
      "How does Joey's view of Shane change the story's meaning?",
      "Why is Shane unable to remain in the community he protects?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:18–21 — peace and overcoming evil",
        "Matthew 5:9 — peacemakers"
      ],
      "before": [
        "How should courage serve peace?",
        "How do we distinguish protection from glorifying violence?"
      ],
      "after": [
        "What does Shane sacrifice for the settlers?",
        "Where does the Western's solution differ from biblical peacemaking?"
      ]
    }
  },
  "singin' in the rain": {
    "before": [
      "How does technology change the arts?",
      "What makes a performer authentic?"
    ],
    "after": [
      "How do Don, Cosmo and Kathy respond to the transition to sound?",
      "How does the film contrast collaboration with manufactured celebrity?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:6 — different gifts",
        "Philippians 2:3 — humility"
      ],
      "before": [
        "How can talents serve a team rather than an ego?",
        "Why does honesty matter in creative work?"
      ],
      "after": [
        "Where does collaboration produce something better than individual fame?",
        "How does Kathy's treatment invite reflection on giving credit fairly?"
      ]
    }
  },
  "sorry, wrong number": {
    "before": [
      "How can a single location create suspense?",
      "Why is being unable to communicate frightening?"
    ],
    "after": [
      "How do Leona's calls reveal her isolation?",
      "How does the flashback structure change our understanding of her marriage?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 11:3 — integrity",
        "Ecclesiastes 4:10 — the need for companionship"
      ],
      "before": [
        "What happens when control replaces trust?",
        "How can we attend to someone asking for help?"
      ],
      "after": [
        "Where do isolation and deceit reinforce each other?",
        "How might biblical truth and compassion challenge the characters' choices?"
      ]
    }
  },
  "stage door": {
    "before": [
      "What makes pursuing an artistic dream difficult?",
      "How can competition and friendship coexist?"
    ],
    "after": [
      "How do Terry and Jean's different experiences shape their relationship?",
      "What does Kay's story reveal about the pressures of the theater?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:15 — rejoicing and grieving together",
        "Galatians 6:2 — bearing burdens"
      ],
      "before": [
        "How can we encourage someone who is struggling?",
        "How do we pursue excellence without envy?"
      ],
      "after": [
        "Where do rivalry and compassion compete?",
        "How can communities care for people beyond their achievements?"
      ]
    }
  },
  "stagecoach": {
    "before": [
      "What assumptions might strangers make about each other?",
      "How can shared danger reveal character?"
    ],
    "after": [
      "How do Dallas and Ringo challenge the passengers' judgments?",
      "Whose humanity does the film recognize or overlook, especially in its depiction of Apache people?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–9 — impartiality",
        "Luke 10:25–37 — neighbor-love"
      ],
      "before": [
        "How can prejudice obscure another person's dignity?",
        "What makes someone a good neighbor?"
      ],
      "after": [
        "Where do the passengers misjudge one another?",
        "How does biblical dignity challenge the film's portrayal of Indigenous people?"
      ]
    }
  },
  "stella dallas": {
    "before": [
      "What forms can parental love take?",
      "How does social class affect belonging?"
    ],
    "after": [
      "How does Stella balance her own needs with Laurel's future?",
      "What emotions does the final scene evoke about sacrifice and exclusion?"
    ],
    "biblical": {
      "scripture": [
        "Philippians 2:4 — looking to others' interests",
        "Romans 12:10 — mutual honor"
      ],
      "before": [
        "How can parental love respect both child and parent?",
        "What does Scripture say about status-based judgment?"
      ],
      "after": [
        "How does Stella's sacrifice express love?",
        "Where might a more just community have reduced the need for sacrifice?"
      ]
    }
  },
  "the african queen": {
    "before": [
      "What makes an unlikely partnership compelling?",
      "How can danger change people's priorities?"
    ],
    "after": [
      "How do Rose and Charlie learn to rely on each other?",
      "How do the river and boat become central to their journey?"
    ],
    "biblical": {
      "scripture": [
        "Ecclesiastes 4:9–10 — helping one another",
        "Colossians 3:12–14 — patience and love"
      ],
      "before": [
        "How can patience bridge personality differences?",
        "What does perseverance look like with a companion?"
      ],
      "after": [
        "Where do Rose and Charlie learn mutual respect?",
        "How might biblical love shape their choices beyond the shared mission?"
      ]
    }
  },
  "the awful truth": {
    "before": [
      "What makes jealousy difficult to laugh about?",
      "How can comedy expose stubborn pride?"
    ],
    "after": [
      "How do Lucy and Jerry undermine their own trust?",
      "What does the final sequence suggest about reconciliation?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 4:32 — forgiveness",
        "1 Corinthians 13:5 — love is not self-seeking"
      ],
      "before": [
        "What makes forgiveness different from denial?",
        "How can humility repair misunderstandings?"
      ],
      "after": [
        "Where does suspicion become a self-fulfilling problem?",
        "How could honest and patient love replace retaliation?"
      ]
    }
  },
  "the best years of our lives": {
    "before": [
      "What challenges can veterans face after returning home?",
      "How can a community welcome people whose experiences have changed them?"
    ],
    "after": [
      "How do Al, Fred and Homer experience returning differently?",
      "Which family or community responses feel most helpful?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:15 — sharing sorrow and joy",
        "Galatians 6:2 — bearing burdens"
      ],
      "before": [
        "How can we support people carrying visible or invisible wounds?",
        "What does patient love look like during adjustment?"
      ],
      "after": [
        "Where does acceptance help the veterans rebuild?",
        "How can our community practice practical care rather than pity?"
      ]
    }
  },
  "the big heat": {
    "before": [
      "What is the difference between justice and revenge?",
      "How does noir depict institutional corruption?"
    ],
    "after": [
      "How does Bannion's grief affect his conduct?",
      "What does Debby's story reveal about courage and vulnerability?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:19–21 — resisting vengeance",
        "Micah 6:8 — justice and mercy"
      ],
      "before": [
        "How can we oppose evil without becoming consumed by it?",
        "What does mercy mean when justice is needed?"
      ],
      "after": [
        "Where does Bannion risk losing his moral compass?",
        "How does biblical teaching challenge the impulse for retaliation?"
      ]
    }
  },
  "the big sleep": {
    "before": [
      "What makes a detective trustworthy amid deception?",
      "How does atmosphere affect a mystery's appeal?"
    ],
    "after": [
      "How does Marlowe navigate conflicting loyalties?",
      "Does the film's appeal depend more on characters or solving every clue?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 11:3 — integrity guides",
        "Ephesians 4:25 — speaking truth"
      ],
      "before": [
        "How can we retain integrity when others conceal the truth?",
        "What is the difference between discretion and dishonesty?"
      ],
      "after": [
        "Where does Marlowe resist or tolerate corruption?",
        "How would biblical integrity evaluate his moral compromises?"
      ]
    }
  },
  "the far country": {
    "before": [
      "What are the limits of individual independence?",
      "What responsibilities arise when a community lacks fair law?"
    ],
    "after": [
      "How does Jeff's attitude toward involvement change?",
      "How do the frontier setting and Gannon's authority shape the conflict?"
    ],
    "biblical": {
      "scripture": [
        "Galatians 6:2 — bearing burdens",
        "Proverbs 31:8–9 — defending others"
      ],
      "before": [
        "What do we owe people beyond our own interests?",
        "How can courage serve vulnerable neighbors?"
      ],
      "after": [
        "Where does self-reliance become indifference?",
        "What might biblical justice require in the face of abuse of authority?"
      ]
    }
  },
  "the fbi story": {
    "before": [
      "How should viewers distinguish institutional history from institutional promotion?",
      "What sacrifices can public service ask of a family?"
    ],
    "after": [
      "How does Hardesty's work shape his home life?",
      "Which parts of the film seem shaped by its Cold War perspective?"
    ],
    "biblical": {
      "scripture": [
        "Romans 13:1–4 — civil authority",
        "Acts 5:29 — obedience to God above human authority"
      ],
      "before": [
        "What makes an institution worthy of trust?",
        "How can public servants remain accountable?"
      ],
      "after": [
        "Where does the film portray service or unquestioning loyalty?",
        "How can biblical respect for authority coexist with moral scrutiny?"
      ]
    }
  },
  "the grapes of wrath": {
    "before": [
      "What does losing a home mean beyond finances?",
      "How can people retain dignity amid hardship?"
    ],
    "after": [
      "How does Ma Joad sustain the family during migration?",
      "What does the camp sequence reveal about community and exploitation?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 31:8–9 — defending the poor",
        "James 2:15–17 — practical help"
      ],
      "before": [
        "What responsibilities do we have toward displaced families?",
        "How should compassion become action?"
      ],
      "after": [
        "How do people share resources despite scarcity?",
        "Where does biblical concern for the vulnerable challenge exploitation?"
      ]
    }
  },
  "the heiress": {
    "before": [
      "What can family expectations do to self-confidence?",
      "How can someone distinguish affection from financial interest?"
    ],
    "after": [
      "How do Catherine's experiences change her capacity for trust?",
      "How do the staircase and final choices convey her independence?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 12:22 — truthfulness",
        "Colossians 3:12–14 — compassion and patience"
      ],
      "before": [
        "How can we protect someone's dignity without controlling them?",
        "What distinguishes wise boundaries from bitterness?"
      ],
      "after": [
        "Where do manipulation and harshness damage Catherine?",
        "How might biblical wisdom support dignity without nurturing revenge?"
      ]
    }
  },
  "the magnificent seven": {
    "before": [
      "Why do communities sometimes need help from outsiders?",
      "What distinguishes courage from seeking adventure?"
    ],
    "after": [
      "What do the hired gunmen learn from the villagers?",
      "How does the film redefine who truly wins?"
    ],
    "biblical": {
      "scripture": [
        "John 15:13 — sacrificial love",
        "Proverbs 31:8–9 — defending the vulnerable"
      ],
      "before": [
        "What motivates service to people who cannot repay us?",
        "How can helpers avoid making themselves the center?"
      ],
      "after": [
        "Where do the gunmen act beyond self-interest?",
        "How can biblical service honor the villagers' agency?"
      ]
    }
  },
  "the maltese falcon": {
    "before": [
      "What makes a supposedly priceless object compelling?",
      "How can suspicion shape a mystery's relationships?"
    ],
    "after": [
      "How do the characters' competing desires affect their honesty?",
      "What does Spade's final decision reveal about his code?"
    ],
    "biblical": {
      "scripture": [
        "Luke 12:15 — guarding against greed",
        "Proverbs 11:3 — integrity"
      ],
      "before": [
        "How can desire for possessions distort judgment?",
        "What makes loyalty morally responsible?"
      ],
      "after": [
        "Where does the search for the falcon destroy trust?",
        "How does Spade's code compare with biblical integrity?"
      ]
    }
  },
  "the man who shot liberty valance": {
    "before": [
      "Why do communities preserve heroic legends?",
      "When can truth challenge a comforting story?"
    ],
    "after": [
      "How do Ransom and Tom represent different forms of courage?",
      "How does the ending ask us to reconsider public memory?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 4:25 — speaking truth",
        "Proverbs 21:3 — justice above ritual"
      ],
      "before": [
        "Why does truth matter even when it costs recognition?",
        "How should we remember hidden acts of service?"
      ],
      "after": [
        "What moral tensions arise from the legend?",
        "How might biblical truthfulness evaluate the choices behind it?"
      ]
    }
  },
  "the million pound note": {
    "before": [
      "How do appearances of wealth influence treatment?",
      "What makes social satire effective?"
    ],
    "after": [
      "How does Henry's note change how others treat him?",
      "Which relationships seem independent of his supposed riches?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–5 — rejecting favoritism",
        "Proverbs 22:1 — a good name over wealth"
      ],
      "before": [
        "How should we regard people without money?",
        "What makes character more valuable than appearance?"
      ],
      "after": [
        "Where does the note expose status-based hypocrisy?",
        "How can we practice impartiality in ordinary interactions?"
      ]
    }
  },
  "the more the merrier": {
    "before": [
      "What makes sharing limited space difficult?",
      "How can strangers become companions?"
    ],
    "after": [
      "How does the housing shortage shape Connie's choices?",
      "How do the characters negotiate privacy, cooperation and romance?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:13 — hospitality",
        "Philippians 2:4 — considering others"
      ],
      "before": [
        "What does hospitality require when space is scarce?",
        "How can kindness respect personal boundaries?"
      ],
      "after": [
        "Where does generosity help strangers become friends?",
        "Where might consideration for others improve their choices?"
      ]
    }
  },
  "the naked spur": {
    "before": [
      "What is the difference between pursuing justice and seeking revenge?",
      "How does financial desperation affect choices?"
    ],
    "after": [
      "How does Howard's pursuit affect the group's trust?",
      "What does Lina's influence reveal about mercy and change?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:19 — leaving vengeance to God",
        "1 Timothy 6:10 — the love of money"
      ],
      "before": [
        "How can loss distort moral judgment?",
        "What makes mercy possible without ignoring wrongdoing?"
      ],
      "after": [
        "How do money and vengeance harden Howard?",
        "How might biblical repentance reshape his priorities?"
      ]
    }
  },
  "the philadelphia story": {
    "before": [
      "How do unrealistic expectations affect relationships?",
      "Why can social class complicate intimacy?"
    ],
    "after": [
      "How does Tracy's view of herself and others change?",
      "Which characters need to acknowledge their own imperfections?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 7:1–5 — examine ourselves",
        "Ephesians 4:32 — kindness and forgiveness"
      ],
      "before": [
        "How can grace coexist with accountability?",
        "What does humility look like in a close relationship?"
      ],
      "after": [
        "Where does judgment give way to understanding?",
        "How might biblical forgiveness differ from excusing harmful behavior?"
      ]
    }
  },
  "the quiet man": {
    "before": [
      "How do local customs shape expectations of marriage?",
      "What does returning home mean after a painful past?"
    ],
    "after": [
      "How do Sean and Mary Kate understand dignity and belonging differently?",
      "How should we evaluate the film's romantic portrayal of coercion and fighting?"
    ],
    "biblical": {
      "scripture": [
        "Colossians 3:19 — love without harshness",
        "Romans 12:18 — pursuing peace"
      ],
      "before": [
        "How can cultural tradition be evaluated in light of Scripture?",
        "What does mutual respect require?"
      ],
      "after": [
        "Where do pride and community pressure escalate conflict?",
        "How might biblical peacemaking and dignity reshape the marriage?"
      ]
    }
  },
  "the searchers": {
    "before": [
      "How can loyalty become destructive?",
      "What does a Western's viewpoint reveal about its prejudices?"
    ],
    "after": [
      "How does Ethan's hatred shape his search?",
      "What does the final doorway image suggest about belonging?"
    ],
    "biblical": {
      "scripture": [
        "James 2:1–9 — rejecting partiality",
        "Romans 12:21 — overcoming evil with good"
      ],
      "before": [
        "How can grief turn into hatred?",
        "What does loving one's neighbor require across cultural divisions?"
      ],
      "after": [
        "Where does vengeance displace the care Ethan claims to have?",
        "How does biblical human dignity challenge the film's racial prejudice?"
      ]
    }
  },
  "the shop around the corner": {
    "before": [
      "What can letters reveal that face-to-face encounters do not?",
      "How reliable are first impressions?"
    ],
    "after": [
      "How do Alfred and Klara misunderstand each other?",
      "How does the shop's community shape their romance?"
    ],
    "biblical": {
      "scripture": [
        "James 1:19 — patient listening",
        "Ephesians 4:29–32 — gracious speech"
      ],
      "before": [
        "How can we listen beyond first impressions?",
        "What makes speech constructive?"
      ],
      "after": [
        "Where do assumptions prevent kindness?",
        "How could truthful and humble conversation change the outcome?"
      ]
    }
  },
  "the strange love of martha ivers": {
    "before": [
      "How can a secret shape someone's future?",
      "Why are power and guilt common themes in noir?"
    ],
    "after": [
      "How do Martha and Walter respond to their shared past?",
      "What does Sam's return reveal about the limits of control?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 28:13 — confessing rather than hiding sin",
        "Luke 12:15 — life beyond possessions"
      ],
      "before": [
        "Why is confession difficult when status is at stake?",
        "What makes power an unreliable refuge?"
      ],
      "after": [
        "How does secrecy entangle the characters?",
        "How might repentance and truth have offered a different path?"
      ]
    }
  },
  "the thin man": {
    "before": [
      "What makes a married couple enjoyable to watch?",
      "How can humor lighten a mystery?"
    ],
    "after": [
      "How do Nick and Nora's banter and trust shape the investigation?",
      "How does the film treat drinking as part of its glamorous lifestyle?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 17:22 — a joyful heart",
        "Ephesians 5:18 — warning against drunkenness"
      ],
      "before": [
        "How can humor strengthen relationships?",
        "What makes moderation important?"
      ],
      "after": [
        "Where do mutual affection and wit strengthen the partnership?",
        "How might biblical self-control challenge the film's drinking culture?"
      ]
    }
  },
  "the treasure of the sierra madre": {
    "before": [
      "What makes people trust one another in a risky venture?",
      "How might wealth change someone under pressure?"
    ],
    "after": [
      "How does Dobbs's attitude toward his companions change?",
      "How does Howard's perspective contrast with Dobbs's obsession?"
    ],
    "biblical": {
      "scripture": [
        "Luke 12:15 — guarding against greed",
        "1 Timothy 6:9–10 — dangers of loving money"
      ],
      "before": [
        "What makes contentment difficult?",
        "How does greed damage trust?"
      ],
      "after": [
        "Where does fear of losing wealth drive wrongdoing?",
        "How might biblical stewardship change the prospectors' choices?"
      ]
    }
  },
  "to catch a thief": {
    "before": [
      "What makes a glamorous setting useful for a mystery?",
      "How can someone rebuild trust after a questionable past?"
    ],
    "after": [
      "How does Robie's reputation complicate his investigation?",
      "How do Frances's choices reveal her assumptions about him?"
    ],
    "biblical": {
      "scripture": [
        "Ephesians 4:25 — truthful speech",
        "Proverbs 22:1 — the value of a good name"
      ],
      "before": [
        "How can we distinguish a person's past from present conduct?",
        "What makes trust more than fascination?"
      ],
      "after": [
        "Where do appearances and actual character diverge?",
        "How might honesty strengthen the film's relationships?"
      ]
    }
  },
  "to kill a mockingbird": {
    "before": [
      "What does courage look like when victory is uncertain?",
      "How do children learn prejudice or empathy?"
    ],
    "after": [
      "How do Scout and Jem's experiences change their understanding of Maycomb?",
      "How does Atticus's defense reveal the community's racial injustice?"
    ],
    "biblical": {
      "scripture": [
        "Micah 6:8 — justice and humility",
        "James 2:1–9 — rejecting favoritism"
      ],
      "before": [
        "How should we respond to unjust treatment of others?",
        "What does it mean to honor every person's dignity?"
      ],
      "after": [
        "Where does fear or prejudice prevent justice?",
        "How can we practice courage and mercy in our own community?"
      ]
    }
  },
  "tomorrow is forever": {
    "before": [
      "How can the past shape a family's present?",
      "What responsibilities come with protecting loved ones?"
    ],
    "after": [
      "How does John weigh his own hopes against Elizabeth's future?",
      "How does the film balance secrecy and self-sacrifice?"
    ],
    "biblical": {
      "scripture": [
        "Philippians 2:4 — considering others",
        "Ephesians 4:25 — speaking truth"
      ],
      "before": [
        "When can self-sacrifice be loving?",
        "Why can withholding truth be morally complicated?"
      ],
      "after": [
        "How does John understand love and letting go?",
        "How might biblical truth and compassion inform his dilemma?"
      ]
    }
  },
  "twentieth century": {
    "before": [
      "What makes artistic ambition become excessive?",
      "Why are big personalities entertaining on screen?"
    ],
    "after": [
      "How do Oscar and Lily use performance to manipulate each other?",
      "How does the train setting heighten their conflict?"
    ],
    "biblical": {
      "scripture": [
        "Philippians 2:3 — humility",
        "Proverbs 12:18 — words can harm or heal"
      ],
      "before": [
        "What is the difference between passion and selfishness?",
        "How can creative talent be used without controlling others?"
      ],
      "after": [
        "Where does ambition undermine respect?",
        "How might humility and truthful speech change their relationship?"
      ]
    }
  },
  "vertigo": {
    "before": [
      "When can admiration become obsession?",
      "How do colors, locations and music create unease?"
    ],
    "after": [
      "How does Scottie's fixation affect Judy's sense of self?",
      "How does the film distinguish love from the need to control?"
    ],
    "biblical": {
      "scripture": [
        "1 Corinthians 13:5 — love is not self-seeking",
        "Genesis 1:27 — human dignity"
      ],
      "before": [
        "What makes loving a real person different from loving an ideal?",
        "How can grief or fear distort relationships?"
      ],
      "after": [
        "Where does Scottie's longing become coercion?",
        "How would biblical respect for human dignity challenge his actions?"
      ]
    }
  },
  "where eagles dare": {
    "before": [
      "How does uncertainty create suspense in a spy film?",
      "What makes teammates trust one another under pressure?"
    ],
    "after": [
      "How do the characters adapt as the mission's assumptions change?",
      "How does the alpine setting contribute to the film's tension?"
    ],
    "biblical": {
      "scripture": [
        "Proverbs 14:15 — prudence",
        "Philippians 2:4 — concern for others"
      ],
      "before": [
        "How can courage and wisdom work together?",
        "What makes a shared purpose morally worth pursuing?"
      ],
      "after": [
        "How do secrecy and loyalty create difficult moral choices?",
        "How might Christians evaluate wartime deception without equating success with righteousness?"
      ]
    }
  },
  "white christmas": {
    "before": [
      "What makes a holiday tradition meaningful?",
      "How can entertainment become a gift to others?"
    ],
    "after": [
      "How do Bob and Phil use their talents to help General Waverly?",
      "Which misunderstandings obscure the characters' good intentions?"
    ],
    "biblical": {
      "scripture": [
        "Romans 12:6–8 — using gifts in service",
        "Galatians 6:10 — doing good to others"
      ],
      "before": [
        "How can we use our abilities to serve?",
        "What makes gratitude more than words?"
      ],
      "after": [
        "Where does generosity turn a performance into an act of care?",
        "How can we honor others without seeking applause?"
      ]
    }
  },
  "you can't take it with you": {
    "before": [
      "What makes a household joyful?",
      "How do money and career ambitions affect family relationships?"
    ],
    "after": [
      "How do the Vanderhof and Kirby families differ in their priorities?",
      "What does Grandpa's outlook reveal about wealth and community?"
    ],
    "biblical": {
      "scripture": [
        "Matthew 6:19–21 — lasting treasure",
        "1 Timothy 6:6–10 — contentment"
      ],
      "before": [
        "What makes contentment possible?",
        "How can generosity challenge materialism?"
      ],
      "after": [
        "Where do the two families measure success differently?",
        "How does the film's joyful philosophy compare with biblical stewardship?"
      ]
    }
  }
};
export function catalogDiscussionGuide(title:string):CatalogDiscussionGuide|undefined{
 const key=title.toLowerCase().replace(/[’]/g,"'").trim();
 return Object.prototype.hasOwnProperty.call(guides,key)?guides[key]:undefined;
}
