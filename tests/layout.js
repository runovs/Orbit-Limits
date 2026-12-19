async () => {
  const panel=document.getElementById('settings');
  if(!panel.open)panel.showModal();
  await document.fonts.ready;
  const failures=[];
  const light=document.body.classList.contains('light');
  for(const mode of [true,false]){
    document.body.classList.toggle('light',mode);
    for(const button of panel.querySelectorAll('#nav15 button')){
      const style=getComputedStyle(button);
      if(style.borderTopWidth!=='0px'||style.appearance!=='none')failures.push('native button '+button.textContent);
    }
    const filters=[...document.querySelectorAll('#filters select')];
    for(const filter of filters){
      const style=getComputedStyle(filter);
      if(style.appearance!=='none'||style.textAlignLast!=='center'||style.height!=='34px'||style.backgroundImage==='none')failures.push('filter '+filter.id);
    }
  }
  document.body.classList.toggle('light',light);
  for(const tab of panel.querySelectorAll('#nav15 button')){
  tab.click();
  for(const label of panel.querySelectorAll('label')){
    if(!label.offsetWidth)continue;
    if(label.scrollWidth>label.clientWidth+(label.querySelector("input[type=checkbox]")?3:1))failures.push('overflow '+label.innerText);
    for(const text of label.childNodes){
      if(text.nodeType!==3||!text.textContent.trim())continue;
      const range=document.createRange();range.selectNodeContents(text);
      if(range.getClientRects().length>1)failures.push('wrap '+text.textContent);
    }
  }
  }
  panel.querySelector('#nav15 button')?.click();
  panel.close();
  return failures;
}