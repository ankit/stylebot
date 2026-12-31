import { reservePageSpace } from './page-layout';

describe('reservePageSpace', () => {
  beforeEach(() => {
    document.body.style.cssText = '';
    reservePageSpace(null, 0);
  });

  it('restores existing inline body styles when the reservation ends', () => {
    document.body.style.setProperty('width', '80%', 'important');
    document.body.style.marginLeft = '12px';
    document.body.style.marginRight = '8px';

    reservePageSpace('left', 280);
    expect(document.body.style.marginLeft).toBe('280px');

    reservePageSpace(null, 0);

    expect(document.body.style.getPropertyValue('width')).toBe('80%');
    expect(document.body.style.getPropertyPriority('width')).toBe('important');
    expect(document.body.style.marginLeft).toBe('12px');
    expect(document.body.style.marginRight).toBe('8px');
  });

  it('does not overwrite page styles changed while the panel is open', () => {
    document.body.style.marginLeft = '12px';

    reservePageSpace('left', 280);
    document.body.style.marginLeft = '24px';
    reservePageSpace('left', 300);
    reservePageSpace(null, 0);

    expect(document.body.style.marginLeft).toBe('24px');
  });

  it('restores original declarations when switching dock sides', () => {
    document.body.style.width = '90%';
    document.body.style.marginLeft = '10px';

    reservePageSpace('left', 280);
    reservePageSpace('right', 320);
    reservePageSpace(null, 0);

    expect(document.body.style.width).toBe('90%');
    expect(document.body.style.marginLeft).toBe('10px');
    expect(document.body.style.marginRight).toBe('');
  });
});
