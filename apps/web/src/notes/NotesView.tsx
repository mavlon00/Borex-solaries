import { useEffect, useMemo, useRef, useState } from 'react';
import { FilePlus2, Search, Trash2 } from 'lucide-react';

import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export interface Note {
  id: string;
  localId: string;
  title: string;
  content: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

type SaveStatus = 'saved' | 'saving' | 'failed';

export default function NotesView() {
  const { request } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [draft, setDraft] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [error, setError] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let active = true;
    request<Note[]>('/notes')
      .then((records) => {
        if (!active) return;
        setNotes(records);
        if (records[0]) {
          setSelected(records[0]);
          setDraft(records[0]);
        }
      })
      .catch(() => {
        if (active) setError('Notes could not be loaded.');
      });
    return () => {
      active = false;
    };
  }, [request]);

  useEffect(() => {
    const preventLoss = (event: BeforeUnloadEvent) => {
      if (saveStatus !== 'saved') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', preventLoss);
    return () => window.removeEventListener('beforeunload', preventLoss);
  }, [saveStatus]);

  useEffect(() => {
    if (!draft || !selected || saveStatus === 'saved') return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      setSaveStatus('saving');
      try {
        const saved = await request<Note>(`/notes/${selected.id}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            title: draft.title,
            content: draft.content,
            expectedVersion: selected.version,
          }),
        });
        setSelected(saved);
        setDraft(saved);
        setNotes((current) =>
          current.map((note) => (note.id === saved.id ? saved : note)),
        );
        setSaveStatus('saved');
      } catch (caught) {
        setSaveStatus('failed');
        setError(
          caught instanceof ApiError && caught.status === 409
            ? 'This note changed in another session. Reload it before editing again.'
            : 'The note could not be saved.',
        );
      }
    }, 700);
    return () => window.clearTimeout(timer.current);
  }, [draft, request, selected, saveStatus]);

  const filtered = useMemo(
    () =>
      notes.filter((note) =>
        `${note.title} ${note.content}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [notes, search],
  );

  const createNote = async () => {
    try {
      const note = await request<Note>('/notes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          localId: crypto.randomUUID(),
          title: 'Untitled note',
          content: '',
        }),
      });
      setNotes((current) => [note, ...current]);
      setSelected(note);
      setDraft(note);
      setSaveStatus('saved');
    } catch {
      setError('A note could not be created.');
    }
  };

  const deleteNote = async () => {
    if (!selected || !window.confirm(`Delete "${selected.title}"?`)) return;
    try {
      await request<{ status: 'ok' }>(`/notes/${selected.id}`, {
        method: 'DELETE',
      });
      const remaining = notes.filter((note) => note.id !== selected.id);
      setNotes(remaining);
      setSelected(remaining[0] ?? null);
      setDraft(remaining[0] ?? null);
      setSaveStatus('saved');
    } catch {
      setError('The note could not be deleted.');
    }
  };

  const editDraft = (patch: Partial<Note>) => {
    if (!draft) return;
    setDraft({ ...draft, ...patch });
    setSaveStatus('saving');
  };

  return (
    <section className="notesLayout">
      <div className="panel notesSidebar">
        <div className="panelHead">
          <div>
            <div className="eyebrow">PRIVATE WORKSPACE</div>
            <h2>Notes</h2>
          </div>
          <button className="primaryButton" onClick={() => void createNote()}>
            <FilePlus2 size={16} /> New
          </button>
        </div>
        <div className="searchBox notesSearch">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notes"
          />
        </div>
        <div className="notesList">
          {filtered.map((note) => (
            <button
              key={note.id}
              className={selected?.id === note.id ? 'noteItem noteActive' : 'noteItem'}
              onClick={() => {
                setSelected(note);
                setDraft(note);
                setSaveStatus('saved');
              }}
            >
              <b>{note.title || 'Untitled note'}</b>
              <small>{note.content.slice(0, 72) || 'Empty note'}</small>
            </button>
          ))}
          {!filtered.length && <p className="mutedText">No notes found.</p>}
        </div>
      </div>
      <div className="panel notesEditor">
        {draft ? (
          <>
            <div className="notesEditorHead">
              <input
                className="noteTitle"
                value={draft.title}
                onChange={(event) => editDraft({ title: event.target.value })}
                maxLength={120}
                aria-label="Note title"
              />
              <button
                className="deleteButton"
                onClick={() => void deleteNote()}
                aria-label="Delete note"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <textarea
              value={draft.content}
              onChange={(event) => editDraft({ content: event.target.value })}
              placeholder="Write your note…"
            />
            <div className="noteMeta">
              <span>
                Created {new Date(draft.createdAt).toLocaleString()}
              </span>
              <span>
                Modified {new Date(draft.updatedAt).toLocaleString()}
              </span>
              <b className={`saveState save-${saveStatus}`}>
                {saveStatus === 'saving'
                  ? 'Saving…'
                  : saveStatus === 'failed'
                    ? 'Save failed'
                    : 'Saved'}
              </b>
            </div>
          </>
        ) : (
          <div className="emptyLarge">
            <h3>Create your first note</h3>
            <p>Notes are private to your account and available across devices.</p>
            <button className="primaryButton" onClick={() => void createNote()}>
              <FilePlus2 size={16} /> Create note
            </button>
          </div>
        )}
        {error && <div className="authError">{error}</div>}
      </div>
    </section>
  );
}
