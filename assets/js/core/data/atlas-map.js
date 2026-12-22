// atlas-map.js — the one map of the site. The side bar, search, breadcrumbs,
// home page, "Connected" panels and the connections web all read from here.
// Eight rooms, each with one color. A '#…' line starts a named shelf inside a
// room, so that traditions which only share a subject are never run together.
// Each item: [key, path, title, one plain line, tags]. A child list follows
// where a wing has rooms of its own. Tags tie pages to planets and topics.
const ROOMS = [
  { id: 'today', label: 'Today', hue: 'today', icon: 'sun', line: 'What the sky is doing now', items: [
    ['home', 'index.html', 'Home', 'The sky at this moment, in 3D', ''],
    ['solarsystem', 'pages/solar-system.html', 'The solar system', 'The planets on a paper model, any day', 'planets 3d sun moon time'],
    ['today', 'pages/today.html', 'This fortnight', 'This week and next, with every calendar’s name for the day', 'calendar moon hours'],
    ['now', 'pages/now.html', 'Right now', 'The live sky and what each rulebook makes of it', 'planets moon hours election'],
    ['phours', 'pages/book1/planetary-hours.html', 'Planetary hours', 'Which planet rules this hour, and the next', 'hours planets lilly'],
    ['worldevents', 'pages/world-events.html', 'World events', 'The next two months of dates, with historical readings', 'calendar history'],
  ] },
  { id: 'you', label: 'You', hue: 'you', icon: 'wheel', line: 'Your chart, and what the years do to it', items: [
    ['mychart', 'pages/my-chart.html', 'My chart', 'Your birth chart in plain words', 'planets signs houses aspects birth'],
    ['transits', 'pages/transits.html', 'Transits', 'Today’s planets against a birth chart', 'planets aspects birth time'],
    ['synastry', 'pages/synastry.html', 'Two charts', 'Every aspect between two people', 'aspects birth venus mars'],
    ['timelords', 'pages/timelords.html', 'Time lords', 'Which planet rules which years of a life', 'planets birth time'],
    ['trajectory', 'pages/trajectory.html', 'Life trajectory', 'One birth chart followed through a lifetime', 'planets birth time saturn jupiter'],
    ['astrocartography', 'pages/astrocartography.html', 'Planet lines on Earth', 'Where each planet rises, sets and culminates', 'planets map 3d', [
      ['astroplaces', 'pages/astro-places.html', 'Compare places', 'Cities, distances and crossings'],
      ['astromethod', 'pages/astrocartography-method.html', 'How the lines work', 'The geometry, step by step'],
    ]],
    ['sphere', 'pages/sphere.html', 'The celestial sphere', 'Any moment as a globe you can turn', 'planets signs houses aspects 3d'],
    '#The books’ own methods',
    ['nativity', 'pages/book3/nativity.html', 'Birth chart', 'Lilly’s judgment of a nativity', 'planets houses lilly birth'],
    ['birthreading', 'pages/birth-reading.html', 'Private birth reading', 'One birth in three frames, kept on your device', 'planets houses vedic'],
    '#The Indian tradition',
    ['vedic', 'pages/vedic/index.html', 'Vedic chart', 'Sidereal signs, divisions, strengths and periods', 'planets houses vedic', [
      ['vedicyogas', 'pages/vedic/yogas.html', 'Yogas', 'Combinations found in a chart'],
      ['vedicdelineation', 'pages/vedic/delineation.html', 'House readings', 'Two texts, side by side'],
      ['vediccourse', 'pages/vedic/course.html', 'A course in Jyotiṣa', 'The theory in order'],
    ]],
    ['tajika', 'pages/tajika.html', 'Tājika year', 'The Indo-Persian annual chart', 'sun vedic time birth'],
    ['tithipravesha', 'pages/tithi-pravesha.html', 'Tithi-praveśa', 'Your lunar birthday', 'moon sun vedic birth'],
    ['kuta', 'pages/kuta.html', 'Kūṭa matching', 'The eight-point marriage score', 'moon vedic birth'],
    '#Workbenches',
    ['workbench', 'pages/workbench.html', 'The Workbench', 'One moment through every calculation', 'planets signs houses aspects dignity'],
    ['desktop', 'pages/desktop.html', 'Chart studio', 'Keep charts, set two side by side', 'planets aspects'],
    ['handcalc', 'pages/handcalc.html', 'Cast one by hand', 'Tables, pencil and logarithms', 'math houses history'],
    ['readinglab', 'pages/reading-lab.html', 'Reading lab', 'Two schools read the same chart', 'planets vedic compare'],
  ] },
  { id: 'ask', label: 'Ask', hue: 'ask', icon: 'cards', line: 'Cards, coins and question charts', items: [
    ['tarot', 'pages/tarot.html', 'Tarot', 'Lay a spread', 'oracle planets signs'],
    ['iching', 'pages/iching.html', 'I Ching', 'Six lines from three coins', 'oracle'],
    ['runes', 'pages/runes.html', 'Runes', 'The Elder Futhark', 'oracle letters'],
    ['geomancy', 'pages/geomancy.html', 'Geomancy', 'Sixteen figures and a shield', 'oracle houses planets'],
    '#Charts for a question',
    ['horary', 'pages/book2/horary.html', 'Ask a question', 'A horary chart for the moment you ask', 'planets houses lilly aspects'],
    ['prasna', 'pages/prasna.html', 'Praśna and KP', 'Questions, the Indian way', 'houses vedic planets'],
    '#With an assistant',
    ['autopilot', 'pages/autopilot.html', 'Grand Orchestrator', 'One question to every engine, with your own AI key', 'ai'],
  ] },
  { id: 'choose', label: 'Pick a time', hue: 'choose', icon: 'hourglass', line: 'Find a good day, by old rules', items: [
    ['election', 'pages/picatrix/election.html', 'Election', 'Score a moment for a purpose', 'election moon hours lilly picatrix'],
    ['moments', 'pages/moments.html', 'Moment scanner', 'Every rulebook on one timeline', 'election time moon'],
    ['talisman', 'pages/picatrix/talisman.html', 'Talisman workshop', 'Moment, metal, image and prayer', 'election planets picatrix kamea'],
    '#The Indian tradition',
    ['muhurta', 'pages/muhurta.html', 'Muhūrta', 'The Indian way to choose a time', 'election vedic moon'],
  ] },
  { id: 'calendars', label: 'Calendars', hue: 'calendars', icon: 'calendar', line: 'Many ways to name one day', items: [
    ['calendarwheel', 'pages/calendar-wheel.html', 'The calendar wheel', 'Turn eight calendars like a brass volvelle', 'calendar 3d moon hours'],
    ['timeline', 'pages/timeline.html', 'The timeline', 'The year ahead, and four thousand years back', 'calendar 3d planets history time'],
    ['yeartunnel', 'pages/year-tunnel.html', 'The year tunnel', 'Fly through a year of planets', 'calendar 3d planets dignity time moon'],
    ['calendars', 'pages/calendars.html', 'Convert, pray, face', 'Date converter, prayer times and directions', 'calendar map'],
    ['calendarcompare', 'pages/calendar-compare.html', 'Compare one moment', 'The same instant in every tradition', 'calendar vedic moon'],
    ['calendaratlas', 'pages/calendar-atlas.html', 'Calendar atlas', 'Every calendar on one sky chart', 'calendar planets', [
      ['atlaswestern', 'pages/calendars/western.html', 'Western', 'Gregorian, Julian, Easter and Lilly'],
      ['atlasvedic', 'pages/calendars/vedic.html', 'Indian', 'Tithi, nakshatra and the solar year'],
      ['atlasegyptian', 'pages/calendars/egyptian.html', 'Egyptian and Coptic', 'Twelve months of thirty days, and five over'],
      ['atlashebrew', 'pages/calendars/hebrew.html', 'Hebrew', 'Moon months in a Sun year'],
      ['atlaschinese', 'pages/calendars/chinese.html', 'Chinese', 'Twenty-four solar terms'],
    ]],
    ['calendartimeline', 'pages/calendar-timeline.html', 'Chart timeline', 'One slider moves every chart and calendar', 'calendar planets time'],
    ['calendarsearch', 'pages/calendar-search.html', 'Date search lab', 'Find days that match a pattern, and test it', 'calendar research moon'],
    ['eventhorizon', 'pages/event-horizon.html', 'Event horizon', 'Every date to 2031', 'calendar time research'],
    '#History by date',
    ['cycles', 'pages/cycles.html', 'Cycles of history', 'Great conjunctions and eclipses', 'jupiter saturn sun moon history time'],
    ['countrycalendars', 'pages/country-calendars.html', 'Country histories', 'Founding dates and what is not known about them', 'calendar history research'],
    ['newtonchronology', 'pages/newton-chronology.html', 'Newton’s numbers', '2060, and how he got there', 'calendar history math'],
    ['eschatologyatlas', 'pages/eschatology-atlas.html', 'End-times atlas', 'Claims about the last days, traced to their sources', 'history research'],
    ['thelemictimes', 'pages/thelemic-times.html', 'Thelemic times', 'Era Legis and the four daily stations', 'calendar sun esoteric'],
  ] },
  { id: 'symbols', label: 'Symbols', hue: 'symbols', icon: 'seal', line: 'Planets, signs, seals and scents', items: [
    ['planets', 'pages/planets.html', 'The seven planets', 'Rulerships, places now, dates and lessons for each', 'planets dignity 3d'],
    ['signs', 'pages/signs.html', 'The twelve signs', 'Each sign with its star card, ruler and terms', 'signs dignity'],
    ['houses', 'pages/houses.html', 'The twelve houses', 'What each part of the chart is about', 'houses'],
    ['dignities', 'pages/book1/dignities.html', 'Dignity calculator', 'How strong is this planet here?', 'planets signs dignity lilly'],
    ['connections', 'pages/connections.html', 'The web of connections', 'Planets, signs, stones, letters and pages in one net', '3d planets signs'],
    '#Image magic',
    ['picatrix', 'pages/picatrix/index.html', 'Picatrix', 'The great book of star magic, as history', 'picatrix moon planets', [
      ['mansions', 'pages/picatrix/mansions.html', '28 lunar mansions', 'The Moon’s lodging for each night'],
      ['faces', 'pages/picatrix/faces.html', '36 faces', 'A figure for every ten degrees'],
      ['stars', 'pages/picatrix/stars.html', '15 fixed stars', 'Their stones, herbs and seals'],
      ['correspondences', 'pages/picatrix/correspondences.html', 'Correspondences', 'Metals, stones, scents and colors'],
      ['kameas', 'pages/picatrix/kameas.html', 'Magic squares', 'Seven planetary squares and their sigils'],
      ['prayers', 'pages/picatrix/prayers.html', 'Prayers and spirits', 'What was said to each planet'],
    ]],
    ['incense', 'pages/incense.html', 'Incense', 'What was burned, for whom, and when', 'planets hours picatrix'],
    ['sigilstudio', 'pages/sigil-studio.html', 'Sigil studio', 'Turn a phrase into a drawing', 'letters kamea'],
    ['studio', 'pages/studio.html', 'Live symbol studio', 'Charts, squares and name traces from one live moment', 'planets kamea letters'],
    '#The Tree of Life',
    ['kabbalah', 'pages/kabbalah.html', 'Tree of Life', 'Ten spheres, twenty-two paths and letter sums', 'planets letters 3d'],
    '#The Indian tradition',
    ['rasa', 'pages/rasa.html', 'Rasaśāstra', 'Mercury alchemy and number squares', 'mercury kamea vedic math'],
    ['abhichara', 'pages/abhichara/index.html', 'Abhicāra', 'Indian ritual magic, described as history', 'vedic history', [
      ['abhi-ath', 'pages/abhichara/atharvan.html', 'The Atharvan roots', 'The oldest layer'],
      ['abhi-six', 'pages/abhichara/six-acts.html', 'The six acts', 'What the texts list'],
      ['abhi-src', 'pages/abhichara/sources.html', 'Texts and scholars', 'Where this comes from'],
    ]],
  ] },
  { id: 'library', label: 'Library', hue: 'library', icon: 'book', line: 'Old books, and the people behind them', items: [
    ['gallery', 'pages/gallery.html', 'The picture room', 'Every old picture here, with its story and source', 'history art'],
    '#William Lilly, 1647',
    ['book1', 'pages/book1/index.html', 'Book I: the grammar', 'Planets, signs, houses and strength', 'planets signs houses dignity lilly', [
      ['book1ref', 'pages/book1/reference.html', 'Signs, planets, houses', 'Lilly’s own descriptions'],
      ['book1deg', 'pages/book1/degrees.html', 'Degree tables', 'Lucky, pitted and lame degrees'],
      ['book1master', 'pages/book1/master.html', 'Book I in one tool', 'Everything in the book for one chart'],
    ]],
    ['book2', 'pages/book2/index.html', 'Book II: questions', 'Horary, house by house', 'houses lilly', [
      ['b2cons', 'pages/book2/considerations.html', 'Before you judge', 'When a chart should be left alone'],
      ['b2houses', 'pages/book2/houses.html', 'House by house', 'Which question belongs where'],
      ['b2examples', 'pages/book2/examples.html', 'Lilly’s own cases', 'His worked charts, recast'],
    ]],
    ['book3', 'pages/book3/index.html', 'Book III: births', 'Judging a nativity', 'birth lilly', [
      ['book3master', 'pages/book3/master.html', 'Book III in one tool', 'The whole method for one birth'],
    ]],
    ['read', 'pages/read.html', 'Read the original', 'Chapter list and free scans', 'books lilly'],
    ['banquet', 'pages/banquet.html', 'Lilly’s Christmas table', 'A 1653 joke with a dish for every sign', 'signs history fun'],
    '#Books and authors',
    ['library', 'pages/library/index.html', 'Practitioners’ library', 'The people and their books', 'books', [
      ['lib-w', 'pages/library/western.html', 'Western', 'Traditional astrologers'],
      ['lib-i', 'pages/library/indian.html', 'Indian', 'Jyotiṣa authors'],
      ['lib-e', 'pages/library/esoteric.html', 'Esoteric', 'Diviners and magicians'],
    ]],
    ['greatworks', 'pages/greatworks/index.html', 'Great works', 'Author, book, chapter', 'books history', [
      ['gw-agr', 'pages/greatworks/agrippa.html', 'Agrippa', 'Three Books of Occult Philosophy'],
      ['gw-dee', 'pages/greatworks/dee.html', 'John Dee', 'A mathematician among angels'],
      ['gw-herm', 'pages/greatworks/hermetica.html', 'Hermes', 'The philosophical dialogues'],
      ['gw-crow', 'pages/greatworks/crowley.html', 'Aleister Crowley', 'The system he called Magick'],
      ['gw-hall', 'pages/greatworks/hall.html', 'Manly P. Hall', 'The Secret Teachings'],
      ['gw-kin', 'pages/greatworks/kin.html', 'The kindred', 'Lévi, Ficino, Iamblichus, Regardie'],
      ['gw-east', 'pages/greatworks/east.html', 'Eastern masters', 'Three teachers'],
      ['gw-vara', 'pages/greatworks/varahamihira.html', 'Varāhamihira', 'Bṛhajjātaka'],
      ['gw-viv', 'pages/greatworks/vivekananda.html', 'Vivekananda', 'Raja Yoga'],
      ['gw-yog', 'pages/greatworks/yogananda.html', 'Yogananda', 'Autobiography of a Yogi'],
    ]],
    ['confluence', 'pages/confluence.html', 'The Great Confluence', 'How the books traveled', 'history books'],
    ['chronology', 'pages/chronology/index.html', 'Hermetic chronology', 'From Egypt to now', 'history books', [
      ['ch-alch', 'pages/chronology/alchemy.html', 'Alchemy', 'The great work in stages'],
      ['ch-field', 'pages/chronology/field-guide.html', 'Field guide', 'Reported folk practice'],
      ['ch-herm', 'pages/chronology/hermetica.html', 'The Hermetica', 'What the dialogues ask of a reader'],
      ['ch-lib', 'pages/chronology/library.html', 'Its library', 'Editions and scans'],
      ['ch-rit', 'pages/chronology/rituals.html', 'Starter practices', 'Quiet ones'],
    ]],
    ['opgraph', 'pages/opgraph.html', 'What the books tell you to do', 'A graph of instructions, and how sound they are', 'books research'],
    ['jung', 'pages/jung/index.html', 'Jung and astrology', 'The psychologist among the horoscopes', 'history birth', [
      ['ju-th', 'pages/jung/theory.html', 'His theory', 'What he claimed, and did not'],
      ['ju-ex', 'pages/jung/experiment.html', 'The marriage experiment', 'And an honest re-run'],
      ['ju-to', 'pages/jung/tool.html', 'The charts he made', 'Recast'],
      ['ju-ti', 'pages/jung/timeline.html', 'Fifty years', 'His astrology by date'],
      ['ju-so', 'pages/jung/sources.html', 'Sources', 'Where to read it'],
    ]],
    '#Scripture and practice',
    ['yoga', 'pages/yoga/index.html', 'Yoga Sūtras', 'Patañjali, line by line', 'books vedic', [
      ['yo-1', 'pages/yoga/pada1.html', 'I. Concentration', '51 sūtras'],
      ['yo-2', 'pages/yoga/pada2.html', 'II. The means', '55 sūtras'],
      ['yo-3', 'pages/yoga/pada3.html', 'III. The powers', '55 or 56 sūtras'],
      ['yo-4', 'pages/yoga/pada4.html', 'IV. Isolation', '34 sūtras'],
      ['yo-t', 'pages/yoga/theory.html', 'The eight limbs', 'And an honest look at posture'],
      ['yo-s', 'pages/yoga/sources.html', 'Editions', 'And method'],
    ]],
    ['buddhist', 'pages/buddhist/index.html', 'Buddhist scriptures', 'Word by word', 'books', [
      ['bu-dh', 'pages/buddhist/dhammapada.html', 'Dhammapada', 'Verses 1 to 75'],
      ['bu-he', 'pages/buddhist/heart.html', 'Heart Sūtra', 'The shorter text'],
      ['bu-me', 'pages/buddhist/metta.html', 'Metta Sutta', 'On loving-kindness'],
      ['bu-mn', 'pages/buddhist/mn118.html', 'Mindful breathing', 'MN 118'],
      ['bu-so', 'pages/buddhist/sources.html', 'Editions', 'And licenses'],
    ]],
    ['practices', 'pages/practices/index.html', 'Practices', 'A museum of methods', 'books', [
      ['pr-mu', 'pages/practices/mudras.html', 'Mudrās', 'Hand seals, text by text'],
    ]],
  ] },
  { id: 'learn', label: 'Learn', hue: 'learn', icon: 'lamp', line: 'Start here, or test us', items: [
    ['basics', 'pages/basics.html', 'The basics', 'Every idea in plain words', 'learn planets signs houses aspects'],
    ['learn', 'pages/learn.html', 'A course', 'Astrology and the mathematics', 'learn math'],
    ['interpret', 'pages/interpret.html', 'Read your results', 'What the numbers and colors mean', 'learn'],
    ['glossary', 'pages/glossary.html', 'Glossary', 'Every term', 'learn'],
    '#How it works',
    ['howitworks', 'pages/how-it-works.html', 'How it’s calculated', 'Each step, shown', 'learn math'],
    ['structure', 'pages/structure.html', 'Hidden symmetry', 'The patterns inside the tables', 'math dignity signs'],
    ['experiment', 'pages/experiment.html', 'Test it yourself', 'A fair trial of a horoscope', 'research'],
    ['about', 'pages/about/index.html', 'Sources and science', 'Where it comes from, and what science says', 'research books'],
    ['standards', 'pages/standards.html', 'Standards', 'What each tool promises, with examples', 'research'],
    '#Lists and tools',
    ['tools', 'pages/tools.html', 'All tools', 'The full list', ''],
    ['contents', 'pages/contents.html', 'Master index', 'Everything by concept', ''],
    ['workflow', 'pages/workflow.html', 'Chapter map', 'Which chapter each tool comes from', 'learn lilly'],
    ['compare', 'pages/compare.html', 'This site and others', 'An honest survey', 'research'],
    ['mcp', 'pages/mcp.html', 'Connect an AI', 'The calculators as tools for an assistant', 'ai'],
    ['roadmap', 'pages/roadmap.html', 'Roadmap', 'What was planned', ''],
  ] },
];
// what most pages want: the items alone. shelves: the same list, cut at its '#' lines
export const GROUPS = ROOMS.map(g => { const shelves = [{ name: '', items: [] }]; for (const i of g.items) typeof i === 'string' ? shelves.push({ name: i.slice(1), items: [] }) : shelves.at(-1).items.push(i); return { ...g, items: g.items.filter(i => typeof i !== 'string'), shelves }; });

const flat = [];
for (const g of GROUPS) for (const it of g.items) {
  const [key, href, title, line, tags = '', kids] = it;
  const item = { key, href, title, line, tags: tags.split(' ').filter(Boolean), group: g.id, parent: null };
  flat.push(item);
  for (const k of kids || []) flat.push({ key: k[0], href: k[1], title: k[2], line: k[3], tags: item.tags, group: g.id, parent: key });
}
export const ITEMS = Object.freeze(flat);
export const byKey = key => flat.find(i => i.key === key);
export const groupById = id => GROUPS.find(g => g.id === id);
export const childrenOf = key => flat.filter(i => i.parent === key);
// The item for a page address, whatever folder the site is served from.
export function itemForPath(path) {
  const clean = String(path).replace(/[?#].*$/, '').replace(/\/$/, '/index.html');
  return flat.find(i => i.href !== 'index.html' && clean.endsWith('/' + i.href)) || (/\/(index|home)\.html$/.test(clean) || clean === '' ? byKey('home') : null);
}
// Pages that share the most tags, other groups first so a link leads somewhere new.
export function related(item, n = 6) {
  if (!item || !item.tags.length) return [];
  const own = new Set(item.tags);
  return flat.filter(i => !i.parent && i !== item && i.tags.length)
    .map(i => ({ i, s: i.tags.filter(t => own.has(t)).length + (i.group !== item.group ? .4 : 0) }))
    .filter(x => x.s >= 1).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.i);
}
export const withTag = tag => flat.filter(i => !i.parent && i.tags.includes(tag));
