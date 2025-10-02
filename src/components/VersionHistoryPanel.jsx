
const VersionHistoryPanel = ({ history, onRestore, onClose }) => {
    if (!history || history.length === 0) {
        return (
            <div className="version-history-panel">
                <div className="panel-header">
                    <h4>Version History</h4>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>
                <div className="panel-content">
                    <p>No previous versions found for this note.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="version-history-panel">
            <div className="panel-header">
                <h4>Version History</h4>
                <button className="close-btn" onClick={onClose}>&times;</button>
            </div>
            <ul className="version-list">
                {history.slice().reverse().map((version, index) => (
                    <li key={version.timestamp} className="version-item">
                        <div className="version-info">
                            <strong>Version {history.length - index}</strong>
                            <span className="timestamp">
                                {new Date(version.timestamp).toLocaleString()}
                            </span>
                        </div>
                        <button className="restore-btn" onClick={() => onRestore(version.content)}>
                            Restore
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default VersionHistoryPanel;
