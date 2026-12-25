import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TextListInput } from './text-list-input';

@Component({
  imports: [ReactiveFormsModule, TextListInput],
  template: `<app-text-list-input
    [formControl]="list"
    label="Tool"
    [max]="3"
    [maxLength]="100"
    [sortable]="sortable()"
  />`,
})
class Host {
  readonly sortable = signal(false);
  readonly list = new FormControl<string[]>([], { nonNullable: true });
}

describe('TextListInput', () => {
  let fixture: ComponentFixture<Host>;
  const el = () => fixture.nativeElement as HTMLElement;
  const box = () => el().querySelector('input')!;
  const shown = () => Array.from(el().querySelectorAll('li > span')).map((s) => s.textContent);

  async function type(text: string, enter = true): Promise<void> {
    box().value = text;
    box().dispatchEvent(new Event('input'));
    if (enter) {
      box().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    }
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  it('adds each text to the list below when Enter is pressed, and clears the box', async () => {
    await type('  Visual   Studio ');
    await type('Docker');
    expect(shown()).toEqual(['Visual Studio', 'Docker']);
    expect(fixture.componentInstance.list.value).toEqual(['Visual Studio', 'Docker']);
    expect(box().value).toBe('');
  });

  it('refuses a text that is already in the list, whatever its capitals', async () => {
    await type('Docker');
    await type('docker');
    expect(shown()).toEqual(['Docker']);
    expect(el().querySelector('.message')?.textContent).toContain('already in the list');
  });

  it('is invalid while a typed text has not been added', async () => {
    await type('Docker', false);
    expect(fixture.componentInstance.list.valid).toBe(false);
    await type('Docker');
    expect(fixture.componentInstance.list.valid).toBe(true);
  });

  it('stops at the limit until one is removed', async () => {
    for (const tool of ['One', 'Two', 'Three']) await type(tool);
    expect(box().disabled).toBe(true);
    el().querySelector<HTMLButtonElement>('[aria-label="Remove Two"]')!.click();
    await fixture.whenStable();
    expect(shown()).toEqual(['One', 'Three']);
    expect(box().disabled).toBe(false);
  });

  it('keeps a list that is already longer than the limit', async () => {
    fixture.componentInstance.list.setValue(['One', 'Two', 'Three', 'Four']);
    await fixture.whenStable();
    expect(shown()).toHaveLength(4);
    expect(fixture.componentInstance.list.valid).toBe(true);
    expect(el().textContent).toContain('4 entries. The limit is 3');
  });

  it('moves an entry with the arrow keys on its handle when the order matters (FR-REF-01)', async () => {
    fixture.componentInstance.list.setValue(['Intern', 'Senior', 'Junior']);
    await fixture.whenStable();
    expect(el().querySelector('.handle')).toBeNull();
    fixture.componentInstance.sortable.set(true);
    await fixture.whenStable();

    const press = async (item: string, key: string) => {
      el()
        .querySelector(`[aria-label^="Move ${item}."]`)!
        .dispatchEvent(new KeyboardEvent('keydown', { key }));
      await fixture.whenStable();
    };
    await press('Junior', 'ArrowUp');
    expect(fixture.componentInstance.list.value).toEqual(['Intern', 'Junior', 'Senior']);
    await press('Senior', 'ArrowDown'); // already the last
    expect(shown()).toEqual(['Intern', 'Junior', 'Senior']);
  });
});
