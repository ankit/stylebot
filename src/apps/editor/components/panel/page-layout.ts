type StyleProperty = 'width' | 'margin-left' | 'margin-right';
type InlineDeclaration = { value: string; priority: string };
type Reservation = {
  body: HTMLElement;
  original: Record<StyleProperty, InlineDeclaration>;
  applied: Record<StyleProperty, InlineDeclaration>;
};

const PROPERTIES: Array<StyleProperty> = [
  'width',
  'margin-left',
  'margin-right',
];
let reservation: Reservation | null = null;

const readDeclaration = (
  style: CSSStyleDeclaration,
  property: StyleProperty
): InlineDeclaration => ({
  value: style.getPropertyValue(property),
  priority: style.getPropertyPriority(property),
});

const writeDeclaration = (
  style: CSSStyleDeclaration,
  property: StyleProperty,
  declaration: InlineDeclaration
): void => {
  if (declaration.value) {
    style.setProperty(property, declaration.value, declaration.priority);
  } else {
    style.removeProperty(property);
  }
};

const sameDeclaration = (
  first: InlineDeclaration,
  second: InlineDeclaration
): boolean =>
  first.value === second.value && first.priority === second.priority;

/**
 * Makes room beside the page's body for a panel docked on that side,
 * or gives the room back when side is null. Existing inline body styles
 * are restored rather than discarded when the reservation ends.
 */
export const reservePageSpace = (
  side: 'left' | 'right' | null,
  reserved: number
): void => {
  const body = document.body;

  if (!side) {
    if (reservation?.body === body) {
      PROPERTIES.forEach(property => {
        const current = readDeclaration(body.style, property);
        const applied = reservation?.applied[property];

        // Leave a page-authored change alone if it replaced our declaration.
        if (applied && sameDeclaration(current, applied)) {
          writeDeclaration(
            body.style,
            property,
            reservation!.original[property]
          );
        }
      });
    }

    reservation = null;
    return;
  }

  if (reservation?.body !== body) {
    reservation = {
      body,
      original: Object.fromEntries(
        PROPERTIES.map(property => [
          property,
          readDeclaration(body.style, property),
        ])
      ) as Record<StyleProperty, InlineDeclaration>,
      applied: {} as Record<StyleProperty, InlineDeclaration>,
    };
  } else {
    // Keep track of inline changes the page made while the panel was open.
    PROPERTIES.forEach(property => {
      const current = readDeclaration(body.style, property);
      const applied = reservation?.applied[property];

      if (applied && !sameDeclaration(current, applied)) {
        reservation!.original[property] = current;
      }
    });
  }

  const declarations: Record<StyleProperty, InlineDeclaration> =
    side === 'left'
      ? {
          width: { value: '', priority: '' },
          'margin-left': { value: `${reserved}px`, priority: '' },
          'margin-right': { value: '', priority: '' },
        }
      : {
          width: { value: `calc(100% - ${reserved}px)`, priority: '' },
          'margin-left': { value: '', priority: '' },
          'margin-right': { value: `${reserved}px`, priority: '' },
        };

  PROPERTIES.forEach(property => {
    writeDeclaration(body.style, property, declarations[property]);
    reservation!.applied[property] = readDeclaration(body.style, property);
  });
};
