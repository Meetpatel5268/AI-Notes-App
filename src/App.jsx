import { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ToastContainer, toast } from 'react-toastify';
import NotesList from './components/NotesList';
import Editor from './components/Editor';
import AIPanel from './components/AIPanel';
import PasswordPrompt from './components/PasswordPrompt';
import VersionHistoryPanel from './components/VersionHistoryPanel';
import { getNotes, saveNotes } from './services/storageService';
import { encryptContent, decryptContent } from './services/cryptoService';
import { getAISummary, getAITags, getGlossaryTerms, checkGrammar, getAIKeyPoints, translateText } from './services/aiService';
import './styles/App.css';

function App() {
    // --- STATE MANAGEMENT ---
    const [notes, setNotes] = useState([]);
    const [activeNoteId, setActiveNoteId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [aiInsights, setAiInsights] = useState({});
    const [isAILoading, setIsAILoading] = useState(false);
    const [view, setView] = useState('list');
    const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
    const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState(false);
    const [isPromptingPassword, setIsPromptingPassword] = useState(false);
    const [passwordAction, setPasswordAction] = useState({ action: null, noteId: null });

    // Ref to track the initial component mount to prevent wiping local storage
    const isInitialMount = useRef(true);

    // --- HELPERS & LIFECYCLE EFFECTS ---
    const isMobile = () => window.innerWidth < 768;
    
    useEffect(() => {
        // Load notes from local storage ONLY on the initial mount
        setNotes(getNotes().map(note => ({ ...note, decryptedContent: null })));
    }, []);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
        } else {
            saveNotes(notes.map(({ decryptedContent, ...note }) => note));
        }
    }, [notes]);

    useEffect(() => {
        // Re-locks notes when switching away
        if (activeNoteId) {
            setNotes(prevNotes =>
                prevNotes.map(note =>
                    note.id !== activeNoteId ? { ...note, decryptedContent: null } : note
                )
            );
        }
    }, [activeNoteId]);


    // --- NOTE MANAGEMENT ---
    const createNewNote = () => {
        const newNote = { id: uuidv4(), title: "Untitled Note", content: "", history: [], lastModified: new Date().toISOString(), isPinned: false, isLocked: false, decryptedContent: null };
        setNotes([newNote, ...notes]);
        setActiveNoteId(newNote.id);
        setAiInsights({});
        setIsAiPanelOpen(false);
        setIsHistoryPanelOpen(false);
        if (isMobile()) setView('editor');
    };
    const updateNote = (field, value) => {
        setNotes(notes.map(note => {
            if (note.id === activeNoteId) {
                const updatedNote = { ...note, [field]: value, lastModified: new Date().toISOString() };
                if (field === 'content') {
                    if (updatedNote.isLocked) updatedNote.decryptedContent = value;
                    setAiInsights({}); // Clear old insights on manual edit
                    setIsAiPanelOpen(false);
                }
                return updatedNote;
            }
            return note;
        }));
    };
    const handleSelectNote = (noteId) => {
        if (noteId === activeNoteId) { if (isMobile()) setView('editor'); return; }
        const noteToSelect = notes.find(n => n.id === noteId);
        if (!noteToSelect) return;
        setIsAiPanelOpen(false);
        setIsHistoryPanelOpen(false);
        setActiveNoteId(noteId);
        if (noteToSelect.isLocked) { handleUnlockNote(noteId); }
        if (isMobile()) { setView('editor'); }
    };
    const deleteNote = (noteId) => {
        if (isMobile()) setView('list');
        setNotes(notes.filter(note => note.id !== noteId));
        if (activeNoteId === noteId) setActiveNoteId(null);
    };
    const pinNote = (noteId) => {
        setNotes(notes.map(note => (note.id === noteId ? { ...note, isPinned: !note.isPinned } : note)));
    };

    // --- FEATURE HANDLERS ---
    const handleSaveNote = () => {
        const activeNote = getActiveNote();
        if (!activeNote) return;
        const contentToSave = activeNote.content;
        if ((!activeNote.history || activeNote.history.length === 0) && !contentToSave.replace(/<[^>]*>?/gm, '').trim()) {
            toast.warn("Cannot save an empty note.");
            return;
        }
        const lastVersion = activeNote.history && activeNote.history.length > 0 ? activeNote.history[activeNote.history.length - 1] : null;

        if (!lastVersion || lastVersion.content !== contentToSave) {
            setNotes(prevNotes => {
                const newNotes = prevNotes.map(note => {
                    if (note.id === activeNoteId) {
                        const newHistory = [...(note.history || []), { content: contentToSave, timestamp: new Date().toISOString() }];
                        if (newHistory.length > 10) newHistory.shift();
                        return { ...note, history: newHistory };
                    }
                    return note;
                });
                return newNotes;
            });
            toast.success('Note Saved!');
        } else {
            toast.info('No changes to save.');
        }
    };

    const handleUnlockNote = (noteId) => {
        setPasswordAction({ action: 'decrypt', noteId });
        setIsPromptingPassword(true);
    };
    const handlePasswordConfirm = (password) => {
        const { action, noteId } = passwordAction;
        const note = notes.find(n => n.id === noteId);
        if (!note) return;
        if (action === 'encrypt') {
            const contentToEncrypt = note.decryptedContent ?? note.content;
            const encrypted = encryptContent(contentToEncrypt, password);
            setNotes(notes.map(n => (n.id === noteId ? { ...n, content: encrypted, isLocked: true, decryptedContent: null } : n)));
            toast.success("Note Encrypted!");
        } else if (action === 'decrypt') {
            const decrypted = decryptContent(note.content, password);
            if (decrypted !== null) {
                setNotes(notes.map(n => (n.id === noteId ? { ...n, decryptedContent: decrypted } : n)));
                setActiveNoteId(noteId);
            } else {
                toast.error("Wrong password!");
                setActiveNoteId(null);
                if(isMobile()) setView('list');
            }
        } else if (action === 'decrypt_permanent') {
             const decrypted = decryptContent(note.content, password);
            if (decrypted !== null) {
                setNotes(notes.map(n => (n.id === noteId ? { ...n, content: decrypted, isLocked: false, decryptedContent: null } : n)));
                toast.success("Note Decrypted Permanently.");
            } else {
                toast.error("Wrong password!");
            }
        }
        setIsPromptingPassword(false);
    };
    const handleRestoreVersion = (versionContent) => {
        updateNote('content', versionContent);
        setIsHistoryPanelOpen(false);
    };
    const handleTranslateNote = async (language) => {
        if (!language) return;
        const activeNote = getActiveNote();
        if (!activeNote) return;
        const content = activeNote.content;
        if (!content.replace(/<[^>]*>?/gm, '')) {
            toast.warn("Note is empty, nothing to translate.");
            return;
        }
        setIsAILoading(true);
        try {
            const translatedHtml = await translateText(content, language);
            updateNote('content', translatedHtml);
        } catch (error) {
            toast.error(`Translation failed: ${error.message}`);
        } finally {
            setIsAILoading(false);
        }
    };
    
    const handleGenerateAIInsights = async () => {
        const activeNote = getActiveNote();
        if (!activeNote || !activeNote.content.replace(/<[^>]*>?/gm, '').trim()) {
            toast.warn("Cannot get insights for an empty note.");
            return;
        }
        
        setIsAiPanelOpen(true);
        setIsAILoading(true);
        setAiInsights({ summary: "Generating...", tags: [], keyPoints: [], glossary: {}, grammar: [] });
        const plainText = activeNote.content.replace(/<[^>]*>?/gm, '');
        try {
            // Correctly call all services including glossary and grammar
            const [summary, tags, keyPoints, glossary, grammar] = await Promise.all([
                getAISummary(plainText),
                getAITags(plainText),
                getAIKeyPoints(plainText),
                getGlossaryTerms(plainText),
                checkGrammar(plainText)
            ]);
            setAiInsights({ summary, tags, keyPoints, glossary, grammar });
        } catch (error) {
            setAiInsights({ summary: `Error: ${error.message}` });
        } finally {
            setIsAILoading(false);
        }
    };
    
    // --- RENDER LOGIC ---
    const getActiveNote = () => {
        const note = notes.find(n => n.id === activeNoteId);
        if (note && note.isLocked && note.decryptedContent !== null) {
            return { ...note, content: note.decryptedContent };
        }
        return note;
    };
    const filteredNotes = notes.filter(note => note.title.toLowerCase().includes(searchQuery.toLowerCase()) || (!note.isLocked && note.content.toLowerCase().includes(searchQuery.toLowerCase())));
    const rawActiveNote = notes.find(n => n.id === activeNoteId);

    return (
        <div className={`app-container ${view === 'editor' ? 'view-editor' : 'view-list'}`}>
            <ToastContainer position="bottom-center" autoClose={3000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="light" />
            
            {isPromptingPassword && <PasswordPrompt onConfirm={handlePasswordConfirm} onCancel={() => setIsPromptingPassword(false)} action={passwordAction.action} />}
            
            <div className="notes-list-panel">
                 <div className="notes-list-header">
                    <input type="text" placeholder="Search notes..." className="search-bar" onChange={(e) => setSearchQuery(e.target.value)} />
                    <button className="new-note-btn" onClick={createNewNote}>+ New Note</button>
                </div>
                <NotesList notes={filteredNotes} activeNoteId={activeNoteId} onSelectNote={handleSelectNote} onDeleteNote={deleteNote} onPinNote={pinNote} />
            </div>
            
            <main className="main-content" key={activeNoteId}>
                <div className="editor-wrapper">
                    <Editor
                        note={getActiveNote()}
                        onContentChange={(content) => updateNote('content', content)}
                        onTitleChange={(title) => updateNote('title', title)}
                        onUnlock={() => handleUnlockNote(activeNoteId)}
                        aiInsights={aiInsights}
                        onBack={() => setView('list')}
                        onSaveNote={handleSaveNote}
                    />
                    
                    {activeNoteId && (
                        <>
                            <div className="editor-actions">
                                <button className="action-button" onClick={handleGenerateAIInsights} disabled={isAILoading}> ✨ AI Insights </button>
                                {rawActiveNote?.isLocked ? ( rawActiveNote?.decryptedContent !== null ? ( <button className="action-button" onClick={() => { setPasswordAction({ action: 'decrypt_permanent', noteId: activeNoteId }); setIsPromptingPassword(true); }}> 🔓 Decrypt </button> ) : ( <button className="action-button" onClick={() => handleUnlockNote(activeNoteId)}> 🔓 Unlock </button> ) ) : ( <button className="action-button" onClick={() => { setPasswordAction({ action: 'encrypt', noteId: activeNoteId }); setIsPromptingPassword(true); }}> 🔒 Encrypt </button> )}
                                <button className="action-button" onClick={() => setIsHistoryPanelOpen(true)}> 📜 History </button>
                                <select className="action-select" onChange={(e) => { handleTranslateNote(e.target.value); e.target.value = ""; }} defaultValue="" disabled={isAILoading}>
                                    <option value="" disabled>Translate...</option>
                                    <option value="English">English</option>
                                    <option value="Hindi">Hindi</option>
                                    <option value="German">German</option>
                                    <option value="Spanish">Spanish</option>
                                </select>
                            </div>
                            <div className={`ai-panel-container ${  isAiPanelOpen ? 'open' : ''}`}>
                                 <div className="ai-panel-header">
                                    <h4>AI Insights</h4>
                                    <button className="close-ai-panel" onClick={() => setIsAiPanelOpen(false)}>&times;</button>
                                </div>
                                <AIPanel insights={aiInsights} />
                            </div>
                        </>
                    )}
                </div>
                {isHistoryPanelOpen && <VersionHistoryPanel history={getActiveNote()?.history || []} onRestore={handleRestoreVersion} onClose={() => setIsHistoryPanelOpen(false)} />}
            </main>
        </div>
    );
}

export default App;