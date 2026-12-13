interface RoadmapTopic {
  label: string;
  name: string;
  description: string;
}

interface RoadmapContent {
  intro: string[];
  doneWhen: string;
  topics: RoadmapTopic[];
  additionalNotes: string[];
}

const BULLET = /^[-*+]\s+(.+)$/;
const DONE_WHEN = /^Done when:\s*/i;
const NAMED_TOPIC = /^\*\*(.+?)\*\*\s*(?:—\s*)?(.*)$/;
const DAY_LABEL = /^(Day \d+(?:[–-]\d+)?)\s*·\s*(.+)$/i;

// The notes continue a sentence after "**Name** —" and "Done when:", so it starts lowercase.
// Only a leading letter changes: `code` at the start keeps its case.
function capitalize(text: string): string {
  return text.replace(/^[a-z]/, (letter) => letter.toUpperCase());
}

function parseTopic(text: string, number: number): RoadmapTopic {
  const named = NAMED_TOPIC.exec(text);
  const day = named && DAY_LABEL.exec(named[1]);
  return {
    label: day?.[1] ?? String(number).padStart(2, '0'),
    name: day?.[2] ?? named?.[1] ?? 'Note',
    description: capitalize(named ? named[2] : text),
  };
}

export function parseRoadmapContent(content: string): RoadmapContent {
  const result: RoadmapContent = { intro: [], doneWhen: '', topics: [], additionalNotes: [] };
  let block: 'paragraph' | 'topic' | 'doneWhen' = 'paragraph';
  let lines: string[] = [];

  function finishBlock() {
    if (lines.length === 0) return;

    const text = lines.join(' ');
    if (block === 'topic') {
      result.topics.push(parseTopic(text, result.topics.length + 1));
    } else if (block === 'doneWhen') {
      result.doneWhen = capitalize([result.doneWhen, text].filter(Boolean).join(' '));
    } else {
      const paragraphs = result.topics.length === 0 ? result.intro : result.additionalNotes;
      paragraphs.push(text);
    }
    lines = [];
    block = 'paragraph';
  }

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    const bullet = BULLET.exec(line);
    if (bullet) {
      finishBlock();
      block = 'topic';
      lines.push(bullet[1]);
    } else if (DONE_WHEN.test(line)) {
      finishBlock();
      block = 'doneWhen';
      const criteria = line.replace(DONE_WHEN, '');
      if (criteria) lines.push(criteria);
    } else if (line) {
      lines.push(line);
    } else {
      finishBlock();
    }
  }

  finishBlock();
  return result;
}
