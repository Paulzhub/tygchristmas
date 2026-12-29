/* The web app address of the script in the Google Sheet (see google-sheet/Code.gs).
   It is public by design: it can only read wishes, add one, and delete one with its secret key.
   While it is empty, the form says wishes are not open yet. */
window.SITE = {
  event: 'christmas-2026',                             // its own tab in the sheet
  sheetUrl: 'https://script.google.com/macros/s/AKfycbwi0Wo1Nvp1Sg9xsDXFXiUvVYteoWYaRe0WsBIs8Ab9lJmKAyitv4Oz-rYlbpujI2SX/exec',
  /* What people read when they find the golden bauble. Change the words between the quotes. */
  goldenMessage: 'You found it! Whatever this year has held, you are loved and you belong here. Merry Christmas from all of us at TYG.',
};
