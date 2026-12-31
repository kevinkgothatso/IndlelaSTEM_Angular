import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SelectItem } from '../search-select/search-select';
import { ListPicker } from './list-picker';

@Component({
  imports: [ReactiveFormsModule, ListPicker],
  template: `<app-list-picker
    [formControl]="list"
    label="Tools"
    [options]="options()"
    [max]="3"
  />`,
})
class Host {
  readonly options = signal<SelectItem[]>([
    { id: 1, name: 'Azure DevOps' },
    { id: 2, name: 'Docker' },
    { id: 3, name: 'Jira' },
    { id: 4, name: 'Visual Studio' },
    { id: 5, name: 'Visual Studio Code' },
  ]);
  readonly list = new FormControl<number[]>([], { nonNullable: true });
}

describe('ListPicker', () => {
  let fixture: ComponentFixture<Host>;
  const el = () => fixture.nativeElement as HTMLElement;
  const added = () => Array.from(el().querySelectorAll('li > span')).map((s) => s.textContent);
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('mat-option'));
  const names = () => options().map((o) => o.textContent!.trim());
  const box = () => document.querySelector<HTMLInputElement>('.search input')!;
  const value = () => fixture.componentInstance.list.value;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The focus and the highlight are set in a timeout. */
  const later = () => new Promise((done) => setTimeout(done));

  async function open(): Promise<void> {
    el().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await settle();
  }

  async function search(text: string): Promise<void> {
    box().value = text;
    box().dispatchEvent(new Event('input'));
    await settle();
  }

  async function tick(...wanted: string[]): Promise<void> {
    for (const name of wanted) {
      options()
        .find((o) => o.textContent!.trim() === name)!
        .click();
      await settle();
    }
  }

  async function add(): Promise<void> {
    el().querySelector<HTMLButtonElement>('.add')!.click();
    await settle();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await settle();
  });

  it('finds options by any words of the name', async () => {
    await open();
    expect(names()).toHaveLength(5);
    await search('code vis');
    expect(names()).toEqual(['Visual Studio Code']);
    await search('zzz');
    expect(document.querySelector('.note')?.textContent).toBe('No match.');
  });

  it('keeps what was ticked before another search, and adds it all in order', async () => {
    await open();
    await search('jira');
    await tick('Jira');
    await search('docker');
    await tick('Docker');
    expect(fixture.componentInstance.list.valid).toBe(false); // ticked, but not added yet
    await add();
    expect(added()).toEqual(['Jira', 'Docker']);
    expect(value()).toEqual([3, 2]);
    expect(fixture.componentInstance.list.valid).toBe(true);
    await search('');
    expect(names()).toEqual(['Azure DevOps', 'Visual Studio', 'Visual Studio Code']);
  });

  it('unticks only the option that was clicked', async () => {
    await open();
    await tick('Jira', 'Docker');
    await search('jira');
    await tick('Jira');
    await add();
    expect(value()).toEqual([2]);
  });

  it('refuses more than the limit, until there is room', async () => {
    fixture.componentInstance.list.setValue([1, 2]);
    await settle();
    await open();
    await tick('Jira', 'Visual Studio');
    await add();
    expect(value()).toEqual([1, 2]);
    expect(el().querySelector('.message')?.textContent).toContain('there is room for 1 more');
    el().querySelector<HTMLButtonElement>('[aria-label="Remove Docker"]')!.click();
    await settle();
    await add();
    expect(value()).toEqual([1, 3, 4]);
  });

  it('draws only the first 100 of a long list, and still finds the others', async () => {
    fixture.componentInstance.options.set(
      Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Institution ${i + 1}` })),
    );
    await settle();
    await open();
    expect(names()).toHaveLength(100);
    expect(document.querySelector('.note')?.textContent).toContain('900 more');
    await search('997');
    await tick('Institution 997');
    await add();
    expect(added()).toEqual(['Institution 997']);
  });

  it('keeps the cursor in the search box after it opens and after each tick', async () => {
    await open();
    await later();
    expect(document.activeElement).toBe(box());

    await tick('Docker');
    await later();
    expect(document.activeElement).toBe(box());
  });

  it('ticks the first match with Enter', async () => {
    await open();
    await search('stu');
    await later();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true });
    box().dispatchEvent(enter);
    await settle();
    expect(el().querySelector('mat-select')!.textContent).toContain('Visual Studio');
    expect(el().querySelector('mat-select')!.textContent).not.toContain('Visual Studio Code');
  });
});
