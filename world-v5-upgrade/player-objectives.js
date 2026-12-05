import {createObjectiveStore} from './objective-store.js?v=20261205-admin-objectives';

export function renderPlayerObjectives(panel, {onClose, store = createObjectiveStore()}) {
  const document = panel.ownerDocument;
  let showingCompleted = false;

  function element(tag, parent, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  function button(parent, label, action) {
    const control = element('button', parent, label);
    control.type = 'button';
    control.onclick = action;
    return control;
  }

  function render({message = '', viewChanged = false, focusIndex = 0} = {}) {
    panel.replaceChildren();
    const title = showingCompleted ? 'Completed objectives' : 'Objectives';
    panel.setAttribute('aria-label', title);
    const heading = element('h2', panel, title);
    heading.tabIndex = -1;

    const status = element('p', panel, message);
    status.setAttribute('role', 'status');
    status.style.margin = '0';

    const objectives = showingCompleted ? store.completed() : store.active();
    if (objectives.length === 0) {
      element('p', panel, showingCompleted ? 'No completed objectives yet.' : 'No active objectives.');
    }
    const checks = [];
    if (showingCompleted && objectives.length) {
      const list = element('ul', panel);
      for (const {text} of objectives) element('li', list, text);
    } else {
      objectives.forEach((objective, index) => {
        const row = element('div', panel);
        row.className = 'z-objective-row';
        const label = element('label', row);
        const check = element('input', label);
        check.type = 'checkbox';
        element('span', label, objective.text);
        checks.push(check);
        check.onchange = () => {
          try {
            const completed = store.complete(objective.id);
            render({message: completed ? 'Objective completed.' : '', focusIndex: index});
          } catch {
            check.checked = false;
            status.textContent = 'Could not save completion. Try again.';
          }
        };
      });
    }

    const footer = element('div', panel);
    footer.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    button(footer, 'Close', onClose);
    const switchView = button(footer, showingCompleted ? 'Objectives' : 'Completed', () => {
      showingCompleted = !showingCompleted;
      render({viewChanged: true});
    });
    if (viewChanged) heading.focus();
    else (checks[Math.min(focusIndex, checks.length - 1)] ?? switchView).focus();
  }

  render();
}
