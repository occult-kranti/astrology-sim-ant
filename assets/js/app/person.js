// ============================================================================
//  person.js — a small, reusable "saved people" control so a tool can be TUNED
//  TO A SPECIFIC PERSON: pick a saved birth moment to fill the birth fields, or
//  save the current birth fields as a named person. On-device only (localStorage
//  via state.js) — nothing leaves the page. Used to personalise the natal &
//  Picatrix layers.
// ============================================================================
import { listPersons, savePerson, removePerson } from './state.js';
import { getMe } from './me.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// fields: { bdate, btime, boffset, blat, blon } — DOM <input> elements.
// opts:   { onSelect?(person), title? }
// Inserts the control immediately AFTER `anchorEl`.
export function attachPersonPicker(anchorEl, fields, opts = {}) {
  if (!anchorEl || !anchorEl.insertAdjacentElement) return null;
  const box = document.createElement('div');
  box.className = 'person-picker small';

  const val = el => (el && el.value != null ? el.value : '');

  function render(selId = '') {
    const persons = listPersons();
    box.innerHTML = `<label class="field">Saved people<select class="person-sel"><option value="">${persons.length ? 'Choose' : 'No one yet'}</option>${persons.map(p => `<option value="${esc(p.id)}"${p.id === selId ? ' selected' : ''}>${esc(p.name)}${p.bdate ? ', ' + esc(p.bdate) : ''}</option>`).join('')}</select></label>
      <details class="person-add"><summary>Save this birth</summary><span><input class="person-name" type="text" placeholder="Name" aria-label="Name to save this birth under"><button type="button" class="btn-secondary sm person-save">Save</button></span></details>
      ${selId ? '<button type="button" class="lk person-remove">Remove</button>' : ''}<span class="person-status muted" role="status"></span>`;

    const status = m => { const s = box.querySelector('.person-status'); if (s) s.textContent = m || ''; };

    box.querySelector('.person-sel').addEventListener('change', e => {
      const p = persons.find(x => x.id === e.target.value);
      render(e.target.value);
      if (!p) return;
      const set = (el, v) => { if (el && v != null && v !== '') el.value = v; };
      set(fields.bdate, p.bdate); set(fields.btime, p.btime); set(fields.boffset, p.boffset);
      set(fields.blat, p.blat); set(fields.blon, p.blon); fields.blat?.dispatchEvent(new Event('wb:sync'));
      status(`Loaded ${p.name}.`);
      if (typeof opts.onSelect === 'function') { try { opts.onSelect(p); } catch (e) { /* non-fatal */ } }
    });

    box.querySelector('.person-save').addEventListener('click', () => {
      const name = (box.querySelector('.person-name').value || '').trim();
      if (!name) { status('Enter a name first.'); return; }
      if (!val(fields.bdate)) { status('Fill the birth date/time/place first.'); return; }
      const person = {
        name, bdate: val(fields.bdate), btime: val(fields.btime), boffset: val(fields.boffset),
        blat: val(fields.blat), blon: val(fields.blon),
      };
      savePerson(person);
      const saved = listPersons().find(p => p.name === name);
      render(saved ? saved.id : '');
      status(`Saved ${name}.`);
    });

    const rm = box.querySelector('.person-remove');
    if (rm) rm.addEventListener('click', e => {
      e.preventDefault();
      const sel = box.querySelector('.person-sel');
      if (sel && sel.value) { removePerson(sel.value); render(''); status('Removed.'); }
    });
  }

  render();
  anchorEl.insertAdjacentElement('afterend', box);
  // the birthday typed once under "You" fills an empty birth form by itself
  const me = getMe();
  if (me && !location.search && opts.mine !== false) setTimeout(() => {
    const p = listPersons().find(x => x.bdate === me.date && x.btime === me.time); if (p) box.querySelector('.person-sel').value = p.id;
    for (const [k, v] of [['bdate', me.date], ['btime', me.time], ['boffset', me.offset], ['blat', me.lat], ['blon', me.lon]]) if (fields[k]) fields[k].value = v;
    fields.blat?.dispatchEvent(new Event('wb:sync')); try { opts.onSelect?.({ name: me.name || 'Me', bdate: me.date, btime: me.time, boffset: String(me.offset), blat: String(me.lat), blon: String(me.lon) }); } catch { /* the form is filled either way */ }
    // your own birth is known, so show the answer without a press
    const form = box.closest('form'); if (form && /^(tx|tl|tj|tp)-form$/.test(form.id)) setTimeout(() => form.requestSubmit(), 60);
  }, 0);
  return box;
}
