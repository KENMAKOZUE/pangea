import { defineConfig } from 'vite';

// относительные пути: сайт работает и в корне, и в подпапке /pangea/ на GitHub Pages
export default defineConfig({ base: './' });
