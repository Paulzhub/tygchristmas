/* The Memories page: a picture and a link for every occasion that is over, newest first, from the list in js/now.js.
   app.js loads the pictures when the page is opened. */
{
const here = document.documentElement.dataset.at || '', up = here ? '../' : '';
const over = OCCASIONS.filter(o => o.at !== here && Date.now() >= occasionEnd(o)).sort((a, b) => a.day < b.day ? 1 : -1);
const words = (o, how) => new Date(o.day + 'T12:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric', ...how });
const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
document.getElementById('mem-in').append(...over.map(o => {
  const picture = make('img', { alt: '', width: 720, height: 620 }); picture.dataset.src = up + o.at + 'cover.jpg';
  const arrow = document.querySelector('.go.main .arr').cloneNode(true);
  return make('a', { className: 'mem', href: up + o.at }, picture, make('span', { className: 'txt' }, make('b', { textContent: o.name }), make('small', { textContent: words(o, { day: 'numeric' }) })), arrow);
}));
const mine = OCCASIONS.find(o => o.at === here), sub = document.getElementById('sub');
if (mine && sub && App.over) sub.textContent = `A memory from ${words(mine)}`;
}
