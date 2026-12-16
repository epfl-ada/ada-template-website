// crew tab: open / close the side panel
const crew = document.getElementById('crew');
const crewTab = crew.querySelector('.crew__tab');

crewTab.addEventListener('click', () => {
  const open = crew.classList.toggle('open');
  crewTab.setAttribute('aria-expanded', open);
  crewTab.textContent = open ? '▶ Close' : '◀ Crew';
});