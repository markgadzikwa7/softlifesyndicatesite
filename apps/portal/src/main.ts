import '@sls/tokens/fonts.css';
import '@sls/tokens/tokens.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
