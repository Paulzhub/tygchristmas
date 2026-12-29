/* The web app address of the script in the Google Sheet (see google-sheet/Code.gs).
   It is public by design: it can only read wishes, add one, and delete one with its secret key.
   While it is empty, the form says wishes are not open yet. */
window.SITE = {
  sheetUrl: 'https://script.google.com/macros/s/AKfycbwi0Wo1Nvp1Sg9xsDXFXiUvVYteoWYaRe0WsBIs8Ab9lJmKAyitv4Oz-rYlbpujI2SX/exec',
  /* The occasion on the home page. Its wishes go to their own tab in the sheet: new-year-2027 is kept in "New Year 2027". */
  event: 'new-year-2027',
  /* The two years on the loading screen, and the moment the new one begins, by the clock on the phone */
  years: ['2026', '2027'], turns: [2027, 0, 1],
  /* What people read when they find the golden lantern. Change the words between the quotes. */
  goldenMessage: 'You found it! Whatever 2027 brings, you are loved and you belong here. Happy New Year from all of us at TYG.',
};
