import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// The main App component that holds the state and top-level notes.
const App: React.FC = () => {
  // Define the structure for a single note item.
  interface NoteItem {
    id: number;
    question: string;
    answer: string;
    status: 'open' | 'completed';
    children: NoteItem[];
  }

  // Use useState to manage the array of notes.
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [currentParentId, setCurrentParentId] = useState<number | null>(null);

  // Function to add a new note. If a parentId is provided, it adds a child note.
  const addNote = (parentId: number | null, newNote: NoteItem) => {
    // Recursive function to find the parent and add a child note.
    const addAsChild = (notesArray: NoteItem[]): NoteItem[] => {
      return notesArray.map(note => {
        if (note.id === parentId) {
          return {
            ...note,
            children: [...note.children, newNote],
          };
        }
        if (note.children.length > 0) {
          return {
            ...note,
            children: addAsChild(note.children),
          };
        }
        return note;
      });
    };

    if (parentId) {
      setNotes(addAsChild(notes));
    } else {
      // Add a top-level note.
      setNotes([...notes, newNote]);
    }
  };

  // Function to update a note's status recursively
  const updateNoteStatus = (notesArray: NoteItem[], noteId: number): NoteItem[] => {
    return notesArray.map(note => {
      if (note.id === noteId) {
        return {
          ...note,
          status: note.status === 'open' ? 'completed' : 'open',
        };
      }
      if (note.children.length > 0) {
        return {
          ...note,
          children: updateNoteStatus(note.children, noteId),
        };
      }
      return note;
    });
  };

  // Function to delete a note recursively
  const deleteNote = (notesArray: NoteItem[], noteId: number): NoteItem[] => {
    return notesArray.filter(note => {
      if (note.id === noteId) {
        return false;
      }
      if (note.children.length > 0) {
        note.children = deleteNote(note.children, noteId);
      }
      return true;
    });
  };

  // Modal component for adding new notes.
  const AddNoteModal: React.FC<{ parentId: number | null, onAdd: (parentId: number | null, newNote: NoteItem) => void, onClose: () => void }> = ({ parentId, onAdd, onClose }) => {
    const [question, setQuestion] = useState<string>('');
    const [answer, setAnswer] = useState<string>('');
    const modalRef = useRef<HTMLDivElement>(null);

    const handleAdd = () => {
      if (!question || !answer) return;
      const newNote: NoteItem = {
        id: Date.now(),
        question,
        answer,
        status: 'open',
        children: [],
      };
      onAdd(parentId, newNote);
      onClose();
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    React.useEffect(() => {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, []);

    return (
      <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div ref={modalRef} className="bg-white rounded-lg p-6 w-full max-w-lg shadow-2xl transform transition-all duration-300 scale-100 animate-fade-in">
          <h3 className="text-2xl font-bold mb-4 text-gray-800">
            {parentId ? 'Add Sub-Note' : 'Add New Note'}
          </h3>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Your question..."
            className="w-full p-3 rounded-lg border border-gray-300 bg-gray-50 text-gray-800 mb-4 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Your answer (Markdown supported)..."
            className="w-full p-3 rounded-lg border border-gray-300 bg-gray-50 text-gray-800 mb-4 focus:outline-none focus:ring-2 focus:ring-sky-500"
            rows={4}
          />
          <div className="flex justify-end space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              className="px-4 py-2 text-white bg-sky-500 rounded-lg hover:bg-sky-600 transition-colors duration-200 shadow-md"
            >
              Add Note
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Note component: Renders a single note and its children recursively.
  const Note: React.FC<{ note: NoteItem, onToggleStatus: (id: number) => void, onAddChild: (parentId: number) => void, onDelete: (id: number) => void }> = ({ note, onToggleStatus, onAddChild, onDelete }) => {
    const isCompleted = note.status === 'completed';
    const [isExpanded, setIsExpanded] = useState(false);

    return (
      <div className={`
          relative my-2 rounded-lg transition-all duration-300
          ${isCompleted ? 'bg-emerald-100' : 'bg-white'}
          shadow-lg hover:shadow-xl transform hover:scale-[1.01]
        `}
      >
        <div 
          className="flex items-center justify-between p-4 cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center space-x-2">
            <svg
              className={`w-4 h-4 transform transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                clipRule="evenodd"
              />
            </svg>
            <h4 className={`text-lg font-semibold ${isCompleted ? 'text-emerald-800' : 'text-gray-800'}`}>
              {note.question}
            </h4>
          </div>
        </div>

        {isExpanded && (
          <div className="p-4 pt-0">
            <div className={`
                prose
                ${isCompleted ? 'text-emerald-700' : 'text-gray-600'}
              `}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.answer}</ReactMarkdown>
            </div>
            
            <div className="mt-4 flex space-x-2">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleStatus(note.id); }}
                className={`
                  text-xs font-bold py-1 px-3 rounded-full transition-colors duration-200
                  ${isCompleted
                    ? 'bg-sky-500 hover:bg-sky-600 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  } shadow-md
                `}
              >
                {isCompleted ? 'Mark as Open' : 'Mark as Complete'}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onAddChild(note.id); }}
                className="text-xs font-bold py-1 px-3 rounded-full bg-amber-500 hover:bg-amber-600 text-white transition-colors duration-200 shadow-md"
              >
                Add Sub-Note
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(note.id); }}
                className="text-xs font-bold py-1 px-3 rounded-full bg-rose-500 hover:bg-rose-600 text-white transition-colors duration-200 shadow-md"
              >
                Delete
              </button>
            </div>

            {/* This is the recursive part: it renders the Note component for each child. */}
            <div className="pl-4 mt-4 border-l-2 border-gray-200">
              {note.children.map((childNote) => (
                <Note
                  key={childNote.id}
                  note={childNote}
                  onToggleStatus={onToggleStatus}
                  onAddChild={onAddChild}
                  onDelete={(id) => setNotes(deleteNote(notes, id))}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen p-8 font-sans">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-extrabold text-center mb-8 text-gray-900">
          Recursive Note Keeper 🧠
        </h1>

        {/* Button to show modal for adding a new top-level note */}
        <div className="flex justify-center mb-8">
          <button
            onClick={() => { setShowModal(true); setCurrentParentId(null); }}
            className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 shadow-md transform hover:scale-105"
          >
            Add New Note
          </button>
        </div>

        {/* Display the list of notes */}
        <div className="space-y-4">
          {notes.length > 0 ? (
            notes.map((note) => (
              <Note
                key={note.id}
                note={note}
                onToggleStatus={(id) => setNotes(updateNoteStatus(notes, id))}
                onAddChild={(id) => { setShowModal(true); setCurrentParentId(id); }}
                onDelete={(id) => setNotes(deleteNote(notes, id))}
              />
            ))
          ) : (
            <p className="text-center text-gray-500 italic">No notes yet. Add one above!</p>
          )}
        </div>

        {/* Render the modal if showModal is true */}
        {showModal && <AddNoteModal parentId={currentParentId} onAdd={addNote} onClose={() => setShowModal(false)} />}
      </div>
    </div>
  );
};

export default App;
