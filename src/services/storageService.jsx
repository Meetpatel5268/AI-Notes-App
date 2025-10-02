const STORAGE_KEY = 'ai-notes-app-notes';

export const getNotes = () => {
  try {
    const notesJson = localStorage.getItem(STORAGE_KEY);
    console.log('Loading notes from localStorage:', notesJson); // Debug log
    return notesJson ? JSON.parse(notesJson) : [];
  } catch (error) {
    console.error('Error loading notes from localStorage:', error);
    return [];
  }
};

export const saveNotes = (notes) => {
  try {
    const notesToSave = notes.map(({ decryptedContent, ...note }) => note);
    console.log('Saving notes to localStorage:', notesToSave); // Debug log
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notesToSave));
  } catch (error) {
    console.error('Error saving notes to localStorage:', error);
  }
};