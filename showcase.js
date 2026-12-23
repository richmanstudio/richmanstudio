(() => {
  const root = document.querySelector('[data-showcase]');
  if (!root) return;
  const en = document.documentElement.lang === 'en';
  const assets = en ? '../assets/' : 'assets/';
  const controls = root.querySelector('.showcase-controls');
  const link = root.querySelector('.showcase');
  const desktop = root.querySelector('.desktop-art');
  const mobile = root.querySelector('.mobile-art');
  const title = root.querySelector('[data-project-title]');
  const note = root.querySelector('[data-project-note]');
  const detail = root.querySelector('[data-project-link]');
  const versions = root.querySelector('.version-controls');
  let rosterVersion = 'concept';
  const projects = {
    roster: {image:'roster-arena-concept.webp',mobile:'roster-arena-mobile.webp',title:en?'Independent product · design concept':'Собственный продукт · концепция дизайна',note:en?'Approved design, integration pending.':'Арт-дирекция утверждена, перенос в код ожидается.',url:`https://roster-id-staging.vercel.app/${en?'en':'ru'}`,section:'#roster',alt:en?'ROSTER — approved design concept':'ROSTER — утверждённая концепция дизайна'},
    srez:{image:'srez-concept.webp',title:en?'SREZ · materials catalogue':'СРЕЗ · каталог материалов',note:en?'Independent working concept, not a client commission.':'Работающий авторский концепт, не заказ клиента.',url:'https://srez-material-study.flightwice.chatgpt.site/',section:'#srez',alt:en?'SREZ — architectural materials design concept':'СРЕЗ — концепция каталога архитектурных материалов'},
    kromka:{image:'kromka-concept.webp',title:en?'KROMKA · detailing atelier':'КРОМКА · детейлинг-ателье',note:en?'Independent working concept, not a client commission.':'Работающий авторский концепт, не заказ клиента.',url:'https://kromka-detailing-atelier.flightwice.chatgpt.site/',section:'#kromka',alt:en?'KROMKA — detailing website concept':'КРОМКА — концепция сайта детейлинга'}
  };
  const select = key => {
    const project = key === 'roster' && rosterVersion === 'staging' ? {
      ...projects.roster,
      image: en ? 'roster-stage-en.webp' : 'roster-stage.webp',
      mobile: en ? 'roster-mobile-en.webp' : 'roster-mobile.webp',
      title: en ? 'ROSTER · current guest staging' : 'ROSTER · действующий гостевой стенд',
      note: en ? 'Current build. Not the approved redesign.' : 'Текущая сборка, не новая концепция.',
      alt: en ? 'ROSTER — current guest staging' : 'ROSTER — действующий гостевой стенд'
    } : projects[key];
    if (!project) return;
    for (const button of controls.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.project===key));
    desktop.src = assets + project.image;
    desktop.alt = project.alt;
    mobile.src = assets + (project.mobile || project.image);
    mobile.alt = project.alt;
    mobile.width = project.mobile ? 390 : 1440;
    mobile.height = project.mobile ? 844 : 900;
    root.dataset.current = key;
    versions.hidden = key !== 'roster';
    for (const button of versions.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.version === rosterVersion));
    link.href = project.url;
    link.setAttribute('aria-label',(en?'Open project: ':'Открыть проект: ')+project.alt);
    title.textContent = project.title;
    note.textContent = project.note;
    detail.href = project.section;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && document.activeElement?.matches(':focus-visible')!==true) {
      link.getAnimations().forEach(animation => animation.cancel());
      link.animate([{opacity:.84},{opacity:1}],{duration:160,easing:'ease-out'});
    }
  };
  controls.hidden = false;
  versions.hidden = false;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-project]');
    if (button) select(button.dataset.project);
  });
  versions.addEventListener('click', event => {
    const button = event.target.closest('button[data-version]');
    if (!button) return;
    rosterVersion = button.dataset.version;
    select('roster');
  });
})();
