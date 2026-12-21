import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { store } from './store/store';

import AuthInitializer
    from './features/auth/AuthInitializer';

import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(

    <StrictMode>

        <Provider store={store}>

            <BrowserRouter>

                <AuthInitializer>
                    <App />
                </AuthInitializer>

                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: '#1e293b',
                            color: '#f8fafc'
                        }
                    }}
                />

            </BrowserRouter>

        </Provider>

    </StrictMode>
);