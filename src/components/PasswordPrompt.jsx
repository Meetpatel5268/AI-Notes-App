import { useState } from 'react';

const PasswordPrompt = ({ onConfirm, onCancel, action }) => {
    const [password, setPassword] = useState('');

    const handleSubmit = () => {
        if (password) {
            onConfirm(password);
        }
    };

    const getDialogContent = () => {
        switch (action) {
            case 'encrypt':
                return {
                    title: 'Set a Password',
                    description: 'This will encrypt the note. You will need this password to view or edit it later.'
                };
            case 'decrypt_permanent':
                return {
                    title: 'Enter Password to Decrypt',
                    description: 'Please enter the password to permanently decrypt this note.'
                };
            case 'decrypt':
            default:
                return {
                    title: 'Enter Password',
                    description: 'This note is locked. Please enter the password to view it.'
                };
        }
    };

    const { title, description } = getDialogContent();

    return (
        <div className="password-prompt-overlay">
            <div className="password-prompt-modal">
                <h3>{title}</h3>
                <p>{description}</p>
                <input
                    type="password"
                    className="search-bar" // Re-using a nice style
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
                    autoFocus
                />
                <div className="footer-actions" style={{ marginTop: '1rem' }}>
                    <button className="footer-btn" onClick={onCancel}>Cancel</button>
                    <button className="footer-btn" onClick={handleSubmit}>Confirm</button>
                </div>
            </div>
        </div>
    );
};

export default PasswordPrompt;

