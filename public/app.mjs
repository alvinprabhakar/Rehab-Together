import { applyCorrection, goals, makeNote, sample, seedNotes } from './model.mjs';
import { listen, messages, speak } from './voice.mjs';

const $ = id => document.getElementById(id);
const storageKey = 'rehab-together-demo-v1';
const language = $('language');
const status = $('status');
const draft = $('draft');
const review = $('review');
const routine = $('routine');
const captureButtons = ['record', 'sample', 'type', 'reply', 'clarify', 'read', 'edit'];
let notes;
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  notes = Array.isArray(stored) ? stored : seedNotes();
} catch {
  notes = seedNotes();
}

let original = '';
let corrections = [];
let activeRecognition = null;
let busy = false;
let pendingShare = null;

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function button(text, action) {
  const element = node('button', text);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function announce(text, read = false) {
  status.textContent = text;
  if (read) speak(text, language.value);
}

function commit(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    announce('Could not save in this browser. Your current draft is still on screen.');
    return false;
  }
  notes = next;
  render();
  return true;
}

function setBusy(value) {
  busy = value;
  for (const id of captureButtons) $(id).disabled = value && id !== 'record';
  $('record').disabled = value && !activeRecognition;
  $('record').textContent = value ? 'Stop listening' : 'Record an observation';
}

function startDraft(text) {
  pendingShare = null;
  original = text;
  corrections = [];
  draft.reset();
  review.value = text;
  $('original').textContent = text;
  $('original-wrap').hidden = !text;
  $('clarify').hidden = true;
  draft.hidden = false;
  review.focus();
}

function readBack() {
  if (review.value.trim()) speak(review.value.trim(), language.value);
}

function capture(mode) {
  if (busy) return;
  setBusy(true);
  const finish = () => {
    activeRecognition = null;
    setBusy(false);
  };
  const start = () => {
    activeRecognition = listen(language.value, {
      listening() {
        setBusy(true);
        announce('Listening… Tap Stop listening when you finish.');
      },
      ended: finish,
      error(message) {
        finish();
        announce(message);
      },
      result(text, uncertain) {
        if (mode === 'new') {
          startDraft(text);
        } else if (mode === 'clarification') {
          corrections.push(text);
          review.value = [review.value.trim(), text].filter(Boolean).join(' ');
        } else if (mode === 'share') {
          if (/^(?:share(?: it)?(?: with (?:the|my) team)?|yes|ಹಂಚಿ|பகிரவும்)[.!]?$/i.test(text.trim()) && !uncertain) {
            share(pendingShare);
          } else {
            announce('Use Share with team on the note to confirm.');
          }
          return;
        } else {
          const corrected = uncertain ? null : applyCorrection(review.value, text);
          if (!corrected) {
            announce('I heard “' + text + '”. Please repeat both shoe details or edit the note directly.');
            return;
          }
          review.value = corrected;
          corrections.push(text);
        }

        if (uncertain) {
          $('clarify').hidden = false;
          announce(messages[language.value].unclear, true);
        } else {
          $('clarify').hidden = true;
          announce('Review the wording and correct anything that was misheard.');
          readBack();
        }
      },
    });
  };

  if (mode === 'new') {
    announce(messages[language.value].start);
    speak(messages[language.value].start, language.value, start);
  } else {
    window.speechSynthesis?.cancel();
    start();
  }
}

function share(id) {
  if (!id || !notes.some(note => note.id === id && !note.shared)) return;
  if (commit(notes.map(note => note.id === id ? { ...note, shared: true } : note))) {
    pendingShare = null;
    announce(messages[language.value].shared, true);
  }
}

$('record').onclick = () => {
  if (activeRecognition) {
    activeRecognition.stop();
    return;
  }
  if (draft.hidden || !review.value.trim() || window.confirm('Replace the current draft?')) capture('new');
};

$('sample').onclick = () => {
  if (!draft.hidden && review.value.trim() && !window.confirm('Replace the current draft?')) return;
  startDraft(sample);
  announce('Sample transcript loaded. Review it or try a correction.');
  readBack();
};

$('type').onclick = () => {
  if (draft.hidden) startDraft('');
  review.focus();
};

$('edit').onclick = () => review.focus();
$('read').onclick = readBack;
$('reply').onclick = () => capture('correction');
$('clarify').onclick = () => capture('clarification');

draft.addEventListener('submit', event => {
  event.preventDefault();
  const confirmed = review.value.trim();
  if (!confirmed || busy) return;
  const note = makeNote({
    routine: routine.value.trim() || 'Everyday activity',
    original: original || confirmed,
    confirmed,
    corrections,
  });
  if (commit([note, ...notes])) {
    draft.hidden = true;
    pendingShare = note.id;
    announce(messages[language.value].saved, true);
    render();
  }
});

function noteCard(note) {
  const card = node('article', undefined, 'card note');
  card.append(
    node('p', new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }), 'date'),
    node('h3', note.routine),
    node('p', note.confirmed),
  );
  return card;
}

function messageEditor(note, field, label) {
  const form = node('form', undefined, 'message-editor');
  const prompt = node('label', label);
  const input = node('textarea');
  input.rows = 3;
  input.maxLength = 500;
  input.required = true;
  prompt.append(input);
  const feedback = node('p', undefined, 'status');
  feedback.setAttribute('role', 'status');
  const controls = node('div', undefined, 'actions');
  const send = node('button', 'Send ' + label.toLowerCase(), 'primary');
  send.type = 'submit';
  let recording = null;

  const dictate = button('Dictate by voice', () => {
    if (recording) {
      recording.stop();
      return;
    }
    if (busy) {
      feedback.textContent = 'Finish the other recording first.';
      return;
    }
    const locale = language.value;
    window.speechSynthesis?.cancel();
    setBusy(true);
    send.disabled = true;
    const finish = () => {
      recording = null;
      dictate.textContent = 'Dictate by voice';
      send.disabled = false;
      setBusy(false);
    };
    recording = listen(locale, {
      listening() {
        feedback.textContent = 'Listening… Speak your message, then select Stop listening.';
        dictate.textContent = 'Stop listening';
      },
      ended: finish,
      error(message) {
        feedback.textContent = message;
        if (!recording) finish();
      },
      result(text, uncertain) {
        input.value = [input.value.trim(), text].filter(Boolean).join(' ').slice(0, input.maxLength);
        feedback.textContent = uncertain
          ? messages[locale].unclear
          : 'Review the transcript before sending.';
        input.focus();
      },
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;

    const current = notes.find(item => item.id === note.id);
    if (!current?.shared || current[field] ||
        (field === 'caregiverAnswer' && !current.therapistReply)) {
      feedback.textContent = 'This conversation has changed. Check the latest observation.';
      return;
    }
    const message = { text, locale: language.value, date: new Date().toISOString() };
    const updated = notes.map(item => item.id === note.id ? { ...item, [field]: message } : item);
    if (commit(updated)) {
      const section = document.getElementById(field + '-' + note.id + '-' + (field === 'therapistReply' ? 'team' : 'caregiver'));
      if (section) {
        section.textContent = field === 'therapistReply' ? 'Therapist reply sent.' : 'Caregiver answer sent.';
        section.focus();
      }
    } else {
      feedback.textContent = 'Could not send. Your message is still here.';
    }
  });

  controls.append(dictate, send);
  form.append(prompt, controls, feedback);
  return form;
}

function conversation(note, role) {
  const thread = node('section', undefined, 'conversation');
  thread.append(node('h4', 'Follow-up'));
  for (const [field, label] of [['therapistReply', 'Therapist reply'], ['caregiverAnswer', 'Caregiver answer']]) {
    const message = note[field];
    if (!message) continue;
    const entry = node('div', undefined, 'message');
    const receipt = node('p');
    receipt.id = field + '-' + note.id + '-' + role;
    receipt.tabIndex = -1;
    receipt.setAttribute('role', 'status');
    entry.append(node('strong', label), node('p', message.text), button('Listen to ' + label.toLowerCase(), () => {
      if (busy) return;
      if (!window.speechSynthesis) {
        receipt.textContent = 'Audio playback is unavailable. Read the message above.';
        return;
      }
      speak(message.text, message.locale);
    }), receipt);
    thread.append(entry);
  }

  if (role === 'team' && !note.therapistReply) {
    thread.append(messageEditor(note, 'therapistReply', 'Therapist reply'));
  } else if (role === 'caregiver' && note.therapistReply && !note.caregiverAnswer) {
    thread.append(messageEditor(note, 'caregiverAnswer', 'Caregiver answer'));
  } else if (!note.therapistReply) {
    thread.append(node('p', 'No therapist reply yet.', 'hint'));
  } else if (!note.caregiverAnswer) {
    thread.append(node('p', 'Waiting for the caregiver’s answer.', 'hint'));
  }
  return thread;
}

function renderCaregiver() {
  $('notes').replaceChildren(...notes.map(note => {
    const card = noteCard(note);
    card.append(node('span', note.shared ? 'Shared' : 'Private', 'badge'));
    if (!note.shared) {
      const controls = node('div', undefined, 'actions');
      controls.append(button('Share with team', () => share(note.id)));
      if (pendingShare === note.id) {
        controls.append(button('Share by voice', () => capture('share')), button('Keep private', () => {
          pendingShare = null;
          announce('Kept private.');
          renderCaregiver();
        }));
      }
      card.append(controls);
    } else {
      card.append(conversation(note, 'caregiver'));
    }
    return card;
  }));
}

function renderTeamCard(note) {
  const card = noteCard(note);
  if (!note.links.length) card.append(node('p', 'No matching therapy goal in this observation.', 'hint'));
  for (const link of note.links) {
    const goal = goals.find(item => item.id === link.id);
    const details = node('details');
    details.append(node('summary', goal.discipline + ' · ' + goal.title + ' · ' + link.decision));
    details.append(node('blockquote', link.evidence));
    const controls = node('div', undefined, 'actions');
    for (const decision of ['Keep', 'Dismiss']) {
      controls.append(button(decision, () => {
        const updated = { ...note, links: note.links.map(item => item.id === link.id
          ? { ...item, decision: decision === 'Keep' ? 'Kept' : 'Dismissed' }
          : item) };
        commit(notes.map(item => item.id === note.id ? updated : item));
      }));
    }
    details.append(controls);
    card.append(details);
  }
  const source = node('details');
  source.append(node('summary', 'Original transcript and spoken corrections'), node('p', note.original));
  for (const correction of note.corrections) source.append(node('p', correction));
  card.append(source, conversation(note, 'team'));
  return card;
}

const first = $('first');
const second = $('second');
const sharedNotes = () => notes.filter(note => note.shared);

function fillSelect(select, options, preferred) {
  select.replaceChildren();
  for (const note of options) {
    const label = new Date(note.date).toLocaleString('en-IN') + ' · ' + note.routine;
    select.add(new Option(label, note.id));
  }
  if (options.some(note => note.id === preferred)) select.value = preferred;
}

function compare() {
  const a = sharedNotes().find(note => note.id === first.value);
  const previous = second.value;
  const eligible = sharedNotes().filter(note => a && note.id !== a.id &&
    note.routine.toLowerCase() === a.routine.toLowerCase());
  fillSelect(second, eligible, previous);
  const b = eligible.find(note => note.id === second.value);
  $('comparison').replaceChildren(...(a && b ? [noteCard(a), noteCard(b)]
    : [node('p', 'Share two observations of the same routine to compare them.', 'hint')]));
}

first.onchange = compare;
second.onchange = compare;
function render() {
  renderCaregiver();
  $('timeline').replaceChildren(...sharedNotes().map(renderTeamCard));
  fillSelect(first, sharedNotes(), first.value);
  compare();
}

for (const tab of document.querySelectorAll('[data-view]')) {
  tab.addEventListener('click', () => {
    for (const item of document.querySelectorAll('[data-view]')) {
      const selected = item === tab;
      item.setAttribute('aria-pressed', String(selected));
      $(item.dataset.view).hidden = !selected;
    }
  });
}

$('goals').replaceChildren(...goals.map(goal => node('li', goal.discipline + ' · ' + goal.title)));
render();
