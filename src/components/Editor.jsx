import React, { useRef, useEffect } from "react";

const Toolbar = ({ onCommand }) => {
  const handleFontSizeChange = (e) => {
    onCommand("fontSize", e.target.value);
  };
  return (
    <div className="toolbar">
      <button className="toolbar-btn" onClick={() => onCommand("bold")}>
        <b>B</b>
      </button>
      <button className="toolbar-btn" onClick={() => onCommand("italic")}>
        <i>I</i>
      </button>
      <button className="toolbar-btn" onClick={() => onCommand("underline")}>
        <u>U</u>
      </button>
      <button className="toolbar-btn" onClick={() => onCommand("justifyLeft")}>
        Left
      </button>
      <button
        className="toolbar-btn"
        onClick={() => onCommand("justifyCenter")}
      >
        Center
      </button>
      <button className="toolbar-btn" onClick={() => onCommand("justifyRight")}>
        Right
      </button>
      <select
        className="toolbar-select"
        onChange={handleFontSizeChange}
        defaultValue="3"
      >
        <option value="1">Small</option>
        <option value="3">Normal</option>
        <option value="5">Large</option>
        <option value="7">Huge</option>
      </select>
    </div>
  );
};

// Function to apply AI highlights to HTML content
const applyHighlights = (htmlContent, insights) => {
  if (!htmlContent || !insights) return htmlContent;

  const { glossary = {}, grammar = [] } = insights;
  let highlightedContent = htmlContent;
  const glossaryTerms = Object.keys(glossary);

  // Filter out any grammar errors that are part of a glossary term to prevent overlaps
  const filteredGrammar = grammar.filter((gError) => {
    return !glossaryTerms.some((gTerm) => gTerm.includes(gError.error));
  });

  // Apply the filtered grammar highlights first
  if (filteredGrammar && filteredGrammar.length > 0) {
    filteredGrammar.forEach(({ error, correction }) => {
      const regex = new RegExp(`(^|\\s|>)(${error})(<|\\s|$)`, "gi");
      highlightedContent = highlightedContent.replace(
        regex,
        `$1<span class="grammar-error" title="Correction: ${correction}">$2</span>$3`
      );
    });
  }

  // Apply glossary highlights second, as they take precedence
  if (glossaryTerms && glossaryTerms.length > 0) {
    glossaryTerms.forEach((term) => {
      const definition = glossary[term];
      const regex = new RegExp(`(^|\\s|>)(${term})(<|\\s|$)`, "gi");
      const replacement = `$1<span class="glossary-term" title="${definition}">$2</span>$3`;
      highlightedContent = highlightedContent.replace(regex, replacement);
    });
  }

  return highlightedContent;
};

const Editor = ({
  note,
  onContentChange,
  onTitleChange,
  onUnlock,
  onBack,
  aiInsights,
  onSaveNote,
}) => {
  const editorRef = useRef(null);

  // This effect controls the editor's content without interfering with the user's typing.
  useEffect(() => {
    if (!editorRef.current || !note) return;
    const isEditorFocused = document.activeElement === editorRef.current;
    const newContent = applyHighlights(note.content || "", aiInsights);

    if (!isEditorFocused && editorRef.current.innerHTML !== newContent) {
      editorRef.current.innerHTML = newContent;
    }
  }, [note, aiInsights]);

  
  useEffect(() => {
    if (!editorRef.current || !note) return;

    const editor = editorRef.current;
    const isEditorFocused = document.activeElement === editor;

    const newContent = applyHighlights(note.content || "", aiInsights);
    if (editor.innerHTML === newContent) return;

    if (isEditorFocused) {
      const selection = window.getSelection();
      const range = selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

      editor.innerHTML = newContent;

      if (range) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } else {
      editor.innerHTML = newContent;
    }
  }, [note, aiInsights]);

  const cleanupHighlights = (html) => {
    if (!html) return "";
    let cleanedHtml = html;
    // Remove glossary spans but keep the text inside
    cleanedHtml = cleanedHtml.replace(
      /<span class="glossary-term"[^>]*>(.*?)<\/span>/gi,
      "$1"
    );
    // Remove grammar spans but keep the text inside
    cleanedHtml = cleanedHtml.replace(
      /<span class="grammar-error"[^>]*>(.*?)<\/span>/gi,
      "$1"
    );
    return cleanedHtml;
  };

  if (!note) {
    return (
      <>
        <div className="editor-header">
          <button className="back-btn" onClick={onBack}>
            ←
          </button>
          {/* Empty header when no note is selected */}
        </div>
        <div className="welcome-screen">
          <div className="welcome-content">
            <h2 className="welcome-title">
              Welcome to Your AI-Powered Notes App!
            </h2>
            <p className="welcome-subtitle">
              The intelligent, secure, and multilingual space for your ideas.
            </p>

            <div className="features-grid">
              <div className="feature-card">
                <h3>📝 Rich Text Editing</h3>
                <p>
                  Format your notes with bold, italics, underline, and alignment
                  options.
                </p>
              </div>
              <div className="feature-card">
                <h3>✨ AI-Powered Insights</h3>
                <p>
                  Get summaries, key points, tags, grammar checks, and glossary
                  terms automatically.
                </p>
              </div>
              <div className="feature-card">
                <h3>📜 Version History</h3>
                <p>
                  Never lose your work. Restore previous versions of your notes
                  at any time.
                </p>
              </div>
              <div className="feature-card">
                <h3>🔒 Note Security</h3>
                <p>
                  Encrypt sensitive notes with a password for complete privacy. 
                </p>
                </div>
              <div className="feature-card">
                <h3>🌍 Multi-Language</h3>
                <p>
                  Translate your notes into multiple languages with a single
                  click.
                </p>
              </div>
            </div>
            <p className="welcome-cta">
              Create a new note or select one from the list to get started.
            </p>
          </div>
        </div>
      </>
    );
  }
  
  if (note.isLocked && note.decryptedContent === null) {
    return (
      <div className="locked-note-view" onClick={onUnlock}>
        <div className="lock-icon">🔒</div>
        <p>This note is encrypted. Click to unlock.</p>
      </div>
    );
  }

  // This function is called on every keystroke
  const handleInput = () => {
    if (editorRef.current) {
      // Clean the HTML of our highlights before sending it up to the parent state
      const cleanHtml = cleanupHighlights(editorRef.current.innerHTML);
      onContentChange(cleanHtml);
    }
  };

  const executeCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current.focus();
    handleInput();
  };

  return (
    <>
      <div className="editor-header">
        <button className="back-btn" onClick={onBack}>
          ←
        </button>
        <input
          type="text"
          className="note-title-input"
          value={note.title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Note Title"
        />
        <button className="header-save-btn" onClick={onSaveNote}>
          💾 Save
        </button>
      </div>
      <Toolbar onCommand={executeCommand} />
      <div
        ref={editorRef}
        className="rich-text-editor"
        contentEditable={true}
        onInput={handleInput}
        suppressContentEditableWarning={true}
        key={note.id}
      />
    </>
  );
};

export default Editor;
