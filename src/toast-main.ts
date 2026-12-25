import './app.css';

import { mount } from 'svelte';

import LayerToast from './lib/components/LayerToast.svelte';

// The popup is a floating card: the window itself must stay transparent.
document.body.style.background = 'transparent';

const target = document.getElementById('app');
if (!target) throw new Error('#app not found');

mount(LayerToast, { target });
