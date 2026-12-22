# BirKun mobile: screen map

Routes are files in `src/app`. Everything under `(app)` needs a signed-in member. Data comes from the hooks in
`src/lib/queries.ts`; calls are in `src/lib/api.ts`. The look is described in [STYLE.md](STYLE.md).

## Start and sign-in
| Route | Screen |
|---|---|
| `/` | Professions roll by; first launch goes to `/lang`, a signed-in member to the start tab chosen in settings |
| `/lang` | Three doors, one per language: one tap. First screen of a new phone, also behind the globe on `/` |
| `/onb` | The two kinds of days and the interests picker |
| `/reg` | Phone number and optional invite code. Shows SMS and/or Telegram, as `GET /auth/methods` says |
| `/sms` | 4-digit code; with `?via=telegram` it has "open the bot" and "paste the code" |
| `/form`, `/welcome` | Member form with a live card; three doors picked by interests |

## Tabs
| Route | Screen |
|---|---|
| `/home` | Bugun: Tashkent sky at the real hour (pull the sun to see who works then), next day, open doors, roulette, picks, question of the day |
| `/catalog` | Kashf: door wall with categories; links to the map and calendar |
| `/ticket` | Chipta: passes with a countdown, next ten days, packing list; past days with totals |
| `/mail` | Pochta: letters on their way, drafts, everything that happened |
| `/profile` | Siz: passport card that flips, lived days, the year as a sun, dream, account tiles |

## Discover
| Route | Screen |
|---|---|
| `/results`, `/filters` | Live search with recent queries; filter sheet |
| `/map`, `/calendar` | Doors on a drawn map; a month of doors with a 24-hour ribbon |
| `/story/[id]`, `/master/[id]`, `/saved` | The day in slides; the master; bookmarked doors and a comparison of two |

## Premium: door → date → letter → reply → payment → ticket
| Route | Screen |
|---|---|
| `/exp/[id]`, `/dates/[id]`, `/letter/[id]` | Door, date, letter (ids are door ids) |
| `/sealed/[id]`, `/letters` | Tracking of one letter; all letters |
| `/reply/[id]`, `/verdict/[id]`, `/pay/[id]` | Turn the reply card; answer; payment (ids are letter ids) |
| `/pticket/[id]` | Premium ticket |

## Job day: door → booking → shift → pay
| Route | Screen |
|---|---|
| `/job/[id]`, `/jticket/[id]` | Door and booking; ticket with cancel |
| `/shift/[id]`, `/wage/[id]` | Live shift with the plan as a checklist (ticket id); pay sheet (booking id) |
| `/recap/[id]`, `/achievements` | Poster of a lived day; badges |

## Account and help
`/pedit` personal data, `/settings`, `/cards`, `/history`, `/promocode`, `/chat`, `/disputes`, `/dnew`, `/dview/[id]`,
`/faq`, `/how`. `/notifications` redirects to the mail tab.
`/settings`: language, ticks, animations, start tab, phone reminders (`src/lib/remind.ts`, local, no server), privacy with a preview.
