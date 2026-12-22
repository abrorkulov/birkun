# BirKun mobile: screen map

Routes are files in `src/app`. Everything under `(app)` needs a signed-in member. Data comes from the hooks in
`src/lib/queries.ts`; calls are in `src/lib/api.ts`. The look is described in [STYLE.md](STYLE.md).

## Start and sign-in
| Route | Screen |
|---|---|
| `/` | Splash with a fan of day cards; a signed-in member goes to `/home` |
| `/lang`, `/onb` | Language; the two kinds of days and the interests picker |
| `/reg` | Phone number and optional invite code. Shows SMS and/or Telegram, as `GET /auth/methods` says |
| `/sms` | 4-digit code; with `?via=telegram` it has "open the bot" and "paste the code" |
| `/form`, `/welcome` | Member form with a live card; three doors picked by interests |

## Tabs
| Route | Screen |
|---|---|
| `/home` | Bugun: the deck of life cards, Premium or job days |
| `/catalog` | Kashf: door wall with categories; links to the map and calendar |
| `/ticket` | Chipta: passes with a countdown, next ten days, past days |
| `/mail` | Pochta: everything that happened, newest first |
| `/profile` | Siz: lived days, numbers, account sections |

## Discover
| Route | Screen |
|---|---|
| `/results`, `/filters` | Live search with recent queries; filter sheet |
| `/map`, `/calendar` | Doors on a drawn map; a month of doors with a 24-hour ribbon |
| `/story/[id]`, `/master/[id]`, `/saved` | The day in slides; the master; bookmarked doors |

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
