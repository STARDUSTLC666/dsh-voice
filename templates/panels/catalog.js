// The online list may omit a built-in voice or its tags. A preset keeps the
// metadata of its underlying voice even while the user browses another list.
function filterStudioCatalog({ voices, builtins, personas, query, gender, tag }) {
  const index = new Map(builtins.map(v => [v.id, v]));
  for (const voice of voices) {
    const base = index.get(voice.id);
    index.set(voice.id, {
      ...base, ...voice,
      tags: [...new Set([...(base?.tags || []), ...(voice.tags || [])])],
      searchLocale: base?.locale,
    });
  }
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const available = new Set();
  function matches(voice, preset) {
    const tags = preset?.tags || voice?.tags || [];
    for (const value of tags) available.add(value);
    if (gender !== '*' && voice?.gender !== gender) return false;
    if (tag !== '*' && !tags.includes(tag)) return false;
    // A newsreader and a late-night host may share a voice. Match the actual role.
    const fields = preset
      ? [preset.id, preset.label, preset.description, preset.voice]
      : [voice.id, voice.locale, voice.searchLocale];
    const haystack = [...fields, ...tags].join(' ').toLowerCase();
    return words.every(word => haystack.includes(word));
  }
  return {
    personas: personas.filter(p => matches(index.get(p.voice), p)),
    voices: voices.filter(v => matches(index.get(v.id))),
    tags: [...available].sort(),
  };
}

function studioSelection(id, snapshot) {
  const custom = snapshot.customVoices?.find(row => row.name === id);
  const persona = snapshot.personas?.find(row => row.id === (custom ? custom.persona : id));
  return {
    id,
    rate: custom?.rate || persona?.rate || snapshot.ttsRate || '+0%',
    pitch: custom?.pitch || persona?.pitch || snapshot.ttsPitch || '+0Hz',
  };
}
