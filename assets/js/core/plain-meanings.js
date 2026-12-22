// plain-meanings.js — what the old books say each planet, sign, house and angle
// stands for, in a few plain words. Shared by My chart and the notes that open
// beside every drawing.
export const MEANS = { Sun: 'your life and your standing', Moon: 'your body, your habits and your moods', Mercury: 'how you think and talk', Venus: 'love, taste and pleasure', Mars: 'drive, effort and quarrels', Jupiter: 'luck, belief and growth', Saturn: 'limits, patience and age', Rising: 'how you come across, and your body' };
export const WAY = ['quick and hot', 'steady and down to earth', 'curious and changeable', 'tender and home-loving', 'proud and warm', 'careful and exact', 'fair and sociable', 'deep and stubborn', 'open and restless', 'patient and ambitious', 'independent, and loyal to ideas', 'gentle and easily moved'];
export const AREA = ['', 'you yourself', 'money and belongings', 'brothers, sisters, neighbors and letters', 'home, parents and land', 'children and pleasure', 'illness and daily work', 'marriage, partners and rivals', 'loss, wills and other people’s money', 'travel, study and belief', 'work and reputation', 'friends and hopes', 'solitude and hidden troubles'];
export const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
export const LINK = { Conjunction: ['stands with', 'They act as one.'], Trine: ['is at an easy angle to', 'They help each other without being asked.'], Sextile: ['is at a friendly angle to', 'They help each other when asked.'], Square: ['is at a hard angle to', 'They pull against each other.'], Opposition: ['stands across from', 'They face each other, and want opposite things.'] };
export const SEASON = ['March 21 to April 19', 'April 20 to May 20', 'May 21 to June 20', 'June 21 to July 22', 'July 23 to August 22', 'August 23 to September 22', 'September 23 to October 22', 'October 23 to November 21', 'November 22 to December 21', 'December 22 to January 19', 'January 20 to February 18', 'February 19 to March 20'];
export const RULER = ['Mars', 'Venus', 'Mercury', 'the Moon', 'the Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
export const NEWER = { Uranus: 'sudden change', Neptune: 'dreams and confusion', Pluto: 'endings and renewal' };
export const POINTS = {
  Rising: 'The degree of the zodiac coming up in the east. The old books read the body and the self from it.',
  Midheaven: 'The degree at the top of the sky. It stands for work and reputation.',
  Setting: 'The degree going down in the west. It stands for partners and open rivals.',
  Lowest: 'The degree under the Earth, opposite the top of the sky. It stands for home, parents and land.',
  'North Node': 'Where the Moon crosses the Sun’s path going north. Eclipses fall near here. Indian astrology calls it Rahu.',
  'South Node': 'Where the Moon crosses the Sun’s path going south. Eclipses fall near here. Indian astrology calls it Ketu.',
  Fortune: 'A point worked out from the Sun, the Moon and the rising degree. The old books read money and health from it.',
};
export const CALENDARS = {
  Gregorian: 'The civil calendar used almost everywhere. Pope Gregory XIII reformed it in 1582.', Julian: 'Julius Caesar’s calendar. It runs thirteen days behind the civil one now, and Orthodox churches still use it for Easter.',
  Hebrew: 'Months follow the Moon, and a thirteenth is added in seven years out of nineteen. The day starts at sunset.', Islamic: 'Twelve Moon months with nothing added, so each year starts about eleven days earlier. The day starts at sunset.',
  Persian: 'Starts at the spring equinox. Used in Iran and Afghanistan.', Indian: 'Regional calendars follow the Moon, the Sun or both, and they differ from place to place.', Coptic: 'Twelve months of thirty days and a short one of five or six, as in ancient Egypt.', Ethiopian: 'Built like the Coptic calendar, but counted from a year seven or eight behind ours.',
  Chinese: 'Moon months, tied to the Sun by the winter solstice. An extra month is added about every third year.', Egyptian: 'Twelve months of thirty days and five extra days, with no leap year, so it slowly drifts.', Buddhist: 'The Thai solar calendar. Its months match ours, and its years are 543 ahead.', Japanese: 'Months match ours. Years are counted from the start of each emperor’s reign.', Thelemic: 'Counted from the spring equinox of 1904, in cycles of twenty-two years.', Mayan: 'A count of days, twenty at a time, from a start in 3114 BC.', French: 'The Republic’s calendar of 1793: twelve months of thirty days, in weeks of ten.', Bahá: 'Nineteen months of nineteen days, starting at the spring equinox.', Tibetan: 'Moon months with days that can be doubled or skipped.',
};
