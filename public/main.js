const preference = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('#motion');

function setMotion(enabled) {
  document.body.classList.toggle('still', !enabled);
  motion.textContent = enabled ? 'Pause motion' : 'Enable motion';
}

window.addEventListener('load', () => {
  setMotion(!preference.matches);
  motion.hidden = false;
});
preference.addEventListener('change', event => setMotion(!event.matches));
motion.addEventListener('click', () => setMotion(document.body.classList.contains('still')));
