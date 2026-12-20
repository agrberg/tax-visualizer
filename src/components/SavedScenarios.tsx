import { useState } from 'react';
import { Field } from 'ledger-theme';
import { normalizeName, scenarioNames, type Scenarios } from '../scenarios';

interface SavedScenariosProps {
  scenarios: Scenarios;
  selectedName: string | null;
  onSave: (name: string) => void;
  onLoad: (name: string) => void;
  onDelete: (name: string) => void;
  onRename: (oldName: string) => void;
  onUpdate: (name: string) => void;
}

export function SavedScenarios({
  scenarios,
  selectedName,
  onSave,
  onLoad,
  onDelete,
  onRename,
  onUpdate,
}: SavedScenariosProps) {
  const [name, setName] = useState('');
  const names = scenarioNames(scenarios);
  const canSave = normalizeName(name) !== null;

  const handleSave = () => {
    if (!canSave) return;
    onSave(name);
    setName('');
  };

  return (
    <div>
      <Field label="Scenarios">
        {(control) => (
          <div className="flex gap-2">
            <input
              {...control}
              type="text"
              placeholder="Name this scenario"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
            />
            <button type="button" className="button" disabled={!canSave} onClick={handleSave}>
              Save
            </button>
          </div>
        )}
      </Field>

      {names.length === 0 ? (
        <p className="text-sm text-ink-muted">No scenarios yet</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {names.map((n) => (
            <li
              key={n}
              className="flex flex-wrap items-center gap-1 border-b border-rule py-1 pr-2 has-[[aria-current=true]]:bg-marker-fill"
            >
              <button
                type="button"
                onClick={() => onLoad(n)}
                className="button button--quiet min-w-0 flex-auto break-words text-left aria-[current=true]:font-bold"
                aria-current={n === selectedName}
              >
                {n}
              </button>
              <div className="ml-auto flex gap-1">
                <button type="button" className="button" onClick={() => onUpdate(n)}>
                  Update
                </button>
                <button type="button" className="button" aria-label={`Rename ${n}`} onClick={() => onRename(n)}>
                  Rename
                </button>
                <button type="button" className="button" aria-label={`Delete ${n}`} onClick={() => onDelete(n)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
