/**
 * Official gemini-live-duplex-1 3-row Rolling Captions reducer.
 * Keys concurrent transcript streams by transcript_id and source ("user" | "model"),
 * ignores interim deltas and unrecognized step.* wire events.
 */

const MAX_ROWS = 3;
const SILENCE_SPLIT_MS = 900;
const MAX_WORDS_PER_ROW = 13;

export function createRollingCaptions({ nowFn = () => Date.now() } = {}) {
  const openStreams = new Map(); // transcript_id -> { source }
  const lastUpdatedBySpeaker = new Map(); // source -> { rowId, timestamp }
  const rows = []; // [{ id, source, text }]
  let nextRowId = 1;

  function appendText(source, text, now = nowFn()) {
    const prev = lastUpdatedBySpeaker.get(source);
    const existingRow = prev && rows.find((r) => r.id === prev.rowId);
    const wordCount = existingRow
      ? existingRow.text.trim().split(/\s+/).filter(Boolean).length
      : 0;

    if (
      existingRow &&
      now - prev.timestamp < SILENCE_SPLIT_MS &&
      wordCount < MAX_WORDS_PER_ROW
    ) {
      existingRow.text += text;
      lastUpdatedBySpeaker.set(source, { rowId: existingRow.id, timestamp: now });
      return existingRow.id;
    }

    const row = { id: nextRowId++, source, text: text.trimStart() };
    rows.push(row);
    while (rows.length > MAX_ROWS) rows.shift();
    lastUpdatedBySpeaker.set(source, { rowId: row.id, timestamp: now });
    return row.id;
  }

  return {
    handleEvent(event) {
      if (!event || typeof event.event_type !== 'string') {
        return rows.map((r) => ({ ...r }));
      }

      if (event.event_type === 'output.transcript.start') {
        openStreams.set(event.transcript_id, {
          source: event.source ?? 'model',
        });
      } else if (
        event.event_type === 'output.transcript.delta' &&
        event.transcription_type !== 'interim' &&
        event.text
      ) {
        const stream = openStreams.get(event.transcript_id);
        if (stream) appendText(stream.source, event.text);
      } else if (event.event_type === 'output.transcript.stop') {
        openStreams.delete(event.transcript_id);
      }
      // Safely ignore step.start / step.delta / step.stop and unrecognized wire events
      return rows.map((r) => ({ ...r }));
    },

    getRows() {
      return rows.map((r) => ({ ...r }));
    },
  };
}
