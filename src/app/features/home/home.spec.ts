import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FieldCard } from '../../core/fields/fields.models';
import { Home } from './home';

describe('Home', () => {
  it('shows a card per field, with View disabled as "Coming soon" when the field has no specializations', async () => {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const fields: FieldCard[] = [
      { slug: 'ict', name: 'ICT', shortDescription: 'Computers.', specializationCount: 2, isAvailable: true },
      { slug: 'engineering', name: 'Engineering', shortDescription: 'Bridges.', specializationCount: 0, isAvailable: false },
    ];
    TestBed.inject(HttpTestingController).expectOne('/api/fields').flush(fields);
    await fixture.whenStable();
    fixture.detectChanges();

    const cards: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.info-card'));
    expect(cards.map((c) => c.querySelector('h2')?.textContent?.trim())).toEqual(['ICT', 'Engineering']);

    const ictLink = cards[0].querySelector('a');
    expect(ictLink?.textContent?.trim()).toBe('View');
    expect(ictLink?.getAttribute('href')).toBe('/fields/ict');

    const engineeringButton = cards[1].querySelector('button');
    expect(engineeringButton?.textContent?.trim()).toBe('Coming soon');
    expect(engineeringButton?.disabled).toBe(true);
  });
});
