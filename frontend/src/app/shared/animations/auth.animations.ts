import {
  animate,
  query,
  stagger,
  style,
  transition,
  trigger,
} from '@angular/animations';

export const cardEnter = trigger('cardEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(24px) scale(0.98)' }),
    animate(
      '420ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
    ),
  ]),
]);

export const staggerFields = trigger('staggerFields', [
  transition(':enter', [
    query(
      '[data-stagger]',
      [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        stagger(70, [
          animate(
            '320ms cubic-bezier(0.22, 1, 0.36, 1)',
            style({ opacity: 1, transform: 'translateY(0)' }),
          ),
        ]),
      ],
      { optional: true },
    ),
  ]),
]);

export const errorShake = trigger('errorShake', [
  transition('* => shake', [
    animate(
      '420ms ease-in-out',
      style({ transform: 'translateX(0)' }),
    ),
  ]),
]);
