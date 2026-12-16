import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { isSupabaseConfigured } from './lib/supabase';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

function MissingConfig() {
  return (
    <div style={{ maxWidth: 560, margin: '15vh auto', padding: 24, fontFamily: 'system-ui, sans-serif', lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>Store setup incomplete</h1>
      <p>The website is live but it is missing its database keys.</p>
      <p>Add these Environment Variables in your hosting settings, then redeploy:</p>
      <ul>
        <li><code>VITE_SUPABASE_URL</code></li>
        <li><code>VITE_SUPABASE_ANON_KEY</code></li>
        <li><code>VITE_ADMIN_EMAILS</code></li>
      </ul>
    </div>
  );
}

createRoot(root).render(
  <StrictMode>{isSupabaseConfigured ? <App /> : <MissingConfig />}</StrictMode>,
);
