/** Guided tour steps. `target` matches a `data-tour` attribute in the UI. */
import type { TKey } from './i18n.svelte';

export interface TourStep {
  target?: string;
  titleKey: TKey;
  bodyKey: TKey;
}

export const TOUR: readonly TourStep[] = [
  { titleKey: 'tour.1.title', bodyKey: 'tour.1.body' },
  { target: 'keyboard', titleKey: 'tour.2.title', bodyKey: 'tour.2.body' },
  { target: 'mouse', titleKey: 'tour.3.title', bodyKey: 'tour.3.body' },
  { target: 'capture', titleKey: 'tour.4.title', bodyKey: 'tour.4.body' },
  { target: 'panel', titleKey: 'tour.5.title', bodyKey: 'tour.5.body' },
  { target: 'layers', titleKey: 'tour.6.title', bodyKey: 'tour.6.body' },
  { target: 'runner', titleKey: 'tour.7.title', bodyKey: 'tour.7.body' },
  { target: 'save', titleKey: 'tour.8.title', bodyKey: 'tour.8.body' },
  { target: 'mode', titleKey: 'tour.9.title', bodyKey: 'tour.9.body' },
  { target: 'help', titleKey: 'tour.10.title', bodyKey: 'tour.10.body' },
];
