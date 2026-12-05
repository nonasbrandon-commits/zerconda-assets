const chooserStyles = `
#apartment-tower-chooser {
 position: fixed;
 z-index: 28000;
 inset: 112px 12px auto auto;
 width: min(300px, calc(100vw - 24px));
 max-height: calc(100vh - 124px);
 max-height: calc(100dvh - 124px);
 padding: 18px;
 box-sizing: border-box;
 display: grid;
 grid-template-rows: auto minmax(0, 1fr) auto;
 gap: 12px;
 background: #102637;
 color: #f4f8ff;
 border: 1px solid #a7c6da;
 border-radius: 14px;
 font: 15px system-ui, sans-serif;
}
#apartment-tower-chooser h2 {
 margin: 0 !important;
 font-size: 1.3rem;
}
#apartment-tower-chooser .tower-list {
 min-height: 0;
 margin: 0;
 padding: 0;
 overflow-y: auto;
 list-style: none;
 border: 1px solid #55748c;
 border-radius: 9px;
}
#apartment-tower-chooser .tower-item + .tower-item {
 border-top: 1px solid #55748c;
}
#apartment-tower-chooser button.tower-choice {
 width: 100%;
 min-height: 46px;
 padding: 10px 13px;
 display: flex;
 align-items: center;
 justify-content: space-between;
 gap: 12px;
 text-align: left;
 border: 0 !important;
 border-radius: 0 !important;
 box-shadow: none !important;
}
#apartment-tower-chooser .tower-choice:focus-visible {
 outline-offset: -3px !important;
}
#apartment-tower-chooser .tower-arrow {
 color: #addef5;
 font-size: 1.35rem;
 line-height: 1;
}
#apartment-tower-chooser .tower-footer {
 display: flex;
 justify-content: flex-end;
 padding-top: 10px;
 border-top: 1px solid #48627a;
}
#apartment-tower-chooser .tower-close {
 min-width: 88px;
 min-height: 44px;
 padding: 8px 16px;
}
`;

export function createApartmentTowerChooser(towers, onClose) {
 const previousFocus = document.activeElement;
 const panel = document.createElement('section');
 panel.id = 'apartment-tower-chooser';
 panel.className = 'z-game-panel';
 panel.setAttribute('role', 'dialog');
 panel.setAttribute('aria-label', 'Choose apartment tower');
 panel.tabIndex = -1;

 const styles = document.createElement('style');
 styles.textContent = chooserStyles;
 const title = document.createElement('h2');
 title.textContent = 'Apartment towers';
 const list = document.createElement('ul');
 list.className = 'tower-list';
 list.setAttribute('role', 'list');
 for (const {name, open} of towers) {
  const item = document.createElement('li');
  item.className = 'tower-item';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tower-choice';
  button.textContent = name;
  button.addEventListener('click', open);
  const arrow = document.createElement('span');
  arrow.className = 'tower-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '›';
  button.append(arrow);
  item.append(button);
  list.append(item);
 }

 const footer = document.createElement('footer');
 footer.className = 'tower-footer';
 const close = document.createElement('button');
 close.type = 'button';
 close.className = 'tower-close';
 close.textContent = 'Close';
 const dismiss = () => {
  onClose();
  if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
 };
 close.addEventListener('click', dismiss);
 footer.append(close);
 panel.append(styles, title, list, footer);

 for (const type of ['click', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup']) {
  panel.addEventListener(type, event => {
   event.stopPropagation();
   if (type === 'keydown' && event.key === 'Escape') {
    event.preventDefault();
    dismiss();
   }
  });
 }
 document.body.append(panel);
 panel.focus({preventScroll: true});
 return panel;
}
