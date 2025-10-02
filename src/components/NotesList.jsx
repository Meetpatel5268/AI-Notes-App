const NotesList = ({ notes, activeNoteId, onSelectNote, onDeleteNote, onPinNote }) => {
    const sortedNotes = [...notes].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return new Date(b.lastModified) - new Date(a.lastModified);
    });

    const getNoteSnippet = (note) => {
        if (note.isLocked) return "🔒 Locked Note"; // Visual indicator
        const plainText = note.content?.replace(/<[^>]*>?/gm, '');
        return plainText.substring(0, 100) || "No content";
    };

    return (
        <div className="notes-list">
            {sortedNotes.map(note => (
                <div
                    key={note.id}
                    className={`note-item ${note.id === activeNoteId ? 'selected' : ''} ${note.isPinned ? 'pinned' : ''}`}
                    onClick={() => onSelectNote(note.id)}
                >
                    <h3>{note.title || 'Untitled Note'}</h3>
                    <p>{getNoteSnippet(note)}</p>
                    <div className="note-actions">
                        <button className="action-btn" title={note.isPinned ? "Unpin" : "Pin"} onClick={(e) => { e.stopPropagation(); onPinNote(note.id); }}>
                           📍
                        </button>
                        <button className="action-btn" title="Delete" onClick={(e) => { e.stopPropagation(); onDeleteNote(note.id); }}>
                            🗑️
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default NotesList;
