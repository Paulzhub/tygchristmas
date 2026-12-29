/* Night blue and amber. The colours of the scene and of the pictures people share. css/look.css has the colours of the page. */
window.LOOK = {
  /* The phone's own top bar, and the flash between themes: dark, light */
  bar: ['#050b18', '#d9e1ea'], wipe: ['#0a1529', '#e6ecf3'],
  /* The background of a finger-written name, from the middle outwards */
  ink: ['#28487a', '#101f3a', '#060c19'],
  /* The picture of a wish */
  card: { back: '#11223cf2', edge: '#e6b56680', name: '#efc682', rule: '#3b5276', shade: '#050b18', title: '#f3d096', soft: '#bcc9db' },
  /* The scene: red, green and blue, each from 0 to 1 with a decimal point */
  scene: {
    /* the top of the sky by day */
    skyTop: '.50,.64,.84',
    /* clouds at night */
    cloud: '.095,.135,.225',
    /* the horizon by day and at night */
    dawn: '1.0,.76,.52', dawnNight: '.70,.42,.22',
    /* smoke of the fireworks at night */
    smoke: '.105,.115,.150',
    /* the ridges, near and far */
    hillNight: '.085,.140,.235', hillNightFar: '.026,.050,.100', hillDay: '.70,.77,.86', hillDayFar: '.38,.47,.60',
    /* haze and mist at night */
    hazeNight: '.130,.200,.310', mistNight: '.16,.22,.33',
    /* the sky in the lake */
    mirrorDay: '.88,.92,.97', mirrorNight: '.075,.120,.200',
    /* the water */
    lakeDay: '.42,.52,.64', lakeNight: '.020,.038,.075',
    /* the hill of the cross, near and far */
    groundNight: '.028,.045,.078', groundNightFar: '.016,.028,.056', groundDay: '.28,.34,.43', groundDayFar: '.20,.26,.36',
  },
};
