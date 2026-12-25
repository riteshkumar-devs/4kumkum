function prepareBirthdayEffects() {
  const mobile = innerWidth < 600;
  const decorations = document.createElement('div');
  decorations.className = 'opening-decoration';
  decorations.setAttribute('aria-hidden', 'true');
  const balloons = mobile ? 2 : 4;
  const total = mobile ? 10 : 18;
  for (let i = 0; i < total; i++) {
    const item = document.createElement('span');
    item.className = i < balloons ? 'ambient-balloon' : 'ambient-star';
    item.textContent = i < balloons ? '' : i % 3 ? '✦' : '✧';
    item.style.cssText =
      '--x:' +
      ((i * 37) % 96) +
      '%;--y:' +
      ((i * 23) % 94) +
      '%;--delay:' +
      -i * 0.7 +
      's;--duration:' +
      (10 + (i % 5)) +
      's';
    decorations.appendChild(item);
  }
  document.body.prepend(decorations);
}
prepareBirthdayEffects();
// Animation Timeline
const animationTimeline = () => {
  // Spit chars that needs to be animated individually
  const textBoxChars = document.getElementsByClassName('hbd-chatbox')[0];

  textBoxChars.innerHTML = `<span>${textBoxChars.textContent
    .trim()
    .split('')
    .join('</span><span>')}</span>`;

  const ideaTextTrans = {
    opacity: 0,
    y: -20,
    rotationX: 5,
    skewX: '15deg',
  };

  const ideaTextTransLeave = {
    opacity: 0,
    y: 20,
    rotationY: 5,
    skewX: '-15deg',
  };

  const tl = new TimelineMax();

  tl.to('.container', 0.1, {
    visibility: 'visible',
  })
    .from('.one', 0.7, {
      opacity: 0,
      y: 10,
    })
    .from('.two', 0.4, {
      opacity: 0,
      y: 10,
    })
    .to(
      '.one',
      0.7,
      {
        opacity: 0,
        y: 10,
      },
      '+=2.5',
    )
    .to(
      '.two',
      0.7,
      {
        opacity: 0,
        y: 10,
      },
      '-=1',
    )
    .from('.three', 0.7, {
      opacity: 0,
      y: 10,
      // scale: 0.7
    })
    .to(
      '.three',
      0.7,
      {
        opacity: 0,
        y: 10,
      },
      '+=2',
    )
    .from('.four', 0.7, {
      scale: 0.2,
      opacity: 0,
    })
    .from('.fake-btn', 0.3, {
      scale: 0.2,
      opacity: 0,
    })
    .staggerTo(
      '.hbd-chatbox span',
      0.5,
      {
        visibility: 'visible',
      },
      0.05,
    )
    .to('.fake-btn', 0.1, {
      backgroundColor: 'rgb(127, 206, 248)',
    })
    .to(
      '.four',
      0.5,
      {
        scale: 0.2,
        opacity: 0,
        y: -150,
      },
      '+=0.7',
    )
    .from('.idea-1', 0.7, ideaTextTrans)
    .to('.idea-1', 0.7, ideaTextTransLeave, '+=1.5')
    .from('.idea-2', 0.7, ideaTextTrans)
    .to('.idea-2', 0.7, ideaTextTransLeave, '+=1.5')
    .from('.idea-3', 0.7, ideaTextTrans)
    .to('.idea-3 strong', 0.5, {
      scale: 1.2,
      x: 10,
      backgroundColor: 'rgb(21, 161, 237)',
      color: '#fff',
    })
    .to('.idea-3', 0.7, ideaTextTransLeave, '+=1.5')
    .from('.idea-4', 0.7, ideaTextTrans)
    .to('.idea-4', 0.7, ideaTextTransLeave, '+=1.5')
    .from(
      '.idea-5',
      0.7,
      {
        rotationX: 15,
        rotationZ: -10,
        skewY: '-5deg',
        y: 50,
        z: 10,
        opacity: 0,
      },
      '+=0.5',
    )
    .to(
      '.idea-5 span',
      0.7,
      {
        rotation: 90,
        x: 8,
      },
      '+=0.4',
    )
    .to(
      '.idea-5',
      0.7,
      {
        scale: 0.2,
        opacity: 0,
      },
      '+=2',
    )
    .staggerFrom(
      '.idea-6 span',
      0.8,
      {
        scale: 3,
        opacity: 0,
        rotation: 15,
        ease: Expo.easeOut,
      },
      0.2,
    )
    .staggerTo(
      '.idea-6 span',
      0.8,
      {
        scale: 3,
        opacity: 0,
        rotation: -15,
        ease: Expo.easeOut,
      },
      0.2,
      '+=1',
    )
    .staggerFromTo(
      '.baloons img',
      2.5,
      {
        opacity: 0.9,
        y: 1400,
      },
      {
        opacity: 1,
        y: -1000,
      },
      0.2,
    )
    .from('.reveal-heart', 0.8, { opacity: 0, scale: 0.8 }, '-=1.5')
    .from('.wish-hbd', 1, { opacity: 0, y: 20 }, '-=.5')
    .to('.six', 0.7, { opacity: 0, y: -12 }, '+=3')
    .fromTo('.count-three', 1, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1 })
    .to('.count-three', 0.2, { autoAlpha: 0 })
    .fromTo('.count-two', 1, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1 })
    .to('.count-two', 0.2, { autoAlpha: 0 })
    .fromTo('.count-one', 1, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1 })
    .to('.count-one', 0.2, { autoAlpha: 0 })
    .call(() => window.BirthdayEffects?.burst())
    .fromTo('.nine', 1.2, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0 }, '+=.6')
    .call(() => window.BirthdaySound?.birthday());

  tl.eventCallback('onComplete', () => {
    document.getElementById('enter-website').focus({ preventScroll: true });
  });
  window.openingTimeline = tl;
};

// Local files have opaque origins, so follow the link in the top window there.
// Hosted pages can hand off to the already prepared rose without reloading.
document.getElementById('enter-website').addEventListener('click', (event) => {
  if (window.parent === window || location.protocol === 'file:') return;
  event.preventDefault();
  parent.postMessage(
    { type: 'birthday-opening-complete' },
    location.origin === 'null' ? '*' : location.origin,
  );
});

const announce = (type) =>
  parent.postMessage({ type }, location.origin === 'null' ? '*' : location.origin);
try {
  if (typeof TimelineMax === 'undefined') throw new Error('Animation unavailable');
  animationTimeline();
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('paused', document.hidden);
    if (document.hidden) window.openingTimeline.pause();
    else window.openingTimeline.resume();
  });
  announce('birthday-opening-ready');
} catch {
  announce('birthday-opening-unavailable');
}
window.addEventListener('message', (event) => {
  if (event.source !== parent || event.data?.type !== 'birthday-opening-stop') return;
  window.openingTimeline?.kill();
});
