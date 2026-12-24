import { split } from './versions.js'

export function navigation(state) {
  const app = document.getElementById('app')
  const modal = document.getElementById('modal')
  const status = document.getElementById('screenName')
  let page = state.page
  let last = null
  function fit() {
    const scale = Math.min(innerWidth/1280,1.5)
    const fits = app.offsetHeight*scale <= innerHeight+0.5
    document.body.style.zoom = fits ? scale : Math.min(document.documentElement.clientWidth/1280,1.5)
  }
  new ResizeObserver(fit).observe(app)
  document.fonts.ready.then(fit)
  modal.addEventListener('click',event=>{
    const button = event.target.closest('[data-step]')
    if (!button) return
    const [change,step] = button.dataset.step.split(',').map(Number)
    const order = Array.from(modal.querySelectorAll('[data-step]')).indexOf(button)
    modal.innerHTML = '<button class="close" data-act="close" aria-label="Close">×</button>'+
      split(state,change,step)+'<p id="dialogError" role="alert"></p>'
    const next=modal.querySelectorAll('[data-step]')[order]
    if (next.disabled) modal.querySelector('.close').focus()
    else next.focus()
  })
  app.addEventListener('focusin',event=>{
    const field = event.target
    last = field.id || field.dataset.act || null
  })
  modal.addEventListener('close',()=>{
    if (document.activeElement!==document.body || !last) return
    const field = document.getElementById(last) || app.querySelector('[data-act="'+last+'"]')
    field?.focus({preventScroll:true})
  })
  new MutationObserver(()=>{
    fit()
    const current = app.querySelector('nav [aria-current=true]')
    if (!current) return
    if (page!==state.page) {
      page=state.page
      status.textContent=current.textContent
      if (!modal.open && document.activeElement!==document.body) current.focus({preventScroll:true})
    }
    if (state.page>1) return
    const row=state.log.entries[state.cursor]
    const slider=document.getElementById('scrub')
    slider?.setAttribute('aria-valuetext','Playing '+row.playing+', order '+row.order)
    const book=app.querySelector('.book')
    if(!book) return
    book.setAttribute('aria-label','Both playings. Use left and right arrows to step.')
    for (const entry of book.querySelectorAll('[data-go]')) {
      entry.tabIndex=Number(entry.dataset.go)===state.cursor?0:-1
    }
    if (document.activeElement?.closest('.book') && !state.running) {
      book.querySelector('[aria-current=true]')?.focus({preventScroll:true})
    }
  }).observe(app,{childList:true})
}
