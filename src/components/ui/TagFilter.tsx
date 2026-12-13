import { IconX } from './Icons';

interface TagFilterProps {
  tags: string[];
  value: string | null;
  onChange: (tag: string | null) => void;
}

/** All tags as chips; once one is picked, only it shows, with a clear icon. */
export default function TagFilter({ tags, value, onChange }: TagFilterProps) {
  return (
    <div className="tags lib-filters">
      {value ? (
        <button type="button" className="tag-filter active" onClick={() => onChange(null)}>
          {value} <IconX />
        </button>
      ) : (
        tags.map((tag) => (
          <button key={tag} type="button" className="tag-filter" onClick={() => onChange(tag)}>{tag}</button>
        ))
      )}
    </div>
  );
}
