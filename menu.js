// Progressive disclosure enhancement. Native details remains usable with JavaScript disabled.
document.querySelectorAll(".mobile-menu").forEach(menu => {
  const summary=menu.querySelector("summary");
  menu.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click",()=>{menu.open=false;}));
  menu.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.open){menu.open=false;summary.focus();}});
});