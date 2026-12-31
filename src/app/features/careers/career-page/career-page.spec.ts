import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CareerPageComponent } from './career-page';

describe('CareerPageComponent (FR-SPC-12)', () => {
  it('shows what the role does, its positions in order and the specializations', async () => {
    TestBed.configureTestingModule({
      imports: [CareerPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(CareerPageComponent);
    fixture.componentRef.setInput('slug', 'ict-web-developer');
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/careers/ict-web-developer')
      .flush({
        slug: 'ict-web-developer',
        title: 'Web Developer',
        fieldSlug: 'ict',
        fieldName: 'ICT',
        description: 'Builds websites.',
        positions: ['Intern', 'Junior web developer'],
        specializations: [{ slug: 'ict-software', name: 'Software', cardIntro: 'About software.' }],
      });
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toBe('Web Developer');
    expect(el.textContent).toContain('Builds websites.');
    expect(Array.from(el.querySelectorAll('.steps li')).map((li) => li.textContent)).toEqual([
      'Intern',
      'Junior web developer',
    ]);
    expect(el.querySelector('.info-card a')?.getAttribute('href')).toBe(
      '/specializations/ict-software',
    );
  });
});
