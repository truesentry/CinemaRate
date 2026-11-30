(function (root) {
  const events = [
    { id: 'hunger-games-2026-ua', titleId: 'hunger-games-sunrise', date: '2026-11-19', type: 'movie', eventLabel: 'Прем’єра у кіно', market: 'UA', platform: 'Кінотеатри України', sourceUrl: 'https://planetakino.ua/movie/the-hunger-games-sunrise-on-the-reaping-uk/' },
    { id: 'i-play-rocky-2026-ua', titleId: 'i-play-rocky', date: '2026-11-19', type: 'movie', eventLabel: 'Прем’єра у кіно', market: 'UA', platform: 'Кінотеатри України', sourceUrl: 'https://planetakino.ua/movie/i-play-rocky/' },
    { id: 'rescue-2026-ua', titleId: 'rescue-2026', date: '2026-11-19', type: 'movie', eventLabel: 'Прем’єра у кіно', market: 'UA', platform: 'Кінотеатри України', sourceUrl: 'https://planetakino.ua/movie/ryatuy/' },
    { id: 'the-altruists-2026', titleId: 'the-altruists', date: '2026-11-19', type: 'series', eventLabel: 'Прем’єра серіалу', market: 'UNSPECIFIED', platform: 'Netflix · регіон не уточнено', sourceUrl: 'https://www.netflix.com/tudum/articles/the-altruists-trailer-julia-garner-anthony-boyle' },
    { id: 'toos-2026-world', titleId: 'toos', date: '2026-11-26', type: 'series', eventLabel: 'Прем’єра серіалу', market: 'WORLDWIDE', platform: 'Netflix · світовий реліз', sourceUrl: 'https://about.netflix.com/en/news/netflix-sets-release-date-and-unveils-first-look-at-toos-the-van-der-valk-kidnapping' },
    { id: 'focker-in-law-2026-ua', titleId: 'focker-in-law', date: '2026-11-26', type: 'movie', eventLabel: 'Прем’єра у кіно', market: 'UA', platform: 'Кінотеатри України', sourceUrl: 'https://planetakino.ua/movie/znayomstvo-z-fakeramy-3/' },
    { id: 'trinity-2026-netflix', titleId: 'trinity', date: '2026-12-01', type: 'series', eventLabel: 'Прем’єра серіалу', market: 'UNSPECIFIED', platform: 'Netflix · регіон не уточнено', sourceUrl: 'https://www.netflix.com/tudum/articles/trinity-release-date-cast-news' },
    { id: 'pride-prejudice-2026-netflix', titleId: 'pride-prejudice-2026', date: '2026-12-03', type: 'series', eventLabel: 'Прем’єра серіалу', market: 'WORLDWIDE', platform: 'Netflix', sourceUrl: 'https://www.netflix.com/tudum/articles/pride-and-prejudice-cast-photos-release-date-news' },
    { id: 'charisma-2027-jp', titleId: 'charisma', date: '2027-01-07', type: 'anime', eventLabel: 'Прем’єра японського телеефіру', market: 'JP', platform: 'TBS · Японія', sourceUrl: 'https://anime.charisma-house.com/news/66/' },
    { id: 'now-that-we-draw-2027-jp', titleId: 'now-that-we-draw', month: '2027-01', type: 'anime', eventLabel: 'Прем’єра аніме · день не оголошено', market: 'JP', platform: 'Японія', sourceUrl: 'https://kakunaru-anime.com/news/260924_01.html' }
  ];
  if (typeof module === 'object' && module.exports) module.exports = events;
  else root.CinemaReleases = events;
})(globalThis);
