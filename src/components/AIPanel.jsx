import React from 'react';

const AIPanel = ({ insights }) => {
    const { 
        summary = '', 
        tags = [], 
        keyPoints = [] 
    } = insights || {};

    // Check if there is any content worth displaying
    const hasContent = summary || (tags && tags.length > 0) || (keyPoints && keyPoints.length > 0);

    if (!hasContent) {
        return (
            <div className="ai-panel">
                {insights && insights.summary && <p className="ai-summary">{insights.summary}</p>}
            </div>
        );
    }

    return (
        <div className="ai-panel">
            {summary && summary !== "Generating..." && (
                <div className="ai-section">
                    <h4>AI Summary</h4>
                    <p className="ai-summary">{summary}</p>
                </div>
            )}
            {tags && tags.length > 0 && (
                 <div className="ai-section">
                    <h4>Suggested Tags</h4>
                    <div className="ai-tags">
                        {tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIPanel;

