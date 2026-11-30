export const goals = [
  {
    id: 'physio', discipline: 'Physiotherapy', title: 'Standing with support',
    match: /(?:held|holding|stood|stand).{0,36}(?:bench|support|rail)|(?:bench|rail).{0,30}(?:held|standing)/i,
  },
  {
    id: 'ot', discipline: 'Occupational therapy', title: 'Fastening footwear independently',
    match: /(?:fasten|buckl|velcro).{0,55}(?:himself|herself|independently|தானே|ತಾನೇ)|தானே.{0,12}fasten/i,
  },
  {
    id: 'behaviour', discipline: 'Behavioural therapy', title: 'Returning to a routine after a cue',
    match: /(?:came back|returned|resumed).{0,75}(?:cue|showed|schoolbag|reminder)/i,
  },
  {
    id: 'sensory', discipline: 'Sensory integration', title: 'Response to everyday sounds',
    match: /(?:covered|covering).{0,18}ears|ears.{0,40}(?:mixer|noise|sound)/i,
  },
  {
    id: 'speech', discipline: 'Speech and language therapy', title: 'Asking for help',
    match: /asked (?:me |us )?(?:for help|to help)|said.{0,8}help me/i,
  },
  {
    id: 'vision', discipline: 'Vision rehabilitation', title: 'Locating an everyday item',
    match: /(?:located|spotted|found).{0,45}(?:cup|shoe|toy|bag|item)/i,
  },
];

export const sample = 'He stood holding the bench while I put on his left shoe. அவன் right shoe தானே fasten பண்ணினான். When the mixer started, he covered his ears and moved away. He came back after I showed him the schoolbag.';

export function suggestGoals(confirmed) {
  const excerpts = confirmed.split(/[.!?।\n]+/).map(line => line.trim()).filter(Boolean);
  return goals.flatMap(goal => {
    const evidence = excerpts.find(line => goal.match.test(line) &&
      !/\b(?:did not|didn't|could not|couldn't|never)\b/i.test(line));
    return evidence ? [{ id: goal.id, evidence, decision: 'Suggested' }] : [];
  });
}

export function makeNote({ routine, original, confirmed, corrections = [], shared = false }) {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    routine,
    original,
    confirmed,
    corrections,
    shared,
    links: suggestGoals(confirmed),
  };
}

export function seedNotes() {
  return [
    'He stood holding the bench while I put on both shoes. When the mixer started, he covered his ears.',
    'He stood holding the bench. He fastened the right shoe himself. He came back after I showed him the schoolbag.',
  ].map((confirmed, index) => ({
    ...makeNote({ routine: 'Getting ready for school', original: confirmed, confirmed, shared: true }),
    date: new Date(Date.now() - (2 - index) * 86400000).toISOString(),
  })).reverse();
}

export function applyCorrection(current, reply) {
  const side = reply.match(/(?:fastened|fasten)\s+(?:the |his |her )?(left|right)\s+(?:one|shoe)/i)?.[1]?.toLowerCase();
  const independent = /(?:right|left)(?:\s+shoe)?\s+தானே\s+fasten[^.!?]*|(?:he|she) fastened (?:the )?(?:left|right) (?:shoe|one) (?:himself|herself|independently)/i;
  if (!side || !independent.test(current)) return null;

  const other = side === 'left' ? 'right' : 'left';
  const help = /(?:I|you) put on (?:his |her |the )?(?:left|right) shoe/i;
  if (help.test(current) && !new RegExp('(?:I|you) put on (?:his |her |the )?' + other, 'i').test(reply)) {
    return null;
  }
  const revised = current.replace(independent, reply.match(/(?:he|she) fastened[^.!?]+/i)?.[0] || 'He fastened the ' + side + ' shoe');
  return revised.replace(help, 'I put on his ' + other + ' shoe');
}
