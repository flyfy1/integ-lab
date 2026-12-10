import { shellLabels, productGroups, products } from './labels.js';
import { logos } from './logos.js';
import { iconMarkup, controlTitle, initialOf } from './icons.js';
export const uiVersion = '0.8.1';
const key = 'integ-ui.appearance';
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const PHONE_ACTIONS = 2;
const icon = kind => `<span class="il-icon" aria-hidden="true">${typeof kind === 'string' && kind.trim().startsWith('<') ? kind : iconMarkup(kind)}</span>`;
const plain = event => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
// Deprecated static annotations still render in 0.8.x; warn once on local development hosts only.
const warned = new Set();
function devWarn(id, message) {
  const host = typeof location !== 'undefined' ? location.hostname : '';
  if (warned.has(id) || !(host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local'))) return;
  warned.add(id);
  console.warn(`@integ-life/ui ${uiVersion}: ${message}`);
}

/**
 * <integ-family-bar product name logo home-href locale appearance="none" default-theme variant="floating" sign-in-href sign-in-label>
 * Properties (set any time; the bar re-renders): account {name,email,avatarUrl,items:[{label,href|onSelect,icon}],onSignOut,signOutLabel},
 * language {value, options:[{value,label,href?}], onChange?}, signIn {href|onClick,label}, actions [{id,label,icon,href|onSelect,badge,pressed}].
 * Host DOM actions: a child with data-il-actions; each element child is one 40px action (the first two stay on phones).
 * Events: il-home (cancelable), il-language {value, option} (cancelable; otherwise option.href navigates), il-signout.
 */
if (typeof customElements !== 'undefined' && !customElements.get('integ-family-bar')) {
  customElements.define('integ-family-bar', class extends HTMLElement {
    static observedAttributes = ['locale', 'name', 'logo', 'home-href', 'variant', 'sign-in-href', 'sign-in-label', 'appearance'];
    connectedCallback() {
      this.media = window.matchMedia('(prefers-color-scheme: dark)');
      this.storageListener = event => { if (event.key === key) this.applyTheme(); };
      this.mediaListener = () => this.applyTheme();
      window.addEventListener('storage', this.storageListener);
      this.media.addEventListener('change', this.mediaListener);
      this.render();
    }
    disconnectedCallback() {
      window.removeEventListener('storage', this.storageListener);
      this.media?.removeEventListener('change', this.mediaListener);
    }
    attributeChangedCallback() { if (this.isConnected && this.media) this.render(); }
    get account() { return this._account || null; }
    set account(value) { this._account = value || null; if (this.isConnected && this.media) this.render(); }
    get language() { return this._language || null; }
    set language(value) { this._language = value || null; if (this.isConnected && this.media) this.render(); }
    get signIn() { return this._signIn || null; }
    set signIn(value) { this._signIn = value || null; if (this.isConnected && this.media) this.render(); }
    get actions() { return this._actions || null; }
    set actions(value) { this._actions = Array.isArray(value) ? value.filter(Boolean) : null; if (this.isConnected && this.media) this.render(); }
    readTheme() {
      try { const value = localStorage.getItem(key); if (['system','light','dark'].includes(value)) return value; } catch { /* Storage is optional. */ }
      return this.getAttribute('default-theme') === 'dark' ? 'dark' : 'system';
    }
    applyTheme() {
      if (this.getAttribute('appearance') === 'none') return;
      const theme = this.readTheme();
      document.documentElement.dataset.integTheme = theme === 'system' ? (this.media.matches ? 'dark' : 'light') : theme;
      this.querySelectorAll('[data-il-theme]').forEach(select => { select.value = theme; });
    }
    render() {
      const locale = this.getAttribute('locale') || 'en';
      const labels = shellLabels(locale);
      const product = this.getAttribute('product') || 'home';
      const info = products.find(item => item.id === product);
      const name = this.getAttribute('name') || info?.name || 'Integ.Life';
      const logo = this.getAttribute('logo') || logos[product] || logos.home;
      const home = this.getAttribute('home-href') || '/';
      const appearance = this.getAttribute('appearance') !== 'none';
      const floating = this.getAttribute('variant') === 'floating';
      const account = this._account;
      const signedIn = !!account;
      const language = this._language?.options?.length ? this._language : null;
      const signIn = this._signIn || (this.getAttribute('sign-in-href') ? { href: this.getAttribute('sign-in-href'), label: this.getAttribute('sign-in-label') || undefined } : null);
      const list = this._actions;
      // Host DOM (actions container) survives re-renders with its listeners.
      const hostActions = this.querySelector(':scope [data-il-actions]:not(.il-actions)') || this._hostActions || null;
      hostActions?.remove();
      this._hostActions = hostActions;
      const hostItems = hostActions ? [...hostActions.children].filter(child => !child.hasAttribute('data-il-compact') && !child.classList.contains('il-icon-slot')) : [];
      if (hostActions?.querySelector('[data-il-compact="language"],[data-il-compact="account"]')) devWarn('compact', '`data-il-compact="language|account"` is deprecated; set `bar.language = {value, options}` and `bar.account = {...}` / `bar.signIn = {href}` instead.');
      const overflow = list ? list.slice(PHONE_ACTIONS) : [];
      const domOverflow = list ? [] : hostItems.slice(PHONE_ACTIONS);
      const inMenu = signedIn || floating;
      const menuTrigger = signedIn || floating || overflow.length > 0 || domOverflow.length > 0;
      const theme = this.readTheme();
      const selected = language?.options.find(item => item.value === language.value);
      const languageSelect = cls => `<select data-il-language ${cls ? `class="${cls}"` : ''} aria-label="${escape(labels.language)}">${language.options.map(option => `<option value="${escape(option.value)}" lang="${escape(option.value)}" ${option.value === language.value ? 'selected' : ''}>${escape(option.label)}</option>`).join('')}</select>`;
      const themeSelect = cls => `<select data-il-theme ${cls ? `class="${cls}"` : ''} aria-label="${escape(labels.appearance)}"><option value="system">${labels.system}</option><option value="light">${labels.light}</option><option value="dark">${labels.dark}</option></select>`;
      const actionMarkup = (action, index, cls, withLabel) => {
        const badge = action.badge !== undefined && action.badge !== null && action.badge !== '' ? `<span class="il-badge">${escape(action.badge)}</span>` : '';
        const body = `${icon(action.icon || 'more')}${withLabel ? `<span class="il-menu-label">${escape(action.label)}</span>` : ''}${badge}`;
        const attrs = `class="${cls}" data-il-action-index="${index}" ${withLabel ? '' : `title="${escape(action.label)}" aria-label="${escape(action.label)}"`}`;
        return action.href ? `<a ${attrs} href="${escape(action.href)}">${body}</a>` : `<button type="button" ${attrs} ${action.pressed === undefined ? '' : `aria-pressed="${!!action.pressed}"`}>${body}</button>`;
      };
      const avatar = large => account.avatarUrl ? `<img class="il-avatar${large ? ' il-avatar--large' : ''}" src="${escape(account.avatarUrl)}" alt="" width="${large ? 36 : 28}" height="${large ? 36 : 28}" referrerpolicy="no-referrer">` : `<span class="il-avatar${large ? ' il-avatar--large' : ''}" aria-hidden="true">${escape(initialOf(account.name || account.email))}</span>`;
      const items = signedIn ? (account.items ?? [{ label: labels.manageAccount, href: 'https://auth.integ.life/' }]) : [];
      const signInMarkup = cls => signIn.href ? `<a class="${cls}" href="${escape(signIn.href)}" data-il-signin>${cls.includes('il-menu-item') ? icon('account') + `<span class="il-menu-label">${escape(signIn.label || labels.signIn)}</span>` : escape(signIn.label || labels.signIn)}</a>` : `<button type="button" class="${cls}" data-il-signin>${cls.includes('il-menu-item') ? icon('account') + `<span class="il-menu-label">${escape(signIn.label || labels.signIn)}</span>` : escape(signIn.label || labels.signIn)}</button>`;
      const menuActions = floating ? (list || []) : overflow;
      this.innerHTML = `<header class="il-family-bar${floating ? ' il-family-bar--floating' : ''}" data-ui-version="${uiVersion}" ${signedIn ? 'data-il-signed-in' : ''}>
        <div class="il-identity"><button type="button" class="il-control il-switch il-switch--chevron" aria-haspopup="dialog" aria-expanded="false" aria-label="${labels.products}" title="${escape(name)} · ${labels.products}" data-il-switch><img src="${escape(logo)}" alt="" width="28" height="28">${icon('chevron')}</button><a class="il-wordmark" href="${escape(home)}" data-il-home>${escape(name)}</a></div>
        <div class="il-bar-actions">${list && list.length ? `<div class="il-actions" data-il-actions>${list.map((action, index) => actionMarkup(action, index, `il-control il-action${index >= PHONE_ACTIONS ? ' il-action--overflow' : ''}`, false)).join('')}</div>` : ''}${!inMenu && language ? `<div class="il-icon-slot il-icon-slot--language" title="${escape(labels.language)}: ${escape(selected?.label || '')}">${icon('language')}${languageSelect('')}</div>` : ''}${!inMenu && appearance ? `<div class="il-icon-slot il-icon-slot--appearance" title="${labels.appearance}">${icon('appearance')}<label class="il-appearance"><span class="il-sr-only">${labels.appearance}</span>${themeSelect('')}</label></div>` : ''}${!signedIn && signIn && !floating ? signInMarkup('il-control il-signin') : ''}${menuTrigger ? `<button type="button" class="il-control il-menu-trigger${signedIn ? ' il-account' : ' il-more'}${!signedIn && !floating ? ' il-more--phone' : ''}" aria-haspopup="dialog" aria-expanded="false" aria-label="${escape(signedIn ? `${labels.accountMenu} · ${account.name || account.email || ''}` : labels.more)}" title="${escape(signedIn ? [account.name, account.email].filter(Boolean).join(' · ') : labels.more)}" data-il-menu-trigger>${signedIn ? avatar(false) : icon(floating ? 'language' : 'more')}</button>` : ''}</div>
      </header>${menuTrigger ? `<div class="il-menu" popover="auto" role="dialog" aria-label="${escape(signedIn ? labels.accountMenu : labels.more)}" data-il-menu><div class="il-menu-body">
        ${signedIn ? `<div class="il-menu-head">${avatar(true)}<span class="il-menu-who">${account.name ? `<strong>${escape(account.name)}</strong>` : ''}${account.email ? `<small>${escape(account.email)}</small>` : ''}</span></div>` : ''}
        ${items.length ? `<div class="il-menu-group">${items.map((item, index) => actionMarkup({ ...item, icon: item.icon || 'account' }, index, 'il-menu-item', true).replace('data-il-action-index', 'data-il-item-index')).join('')}</div>` : ''}
        ${menuActions.length ? `<div class="il-menu-group${floating ? '' : ' il-menu-overflow'}">${menuActions.map((action, index) => actionMarkup(action, floating ? index : index + PHONE_ACTIONS, 'il-menu-item', true)).join('')}</div>` : ''}
        ${domOverflow.length ? `<div class="il-menu-group il-menu-overflow">${domOverflow.map((node, index) => `<button type="button" class="il-menu-item" data-il-proxy="${index}">${icon('more')}<span class="il-menu-label">${escape(node.getAttribute('aria-label') || node.getAttribute('title') || node.textContent.trim())}</span></button>`).join('')}</div>` : ''}
        ${inMenu && (language || appearance) ? `<div class="il-menu-group">${language ? `<label class="il-menu-row">${icon('language')}<span class="il-menu-label">${escape(labels.language)}</span>${languageSelect('il-menu-select')}</label>` : ''}${appearance ? `<label class="il-menu-row">${icon('appearance')}<span class="il-menu-label">${labels.appearance}</span>${themeSelect('il-menu-select')}</label>` : ''}</div>` : ''}
        ${!signedIn && floating && signIn ? `<div class="il-menu-group">${signInMarkup('il-menu-item il-menu-signin')}</div>` : ''}
        ${signedIn && account.onSignOut !== null ? `<div class="il-menu-group"><button type="button" class="il-menu-item il-signout" data-il-signout>${icon('signOut')}<span class="il-menu-label">${escape(account.signOutLabel || labels.signOut)}</span></button></div>` : ''}
      </div></div>` : ''}<dialog class="il-dialog" aria-label="${labels.products}"><div class="il-dialog-head"><h2>${labels.products}</h2><button type="button" class="il-control" data-il-close aria-label="${labels.close}">×</button></div><a class="il-current-product" href="${escape(home)}"><img src="${escape(logo)}" alt="" width="28" height="28"><strong>${escape(name)}</strong><span aria-hidden="true">↗</span></a><nav class="il-product-groups" aria-label="${labels.products}">${productGroups(locale).map(group=>`<section class="il-product-group" aria-label="${escape(group.label)}"><h3>${escape(group.label)}</h3><div class="il-product-list">${group.products.map(item=>`<a href="${item.href}" ${item.id===product?'aria-current="page"':''}><img src="${item.logo}" alt="" width="40" height="40"><span class="il-product-copy"><strong>${escape(item.name)}</strong><small>${escape(item.description)}</small></span></a>`).join('')}</div></section>`).join('')}</nav><a class="il-home-link" href="https://integ.life/">${labels.home} ↗</a></dialog>`;
      if (hostActions) {
        // Explicit host annotations preserve original nodes, handlers and accessible labels.
        hostActions.querySelectorAll('[data-il-compact]').forEach(control => {
          if (control.parentElement?.classList.contains('il-icon-slot')) return;
          const kind = control.dataset.ilCompact;
          const slot = document.createElement('div');
          slot.className = `il-icon-slot il-icon-slot--${kind}`;
          slot.innerHTML = `<span class="il-icon">${iconMarkup(kind)}</span>`;
          control.before(slot); slot.append(control);
          slot.addEventListener('pointerenter',()=>{slot.title=controlTitle(slot);});
          slot.addEventListener('focusin',()=>{slot.title=controlTitle(slot);});
        });
        hostItems.forEach((node, index) => node.classList.toggle('il-action--overflow', index >= PHONE_ACTIONS));
        this.querySelector('.il-bar-actions').prepend(hostActions);
      }
      const dialog = this.querySelector('dialog');
      const trigger = this.querySelector('[data-il-switch]');
      trigger.addEventListener('click', () => { dialog.showModal(); trigger.setAttribute('aria-expanded','true'); });
      dialog.addEventListener('close', () => { trigger.setAttribute('aria-expanded','false'); trigger.focus(); });
      this.querySelector('[data-il-close]').addEventListener('click', () => dialog.close());
      // SPA hosts may cancel the cancelable `il-home` event and route themselves; otherwise the link navigates.
      this.querySelectorAll('[data-il-home], .il-current-product').forEach(link => link.addEventListener('click', event => {
        if (!plain(event)) return;
        if (dialog.open) dialog.close();
        if (!this.dispatchEvent(new CustomEvent('il-home', { cancelable: true }))) event.preventDefault();
      }));
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      });
      this.querySelectorAll('[data-il-theme]').forEach(select => select.addEventListener('change', event => {
        const value = event.target.value;
        try { localStorage.setItem(key,value); } catch { /* Storage is optional. */ }
        this.applyTheme();
      }));
      this.querySelectorAll('[data-il-language]').forEach(select => select.addEventListener('change', event => {
        const option = language.options.find(item => item.value === event.target.value);
        const proceed = this.dispatchEvent(new CustomEvent('il-language', { cancelable: true, detail: { value: event.target.value, option } }));
        if (language.onChange) language.onChange(event.target.value, option);
        else if (proceed && option?.href) window.location.assign(option.href);
      }));
      const menu = this.querySelector('[data-il-menu]');
      const menuButton = this.querySelector('[data-il-menu-trigger]');
      if (menu && menuButton) this.wireMenu(menu, menuButton);
      const runAction = (action, event) => { if (action?.onSelect && (!action.href || plain(event))) { if (action.href) event.preventDefault(); action.onSelect(event); } };
      this.querySelectorAll('[data-il-action-index]').forEach(node => node.addEventListener('click', event => { this.closeMenu(); runAction(list?.[Number(node.dataset.ilActionIndex)], event); }));
      this.querySelectorAll('[data-il-item-index]').forEach(node => node.addEventListener('click', event => { this.closeMenu(); runAction(items[Number(node.dataset.ilItemIndex)], event); }));
      this.querySelectorAll('[data-il-proxy]').forEach(node => node.addEventListener('click', () => { this.closeMenu(); domOverflow[Number(node.dataset.ilProxy)]?.click(); }));
      this.querySelectorAll('[data-il-signin]').forEach(node => node.addEventListener('click', event => { this.closeMenu(); if (signIn?.onClick && (!signIn.href || plain(event))) { if (signIn.href) event.preventDefault(); signIn.onClick(event); } }));
      this.querySelector('[data-il-signout]')?.addEventListener('click', () => {
        this.closeMenu();
        if (this.dispatchEvent(new CustomEvent('il-signout', { cancelable: true }))) account?.onSignOut?.();
      });
      this.applyTheme();
    }
    wireMenu(menu, button) {
      const native = typeof menu.showPopover === 'function';
      const isOpen = () => native ? menu.matches(':popover-open') : menu.hasAttribute('data-open');
      let closedByPointer = false;
      const place = () => {
        const box = button.getBoundingClientRect();
        menu.style.top = `${Math.round(box.bottom + 6)}px`;
        menu.style.right = `${Math.max(8, Math.round(document.documentElement.clientWidth - box.right))}px`;
      };
      this.closeMenu = () => { if (!isOpen()) return; if (native) { try { menu.hidePopover(); } catch { /* closed */ } } else { menu.removeAttribute('data-open'); button.setAttribute('aria-expanded', 'false'); } };
      button.addEventListener('pointerdown', () => { closedByPointer = isOpen(); });
      button.addEventListener('click', () => {
        if (closedByPointer || isOpen()) { closedByPointer = false; this.closeMenu(); return; }
        place();
        if (native) { try { menu.showPopover(); } catch { /* open */ } } else menu.setAttribute('data-open', '');
        button.setAttribute('aria-expanded', 'true');
        menu.querySelector('select,a[href],button')?.focus({ preventScroll: true });
      });
      menu.addEventListener('toggle', event => { button.setAttribute('aria-expanded', String(event.newState === 'open')); });
      if (!native) {
        document.addEventListener('pointerdown', event => { if (isOpen() && !menu.contains(event.target) && !button.contains(event.target)) this.closeMenu(); });
        document.addEventListener('keydown', event => { if (event.key === 'Escape') this.closeMenu(); });
      }
    }
    closeMenu() { /* Replaced by wireMenu when the bar has a menu. */ }
  });
}
